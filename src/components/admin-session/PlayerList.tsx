import type { Player } from "../../types";

type Props = {
  players: Player[];
  capacity: number;
  isTogglingPaid: boolean;
  onTogglePaid: (playerId: string, paid: boolean) => void;
  onRemove: (playerId: string) => void;
};

export default function PlayerList({
  players,
  capacity,
  isTogglingPaid,
  onTogglePaid,
  onRemove,
}: Props) {
  return (
    <section>
      <h2 className="font-semibold mb-3 text-lg">
        Players ({players.length}/{capacity})
      </h2>
      {players.length === 0 ? (
        <p className="opacity-60">Nobody registered yet.</p>
      ) : (
        <ul className="space-y-2">
          {players.map((p) => (
            <li key={p.documentId} className="card bg-base-100 shadow-sm">
              <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.name}</div>
                  {p.phone ? (
                    <a href={`tel:${p.phone}`}
                      className="text-sm link link-primary break-all">
                      {p.phone}
                    </a>
                  ) : (
                    <span className="text-xs opacity-60">no phone</span>
                  )}
                  <div className="text-xs opacity-60 truncate">
                    {new Date(p.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    onClick={() => onTogglePaid(p.documentId, !p.paid)}
                    disabled={isTogglingPaid}
                    className={`btn btn-xs ${p.paid ? "btn-success" : "btn-outline btn-primary"}`}
                    title={p.paid ? "Mark as unpaid" : "Mark as paid"}
                  >
                    {p.paid ? "Paid" : "Mark paid"}
                  </button>
                  <button
                    onClick={() => confirm(`Remove ${p.name}?`) && onRemove(p.documentId)}
                    className="btn btn-xs btn-outline btn-error"
                  >Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
