import { useState } from "react";
import { adminSession } from "../../i18n/adminSession";
import { useI18n } from "../../lib/useI18n";
import ConfirmDialog from "../ConfirmDialog";
import type { Player } from "../../types";

type Props = {
  players: Player[];
  capacity: number;
  isTogglingPaid: boolean;
  onTogglePaid: (playerId: string, paid: boolean) => void;
  onRemove: (playerId: string) => void;
};

type RowProps = {
  player: Player;
  // Place in the queue; set on waitlisted players only.
  position?: number;
  isTogglingPaid: boolean;
  onTogglePaid: (playerId: string, paid: boolean) => void;
  onAskRemove: (player: Player) => void;
};

function PlayerRow({ player, position, isTogglingPaid, onTogglePaid, onAskRemove }: RowProps) {
  const { t, language } = useI18n();
  return (
    <li className="card bg-base-100 shadow-sm">
      <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">
            {position !== undefined && <span className="font-display mr-2 tabular-nums">{position}</span>}
            {player.name}
            {player.canceled && (
              <span className="badge badge-neutral badge-sm ml-2">
                {t(adminSession, "cancelledBadge")}
              </span>
            )}
          </div>
          {player.phone ? (
            <a href={`tel:${player.phone}`}
              className="font-display text-base link link-primary break-all">
              {player.phone}
            </a>
          ) : (
            <span className="text-xs text-base-content/70">{t(adminSession, "noPhone")}</span>
          )}
          <div className="font-display text-sm text-base-content/70 truncate">
            {new Date(player.createdAt).toLocaleString(language === "cs" ? "cs-CZ" : "en-GB")}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {!player.canceled && position === undefined && (
            <button
              onClick={() => onTogglePaid(player.documentId, !player.paid)}
              disabled={isTogglingPaid}
              className={`btn btn-xs ${player.paid ? "btn-success" : "btn-outline btn-primary"}`}
              title={player.paid ? t(adminSession, "markUnpaid") : t(adminSession, "markPaid")}
            >
              {player.paid ? t(adminSession, "paid") : t(adminSession, "markPaid")}
            </button>
          )}
          <button onClick={() => onAskRemove(player)} className="btn btn-xs btn-outline btn-error">
            {t(adminSession, "remove")}
          </button>
        </div>
      </div>
    </li>
  );
}

export default function PlayerList({
  players,
  capacity,
  isTogglingPaid,
  onTogglePaid,
  onRemove,
}: Props) {
  const { t } = useI18n();
  const [playerToRemove, setPlayerToRemove] = useState<Player | null>(null);
  const activePlayers = players.filter((p) => !p.canceled && !p.waitlisted);
  const waitlistedPlayers = players
    .filter((p) => !p.canceled && p.waitlisted)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const cancelledPlayers = players.filter((p) => p.canceled);
  const rowProps = { isTogglingPaid, onTogglePaid, onAskRemove: setPlayerToRemove };

  return (
    <>
      <section>
        <h2 className="font-semibold mb-3 text-lg">
          {t(adminSession, "players")} (<span className="font-display">{activePlayers.length}/{capacity}</span>)
        </h2>
        {activePlayers.length === 0 ? (
          <p className="text-base-content/70">{t(adminSession, "nobodyRegistered")}</p>
        ) : (
          <ul className="space-y-2">
            {activePlayers.map((p) => (
              <PlayerRow key={p.documentId} player={p} {...rowProps} />
            ))}
          </ul>
        )}
      </section>
      {waitlistedPlayers.length > 0 && (
        <section aria-labelledby="waitlist-heading">
          <h2 id="waitlist-heading" className="font-semibold mb-3 text-lg">
            {t(adminSession, "waitlistSection")} (<span className="font-display">{waitlistedPlayers.length}</span>)
          </h2>
          <ol className="space-y-2">
            {waitlistedPlayers.map((p, i) => (
              <PlayerRow key={p.documentId} player={p} position={i + 1} {...rowProps} />
            ))}
          </ol>
        </section>
      )}
      {cancelledPlayers.length > 0 && (
        <section aria-labelledby="cancelled-players-heading">
          <h2 id="cancelled-players-heading" className="font-semibold mb-3 text-lg">
            {t(adminSession, "cancelledSection")}
          </h2>
          <ul className="space-y-2">
            {cancelledPlayers.map((p) => (
              <PlayerRow key={p.documentId} player={p} {...rowProps} />
            ))}
          </ul>
        </section>
      )}
      <ConfirmDialog
        open={playerToRemove !== null}
        title={t(adminSession, "removeTitle")}
        message={t(adminSession, "removeMessage").replace("{name}", () => playerToRemove?.name ?? "")}
        confirmLabel={t(adminSession, "remove")}
        cancelLabel={t(adminSession, "cancel")}
        onConfirm={() => {
          if (playerToRemove) onRemove(playerToRemove.documentId);
          setPlayerToRemove(null);
        }}
        onCancel={() => setPlayerToRemove(null)}
      />
    </>
  );
}
