import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { SYSTEM_PROMPT, buildUserMessage } from "@/lib/prompt";
import {
  GenerateRequestSchema,
  MAX_TOTAL_CHARS,
  buildOutputSchema,
  type GenerateError,
  type GenerateResponse,
} from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
// 서버 측 거절 대체(fallbacks: "default")를 받는 모델들
const SUPPORTS_FALLBACK = /^claude-(opus-5-5|sonnet-5-5|opus-5|fable-5)/.test(MODEL);

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic();
  return client;
}

function fail(status: number, error: string) {
  return NextResponse.json<GenerateError>({ error }, { status });
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// 주의: 이 경로는 대화 본문을 로그에 남기지 않는다. 오류도 종류와 상태 코드만 기록한다.
export async function POST(req: Request) {
  const limit = checkRateLimit(clientIp(req));
  if (!limit.ok) {
    return fail(429, `오늘 생성 횟수(${limit.limit}회)를 다 썼어요. 내일 다시 시도해 주세요.`);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail(400, "요청 형식이 올바르지 않아요.");
  }

  const parsed = GenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, "입력값을 확인해 주세요. 대화를 하나 이상 붙여 넣어야 해요.");
  }
  const { conversations, aiItems, wantDate, course, title } = parsed.data;

  const totalChars = conversations.reduce((n, c) => n + c.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) {
    return fail(
      413,
      `대화가 너무 길어요 (${totalChars.toLocaleString()}자 / 최대 ${MAX_TOTAL_CHARS.toLocaleString()}자). 과제와 관련된 부분만 남겨 주세요.`,
    );
  }

  if (aiItems.length === 0 && !wantDate) {
    // AI가 채울 항목이 없으면 LLM을 부르지 않는다.
    return NextResponse.json<GenerateResponse>({});
  }

  const schema = buildOutputSchema(aiItems, wantDate);

  try {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: buildUserMessage({ conversations, aiItems, wantDate, course, title }),
        },
      ],
      output_config: {
        effort: "medium",
        format: betaZodOutputFormat(schema),
      },
      ...(SUPPORTS_FALLBACK
        ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
        : {}),
    });

    if (response.stop_reason === "refusal") {
      return fail(422, "이 대화로는 증빙서를 만들 수 없어요. 대화 내용을 확인해 주세요.");
    }
    if (response.stop_reason === "max_tokens") {
      return fail(502, "결과가 너무 길어 끝까지 만들지 못했어요. 체크 항목을 줄여 다시 시도해 주세요.");
    }
    if (!response.parsed_output) {
      return fail(502, "AI 응답을 읽지 못했어요. 다시 시도해 주세요.");
    }

    return NextResponse.json(response.parsed_output as GenerateResponse);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      console.error("anthropic rate limited");
      return fail(503, "지금 사용자가 많아요. 잠시 후 다시 시도해 주세요.");
    }
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("anthropic auth error");
      return fail(500, "서버 설정 오류예요. 관리자에게 알려 주세요.");
    }
    if (error instanceof Anthropic.BadRequestError) {
      console.error("anthropic bad request", error.status);
      return fail(400, "요청을 처리하지 못했어요. 대화 길이나 내용을 확인해 주세요.");
    }
    if (error instanceof Anthropic.APIError) {
      console.error("anthropic api error", error.status);
      return fail(502, "AI 서버 오류예요. 잠시 후 다시 시도해 주세요.");
    }
    if (error instanceof Anthropic.AnthropicError) {
      // 예: API 키가 설정되지 않음
      console.error("anthropic client error");
      return fail(500, "서버 설정 오류예요. 관리자에게 알려 주세요.");
    }
    console.error("generate failed", error instanceof Error ? error.name : "unknown");
    return fail(500, "알 수 없는 오류가 났어요. 다시 시도해 주세요.");
  }
}
