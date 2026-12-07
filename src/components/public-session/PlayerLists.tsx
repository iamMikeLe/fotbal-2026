import type { Player } from "../../types";

export type PlayerRef = { documentId: string; name: string };

type Props = {
  activePlayers: Player[];
  canceledPlayers: Player[];
  canReregister: boolean;
  onMarkPaid: (player: PlayerRef) => void;
  onCancel: (player: PlayerRef) => void;
  onReregister: (player: PlayerRef) => void;
};

export default function PlayerLists({
  activePlayers, canceledPlayers, canReregister, onMarkPaid, onCancel, onReregister,
}: Props) {
  return (
    <>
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
                          onClick={() => onMarkPaid({ documentId: p.documentId, name: p.name })}
                        >
                          Mark paid
                        </button>
                      )}
                      <button
                        className="btn btn-xs btn-outline btn-error"
                        onClick={() => onCancel({ documentId: p.documentId, name: p.name })}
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
                      {canReregister && (
                        <button
                          className="btn btn-xs btn-outline btn-success"
                          onClick={() => onReregister({ documentId: p.documentId, name: p.name })}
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
    </>
  );
}
