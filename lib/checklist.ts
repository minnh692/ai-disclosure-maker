// 체크리스트 항목 정의. 학교 양식을 고정하지 않고, 학생이 고른 항목만 증빙서에 넣는다.
// 원칙: AI는 대화에 있는 내용만 정리하고, 학생만 알 수 있는 칸(검증, 직접 고친 부분)은 대신 쓰지 않는다.

export type ItemId =
  | "tool"
  | "date"
  | "stages"
  | "questions"
  | "log"
  | "applied"
  | "verification"
  | "myEdits"
  | "confirmation"
  | "aiLevel"
  | "verifyProcess"
  | "authorship";

/** ai: AI가 초안을 쓰고 학생이 확인 / student: 학생만 채움 / fixed: 고정 문장 */
export type FillMode = "ai" | "student" | "fixed";

export interface ChecklistItem {
  id: ItemId;
  label: string;
  who: string; // 화면에 보이는 "누가 채우나"
  mode: FillMode;
  defaultOn: boolean;
  optional?: boolean; // "제안" 항목
  basis: string; // 근거 지침
  placeholder?: string;
  examples?: string[]; // 학생 칸에 보여 줄 예시 (AI가 생성하지 않음)
}

export const CHECKLIST: ChecklistItem[] = [
  {
    id: "tool",
    label: "도구와 버전",
    who: "AI가 추정, 학생 확인",
    mode: "ai",
    defaultOn: true,
    basis: "명지대, 서울대",
    placeholder: "예: ChatGPT (GPT-5), Claude (Sonnet)",
  },
  {
    id: "date",
    label: "사용 날짜",
    who: "학생 입력 (대화에 날짜가 보이면 AI가 제안)",
    mode: "student",
    defaultOn: true,
    basis: "명지대",
    placeholder: "예: 2026.12.10 ~ 2026.12.12",
  },
  {
    id: "stages",
    label: "쓴 단계",
    who: "AI가 제안, 학생이 고름",
    mode: "ai",
    defaultOn: true,
    basis: "명지대 \"활용 목적 및 범위\"",
  },
  {
    id: "questions",
    label: "질문 요약",
    who: "AI",
    mode: "ai",
    defaultOn: true,
    basis: "명지대",
  },
  {
    id: "log",
    label: "대화 원문 (공유 링크 또는 전체 로그)",
    who: "학생이 링크 입력, 또는 붙인 원문을 부록으로 첨부",
    mode: "student",
    defaultOn: true,
    basis: "명지대 (필수)",
    placeholder: "https://chatgpt.com/share/...",
  },
  {
    id: "applied",
    label: "반영 위치",
    who: "AI가 제안, 학생이 수정",
    mode: "ai",
    defaultOn: true,
    basis: "서울대 \"사용한 부분\"",
  },
  {
    id: "verification",
    label: "검증 방법",
    who: "학생 (예시만 보여줌)",
    mode: "student",
    defaultOn: true,
    basis: "서울대",
    placeholder: "AI 답변을 어떻게 확인했는지 직접 적어 주세요.",
    examples: [
      "교재 3장과 강의 자료로 개념 설명을 대조했어요.",
      "AI가 알려 준 논문을 학술 DB에서 직접 찾아 내용을 확인했어요.",
      "AI가 만든 코드를 직접 실행하고 테스트 케이스로 결과를 확인했어요.",
    ],
  },
  {
    id: "myEdits",
    label: "내가 고친 부분",
    who: "학생",
    mode: "student",
    defaultOn: true,
    basis: "명지대 (본문·부록)",
    placeholder: "AI 결과에서 직접 고치거나 덧붙인 부분을 적어 주세요.",
    examples: [
      "AI가 제안한 목차 중 3절을 빼고 사례 분석을 새로 썼어요.",
      "통계 수치가 틀려서 원자료를 찾아 고쳤어요.",
    ],
  },
  {
    id: "confirmation",
    label: "확인 문구 한 줄",
    who: "고정 문장, 학생이 직접 켬",
    mode: "fixed",
    defaultOn: false,
    basis: "두 지침 모두 칸 없음",
  },
  {
    id: "aiLevel",
    label: "수업의 AI 허용 수준",
    who: "학생 (강의계획서 기준)",
    mode: "student",
    defaultOn: false,
    optional: true,
    basis: "서울대 Level 0~3",
    placeholder: "예: Level 2 (강의계획서 기준)",
  },
  {
    id: "verifyProcess",
    label: "검증 과정 요약 (초기 답변 → 수정 → 결론)",
    who: "AI 초안, 학생 확인",
    mode: "ai",
    defaultOn: false,
    optional: true,
    basis: "명지대",
  },
  {
    id: "authorship",
    label: "직접 쓴 부분과 AI 쓴 부분 구분",
    who: "AI가 제안, 학생 확인",
    mode: "ai",
    defaultOn: false,
    optional: true,
    basis: "서울대 Level 3",
  },
];

export const ITEM_BY_ID = Object.fromEntries(CHECKLIST.map((i) => [i.id, i])) as Record<
  ItemId,
  ChecklistItem
>;

export const DEFAULT_SELECTION: ItemId[] = CHECKLIST.filter((i) => i.defaultOn).map((i) => i.id);

/** AI에게 요청하는 항목 (날짜는 학생 칸이지만 대화에 보이면 AI가 제안) */
export const AI_ITEM_IDS = ["tool", "stages", "questions", "applied", "verifyProcess", "authorship"] as const;
export type AiItemId = (typeof AI_ITEM_IDS)[number];

export const STAGE_OPTIONS = ["아이디어", "자료조사", "초안", "교정", "코드"] as const;
export type Stage = (typeof STAGE_OPTIONS)[number];

export const CONFIRMATION_SENTENCE =
  "위 내용은 사실과 같으며, AI가 만든 결과는 제가 직접 검토하고 책임지고 제출합니다.";

