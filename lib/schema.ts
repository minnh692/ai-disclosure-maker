import { z } from "zod";
import { AI_ITEM_IDS, STAGE_OPTIONS, type AiItemId } from "./checklist";

/** 대화 전체 글자 수 상한. 넘으면 몰래 자르지 않고 학생에게 알린다. */
export const MAX_TOTAL_CHARS = 150_000;
export const MAX_CONVERSATIONS = 5;

export const GenerateRequestSchema = z.object({
  conversations: z
    .array(z.string().trim().min(1))
    .min(1)
    .max(MAX_CONVERSATIONS),
  aiItems: z.array(z.enum(AI_ITEM_IDS)),
  wantDate: z.boolean(),
  course: z.string().max(100).optional().default(""),
  title: z.string().max(200).optional().default(""),
});
export type GenerateRequest = z.input<typeof GenerateRequestSchema>;

const evidence = z
  .array(z.string())
  .describe("이 값의 근거가 된 대화 속 문장을 고치지 않고 그대로 옮긴 짧은 인용문 0~3개");

const textField = z.object({
  value: z.string(),
  evidence,
});

const stagesField = z.object({
  selected: z.array(z.enum(STAGE_OPTIONS)),
  evidence,
});

export type TextField = z.infer<typeof textField>;
export type StagesField = z.infer<typeof stagesField>;

const FIELD_SCHEMAS = {
  tool: textField.describe("사용한 AI 도구와 버전. 대화에서 알 수 없으면 추정이라고 밝힌다."),
  stages: stagesField.describe("AI를 쓴 단계. 대화에 근거가 있는 것만 고른다."),
  questions: textField.describe("학생이 AI에게 한 질문들의 요약. 줄바꿈으로 구분한 짧은 목록."),
  applied: textField.describe("AI 답변이 과제의 어느 부분에 쓰였을지 대화에서 드러난 범위만 제안."),
  verifyProcess: textField.describe(
    "대화 안에서 드러난 'AI 초기 답변 → 학생의 되물음·수정 요청 → 최종 결론' 흐름 요약. 대화 밖의 검증은 쓰지 않는다.",
  ),
  authorship: textField.describe(
    "대화로 볼 때 AI가 만든 결과물(문장·코드·아이디어)이 무엇인지. 학생이 직접 쓴 부분은 학생만 알 수 있으므로 단정하지 않는다.",
  ),
} satisfies Record<AiItemId, z.ZodTypeAny>;

const dateField = textField.describe(
  "대화에 날짜가 보이면 YYYY.MM.DD 형식으로. 보이지 않으면 value는 빈 문자열.",
);

/** 체크한 AI 항목만 담은 출력 스키마를 만든다. */
export function buildOutputSchema(aiItems: AiItemId[], wantDate: boolean) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const id of aiItems) shape[id] = FIELD_SCHEMAS[id];
  if (wantDate) shape.dateSuggestion = dateField;
  return z.object(shape);
}

export interface GenerateResponse {
  tool?: TextField;
  stages?: StagesField;
  questions?: TextField;
  applied?: TextField;
  verifyProcess?: TextField;
  authorship?: TextField;
  dateSuggestion?: TextField;
}

export interface GenerateError {
  error: string;
}
