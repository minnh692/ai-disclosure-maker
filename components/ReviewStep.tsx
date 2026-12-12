"use client";

import { useState } from "react";
import {
  CHECKLIST,
  CONFIRMATION_SENTENCE,
  STAGE_OPTIONS,
  type ChecklistItem,
  type ItemId,
  type Stage,
} from "@/lib/checklist";
import type { Draft } from "@/lib/render";

interface Props {
  selected: ItemId[];
  draft: Draft;
  dateFromAi: boolean;
  maskedCount: number;
  onDraft: (d: Draft) => void;
  onBack: () => void;
  onNext: () => void;
}

/** 학생이 채워야 하는데 비어 있는 항목 */
export function emptyStudentItems(selected: ItemId[], draft: Draft): ItemId[] {
  return selected.filter((id) => {
    const item = CHECKLIST.find((i) => i.id === id)!;
    if (item.mode !== "student") return false;
    if (id === "log") return !(draft.values.log ?? "").trim() && !draft.attachLog;
    return !(draft.values[id] ?? "").trim();
  });
}

export function ReviewStep({ selected, draft, dateFromAi, maskedCount, onDraft, onBack, onNext }: Props) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const sel = new Set(selected);
  const items = CHECKLIST.filter((i) => sel.has(i.id));
  const empties = new Set(emptyStudentItems(selected, draft));

  const setValue = (id: ItemId, v: string) => onDraft({ ...draft, values: { ...draft.values, [id]: v } });
  const toggleStage = (s: Stage) => {
    const has = draft.stages.includes(s);
    const next = has ? draft.stages.filter((x) => x !== s) : [...draft.stages, s];
    onDraft({ ...draft, stages: STAGE_OPTIONS.filter((x) => next.includes(x)) });
  };

  const goNext = () => {
    if (empties.size > 0 && !confirmEmpty) {
      setConfirmEmpty(true);
      return;
    }
    onNext();
  };

  return (
    <section className="step">
      <h2>확인하고 고치기</h2>
      <p className="hint">
        <span className="swatch swatch-ai" /> AI 초안 &nbsp; <span className="swatch swatch-student" /> 학생
        칸 · AI 초안도 사실과 다르면 꼭 고쳐 주세요.
      </p>
      {maskedCount > 0 && (
        <p className="hint">이메일·전화번호 {maskedCount}개를 가리고 보냈어요.</p>
      )}

      {items.map((item) => (
        <Card
          key={item.id}
          item={item}
          draft={draft}
          empty={empties.has(item.id)}
          dateFromAi={dateFromAi}
          onValue={(v) => setValue(item.id, v)}
          onToggleStage={toggleStage}
          onAttachLog={(b) => onDraft({ ...draft, attachLog: b })}
        />
      ))}

      {confirmEmpty && empties.size > 0 && (
        <p className="error-box">
          학생 칸 {empties.size}개가 비어 있어요. 빈 칸은 증빙서에도 비어 있게 나와요. 그래도 진행하려면 한 번
          더 눌러 주세요.
        </p>
      )}

      <div className="actions">
        <button type="button" className="ghost-btn" onClick={onBack}>
          이전
        </button>
        <button type="button" className="primary-btn" onClick={goNext}>
          {confirmEmpty && empties.size > 0 ? "빈 칸 그대로 결과 보기" : "결과 보기"}
        </button>
      </div>
    </section>
  );
}

function Card({
  item,
  draft,
  empty,
  dateFromAi,
  onValue,
  onToggleStage,
  onAttachLog,
}: {
  item: ChecklistItem;
  draft: Draft;
  empty: boolean;
  dateFromAi: boolean;
  onValue: (v: string) => void;
  onToggleStage: (s: Stage) => void;
  onAttachLog: (b: boolean) => void;
}) {
  const value = draft.values[item.id] ?? "";
  const evidence = draft.evidence[item.id] ?? [];
  const tone = item.mode === "ai" ? "ai" : item.mode === "student" ? "student" : "fixed";

  let body: React.ReactNode;
  if (item.id === "stages") {
    body = (
      <div className="chips">
        {STAGE_OPTIONS.map((s) => (
          <label key={s} className={`chip ${draft.stages.includes(s) ? "on" : ""}`}>
            <input type="checkbox" checked={draft.stages.includes(s)} onChange={() => onToggleStage(s)} />
            {s}
            {draft.suggestedStages.includes(s) && <span className="chip-mark">AI 제안</span>}
          </label>
        ))}
      </div>
    );
  } else if (item.id === "confirmation") {
    body = <p className="fixed-text">{CONFIRMATION_SENTENCE}</p>;
  } else if (item.id === "log") {
    body = (
      <>
        <input
          className={`input-${tone}`}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          placeholder={item.placeholder}
          aria-label="대화 공유 링크"
        />
        <label className="check-row compact">
          <input type="checkbox" checked={draft.attachLog} onChange={(e) => onAttachLog(e.target.checked)} />
          <span>붙여 넣은 대화 원문을 부록으로 첨부</span>
        </label>
      </>
    );
  } else if (item.id === "date" || item.id === "aiLevel" || item.id === "tool") {
    body = (
      <>
        <input
          className={`input-${tone}`}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          placeholder={item.placeholder}
          aria-label={item.label}
        />
        {item.id === "date" && dateFromAi && value && (
          <p className="hint">대화에서 찾은 날짜예요. 맞는지 확인해 주세요.</p>
        )}
      </>
    );
  } else {
    body = (
      <textarea
        className={`input-${tone}`}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        placeholder={item.placeholder}
        rows={Math.min(10, Math.max(3, value.split("\n").length + 1))}
        aria-label={item.label}
      />
    );
  }

  return (
    <div className={`card card-${tone} ${empty ? "card-empty" : ""}`}>
      <div className="card-head">
        <h3>{item.label}</h3>
        <span className={`badge badge-${item.mode}`}>
          {item.mode === "ai" ? "AI 초안" : item.mode === "student" ? "학생 칸" : "고정 문장"}
        </span>
      </div>
      {empty && <p className="error-text small">비어 있어요. 직접 채워 주세요.</p>}
      {body}

      {item.examples && (
        <details className="examples">
          <summary>예시 보기</summary>
          <p className="hint">형식만 참고하세요. 내 경험과 다른 내용은 쓰지 마세요.</p>
          <ul>
            {item.examples.map((ex) => (
              <li key={ex}>{ex}</li>
            ))}
          </ul>
        </details>
      )}

      {evidence.length > 0 && (
        <details className="evidence">
          <summary>대화 근거 {evidence.length}개</summary>
          <ul>
            {evidence.map((e, i) => (
              <li key={i} className={e.found ? "" : "not-found"}>
                “{e.quote}”
                {!e.found && <span className="warn"> 원문에서 찾지 못했어요. 내용을 확인해 주세요.</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {item.mode === "ai" && item.id !== "stages" && evidence.length === 0 && value.trim() && (
        <p className="hint warn">대화에서 근거를 찾지 못한 초안이에요. 사실인지 확인해 주세요.</p>
      )}
    </div>
  );
}
