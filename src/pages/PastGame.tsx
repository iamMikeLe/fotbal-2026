import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { markPlayerPaid } from "../lib/players";
import { formatSessionWhen, getSession } from "../lib/sessions";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { titles } from "../i18n/titles";
import { useI18n } from "../lib/useI18n";
import { common } from "../i18n/common";
import { pastGame, type PastGameKey } from "../i18n/pastGame";
import { sessionMessages } from "../i18n/session";
import ErrorState from "../components/ErrorState";
import { isNotFound } from "../lib/api";
import PaymentInfoCard from "../components/PaymentInfoCard";
import PhoneConfirmDialog from "../components/public-session/PhoneConfirmDialog";
import PlayerSection from "../components/past-game/PlayerSection";
import BailedList from "../components/past-game/BailedList";

export default function PastGame() {
  const { id = "" } = useParams();
  const { t, language } = useI18n();
  const text = (key: PastGameKey) => t(pastGame, key);
  const qc = useQueryClient();
  const { data: s, isLoading, error, refetch } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });
  useDocumentTitle(s?.title?.trim() || (isNotFound(error) ? t(common, "gameNotFound") : t(titles, "game")));

  const [payFor, setPayFor] = useState<{ documentId: string; name: string } | null>(null);

  const pay = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => markPlayerPaid(pid, ph),
    onSuccess: () => {
      setPayFor(null);
      return qc.invalidateQueries({ queryKey: ["session", id] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span role="status" aria-label={t(common, "loading")} className="loading loading-spinner loading-lg" />
      </div>
    );
  }
  if (!s) {
    return isNotFound(error)
      ? <ErrorState message={t(common, "gameNotFound")} />
      : <ErrorState message={t(common, "loadFailed")} onRetry={() => refetch()} />;
  }

  const players = s.players ?? [];
  // Players who bailed don't owe anything; they only show up on the Wall of Shame.
  // Players still queued when the game ended never played, so they are not listed at all.
  const activePlayers = players.filter((p) => !p.canceled && !p.waitlisted);
  // Leaving the queue is not bailing: a waitlisted player never held a place.
  const canceledPlayers = players.filter((p) => p.canceled && !p.waitlisted);
  const paidPlayers = activePlayers.filter((p) => p.paid);
  const unpaidPlayers = activePlayers.filter((p) => !p.paid);

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="card-title text-xl leading-tight">{s.title}</h1>
              {s.date && (
                <p className="font-display text-lg opacity-70 mt-1">
                  📅 {formatSessionWhen(s.date, s.endDate, undefined, language)}
                </p>
              )}
              {s.location && <p className="text-sm opacity-70 mt-0.5">📍 {s.location}</p>}
            </div>
            <Link to="/" className="btn btn-ghost btn-sm min-h-11 shrink-0">← {text("back")}</Link>
          </div>
        </div>
      </section>

      {s.description && (
        <section className="card bg-base-100 shadow">
          <div className="card-body p-4 sm:p-6 gap-2">
            <h2 className="font-semibold text-base">{text("matchRecap")}</h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap opacity-80">{s.description}</p>
          </div>
        </section>
      )}

      {s.fullVideoUrl && (
        <a
          href={s.fullVideoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-neutral btn-lg w-full gap-2 shadow-lg dark:border-2 dark:border-secondary dark:outline-secondary dark:bg-transparent dark:text-secondary dark:hover:bg-secondary dark:hover:text-secondary-content"
        >
          <span aria-hidden="true">▶</span> {text("watchMatch")}
        </a>
      )}

      {/* Still shown after the game so stragglers can settle up */}
      <PaymentInfoCard session={s} hint={unpaidPlayers.length > 0 ? text("payHint") : undefined} />

      {activePlayers.length > 0 && (
        <PlayerSection
          paidPlayers={paidPlayers}
          unpaidPlayers={unpaidPlayers}
          onMarkPaid={(p) => setPayFor({ documentId: p.documentId, name: p.name })}
        />
      )}

      {canceledPlayers.length > 0 && <BailedList players={canceledPlayers} />}

      {payFor && (
        <PhoneConfirmDialog
          title={t(sessionMessages, "payTitle")}
          description={<>
            {t(sessionMessages, "payDescriptionBefore")}
            <span className="font-medium"> {payFor.name}</span>{t(sessionMessages, "payDescriptionAfter")}
          </>}
          backLabel={t(sessionMessages, "cancelAction")}
          confirmLabel={t(sessionMessages, "confirm")}
          pendingLabel={t(sessionMessages, "confirming")}
          confirmClassName="btn-primary"
          failureMessage={t(sessionMessages, "payFailed")}
          isPending={pay.isPending}
          onConfirm={(ph) => pay.mutateAsync({ pid: payFor.documentId, ph })}
          onClose={() => setPayFor(null)}
        />
      )}
    </div>
  );
}
