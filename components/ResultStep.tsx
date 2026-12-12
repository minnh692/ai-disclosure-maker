"use client";

import { useMemo, useState } from "react";
import type { ItemId } from "@/lib/checklist";
import {
  buildHtml,
  buildPlainText,
  buildRows,
  type DocOptions,
  type Draft,
  type Meta,
} from "@/lib/render";

interface Props {
  meta: Meta;
  selected: ItemId[];
  draft: Draft;
  conversations: string[];
  options: DocOptions;
  presetSaved: boolean;
  onOptions: (o: DocOptions) => void;
  onBack: () => void;
  onRestart: () => void;
}

export function ResultStep(props: Props) {
  const { meta, selected, draft, conversations, options, presetSaved } = props;
  const [toast, setToast] = useState("");

  const rows = useMemo(() => buildRows(selected, draft), [selected, draft]);
  const html = useMemo(
    () => buildHtml(meta, rows, draft, options, conversations),
    [meta, rows, draft, options, conversations],
  );
  const text = useMemo(
    () => buildPlainText(meta, rows, draft, options, conversations),
    [meta, rows, draft, options, conversations],
  );

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2500);
  };

  const copyRich = async () => {
    try {
      const doc = `<meta charset="utf-8">${html}`;
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([doc], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      flash("서식 있는 표로 복사했어요. 한글·워드에 붙여 넣으세요.");
    } catch {
      flash("이 브라우저는 서식 복사를 지원하지 않아요. 텍스트 복사를 써 주세요.");
    }
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      flash("텍스트로 복사했어요.");
    } catch {
      flash("복사하지 못했어요. 미리보기를 직접 선택해 복사해 주세요.");
    }
  };

  return (
    <section className="step">
      <h2>결과</h2>
      {presetSaved && meta.course && (
        <p className="hint ok-text">“{meta.course}” 과목 조합 저장됨 · 다음에 같은 과목명을 쓰면 자동으로 불러와요.</p>
      )}

      <div className="result-controls">
        <div className="segmented" role="radiogroup" aria-label="출력 형태">
          <button
            type="button"
            role="radio"
            aria-checked={options.format === "table"}
            className={options.format === "table" ? "on" : ""}
            onClick={() => props.onOptions({ ...options, format: "table" })}
          >
            표
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={options.format === "prose"}
            className={options.format === "prose" ? "on" : ""}
            onClick={() => props.onOptions({ ...options, format: "prose" })}
          >
            문장
          </button>
        </div>
        <label className="check-row compact">
          <input
            type="checkbox"
            checked={options.credit}
            onChange={(e) => props.onOptions({ ...options, credit: e.target.checked })}
          />
          <span>맨 아래 서비스 이름 표시</span>
        </label>
      </div>

      <div id="print-area" className="preview" dangerouslySetInnerHTML={{ __html: html }} />

      <div className="actions wrap">
        <button type="button" className="primary-btn" onClick={copyRich}>
          서식 있는 표로 복사
        </button>
        <button type="button" className="ghost-btn" onClick={copyText}>
          텍스트로 복사
        </button>
        <button type="button" className="ghost-btn" onClick={() => window.print()}>
          PDF로 저장
        </button>
      </div>
      <p className="hint">PDF로 저장: 인쇄 창에서 대상을 “PDF로 저장”으로 고르세요.</p>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <div className="actions">
        <button type="button" className="ghost-btn" onClick={props.onBack}>
          이전: 고치기
        </button>
        <button type="button" className="link-btn" onClick={props.onRestart}>
          처음부터 다시
        </button>
      </div>
    </section>
  );
}
