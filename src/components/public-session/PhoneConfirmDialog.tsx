import { useState } from "react";
import { apiErrorMessage } from "../../lib/api";
import { isValidPhone } from "../../lib/phone";
import { useI18n } from "../../lib/useI18n";
import { sessionMessages } from "../../i18n/session";
import BottomSheet from "../BottomSheet";

type Props = {
  title: string;
  description: React.ReactNode;
  backLabel: string;
  confirmLabel: string;
  pendingLabel: string;
  confirmClassName: string;
  failureMessage: string;
  isPending: boolean;
  // Pre-fills the phone field, e.g. with the number saved on this device.
  initialPhone?: string;
  onConfirm: (phone: string) => Promise<unknown>;
  onClose: () => void;
};

export default function PhoneConfirmDialog({
  title, description, backLabel, confirmLabel, pendingLabel, confirmClassName,
  failureMessage, isPending, initialPhone = "", onConfirm, onClose,
}: Props) {
  const { t } = useI18n();
  const [phone, setPhone] = useState(initialPhone);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(null);
    const trimmed = phone.trim();
    if (!trimmed) return setFieldError(t(sessionMessages, "phoneRequired"));
    if (!isValidPhone(trimmed)) return setFieldError(t(sessionMessages, "phoneInvalid"));
    try {
      await onConfirm(trimmed);
    } catch (err) {
      setError(apiErrorMessage(err) || failureMessage);
    }
  };

  return (
    <BottomSheet title={title} onClose={onClose}>
      <p className="text-sm mt-1">{description}</p>
      <form onSubmit={onSubmit} noValidate className="space-y-3 mt-3">
        <div>
          <label htmlFor="confirm-phone" className="label text-sm">
            {t(sessionMessages, "phoneLabel")}
          </label>
          <input id="confirm-phone" className="input input-bordered w-full" type="tel"
            value={phone} onChange={(e) => setPhone(e.target.value)}
            inputMode="numeric" maxLength={9} autoComplete="tel-national"
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? "confirm-phone-error" : undefined}
            required data-autofocus />
          {fieldError && (
            <p id="confirm-phone-error" className="mt-1 text-sm text-error">{fieldError}</p>
          )}
        </div>
        {error && <div role="alert" className="alert alert-error py-2 text-sm">{error}</div>}
        <div className="modal-action mt-1">
          <button type="button" className="btn btn-ghost min-h-11" onClick={onClose}>
            {backLabel}
          </button>
          <button type="submit" disabled={isPending} className={`btn min-h-11 ${confirmClassName}`}>
            {isPending && <span className="loading loading-spinner loading-sm" />}
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
