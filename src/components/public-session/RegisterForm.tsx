import { useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../../lib/api";
import { isValidPhone } from "../../lib/phone";
import { useI18n } from "../../lib/useI18n";
import { sessionMessages, type SessionKey } from "../../i18n/session";
import BottomSheet from "../BottomSheet";

type Props = {
  isFull: boolean;
  isDuplicate: (name: string) => boolean;
  isPending: boolean;
  // Pre-fills the form, e.g. with the player saved on this device.
  initialPlayer?: { name: string; phone: string };
  onRegister: (input: { name: string; phone: string }) => Promise<{ place: number }>;
  // Left out when the session has no date to put in a calendar.
  onAddToCalendar?: () => void;
  onClose: () => void;
};

// Registration in a bottom sheet: the form first, then a confirmation with the place number.
export default function RegisterForm({
  isFull, isDuplicate, isPending, initialPlayer, onRegister, onAddToCalendar, onClose,
}: Props) {
  const { t } = useI18n();
  const text = (key: SessionKey) =>
    t(sessionMessages, key);
  const [name, setName] = useState(initialPlayer?.name ?? "");
  const [phone, setPhone] = useState(initialPlayer?.phone ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [place, setPlace] = useState<number | null>(null);
  const doneButton = useRef<HTMLButtonElement>(null);

  // Move focus to "Done" once, when the form is replaced by the confirmation.
  useEffect(() => {
    if (place !== null) doneButton.current?.focus();
  }, [place]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setPhoneError(null);
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) return setNameError(text("nameRequired"));
    if (!trimmedPhone) return setPhoneError(text("phoneRequired"));
    if (!isValidPhone(trimmedPhone)) return setPhoneError(text("phoneInvalid"));
    if (isDuplicate(trimmedName)) return setNameError(text("nameTaken"));
    if (isFull) return setFormError(text("sessionFull"));
    try {
      const registered = await onRegister({ name, phone });
      setPlace(registered.place);
    } catch (err) {
      setFormError(apiErrorMessage(err) || text("registerFailed"));
    }
  };

  const confirmation = (
    <>
      <p role="status" className="font-display text-2xl font-semibold mt-3">
        {text("youreIn").replace("{number}", String(place))}
      </p>
      <div className="modal-action flex-wrap">
        {onAddToCalendar && (
          <button type="button" className="btn btn-outline" onClick={onAddToCalendar}>
            📅 {text("addToCalendar")}
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={onClose} ref={doneButton}>
          {text("done")}
        </button>
      </div>
    </>
  );

  // One sheet for both views, so focus returns to the button that opened it.
  return (
    <BottomSheet title={text("register")} onClose={onClose}>
      {place !== null ? confirmation : (
      <>
        <p className="text-sm mt-1">
          {text("privacyShort")}{" "}
          <button type="button" className="link" aria-expanded={showWhy} aria-controls={showWhy ? "why-we-ask" : undefined}
            onClick={() => setShowWhy(!showWhy)}>
            {text("whyWeAsk")}
          </button>
        </p>
        {showWhy && <p id="why-we-ask" className="text-sm mt-2">{text("privacyLong")}</p>}
        <form onSubmit={onSubmit} noValidate className="space-y-3 mt-3">
          <div>
            <label htmlFor="register-name" className="label text-sm">{text("nameLabel")}</label>
            <input id="register-name" className="input input-bordered w-full"
              value={name} onChange={(e) => setName(e.target.value)}
              autoComplete="name" required data-autofocus
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "register-name-error" : undefined} />
            {nameError && <p id="register-name-error" className="mt-1 text-sm text-error">{nameError}</p>}
          </div>
          <div>
            <label htmlFor="register-phone" className="label text-sm">{text("phoneLabel")}</label>
            <input id="register-phone" className="input input-bordered w-full" type="tel"
              value={phone} onChange={(e) => setPhone(e.target.value)}
              inputMode="numeric" maxLength={9} autoComplete="tel-national"
              required aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "register-phone-error" : "register-phone-hint"} />
            {!phoneError && <p id="register-phone-hint" className="mt-1 text-sm">{text("phoneHint")}</p>}
            {phoneError && <p id="register-phone-error" className="mt-1 text-sm text-error">{phoneError}</p>}
          </div>
          {formError && <div role="alert" className="alert alert-error py-2 text-sm">{formError}</div>}
          <div className="modal-action mt-1">
            <button type="submit" disabled={isPending} className="btn btn-primary w-full">
              {isPending && <span className="loading loading-spinner loading-sm" />}
              {isPending ? text("registering") : text("register")}
            </button>
          </div>
        </form>
      </>
      )}
    </BottomSheet>
  );
}
