import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiErrorMessage } from "../lib/api";
import { setPlayerPaid } from "../lib/players";
import { formatSessionWhen, isPastGame, listSessions } from "../lib/sessions";
import { collectDebtors, matchesDebtorQuery, type Debtor } from "../lib/debts";

export default function AdminDebts() {
  const qc = useQueryClient();
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });

  const [query, setQuery] = useState("");
  const [paidError, setPaidError] = useState<string | null>(null);

  const debtors = useMemo(() => collectDebtors(sessions), [sessions]);

  const filtered = useMemo(
    () => debtors.filter((d) => matchesDebtorQuery(d, query)),
    [debtors, query],
  );

  const markPaid = useMutation({
    mutationFn: (playerDocumentId: string) => setPlayerPaid(playerDocumentId, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
    onMutate: () => setPaidError(null),
    onError: (e: unknown) => setPaidError(apiErrorMessage(e) || "Could not mark as paid"),
  });

  const totalDebts = debtors.reduce((sum, d) => sum + d.debts.length, 0);
  const pastCount = sessions.filter(isPastGame).length;

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body p-4 sm:p-6 gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="card-title text-xl leading-tight">Unpaid</h1>
              <p className="text-sm opacity-60 mt-1">
                Across {pastCount} past {pastCount === 1 ? "session" : "sessions"}
              </p>
            </div>
            <Link to="/admin" className="btn btn-ghost btn-sm shrink-0">
              ← Back
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="badge badge-error badge-lg font-semibold">
              {debtors.length} {debtors.length === 1 ? "player" : "players"}
            </span>
            <span className="badge badge-ghost badge-lg">
              {totalDebts} unpaid {totalDebts === 1 ? "entry" : "entries"}
            </span>
          </div>

          {debtors.length > 0 && (
            <input
              className="input input-bordered w-full"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or phone…"
            />
          )}
        </div>
      </section>

      {paidError && <div role="alert" className="alert alert-error py-2 text-sm">{paidError}</div>}

      {debtors.length === 0 ? (
        <section className="card bg-base-100 shadow">
          <div className="card-body p-8 items-center text-center gap-1">
            <span className="text-3xl">🎉</span>
            <p className="font-semibold">Everyone has paid</p>
            <p className="text-sm opacity-60">No outstanding payments.</p>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <p className="opacity-60 text-sm px-1">No one matches “{query}”.</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((d) => (
            <DebtorCard
              key={d.key}
              debtor={d}
              onMarkPaid={(playerDocumentId) => markPaid.mutate(playerDocumentId)}
              pendingId={markPaid.isPending ? markPaid.variables : undefined}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function DebtorCard({
  debtor: d,
  onMarkPaid,
  pendingId,
}: {
  debtor: Debtor;
  onMarkPaid: (playerDocumentId: string) => void;
  pendingId?: string;
}) {
  return (
    <li className="card bg-base-100 shadow-sm">
      <div className="card-body p-4 gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-semibold truncate">{d.name}</div>
            {d.phone ? (
              <a
                href={`tel:${d.phone}`}
                className="text-xs opacity-60 link link-hover"
              >
                📞 {d.phone}
              </a>
            ) : (
              <div className="text-xs opacity-40">no phone</div>
            )}
          </div>
          <span
            className={`badge shrink-0 font-semibold ${
              d.debts.length > 1 ? "badge-error" : "badge-ghost"
            }`}
          >
            {d.debts.length}×
          </span>
        </div>

        <ul className="space-y-1.5">
          {d.debts.map(({ session, player }) => (
            <li
              key={player.documentId}
              className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-2"
            >
              <Link
                to={`/admin/s/${session.documentId}`}
                className="min-w-0 flex-1 link link-hover"
              >
                <div className="text-sm font-medium truncate">{session.title}</div>
                <div className="text-xs opacity-60 truncate">
                  {formatSessionWhen(session.date, session.endDate)}
                </div>
              </Link>
              <button
                className="btn btn-xs btn-outline btn-primary shrink-0"
                disabled={pendingId === player.documentId}
                onClick={() => onMarkPaid(player.documentId)}
              >
                {pendingId === player.documentId && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                Mark paid
              </button>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
