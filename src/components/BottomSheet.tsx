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

  useEffect(() => {
    const opener = document.activeElement;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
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
