import { useState } from "react";
import { apiErrorMessage } from "../../lib/api";
import { isValidPhone } from "../../lib/phone";

type Props = {
  isFull: boolean;
  isDuplicate: (name: string) => boolean;
  isPending: boolean;
  onRegister: (input: { name: string; phone: string }) => Promise<unknown>;
};

export default function RegisterForm({ isFull, isDuplicate, isPending, onRegister }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) return setFormError("Name is required");
    if (!trimmedPhone) return setFormError("Phone number is required");
    if (!isValidPhone(trimmedPhone))
      return setFormError("Phone must be exactly 9 digits (e.g. 771594729)");
    if (isDuplicate(trimmedName)) return setFormError("This name is already registered");
    if (isFull) return setFormError("Session is full");
    try {
      await onRegister({ name, phone });
      setName("");
      setPhone("");
    } catch (err) {
      setFormError(apiErrorMessage(err) || "Registration failed");
    }
  };

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body">
        <h2 className="card-title">Register</h2>
        <p className="text-sm opacity-70">
          Your name appears in the public roster below. Your phone number is
          kept private and visible only to the organizer — it is used so we
          can contact you about changes or cancellations, and as a personal
          confirmation when you mark your payment.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="form-control w-full">
            <input className="input input-bordered w-full mb-2"
              value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Your name" required />
          </label>
          <label className="form-control w-full">
            <input className="input input-bordered w-full  mb-4" type="tel"
              value={phone} onChange={(e) => setPhone(e.target.value)}
              required
              inputMode="numeric"
              pattern="[0-9]{9}"
              maxLength={9}
              placeholder="9-digit phone (e.g. 771594729)"
            />
          </label>
          {formError && <div className="alert alert-error py-2 text-sm">{formError}</div>}
          <button type="submit" disabled={isPending} className="btn btn-primary w-full">
            {isPending && <span className="loading loading-spinner loading-sm" />}
            {isPending ? "Registering…" : "Register"}
          </button>
        </form>
      </div>
    </section>
  );
}
