import { useEffect, useId, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// A modal opened with showModal(): the browser traps focus, closes it on Escape and
// returns focus to the button that opened it.
export default function ConfirmDialog({
  open, title, message, confirmLabel, cancelLabel, isPending = false, onConfirm, onCancel,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog ref={dialog} onClose={onCancel} aria-labelledby={titleId} className="modal">
      <div className="modal-box">
        <h3 id={titleId} className="text-lg font-bold">{title}</h3>
        <p className="py-3">{message}</p>
        <div className="modal-action">
          <button type="button" className="btn" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="btn btn-error" disabled={isPending} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
