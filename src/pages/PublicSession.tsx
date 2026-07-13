import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { downloadSessionIcs, formatSessionWhen, getSession, registerPlayer, markPlayerPaid, cancelPlayer, reregisterPlayer, isInAppBrowser } from "../lib/sessions";
import { mediaUrl } from "../lib/api";
import PublicGameView from "../features/game/PublicGameView";

function apiErrorMessage(err: unknown): string | null {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as { error?: { message?: string } } | undefined;
    return body?.error?.message ?? null;
  }
  return null;
}

// Phone must be exactly 9 digits, no other characters.
const PHONE_REGEX = /^[0-9]{9}$/;
function isValidPhone(v: string): boolean {
  return PHONE_REGEX.test(v.trim());
}

export default function PublicSession() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Per-player pay dialog state
  const [payFor, setPayFor] = useState<{ documentId: string; name: string } | null>(null);
  const [payPhone, setPayPhone] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  // Per-player cancel-registration dialog state
  const [cancelFor, setCancelFor] = useState<{ documentId: string; name: string } | null>(null);
  const [cancelPhone, setCancelPhone] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Per-player re-registration dialog state
  const [reregisterFor, setReregisterFor] = useState<{ documentId: string; name: string } | null>(null);
  const [reregisterPhone, setReregisterPhone] = useState("");
  const [reregisterError, setReregisterError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const copyPaymentInfo = async () => {
    if (!s?.paymentInfo) return;
    try {
      await navigator.clipboard.writeText(s.paymentInfo);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const players = s?.players ?? [];
  const activePlayers = players.filter((p) => !p.canceled);
  const canceledPlayers = players.filter((p) => p.canceled);
  const full = s ? activePlayers.length >= s.capacity : false;
  const isDuplicate = (n: string) =>
    activePlayers.some((p) => p.name.trim().toLowerCase() === n.trim().toLowerCase());

  const register = useMutation({
    mutationFn: () => registerPlayer(id, { name, phone }),
    onSuccess: () => {
      setName(""); setPhone(""); setFormError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => setFormError(apiErrorMessage(err) || "Registration failed"),
  });

  const pay = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => markPlayerPaid(pid, ph),
    onSuccess: () => {
      setPayFor(null); setPayPhone(""); setPayError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => setPayError(apiErrorMessage(err) || "Could not mark as paid"),
  });

  const cancel = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => cancelPlayer(pid, ph),
    onSuccess: () => {
      setCancelFor(null); setCancelPhone(""); setCancelError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => setCancelError(apiErrorMessage(err) || "Could not cancel registration"),
  });

  const reregister = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => reregisterPlayer(pid, ph),
    onSuccess: () => {
      setReregisterFor(null); setReregisterPhone(""); setReregisterError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => setReregisterError(apiErrorMessage(err) || "Could not re-register"),
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (error || !s) return <p>Session not found.</p>;

  const closed = !s.isOpen;
  const qrSrc = mediaUrl(s.paymentQr?.url);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) return setFormError("Name is required");
    if (!trimmedPhone) return setFormError("Phone number is required");
    if (!isValidPhone(trimmedPhone))
      return setFormError("Phone must be exactly 9 digits (e.g. 771594729)");
    if (isDuplicate(trimmedName)) return setFormError("This name is already registered");
    if (full) return setFormError("Session is full");
    register.mutate();
  };

  const onConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payFor) return;
    setPayError(null);
    const trimmed = payPhone.trim();
    if (!trimmed) return setPayError("Phone number is required");
    if (!isValidPhone(trimmed))
      return setPayError("Phone must be exactly 9 digits");
    pay.mutate({ pid: payFor.documentId, ph: trimmed });
  };

  const onConfirmCancel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelFor) return;
    setCancelError(null);
    const trimmed = cancelPhone.trim();
    if (!trimmed) return setCancelError("Phone number is required");
    if (!isValidPhone(trimmed))
      return setCancelError("Phone must be exactly 9 digits");
    cancel.mutate({ pid: cancelFor.documentId, ph: trimmed });
  };

  const onConfirmReregister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reregisterFor) return;
    setReregisterError(null);
    const trimmed = reregisterPhone.trim();
    if (!trimmed) return setReregisterError("Phone number is required");
    if (!isValidPhone(trimmed))
      return setReregisterError("Phone must be exactly 9 digits");
    reregister.mutate({ pid: reregisterFor.documentId, ph: trimmed });
  };

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">{s.title}</h1>
          <p className="text-sm opacity-60">
            {formatSessionWhen(s.date, s.endDate, "Date TBA")} · {s.location || "Location TBA"}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="font-medium">{activePlayers.length}</span>
            <span className="opacity-60">/ {s.capacity} registered</span>
            {closed && <span className="badge badge-error">closed</span>}
            {!closed && full && <span className="badge badge-error">full</span>}
          </div>
          {s.date && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => downloadSessionIcs(s, `${window.location.origin}/s/${s.documentId}`)}
                className="btn btn-sm btn-outline gap-1 self-start"
              >
                📅 Add to calendar
              </button>
              {isInAppBrowser() && (
                <p className="text-xs opacity-60 mt-1">
                  Calendar download doesn't work in the Facebook/Messenger/Instagram
                  in-app browser — tap ⋯ (or the share icon) and choose "Open in
                  browser" first.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {!closed && !full && (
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
              <button type="submit" disabled={register.isPending} className="btn btn-primary w-full">
                {register.isPending && <span className="loading loading-spinner loading-sm" />}
                {register.isPending ? "Registering…" : "Register"}
              </button>
            </form>
          </div>
        </section>
      )}

      {(qrSrc || s.paymentInfo) && (
        <section className="card bg-base-100 shadow">
          <div className="card-body gap-3 p-4 sm:p-6">
            <h2 className="card-title text-base sm:text-lg">
              Payment info (pay after the game)
            </h2>

            {qrSrc && (
              <div className="flex justify-center">
                <img src={qrSrc} alt="Payment QR"
                  className="w-40 h-40 sm:w-48 sm:h-48 object-contain rounded border border-base-300 bg-base-100" />
              </div>
            )}

            {s.paymentInfo && (
              <div className="relative">
                <pre className="text-sm whitespace-pre-wrap wrap-break-word rounded-md bg-base-200 p-3 pr-20 font-mono leading-relaxed">
{s.paymentInfo}
                </pre>
                <button type="button" onClick={copyPaymentInfo}
                  className="btn btn-xs btn-primary absolute top-2 right-2">
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}

            <p className="text-xs opacity-60">
              After paying, find your name below and tap “Mark paid”. You will
              be asked for the phone number you registered with.
            </p>
          </div>
        </section>
      )}

      <details className="collapse collapse-arrow bg-base-100 shadow" open>
        <summary className="collapse-title font-semibold text-lg">
          Players ({activePlayers.length})
        </summary>
        <div className="collapse-content">
          {activePlayers.length === 0 ? (
            <p className="opacity-60">Be the first to register.</p>
          ) : (
            <ol className="space-y-2">
              {activePlayers.map((p, i) => (
                <li key={p.documentId} className="card bg-base-200 shadow-sm">
                  <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {i + 1}. {p.name}
                      </div>
                      <div className="text-xs opacity-60">
                        {new Date(p.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <span className={`badge badge-sm ${p.paid ? "badge-success" : "badge-ghost"}`}>
                        {p.paid ? "Paid" : "Unpaid"}
                      </span>
                      {!p.paid && (
                        <button
                          className="btn btn-xs btn-outline btn-primary"
                          onClick={() => {
                            setPayFor({ documentId: p.documentId, name: p.name });
                            setPayPhone("");
                            setPayError(null);
                          }}
                        >
                          Mark paid
                        </button>
                      )}
                      <button
                        className="btn btn-xs btn-outline btn-error"
                        onClick={() => {
                          setCancelFor({ documentId: p.documentId, name: p.name });
                          setCancelPhone("");
                          setCancelError(null);
                        }}
                      >
                        Can't come
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </details>

      {canceledPlayers.length > 0 && (
        <details className="collapse collapse-arrow bg-base-100 shadow">
          <summary className="collapse-title font-semibold text-lg">
            Wall of Shame — bailed ({canceledPlayers.length})
          </summary>
          <div className="collapse-content">
            <ol className="space-y-2">
              {canceledPlayers.map((p, i) => (
                <li key={p.documentId} className="card bg-base-200 shadow-sm opacity-60">
                  <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate line-through">
                        {i + 1}. {p.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <span className="badge badge-sm badge-error badge-outline">Canceled</span>
                      {!closed && !full && (
                        <button
                          className="btn btn-xs btn-outline btn-success"
                          onClick={() => {
                            setReregisterFor({ documentId: p.documentId, name: p.name });
                            setReregisterPhone("");
                            setReregisterError(null);
                          }}
                        >
                          Re-register
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </details>
      )}

      <PublicGameView session={s} />

      {payFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Confirm payment</h3>
            <p className="text-sm opacity-70 mt-1">
              Enter the phone number you used when registering as
              <span className="font-medium"> {payFor.name}</span>. This is only
              to confirm it is really you.
            </p>
            <form onSubmit={onConfirmPay} className="space-y-3 mt-3">
              <input className="input input-bordered w-full" type="tel"
                value={payPhone} onChange={(e) => setPayPhone(e.target.value)}
                inputMode="numeric" pattern="[0-9]{9}" maxLength={9}
                placeholder="9-digit phone" autoFocus required />
              {payError && <div className="alert alert-error py-2 text-sm">{payError}</div>}
              <div className="modal-action mt-1">
                <button type="button" className="btn btn-ghost"
                  onClick={() => { setPayFor(null); setPayError(null); }}>
                  Cancel
                </button>
                <button type="submit" disabled={pay.isPending} className="btn btn-primary">
                  {pay.isPending && <span className="loading loading-spinner loading-sm" />}
                  {pay.isPending ? "Confirming…" : "Confirm"}
                </button>
              </div>
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => { setPayFor(null); setPayError(null); }}>close</button>
          </form>
        </dialog>
      )}

      {cancelFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Cancel your spot?</h3>
            <p className="text-sm opacity-70 mt-1">
              Enter the phone number you used when registering as
              <span className="font-medium"> {cancelFor.name}</span> to confirm
              you no longer want to come. You can re-register later from the
              "Wall of Shame" list below if you change your mind.
            </p>
            <form onSubmit={onConfirmCancel} className="space-y-3 mt-3">
              <input className="input input-bordered w-full" type="tel"
                value={cancelPhone} onChange={(e) => setCancelPhone(e.target.value)}
                inputMode="numeric" pattern="[0-9]{9}" maxLength={9}
                placeholder="9-digit phone" autoFocus required />
              {cancelError && <div className="alert alert-error py-2 text-sm">{cancelError}</div>}
              <div className="modal-action mt-1">
                <button type="button" className="btn btn-ghost"
                  onClick={() => { setCancelFor(null); setCancelError(null); }}>
                  Back
                </button>
                <button type="submit" disabled={cancel.isPending} className="btn btn-error">
                  {cancel.isPending && <span className="loading loading-spinner loading-sm" />}
                  {cancel.isPending ? "Canceling…" : "Confirm cancellation"}
                </button>
              </div>
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => { setCancelFor(null); setCancelError(null); }}>close</button>
          </form>
        </dialog>
      )}

      {reregisterFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Re-register?</h3>
            <p className="text-sm opacity-70 mt-1">
              Enter the phone number you originally registered with as
              <span className="font-medium"> {reregisterFor.name}</span> to
              confirm your spot again.
            </p>
            <form onSubmit={onConfirmReregister} className="space-y-3 mt-3">
              <input className="input input-bordered w-full" type="tel"
                value={reregisterPhone} onChange={(e) => setReregisterPhone(e.target.value)}
                inputMode="numeric" pattern="[0-9]{9}" maxLength={9}
                placeholder="9-digit phone" autoFocus required />
              {reregisterError && <div className="alert alert-error py-2 text-sm">{reregisterError}</div>}
              <div className="modal-action mt-1">
                <button type="button" className="btn btn-ghost"
                  onClick={() => { setReregisterFor(null); setReregisterError(null); }}>
                  Back
                </button>
                <button type="submit" disabled={reregister.isPending} className="btn btn-success">
                  {reregister.isPending && <span className="loading loading-spinner loading-sm" />}
                  {reregister.isPending ? "Confirming…" : "Confirm re-registration"}
                </button>
              </div>
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => { setReregisterFor(null); setReregisterError(null); }}>close</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
