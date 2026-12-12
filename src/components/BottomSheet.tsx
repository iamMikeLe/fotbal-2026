import { useEffect, useRef } from "react";
import { useI18n } from "../lib/useI18n";
import { sessionMessages } from "../i18n/session";

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

// A modal dialog that slides up from the bottom on phones. Mount it to open it, unmount to close.
// Escape and the backdrop call onClose; focus moves into the sheet and returns to the
// element that had it before.
export default function BottomSheet({ title, onClose, children }: Props) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // The element that had focus before the sheet opened. Kept in a ref because dev
  // StrictMode runs the effect twice, and the second run starts with focus inside the sheet.
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.contains(document.activeElement)) opener.current = document.activeElement;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    // No close() on cleanup: removing the dialog takes it out of the top layer, and a close
    // event would tell the parent to close a sheet that is already gone.
    return () => {
      if (opener.current instanceof HTMLElement && opener.current.isConnected) {
        opener.current.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="bottom-sheet-title"
      onClose={onClose}
    >
      <div className="modal-box">
        <h3 id="bottom-sheet-title" className="font-bold text-lg">
          {title}
        </h3>
        {children}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button tabIndex={-1} aria-label={t(sessionMessages, "close")} />
      </form>
    </dialog>
  );
}
