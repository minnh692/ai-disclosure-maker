import { CHECKLIST, CONFIRMATION_SENTENCE, type ItemId, type Stage } from "./checklist";

export interface Evidence {
  quote: string;
  found: boolean; // 대화 원문에서 실제로 찾았는지
}

export interface Draft {
  values: Partial<Record<ItemId, string>>;
  stages: Stage[];
  suggestedStages: Stage[];
  evidence: Partial<Record<ItemId, Evidence[]>>;
  attachLog: boolean;
}

export interface Meta {
  course: string;
  title: string;
}

export interface DocOptions {
  format: "table" | "prose";
  credit: boolean;
}

export const CREDIT_TEXT = "AI 활용 증빙서 메이커로 작성";

export interface Row {
  id: ItemId;
  label: string;
  value: string;
}

function squash(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

/** AI가 낸 인용문이 실제 대화에 있는지 확인한다. */
export function checkEvidence(quotes: string[], conversations: string[]): Evidence[] {
  const haystack = squash(conversations.join("\n"));
  return quotes
    .map((q) => q.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((quote) => ({ quote, found: haystack.includes(squash(quote)) }));
}

/** 체크한 항목을 체크리스트 순서대로 행으로 만든다. 비어 있는 학생 칸은 그대로 빈 값. */
export function buildRows(selected: ItemId[], draft: Draft): Row[] {
  const sel = new Set(selected);
  return CHECKLIST.filter((i) => sel.has(i.id)).map((item) => {
    let value = (draft.values[item.id] ?? "").trim();
    if (item.id === "stages") value = draft.stages.join(", ");
    if (item.id === "confirmation") value = CONFIRMATION_SENTENCE;
    if (item.id === "log") {
      const parts = [];
      if (value) parts.push(value);
      if (draft.attachLog) parts.push("대화 원문 전체를 부록으로 첨부함");
      value = parts.join("\n");
    }
    return { id: item.id, label: item.label, value };
  });
}

function proseFor(row: Row, draft: Draft): string {
  const v = row.value;
  if (!v) return "";
  switch (row.id) {
    case "tool":
      return `사용한 AI 도구는 ${v}입니다.`;
    case "date":
      return `AI를 사용한 날짜는 ${v}입니다.`;
    case "stages":
      return `AI는 ${v} 단계에서 활용했습니다.`;
    case "questions":
      return `AI에게 한 주요 질문은 다음과 같습니다.\n${v}`;
    case "log": {
      const link = (draft.values.log ?? "").trim();
      const s = [];
      if (link) s.push(`대화 원문은 다음 링크에서 확인할 수 있습니다: ${link}`);
      if (draft.attachLog) s.push("대화 원문 전체는 부록으로 첨부했습니다.");
      return s.join(" ");
    }
    case "applied":
      return `AI 답변은 과제의 다음 부분에 반영했습니다.\n${v}`;
    case "verification":
      return `AI 결과는 다음과 같이 검증했습니다.\n${v}`;
    case "myEdits":
      return `AI 결과에서 제가 직접 고친 부분은 다음과 같습니다.\n${v}`;
    case "aiLevel":
      return `이 수업의 AI 허용 수준은 ${v}입니다.`;
    case "verifyProcess":
      return `AI 초기 답변부터 최종 결론까지의 검증 과정은 다음과 같습니다.\n${v}`;
    case "authorship":
      return `직접 쓴 부분과 AI가 만든 부분은 다음과 같이 구분합니다.\n${v}`;
    case "confirmation":
      return v;
  }
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function htmlText(s: string) {
  return escapeHtml(s).replace(/\n/g, "<br>");
}

function metaLine(meta: Meta) {
  return [meta.course && `과목명: ${meta.course}`, meta.title && `과제명: ${meta.title}`]
    .filter(Boolean)
    .join("  |  ");
}

const CELL = "border:1px solid #000;padding:6px 8px;vertical-align:top;font-size:10pt;";

/** 한글(HWP)·워드에 붙여도 깨지지 않도록 인라인 스타일만 쓴 HTML */
export function buildHtml(
  meta: Meta,
  rows: Row[],
  draft: Draft,
  opts: DocOptions,
  conversations: string[],
): string {
  const out: string[] = [];
  out.push(`<h2 style="font-size:14pt;margin:0 0 8px;">AI 활용 증빙서</h2>`);
  const ml = metaLine(meta);
  if (ml) out.push(`<p style="margin:0 0 10px;font-size:10pt;">${escapeHtml(ml)}</p>`);

  if (opts.format === "table") {
    out.push(
      `<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;">`,
    );
    for (const r of rows) {
      out.push(
        `<tr><th style="${CELL}background:#f2f2f2;width:28%;text-align:left;">${escapeHtml(
          r.label,
        )}</th><td style="${CELL}">${htmlText(r.value)}</td></tr>`,
      );
    }
    out.push(`</table>`);
  } else {
    for (const r of rows) {
      const p = proseFor(r, draft);
      if (p) out.push(`<p style="margin:0 0 8px;font-size:10pt;line-height:1.6;">${htmlText(p)}</p>`);
    }
  }

  if (draft.attachLog && rows.some((r) => r.id === "log")) {
    out.push(`<h3 style="font-size:12pt;margin:20px 0 6px;">부록: 대화 원문</h3>`);
    conversations.forEach((c, i) => {
      if (conversations.length > 1)
        out.push(`<p style="margin:10px 0 4px;font-size:10pt;font-weight:bold;">대화 ${i + 1}</p>`);
      out.push(
        `<p style="margin:0;font-size:9pt;line-height:1.5;white-space:pre-wrap;">${htmlText(c)}</p>`,
      );
    });
  }

  if (opts.credit) {
    out.push(`<p style="margin:16px 0 0;font-size:8pt;color:#888;">${CREDIT_TEXT}</p>`);
  }
  return out.join("\n");
}

export function buildPlainText(
  meta: Meta,
  rows: Row[],
  draft: Draft,
  opts: DocOptions,
  conversations: string[],
): string {
  const out: string[] = ["AI 활용 증빙서"];
  const ml = metaLine(meta);
  if (ml) out.push(ml);
  out.push("");

  if (opts.format === "table") {
    for (const r of rows) out.push(`■ ${r.label}`, r.value || "", "");
  } else {
    for (const r of rows) {
      const p = proseFor(r, draft);
      if (p) out.push(p, "");
    }
  }

  if (draft.attachLog && rows.some((r) => r.id === "log")) {
    out.push("[부록: 대화 원문]");
    conversations.forEach((c, i) => {
      if (conversations.length > 1) out.push(`--- 대화 ${i + 1} ---`);
      out.push(c, "");
    });
  }
  if (opts.credit) out.push(CREDIT_TEXT);
  return out.join("\n").trim() + "\n";
}
