"use client";

import { useState } from "react";
import { PasteStep } from "@/components/PasteStep";
import { ResultStep } from "@/components/ResultStep";
import { ReviewStep } from "@/components/ReviewStep";
import { SelectStep } from "@/components/SelectStep";
import { AI_ITEM_IDS, DEFAULT_SELECTION, type AiItemId, type ItemId } from "@/lib/checklist";
import { loadPreset, savePreset } from "@/lib/presets";
import { redact } from "@/lib/redact";
import { checkEvidence, type DocOptions, type Draft } from "@/lib/render";
import type { GenerateError, GenerateResponse } from "@/lib/schema";

const STEPS = ["붙여넣기", "항목 고르기", "확인·수정", "결과"];

const EMPTY_DRAFT: Draft = { values: {}, stages: [], suggestedStages: [], evidence: {}, attachLog: true };

export default function Home() {
  const [step, setStep] = useState(0);
  const [conversations, setConversations] = useState<string[]>([""]);
  const [masked, setMasked] = useState<string[]>([]);
  const [maskedCount, setMaskedCount] = useState(0);
  const [course, setCourse] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [selected, setSelected] = useState<ItemId[]>(DEFAULT_SELECTION);
  const [presetLoaded, setPresetLoaded] = useState(false);
  const [presetSaved, setPresetSaved] = useState(false);
  const [options, setOptions] = useState<DocOptions>({ format: "table", credit: true });
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [dateFromAi, setDateFromAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onCourseBlur = () => {
    const preset = loadPreset(course);
    if (preset && preset.length > 0) {
      setSelected(preset);
      setPresetLoaded(true);
    } else {
      setPresetLoaded(false);
    }
  };

  const toggle = (id: ItemId) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const generate = async () => {
    setError("");
    setLoading(true);

    const nonEmpty = conversations.map((c) => c.trim()).filter(Boolean);
    let count = 0;
    const safe = nonEmpty.map((c) => {
      const r = redact(c);
      count += r.count;
      return r.text;
    });
    setMasked(safe);
    setMaskedCount(count);

    const aiItems = selected.filter((id): id is AiItemId =>
      (AI_ITEM_IDS as readonly string[]).includes(id),
    );
    const wantDate = selected.includes("date") && !date.trim();

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversations: safe, aiItems, wantDate, course, title }),
      });
      const data = (await res.json()) as GenerateResponse | GenerateError;
      if (!res.ok || "error" in data) {
        setError("error" in data ? data.error : "오류가 났어요. 다시 시도해 주세요.");
        return;
      }

      const values: Draft["values"] = { date: date.trim() };
      const evidence: Draft["evidence"] = {};
      for (const id of ["tool", "questions", "applied", "verifyProcess", "authorship"] as const) {
        const f = data[id];
        if (!f) continue;
        values[id] = f.value;
        evidence[id] = checkEvidence(f.evidence, safe);
      }
      if (data.stages) evidence.stages = checkEvidence(data.stages.evidence, safe);

      let fromAi = false;
      if (!values.date && data.dateSuggestion?.value.trim()) {
        values.date = data.dateSuggestion.value.trim();
        evidence.date = checkEvidence(data.dateSuggestion.evidence, safe);
        fromAi = true;
      }
      setDateFromAi(fromAi);

      // 학생이 이미 적은 칸(재생성 시)은 지우지 않는다.
      setDraft((prev) => ({
        values: {
          ...values,
          log: prev.values.log ?? "",
          verification: prev.values.verification ?? "",
          myEdits: prev.values.myEdits ?? "",
          aiLevel: prev.values.aiLevel ?? "",
        },
        stages: data.stages?.selected ?? [],
        suggestedStages: data.stages?.selected ?? [],
        evidence,
        attachLog: prev.attachLog,
      }));
      setStep(2);
    } catch {
      setError("네트워크 오류가 났어요. 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  const showResult = () => {
    setPresetSaved(savePreset(course, selected));
    setStep(3);
  };

  const restart = () => {
    setStep(0);
    setConversations([""]);
    setMasked([]);
    setMaskedCount(0);
    setTitle("");
    setDate("");
    setDraft(EMPTY_DRAFT);
    setError("");
    setPresetSaved(false);
  };

  return (
    <main className="container">
      <header className="site-header no-print">
        <h1>AI 활용 증빙서 메이커</h1>
        <p className="tagline">AI 쓴 과제, 증빙서 1분 만에.</p>
        <ol className="stepper" aria-label="진행 단계">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? "current" : i < step ? "done" : ""}>
              <span className="num">{i + 1}</span>
              <span className="name">{s}</span>
            </li>
          ))}
        </ol>
      </header>

      {step === 0 && (
        <PasteStep conversations={conversations} onChange={setConversations} onNext={() => setStep(1)} />
      )}
      {step === 1 && (
        <SelectStep
          course={course}
          title={title}
          date={date}
          selected={selected}
          format={options.format}
          presetLoaded={presetLoaded}
          loading={loading}
          error={error}
          onCourse={(v) => {
            setCourse(v);
            setPresetLoaded(false);
          }}
          onCourseBlur={onCourseBlur}
          onTitle={setTitle}
          onDate={setDate}
          onToggle={toggle}
          onFormat={(f) => setOptions((o) => ({ ...o, format: f }))}
          onBack={() => setStep(0)}
          onGenerate={generate}
        />
      )}
      {step === 2 && (
        <ReviewStep
          selected={selected}
          draft={draft}
          dateFromAi={dateFromAi}
          maskedCount={maskedCount}
          onDraft={setDraft}
          onBack={() => setStep(1)}
          onNext={showResult}
        />
      )}
      {step === 3 && (
        <ResultStep
          meta={{ course: course.trim(), title: title.trim() }}
          selected={selected}
          draft={draft}
          conversations={masked}
          options={options}
          presetSaved={presetSaved}
          onOptions={setOptions}
          onBack={() => setStep(2)}
          onRestart={restart}
        />
      )}

      <footer className="site-footer no-print">
        <p>
          이 도구는 수업에서 <strong>허용된</strong> AI 사용을 정리해 밝히도록 돕습니다. AI 사용을 금지한
          수업에서는 쓰지 마세요.
        </p>
        <p>
          대화는 Anthropic의 Claude API로 보내 처리한 뒤 이 서비스에 저장하지 않아요. Anthropic은 기본적으로
          API로 받은 데이터를 모델 학습에 쓰지 않아요.
        </p>
      </footer>
    </main>
  );
}
