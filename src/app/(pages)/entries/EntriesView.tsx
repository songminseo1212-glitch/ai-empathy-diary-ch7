// 2026-11-30 22:12 KST
// 지난 기록 목록. 최신순, 커서 기반 "더 보기", 삭제(확인 후)를 담당한다.
// 가짜 데이터는 ../_lib/mock-diary 에서 가져온다(3단계에서 실제 API 호출로 교체).
//
// 개발 중에만 쓰는 장치: ?mock=empty, ?mock=error 쿼리 파라미터로 빈 기록과
// 오류 상태를 바로 확인할 수 있다. 3단계에서 mock-diary.ts와 함께 지운다.

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { DiaryEntry } from "@/types/diary";
import { EMOTION_LABELS } from "@/types/emotion";
import { CrisisContacts } from "@/components/CrisisContacts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { dangerButtonClass, primaryButtonClass } from "@/components/button-styles";
import { deleteDiaryEntry, listDiaryEntries } from "../_lib/mock-diary";
import { formatKstDateTime } from "../_lib/format";

type LoadState = "loading" | "loaded" | "error";

export function EntriesView() {
  const searchParams = useSearchParams();
  const mockMode = searchParams.get("mock") === "empty" || searchParams.get("mock") === "error"
    ? (searchParams.get("mock") as "empty" | "error")
    : null;

  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    try {
      const page = await listDiaryEntries({ mockMode });
      setEntries(page.items);
      setNextCursor(page.nextCursor);
      setLoadState("loaded");
    } catch {
      setLoadState("error");
    }
  }, [mockMode]);

  useEffect(() => {
    // 마운트 시 가짜 저장소(mock-diary)에서 첫 페이지를 불러온다. 3단계에서
    // 실제 API 호출로 바뀌면 이 효과도 통째로 데이터 라이브러리 쪽으로
    // 옮겨가므로, 지금은 의도적으로 이 패턴을 쓴다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEntries();
  }, [fetchEntries]);

  function handleRetry() {
    setLoadState("loading");
    fetchEntries();
  }

  async function handleLoadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await listDiaryEntries({ cursor: nextCursor });
      setEntries((previous) => [...previous, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch {
      setLoadMoreError("더 불러오지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsLoadingMore(false);
    }
  }

  function requestDelete(id: string) {
    setDeleteError(null);
    setPendingDeleteId(id);
  }

  function cancelDelete() {
    setPendingDeleteId(null);
    setDeleteError(null);
  }

  async function confirmDelete() {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteDiaryEntry(pendingDeleteId);
      setEntries((previous) => previous.filter((entry) => entry.id !== pendingDeleteId));
      setPendingDeleteId(null);
    } catch {
      setDeleteError("삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <p role="status" aria-live="polite" className="text-base text-ink-soft">
        지난 기록을 불러오는 중입니다.
      </p>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-base font-medium text-crisis-text">
          지난 기록을 불러오지 못했어요. 다시 시도해 주세요.
        </p>
        <div>
          <button type="button" onClick={handleRetry} className={primaryButtonClass}>
            다시 시도하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="entries-heading" className="flex flex-col gap-6">
      <h1 id="entries-heading" className="font-serif text-2xl font-bold text-ink">
        지난 기록
      </h1>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-card bg-paper-soft p-6 text-center">
          <p className="text-base text-ink-soft">아직 쓴 일기가 없어요.</p>
          <Link href="/write" className={primaryButtonClass}>
            첫 일기 쓰러 가기
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-card bg-paper-soft p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm text-ink-soft">{formatKstDateTime(entry.createdAt)}</p>
                {entry.isCrisis && (
                  <span className="rounded-control bg-crisis-bg px-2 py-1 text-xs font-medium text-crisis-text">
                    위기 안내 포함
                  </span>
                )}
              </div>
              <p className="mt-2 text-base text-ink">{entry.content}</p>
              <p className="mt-3 text-sm font-medium text-ink-soft">
                {entry.analysisStatus === "ok" && entry.emotion
                  ? EMOTION_LABELS[entry.emotion]
                  : "감정 분석 실패"}
              </p>
              <p className="mt-1 text-base text-ink">{entry.empathyMessage}</p>

              {entry.isCrisis && entry.crisisContacts && (
                <CrisisContacts contacts={entry.crisisContacts} className="mt-3" />
              )}

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => requestDelete(entry.id)}
                  className={dangerButtonClass}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {entries.length > 0 && nextCursor && (
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className={primaryButtonClass}
          >
            {isLoadingMore ? "더 불러오는 중" : "더 보기"}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {isLoadingMore ? "지난 기록을 더 불러오는 중입니다." : ""}
          </span>
          {loadMoreError && (
            <p role="alert" className="text-sm font-medium text-crisis-text">
              {loadMoreError}
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="이 일기를 삭제할까요?"
        description="삭제하면 되돌릴 수 없어요."
        confirmLabel="삭제"
        pending={isDeleting}
        pendingLabel="삭제하는 중입니다"
        errorMessage={deleteError}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </section>
  );
}
