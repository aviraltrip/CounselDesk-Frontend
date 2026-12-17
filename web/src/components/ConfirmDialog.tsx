import React, { useEffect, useRef } from 'react';

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-full max-w-md rounded-[8px] border border-ink/15 bg-paper p-6 text-ink shadow-slip backdrop:bg-ink/40"
    >
      <h2 id="confirm-dialog-title" className="text-lg font-bold text-ink">
        {title}
      </h2>
      <p className="mt-2 text-sm text-ink-2">{description}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2 text-sm font-semibold text-ink hover:bg-mist-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`rounded-[6px] px-4 py-2 text-sm font-semibold text-canvas disabled:opacity-50 ${
            danger ? 'bg-bad hover:opacity-90' : 'bg-ink hover:bg-ink-2'
          }`}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
};
