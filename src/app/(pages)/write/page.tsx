// 2026-11-30 22:12 KST
// 일기 쓰기 화면과, 저장 후 결과(감정, 공감 메시지, 위기 안내) 화면을 한
// 라우트에서 보여준다. docs/API.md 4.1의 POST /api/diary는 분석까지 끝난
// 뒤 한 번에 응답하는 동기 방식이라 화면도 같은 흐름으로 만든다.
// 가짜 데이터는 ../_lib/mock-diary 에서 가져온다(3단계에서 실제 API 호출로 교체).

"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { EMOTION_LABELS } from "@/types/emotion";
import type { DiaryEntry } from "@/types/diary";
import { CrisisContacts } from "@/components/CrisisContacts";
import { primaryButtonClass, secondaryButtonClass } from "@/components/button-styles";
import { createDiaryEntry, reanalyzeDiaryEntry } from "../_lib/mock-diary";

const MAX_LENGTH = 200;

type ViewState =
  | { status: "form" }
  | { status: "loading" }
  | { status: "reanalyzing"; entry: DiaryEntry }
  | { status: "result"; entry: DiaryEntry }
  | { status: "error"; message: string };

export default function WriteDiaryPage() {
  const inputId = useId();
  const errorId = useId();
  const countId = useId();

  const [content, setContent] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>({ status: "form" });

  const remaining = MAX_LENGTH - content.length;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (content.trim().length === 0) {
      setValidationError(
        "내용을 입력해 주세요. 빈 칸이나 공백만으로는 저장할 수 없어요.",
      );
      return;
    }

    setValidationError(null);
    setView({ status: "loading" });

    try {
      const entry = await createDiaryEntry(content);
      setView({ status: "result", entry });
    } catch {
      setView({
        status: "error",
        message: "일기를 저장하는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
      });
    }
  }

  async function handleReanalyze(entry: DiaryEntry) {
    setView({ status: "reanalyzing", entry });
    try {
      const updated = await reanalyzeDiaryEntry(entry.id);
      setView({ status: "result", entry: updated });
    } catch {
      setView({
        status: "error",
        message: "다시 분석하는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
      });
    }
  }

  function handleWriteAnother() {
    setContent("");
    setValidationError(null);
    setView({ status: "form" });
  }

  if (view.status === "loading" || view.status === "reanalyzing") {
    return (
      <section
        aria-labelledby="loading-heading"
        className="flex flex-col items-center gap-4 rounded-card bg-paper-soft px-6 py-12 text-center"
      >
        <span
          aria-hidden="true"
          className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-accent-strong"
        />
        <h1 id="loading-heading" className="font-serif text-xl font-bold text-ink">
          {view.status === "reanalyzing" ? "다시 분석하는 중이에요" : "공감의 말을 쓰고 있어요"}
        </h1>
        <p role="status" aria-live="polite" className="text-base text-ink-soft">
          AI가 글을 읽고 답을 쓰는 중이에요. 최대 몇십 초 정도 걸릴 수 있으니
          편하게 기다려 주세요.
        </p>
      </section>
    );
  }

  if (view.status === "error") {
    return (
      <section
        aria-labelledby="error-heading"
        className="flex flex-col gap-4 rounded-card bg-paper-soft px-6 py-10"
      >
        <h1 id="error-heading" className="font-serif text-xl font-bold text-ink">
          문제가 생겼어요
        </h1>
        <p role="alert" className="text-base font-medium text-crisis-text">
          {view.message}
        </p>
        <div>
          <button
            type="button"
            onClick={() => setView({ status: "form" })}
            className={primaryButtonClass}
          >
            다시 시도하기
          </button>
        </div>
      </section>
    );
  }

  if (view.status === "result") {
    const { entry } = view;
    return (
      <section aria-labelledby="result-heading" className="flex flex-col gap-6">
        <h1 id="result-heading" className="font-serif text-2xl font-bold text-ink">
          오늘의 기록
        </h1>

        <div className="rounded-card bg-paper-soft p-5">
          <p className="text-sm font-medium text-ink-soft">내가 쓴 일기</p>
          <p className="mt-1 text-base text-ink">{entry.content}</p>
        </div>

        <div role="status" aria-live="polite" className="rounded-card bg-paper-soft p-5">
          <p className="text-sm font-medium text-ink-soft">
            {entry.analysisStatus === "ok" ? "AI가 느낀 감정" : "감정 분석에 실패했어요"}
          </p>
          {entry.analysisStatus === "ok" && entry.emotion && (
            <p className="mt-1 font-serif text-xl font-bold text-accent-strong">
              {EMOTION_LABELS[entry.emotion]}
            </p>
          )}
          <p className="mt-3 text-base leading-relaxed text-ink">{entry.empathyMessage}</p>

          {entry.isCrisis && entry.crisisContacts && (
            <CrisisContacts contacts={entry.crisisContacts} className="mt-4" />
          )}

          {entry.analysisStatus === "failed" && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => handleReanalyze(entry)}
                className={secondaryButtonClass}
              >
                다시 분석하기
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleWriteAnother} className={primaryButtonClass}>
            새 일기 쓰기
          </button>
          <Link href="/entries" className={secondaryButtonClass}>
            지난 기록 보러 가기
          </Link>
        </div>
      </section>
    );
  }

  const describedBy = [countId, validationError ? errorId : null]
    .filter((value): value is string => Boolean(value))
    .join(" ");

  return (
    <section aria-labelledby="write-heading" className="flex flex-col gap-6">
      <h1 id="write-heading" className="font-serif text-2xl font-bold text-ink">
        오늘 하루를 한 줄로 남겨 보세요
      </h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label htmlFor={inputId} className="text-base font-medium text-ink">
          오늘 있었던 일
        </label>
        <input
          id={inputId}
          name="content"
          type="text"
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            if (validationError) setValidationError(null);
          }}
          maxLength={MAX_LENGTH}
          aria-describedby={describedBy}
          aria-invalid={validationError ? true : undefined}
          placeholder="예: 오늘은 발표를 잘 마쳐서 마음이 가벼웠다"
          className="rounded-control border border-border bg-paper px-4 py-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
        />
        <p id={countId} aria-live="polite" className="text-sm text-ink-soft">
          {remaining}자 남음 (최대 {MAX_LENGTH}자)
        </p>
        {validationError && (
          <p id={errorId} role="alert" className="text-sm font-medium text-crisis-text">
            {validationError}
          </p>
        )}
        <div>
          <button type="submit" className={primaryButtonClass}>
            보내기
          </button>
        </div>
      </form>
    </section>
  );
}
