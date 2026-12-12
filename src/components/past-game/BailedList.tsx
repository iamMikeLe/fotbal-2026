import { useI18n } from "../../lib/useI18n";
import { pastGame } from "../../i18n/pastGame";
import type { Player } from "../../types";

// Players who bailed. They owe nothing, so there is no pay action.
export default function BailedList({ players }: { players: Player[] }) {
  const { t } = useI18n();

  return (
    <details className="collapse collapse-arrow bg-base-100 shadow">
      <summary className="collapse-title min-h-11 font-semibold text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary">
        {t(pastGame, "bailed")} ({players.length})
      </summary>
      <div className="collapse-content">
        <ul className="space-y-1.5">
          {players.map((p, i) => (
            <li
              key={p.documentId}
              className="flex items-center justify-between gap-2 rounded-lg bg-base-200 px-3 py-2.5"
            >
              <span className="text-sm font-medium truncate line-through">{i + 1}. {p.name}</span>
              <span className="badge badge-sm badge-error badge-outline shrink-0">
                {t(pastGame, "canceled")}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
