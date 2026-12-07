import { useState } from "react";
import { apiErrorMessage } from "../../lib/api";
import { isValidPhone } from "../../lib/phone";

type Props = {
  title: string;
  description: React.ReactNode;
  backLabel: string;
  confirmLabel: string;
  pendingLabel: string;
  confirmClassName: string;
  failureMessage: string;
  isPending: boolean;
  onConfirm: (phone: string) => Promise<unknown>;
  onClose: () => void;
};

export default function PhoneConfirmDialog({
  title, description, backLabel, confirmLabel, pendingLabel, confirmClassName,
  failureMessage, isPending, onConfirm, onClose,
}: Props) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = phone.trim();
    if (!trimmed) return setError("Phone number is required");
    if (!isValidPhone(trimmed)) return setError("Phone must be exactly 9 digits");
    try {
      await onConfirm(trimmed);
    } catch (err) {
      setError(apiErrorMessage(err) || failureMessage);
    }
  };

  return (
    <dialog open className="modal modal-bottom sm:modal-middle">
      <div className="modal-box">
        <h3 className="font-bold text-lg">{title}</h3>
        <p className="text-sm opacity-70 mt-1">{description}</p>
        <form onSubmit={onSubmit} className="space-y-3 mt-3">
          <input className="input input-bordered w-full" type="tel"
            value={phone} onChange={(e) => setPhone(e.target.value)}
            inputMode="numeric" pattern="[0-9]{9}" maxLength={9}
            placeholder="9-digit phone" autoFocus required />
          {error && <div className="alert alert-error py-2 text-sm">{error}</div>}
          <div className="modal-action mt-1">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {backLabel}
            </button>
            <button type="submit" disabled={isPending} className={`btn ${confirmClassName}`}>
              {isPending && <span className="loading loading-spinner loading-sm" />}
              {isPending ? pendingLabel : confirmLabel}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}
