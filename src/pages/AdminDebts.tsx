import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiErrorMessage } from "../lib/api";
import { setPlayerPaid } from "../lib/players";
import { formatPrice, formatSessionWhen, isPastGame, listSessions } from "../lib/sessions";
import { collectDebtors, debtTotal, matchesDebtorQuery, totalOwed, type Debt, type Debtor } from "../lib/debts";
import { reminderText, smsLink, whatsappLink } from "../lib/reminder";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { titles } from "../i18n/titles";
import { useI18n } from "../lib/useI18n";
import { debts, type DebtsKey } from "../i18n/debts";

type CountedMessage = "pastSessions" | "players" | "entries";

export default function AdminDebts() {
  const qc = useQueryClient();
  const { t, language } = useI18n();
  useDocumentTitle(t(titles, "unpaid"));
  // Picks the singular, few (Czech 2-4) or other wording for a count.
  const counted = (message: CountedMessage, count: number) => {
    const category = new Intl.PluralRules(language).select(count);
    const suffix = category === "one" ? "One" : category === "few" ? "Few" : "Other";
    const key: DebtsKey = `${message}${suffix}`;
    return t(debts, key).replace("{count}", String(count));
  };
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
    onError: (e: unknown) => setPaidError(apiErrorMessage(e) || t(debts, "markPaidFailed")),
  });

  const totalDebts = debtors.reduce((sum, d) => sum + d.debts.length, 0);
  const owedAmount = totalOwed(debtors);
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
              <h1 className="card-title text-xl leading-tight">{t(debts, "title")}</h1>
              <p className="font-display text-base opacity-80 mt-1">
                {counted("pastSessions", pastCount)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="badge badge-error badge-lg font-display text-lg font-semibold">
              {counted("players", debtors.length)}
            </span>
            <span className="badge badge-ghost badge-lg font-display text-lg">
              {counted("entries", totalDebts)}
            </span>
          </div>

          {owedAmount > 0 && (
            <p className="font-display text-lg font-semibold">
              {t(debts, "totalOutstanding").replace("{amount}", formatPrice(owedAmount, language))}
            </p>
          )}

          {debtors.length > 0 && (
            <input
              className="input input-bordered min-h-11 w-full"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(debts, "searchPlaceholder")}
              aria-label={t(debts, "searchLabel")}
            />
          )}
        </div>
      </section>

      {paidError && <div role="alert" className="alert alert-error py-2 text-sm">{paidError}</div>}

      {debtors.length === 0 ? (
        <section className="card bg-base-100 shadow">
          <div className="card-body p-8 items-center text-center gap-1">
            <span className="text-3xl">🎉</span>
            <p className="font-semibold">{t(debts, "allPaid")}</p>
            <p className="text-sm opacity-80">{t(debts, "noOutstanding")}</p>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <p className="opacity-80 text-sm px-1">{t(debts, "noMatch").replace("{query}", query)}</p>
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
  const { t, language } = useI18n();
  const whenOf = (session: Debt["session"]) =>
    formatSessionWhen(session.date, session.endDate, t(debts, "noDate"), language);
  const total = debtTotal(d);
  const message = reminderText(
    t(debts, "reminderIntro").replace("{name}", d.name),
    t(debts, "reminderOutro"),
    d.debts.map(({ session }) => `${session.title}, ${whenOf(session)}`),
  );

  return (
    <li className="card bg-base-100 shadow-sm">
      <div className="card-body p-4 gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-semibold truncate">{d.name}</div>
            {d.phone ? (
              <a
                href={`tel:${d.phone}`}
                className="inline-flex min-h-11 items-center text-sm opacity-80 link link-hover"
              >
                📞 {d.phone}
              </a>
            ) : (
              <div className="text-sm opacity-80">{t(debts, "noPhone")}</div>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
          {total > 0 && (
            <span className="font-display text-base font-semibold">
              {t(debts, "owes").replace("{amount}", formatPrice(total, language))}
            </span>
          )}
          <span
            className={`badge shrink-0 font-display text-lg font-semibold ${
              d.debts.length > 1 ? "badge-error" : "badge-ghost"
            }`}
          >
            {d.debts.length}×
          </span>
          </div>
        </div>

        <ul className="space-y-1.5">
          {d.debts.map(({ session, player }) => (
            <li
              key={player.documentId}
              className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-2"
            >
              <Link
                to={`/admin/s/${session.documentId}`}
                className="min-w-0 flex-1 link link-hover py-1"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-sm font-medium truncate">{session.title}</div>
                  {session.price != null && (
                    <span className="font-display text-base shrink-0">{formatPrice(session.price, language)}</span>
                  )}
                </div>
                <div className="font-display text-base opacity-80 truncate">{whenOf(session)}</div>
              </Link>
              <button
                className="btn btn-sm btn-outline btn-primary min-h-11 shrink-0"
                disabled={pendingId === player.documentId}
                onClick={() => onMarkPaid(player.documentId)}
              >
                {pendingId === player.documentId && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                {t(debts, "markPaid")}
              </button>
            </li>
          ))}
        </ul>

        {d.phone && (
          <details>
            <summary className="btn btn-outline min-h-11 list-none [&::-webkit-details-marker]:hidden">{t(debts, "remind")}</summary>
            <div className="mt-2 flex gap-2">
              <a className="btn btn-outline btn-primary min-h-11 flex-1" href={smsLink(d.phone, message)}>
                {t(debts, "remindBySms")}
              </a>
              <a
                className="btn btn-outline btn-primary min-h-11 flex-1"
                href={whatsappLink(d.phone, message)}
                target="_blank"
                rel="noreferrer"
              >
                {t(debts, "remindByWhatsapp")}
              </a>
            </div>
          </details>
        )}
      </div>
    </li>
  );
}
