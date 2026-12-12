"use client";

import { CHECKLIST, type ItemId } from "@/lib/checklist";
import type { DocOptions } from "@/lib/render";

interface Props {
  course: string;
  title: string;
  date: string;
  selected: ItemId[];
  format: DocOptions["format"];
  presetLoaded: boolean;
  loading: boolean;
  error: string;
  onCourse: (v: string) => void;
  onCourseBlur: () => void;
  onTitle: (v: string) => void;
  onDate: (v: string) => void;
  onToggle: (id: ItemId) => void;
  onFormat: (f: DocOptions["format"]) => void;
  onBack: () => void;
  onGenerate: () => void;
}

function today() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

export function SelectStep(props: Props) {
  const { selected, format, presetLoaded, loading, error } = props;
  const sel = new Set(selected);
  const base = CHECKLIST.filter((i) => !i.optional);
  const extra = CHECKLIST.filter((i) => i.optional);

  const renderItem = (item: (typeof CHECKLIST)[number]) => (
    <li key={item.id}>
      <label className="check-row">
        <input type="checkbox" checked={sel.has(item.id)} onChange={() => props.onToggle(item.id)} />
        <span>
          <span className="check-label">{item.label}</span>
          <span className={`badge badge-${item.mode}`}>{item.who}</span>
          <span className="check-basis">근거: {item.basis}</span>
        </span>
      </label>
    </li>
  );

  return (
    <section className="step">
      <h2>과제 정보</h2>
      <div className="field">
        <label htmlFor="course">과목명 (선택)</label>
        <input
          id="course"
          value={props.course}
          onChange={(e) => props.onCourse(e.target.value)}
          onBlur={props.onCourseBlur}
          placeholder="예: 컴퓨터네트워크"
        />
        {presetLoaded && <p className="hint ok-text">지난번 조합 불러옴</p>}
      </div>
      <div className="field">
        <label htmlFor="title">과제명</label>
        <input
          id="title"
          value={props.title}
          onChange={(e) => props.onTitle(e.target.value)}
          placeholder="예: 중간 보고서"
        />
      </div>
      {sel.has("date") && (
        <div className="field">
          <label htmlFor="date">사용 날짜</label>
          <div className="inline">
            <input
              id="date"
              value={props.date}
              onChange={(e) => props.onDate(e.target.value)}
              placeholder="YYYY.MM.DD"
            />
            <button type="button" className="ghost-btn small" onClick={() => props.onDate(today())}>
              오늘
            </button>
          </div>
          <p className="hint">비워 두면 대화에 보이는 날짜를 AI가 제안해요.</p>
        </div>
      )}

      <h2>넣을 항목</h2>
      <p className="hint">수업 안내문에서 요구하는 항목만 체크하세요. 체크한 항목만 증빙서에 들어가요.</p>
      <ul className="checklist">{base.map(renderItem)}</ul>
      <p className="hint">지침에 근거가 있는 선택 항목이에요.</p>
      <ul className="checklist">{extra.map(renderItem)}</ul>

      <h2>출력 형태</h2>
      <div className="segmented" role="radiogroup" aria-label="출력 형태">
        <button
          type="button"
          role="radio"
          aria-checked={format === "table"}
          className={format === "table" ? "on" : ""}
          onClick={() => props.onFormat("table")}
        >
          표
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={format === "prose"}
          className={format === "prose" ? "on" : ""}
          onClick={() => props.onFormat("prose")}
        >
          문장
        </button>
      </div>

      {error && <p className="error-box">{error}</p>}

      <div className="actions">
        <button type="button" className="ghost-btn" onClick={props.onBack} disabled={loading}>
          이전
        </button>
        <button
          type="button"
          className="primary-btn"
          onClick={props.onGenerate}
          disabled={loading || selected.length === 0}
        >
          {loading ? "AI가 대화를 읽는 중…" : "초안 만들기"}
        </button>
      </div>
    </section>
  );
}
