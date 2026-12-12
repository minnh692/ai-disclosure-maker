"use client";

import { MAX_CONVERSATIONS, MAX_TOTAL_CHARS } from "@/lib/schema";

interface Props {
  conversations: string[];
  onChange: (next: string[]) => void;
  onNext: () => void;
}

export function PasteStep({ conversations, onChange, onNext }: Props) {
  const total = conversations.reduce((n, c) => n + c.length, 0);
  const tooLong = total > MAX_TOTAL_CHARS;
  const hasText = conversations.some((c) => c.trim().length > 0);

  const update = (i: number, v: string) => onChange(conversations.map((c, j) => (j === i ? v : c)));

  return (
    <section className="step">
      <p className="lead">
        과제에 쓴 AI 대화를 붙여 넣고 필요한 항목만 고르면, 제출용 AI 활용 증빙서를 만들어 드려요.
      </p>

      <div className="notice">
        <strong>대화는 저장하지 않아요.</strong> 증빙서를 만드는 동안만 AI 서버로 보내고 바로 버려요.
        <br />
        붙여 넣기 전에 <strong>이름·학번은 지워 주세요.</strong> 이메일과 전화번호는 보내기 전에 자동으로
        가려요.
      </div>

      {conversations.map((c, i) => (
        <div key={i} className="paste-box">
          <div className="paste-head">
            <label htmlFor={`conv-${i}`}>
              {conversations.length > 1 ? `대화 ${i + 1}` : "AI 대화"}
            </label>
            {conversations.length > 1 && (
              <button
                type="button"
                className="link-btn"
                onClick={() => onChange(conversations.filter((_, j) => j !== i))}
              >
                삭제
              </button>
            )}
          </div>
          <textarea
            id={`conv-${i}`}
            value={c}
            onChange={(e) => update(i, e.target.value)}
            placeholder="ChatGPT, Claude, Gemini 대화를 통째로 복사해서 붙여 넣으세요."
            rows={10}
          />
        </div>
      ))}

      {conversations.length < MAX_CONVERSATIONS && (
        <button type="button" className="ghost-btn" onClick={() => onChange([...conversations, ""])}>
          + 다른 대화 추가
        </button>
      )}

      <p className={`counter ${tooLong ? "error-text" : ""}`}>
        {total.toLocaleString()} / {MAX_TOTAL_CHARS.toLocaleString()}자
        {tooLong && " · 너무 길어요. 과제와 관련된 부분만 남겨 주세요."}
      </p>

      <div className="actions">
        <button type="button" className="primary-btn" disabled={!hasText || tooLong} onClick={onNext}>
          다음: 항목 고르기
        </button>
      </div>
    </section>
  );
}
