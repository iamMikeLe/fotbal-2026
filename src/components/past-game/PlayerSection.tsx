import { useI18n } from "../../lib/useI18n";
import { pastGame, type PastGameKey } from "../../i18n/pastGame";
import type { Player } from "../../types";

type Props = {
  paidPlayers: Player[];
  unpaidPlayers: Player[];
  onMarkPaid: (player: Player) => void;
};

// Paid and unpaid players of a finished game. Unpaid rows carry the "Mark paid" action.
export default function PlayerSection({ paidPlayers, unpaidPlayers, onMarkPaid }: Props) {
  const { t } = useI18n();
  const text = (key: PastGameKey) => t(pastGame, key);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body p-4 sm:p-6 gap-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base">
            {text("players")} ({paidPlayers.length + unpaidPlayers.length})
          </h2>
          <div className="flex items-center gap-2">
            <span className="badge badge-success font-display font-semibold">
              {paidPlayers.length} {text("paidCount")}
            </span>
            {unpaidPlayers.length > 0 && (
              <span className="badge badge-ghost font-display font-semibold">
                {unpaidPlayers.length} {text("unpaidCount")}
              </span>
            )}
          </div>
        </div>

        {unpaidPlayers.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-widest opacity-70">{text("unpaid")}</h3>
            <ul className="space-y-1.5">
              {unpaidPlayers.map((p, i) => (
                <li
                  key={p.documentId}
                  className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-1.5"
                >
                  <span className="text-sm font-medium truncate">{i + 1}. {p.name}</span>
                  <button
                    type="button"
                    className="btn btn-sm min-h-11 btn-outline btn-primary shrink-0"
                    aria-label={`${text("markPaid")}: ${p.name}`}
                    onClick={() => onMarkPaid(p)}
                  >
                    {text("markPaid")}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {paidPlayers.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-widest opacity-70">{text("paid")}</h3>
            <ul className="space-y-1.5">
              {paidPlayers.map((p, i) => (
                <li key={p.documentId} className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5">
                  <span aria-hidden="true" className="text-success font-bold text-sm shrink-0">✓</span>
                  <span className="text-sm truncate">{i + 1}. {p.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
