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
  isTogglingPaid: boolean;
  onTogglePaid: (playerId: string, paid: boolean) => void;
  onRemove: (playerId: string) => void;
};

function PlayerRow({ player, isTogglingPaid, onTogglePaid, onRemove }: RowProps) {
  return (
    <li className={`card bg-base-100 shadow-sm ${player.canceled ? "opacity-60" : ""}`}>
      <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">
            {player.name}
            {player.canceled && <span className="badge badge-ghost badge-sm ml-2">cancelled</span>}
          </div>
          {player.phone ? (
            <a href={`tel:${player.phone}`}
              className="text-sm link link-primary break-all">
              {player.phone}
            </a>
          ) : (
            <span className="text-xs opacity-60">no phone</span>
          )}
          <div className="text-xs opacity-60 truncate">
            {new Date(player.createdAt).toLocaleString()}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {!player.canceled && (
            <button
              onClick={() => onTogglePaid(player.documentId, !player.paid)}
              disabled={isTogglingPaid}
              className={`btn btn-xs ${player.paid ? "btn-success" : "btn-outline btn-primary"}`}
              title={player.paid ? "Mark as unpaid" : "Mark as paid"}
            >
              {player.paid ? "Paid" : "Mark paid"}
            </button>
          )}
          <button
            onClick={() => confirm(`Remove ${player.name}?`) && onRemove(player.documentId)}
            className="btn btn-xs btn-outline btn-error"
          >Remove</button>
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
  const activePlayers = players.filter((p) => !p.canceled);
  const cancelledPlayers = players.filter((p) => p.canceled);
  const rowProps = { isTogglingPaid, onTogglePaid, onRemove };

  return (
    <>
      <section>
        <h2 className="font-semibold mb-3 text-lg">
          Players ({activePlayers.length}/{capacity})
        </h2>
        {activePlayers.length === 0 ? (
          <p className="opacity-60">Nobody registered yet.</p>
        ) : (
          <ul className="space-y-2">
            {activePlayers.map((p) => (
              <PlayerRow key={p.documentId} player={p} {...rowProps} />
            ))}
          </ul>
        )}
      </section>
      {cancelledPlayers.length > 0 && (
        <section aria-labelledby="cancelled-players-heading">
          <h2 id="cancelled-players-heading" className="font-semibold mb-3 text-lg">
            Cancelled
          </h2>
          <ul className="space-y-2">
            {cancelledPlayers.map((p) => (
              <PlayerRow key={p.documentId} player={p} {...rowProps} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
