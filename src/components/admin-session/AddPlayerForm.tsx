import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminSession } from "../../i18n/adminSession";
import { apiErrorMessage } from "../../lib/api";
import { isValidPhone } from "../../lib/phone";
import { registerPlayer } from "../../lib/players";
import { paidCounts } from "../../lib/sessions";
import { useI18n } from "../../lib/useI18n";
import type { Session } from "../../types";

const fieldLabel = "label-text text-sm font-medium text-base-content";

// Adds a player who signed up by message. Same rules as public sign-up: only an open session
// with a free place, and never the waitlist (the admin reopens or raises the capacity first).
export default function AddPlayerForm({ session }: { session: Session }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  const taken = paidCounts(session).total;
  const blockedReason = !session.isOpen
    ? t(adminSession, "cannotAddClosed")
    : taken >= session.capacity
      ? t(adminSession, "cannotAddFull").replace("{taken}", String(taken)).replace("{capacity}", String(session.capacity))
      : null;

  const addPlayer = useMutation({
    mutationFn: () => registerPlayer(session.documentId, { name, phone }),
    onSuccess: () => {
      setAdded(name.trim());
      setName("");
      setPhone("");
      qc.invalidateQueries({ queryKey: ["session", session.documentId] });
      qc.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setPhoneError(null);
    setFormError(null);
    setAdded(null);
    if (!name.trim()) return setNameError(t(adminSession, "addNameRequired"));
    if (!isValidPhone(phone)) return setPhoneError(t(adminSession, "addPhoneInvalid"));
    try {
      await addPlayer.mutateAsync();
    } catch (err) {
      setFormError(apiErrorMessage(err) || t(adminSession, "addPlayerFailed"));
    }
  };

  return (
    <section className="card bg-base-100 shadow">
      <form onSubmit={onSubmit} noValidate className="card-body py-4 gap-3">
        <h2 className="font-semibold text-lg">{t(adminSession, "addPlayerHeading")}</h2>
        {blockedReason && <p id="add-player-blocked" className="text-sm">{blockedReason}</p>}
        <fieldset disabled={blockedReason !== null} aria-describedby={blockedReason ? "add-player-blocked" : undefined}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="form-control gap-1">
            <label htmlFor="add-player-name" className={fieldLabel}>{t(adminSession, "addPlayerName")}</label>
            <input id="add-player-name" className="input input-bordered w-full min-h-11" value={name} autoComplete="off"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "add-player-name-error" : undefined}
              onChange={(e) => setName(e.target.value)} />
            {nameError && <span id="add-player-name-error" className="text-sm text-error">{nameError}</span>}
          </div>
          <div className="form-control gap-1">
            <label htmlFor="add-player-phone" className={fieldLabel}>{t(adminSession, "addPlayerPhone")}</label>
            <input id="add-player-phone" className="input input-bordered w-full min-h-11 font-display" type="tel"
              inputMode="numeric" maxLength={9} autoComplete="off" value={phone}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "add-player-phone-error" : undefined}
              onChange={(e) => setPhone(e.target.value)} />
            {phoneError && <span id="add-player-phone-error" className="text-sm text-error">{phoneError}</span>}
          </div>
          <button type="submit" className="btn btn-primary min-h-11 sm:col-span-2 sm:w-fit sm:justify-self-end"
            disabled={addPlayer.isPending}>
            {t(adminSession, addPlayer.isPending ? "addingPlayer" : "addPlayerSubmit")}
          </button>
        </fieldset>
        {formError && <div role="alert" className="alert alert-error py-2 text-sm">{formError}</div>}
        {added && <p role="status" className="text-sm text-success">{t(adminSession, "playerAdded").replace("{name}", added)}</p>}
      </form>
    </section>
  );
}
