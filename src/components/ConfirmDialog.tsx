// 2026-11-30 22:12 KST
// 삭제처럼 되돌리기 어려운 동작을 확인받는 공용 확인 창. 네이티브 <dialog>를
// 써서 포커스 가두기, Esc로 닫기, 닫힐 때 원래 포커스로 돌아가기를 브라우저가
// 그대로 처리하게 한다.

"use client";

import { useEffect, useRef } from "react";
import { dangerButtonClass, secondaryButtonClass } from "./button-styles";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "취소",
  pending = false,
  pendingLabel = "처리 중입니다",
  errorMessage,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  pending?: boolean;
  pendingLabel?: string;
  errorMessage?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onCancel}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card border border-border bg-paper p-6 text-ink [&::backdrop]:bg-ink/40"
    >
      <h2 id="confirm-dialog-title" className="font-serif text-lg font-bold text-ink">
        {title}
      </h2>
      <p id="confirm-dialog-description" className="mt-2 text-base text-ink-soft">
        {description}
      </p>
      {errorMessage && (
        <p role="alert" className="mt-3 text-sm font-medium text-crisis-text">
          {errorMessage}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        {pending ? (
          <p role="status" aria-live="polite" className="text-sm text-ink-soft">
            {pendingLabel}
          </p>
        ) : (
          <>
            <button type="button" onClick={onCancel} className={secondaryButtonClass}>
              {cancelLabel}
            </button>
            <button type="button" onClick={onConfirm} className={dangerButtonClass}>
              {confirmLabel}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
