import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { markPlayerPaid } from "../lib/players";
import { formatSessionWhen, getSession } from "../lib/sessions";
import PaymentInfoCard from "../components/PaymentInfoCard";
import type { Player } from "../types";

function apiErrorMessage(err: unknown): string | null {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as { error?: { message?: string } } | undefined;
    return body?.error?.message ?? null;
  }
  return null;
}

const PHONE_REGEX = /^[0-9]{9}$/;
function isValidPhone(v: string): boolean {
  return PHONE_REGEX.test(v.trim());
}

export default function PastGame() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  const [payFor, setPayFor] = useState<{ documentId: string; name: string } | null>(null);
  const [payPhone, setPayPhone] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  const pay = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => markPlayerPaid(pid, ph),
    onSuccess: () => {
      setPayFor(null);
      setPayPhone("");
      setPayError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => setPayError(apiErrorMessage(err) || "Could not mark as paid"),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }
  if (error || !s) return <p>Session not found.</p>;

  const players = s.players ?? [];
  // Players who bailed don't owe anything — they only show up on the Wall of Shame.
  const activePlayers = players.filter((p) => !p.canceled);
  const canceledPlayers = players.filter((p) => p.canceled);
  const paidPlayers = activePlayers.filter((p) => p.paid);
  const unpaidPlayers = activePlayers.filter((p) => !p.paid);

  const onConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payFor) return;
    setPayError(null);
    const trimmed = payPhone.trim();
    if (!trimmed) return setPayError("Phone number is required");
    if (!isValidPhone(trimmed)) return setPayError("Phone must be exactly 9 digits");
    pay.mutate({ pid: payFor.documentId, ph: trimmed });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="card bg-base-100 shadow">
        <div className="card-body p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="card-title text-xl leading-tight">{s.title}</h1>
              {s.date && (
                <p className="font-display text-lg opacity-60 mt-1">
                  📅 {formatSessionWhen(s.date, s.endDate)}
                </p>
              )}
              {s.location && (
                <p className="text-sm opacity-60 mt-0.5">📍 {s.location}</p>
              )}
            </div>
            <Link to="/" className="btn btn-ghost btn-sm shrink-0">← Back</Link>
          </div>
        </div>
      </section>

      {/* Match recap / description */}
      {s.description && (
        <section className="card bg-base-100 shadow">
          <div className="card-body p-4 sm:p-6 gap-2">
            <h2 className="font-semibold text-base">Match recap</h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap opacity-80">
              {s.description}
            </p>
          </div>
        </section>
      )}

      {/* YouTube / full match video */}
      {s.fullVideoUrl && (
        <a
          href={s.fullVideoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-neutral btn-lg w-full gap-2 shadow-lg dark:border-2 dark:border-secondary dark:outline-secondary dark:bg-transparent dark:text-secondary dark:hover:bg-secondary dark:hover:text-secondary-content"
        >
          <span>▶</span> Watch full match
        </a>
      )}

      {/* Payment info — still shown after the game so stragglers can settle up */}
      <PaymentInfoCard
        session={s}
        hint={
          unpaidPlayers.length > 0
            ? "Still owe for this game? Pay here, then find your name below and tap “Mark paid”."
            : undefined
        }
      />

      {/* Players — paid / unpaid */}
      {activePlayers.length > 0 && (
        <section className="card bg-base-100 shadow">
          <div className="card-body p-4 sm:p-6 gap-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-base">
                Players ({activePlayers.length})
              </h2>
              <div className="flex items-center gap-2">
                <span className="badge badge-success font-display font-semibold">{paidPlayers.length} paid</span>
                {unpaidPlayers.length > 0 && (
                  <span className="badge badge-ghost font-display font-semibold">{unpaidPlayers.length} unpaid</span>
                )}
              </div>
            </div>

            {unpaidPlayers.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">
                  Unpaid
                </h3>
                <ul className="space-y-1.5">
                  {unpaidPlayers.map((p, i) => (
                    <PlayerRow
                      key={p.documentId}
                      player={p}
                      index={i + 1}
                      onMarkPaid={() => {
                        setPayFor({ documentId: p.documentId, name: p.name });
                        setPayPhone("");
                        setPayError(null);
                      }}
                    />
                  ))}
                </ul>
              </div>
            )}

            {paidPlayers.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">
                  Paid
                </h3>
                <ul className="space-y-1.5">
                  {paidPlayers.map((p, i) => (
                    <li
                      key={p.documentId}
                      className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5"
                    >
                      <span className="text-success font-bold text-sm shrink-0">✓</span>
                      <span className="text-sm truncate">
                        {i + 1}. {p.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Wall of Shame — players who bailed. They owe nothing, so no pay action. */}
      {canceledPlayers.length > 0 && (
        <details className="collapse collapse-arrow bg-base-100 shadow">
          <summary className="collapse-title font-semibold text-base">
            Wall of Shame — bailed ({canceledPlayers.length})
          </summary>
          <div className="collapse-content">
            <ul className="space-y-1.5">
              {canceledPlayers.map((p, i) => (
                <li
                  key={p.documentId}
                  className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-2.5 opacity-60"
                >
                  <span className="text-sm font-medium truncate line-through">
                    {i + 1}. {p.name}
                  </span>
                  <span className="badge badge-sm badge-error badge-outline shrink-0">
                    Canceled
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      {/* Pay confirmation modal */}
      {payFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Confirm payment</h3>
            <p className="text-sm opacity-70 mt-1">
              Enter the phone number you registered with as{" "}
              <span className="font-medium">{payFor.name}</span>.
            </p>
            <form onSubmit={onConfirmPay} className="space-y-3 mt-3">
              <input
                className="input input-bordered w-full"
                type="tel"
                value={payPhone}
                onChange={(e) => setPayPhone(e.target.value)}
                inputMode="numeric"
                pattern="[0-9]{9}"
                maxLength={9}
                placeholder="9-digit phone"
                autoFocus
                required
              />
              {payError && (
                <div className="alert alert-error py-2 text-sm">{payError}</div>
              )}
              <div className="modal-action mt-1">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => { setPayFor(null); setPayError(null); }}
                >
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
    </div>
  );
}

function PlayerRow({
  player: p,
  index,
  onMarkPaid,
}: {
  player: Player;
  index: number;
  onMarkPaid: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-2.5">
      <span className="text-sm font-medium truncate">
        {index}. {p.name}
      </span>
      <button
        className="btn btn-xs btn-outline btn-primary shrink-0"
        onClick={onMarkPaid}
      >
        Mark paid
      </button>
    </li>
  );
}
