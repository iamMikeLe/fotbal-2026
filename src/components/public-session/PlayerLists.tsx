import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { roster } from "../../i18n/roster";
import { useI18n } from "../../lib/useI18n";
import type { Player } from "../../types";

export type PlayerRef = { documentId: string; name: string };

type Props = {
  activePlayers: Player[];
  canceledPlayers: Player[];
  canReregister: boolean;
  // Name saved on this device; the matching row is marked and gets "It's me" actions.
  rememberedName?: string;
  onMarkPaid: (player: PlayerRef) => void;
  onCancel: (player: PlayerRef) => void;
  onReregister: (player: PlayerRef) => void;
};

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="group rounded-box bg-base-100 shadow" open={open}>
      <summary className="flex min-h-11 rounded-box focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-base-content cursor-pointer list-none items-center justify-between px-4 font-display text-xl font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-2 transition-transform group-open:rotate-180">
          <path d="M4 7l6 6 6-6" />
        </svg>
      </summary>
      <div className="px-2 pb-2">{children}</div>
    </details>
  );
}

const rowClass = "relative flex items-center gap-2 border-t border-base-300 px-2 first:border-t-0";

export default function PlayerLists({
  activePlayers, canceledPlayers, canReregister, rememberedName, onMarkPaid, onCancel, onReregister,
}: Props) {
  const { t } = useI18n();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!menuFor) return;
    const close = (event: KeyboardEvent | PointerEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        triggers.current.get(menuFor)?.focus();
      } else if (event.target instanceof Element && event.target.closest("[data-roster-menu]")) {
        return;
      }
      setMenuFor(null);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [menuFor]);

  const choose = (action: (player: PlayerRef) => void, p: Player) => {
    triggers.current.get(p.documentId)?.focus();
    setMenuFor(null);
    action({ documentId: p.documentId, name: p.name });
  };

  const isMe = (p: Player) =>
    !!rememberedName && p.name.trim().toLowerCase() === rememberedName.trim().toLowerCase();
  const youBadge = (
    <span className="shrink-0 rounded-full border border-base-content px-2 text-xs font-semibold">
      {t(roster, "you")}
    </span>
  );

  const itemClass = "flex min-h-11 w-full items-center px-4 text-left hover:bg-base-200 focus-visible:bg-base-200";

  return (
    <>
      <Section title={`${t(roster, "players")} (${activePlayers.length})`} open>
        {activePlayers.length === 0 ? (
          <p className="px-2 pb-2">{t(roster, "firstToRegister")}</p>
        ) : (
          <ol aria-label={t(roster, "players")}>
            {activePlayers.map((p, i) => (
              <li key={p.documentId} className={`${rowClass} h-11 ${isMe(p) ? "bg-base-200" : ""}`}>
                <span className="w-7 shrink-0 text-right font-display text-lg tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                {isMe(p) && youBadge}
                {p.paid && (
                  <span className="flex shrink-0 items-center gap-1 font-medium text-success">
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-2">
                      <path d="M4 10.5l4 4 8-9" />
                    </svg>
                    {t(roster, "paid")}
                  </span>
                )}
                <div
                  data-roster-menu
                  className="shrink-0"
                  onBlur={(event) => {
                    // A null relatedTarget is a mouse press on a button in Safari or a click outside the page; the other handlers cover it.
                    const next = event.relatedTarget;
                    if (next instanceof Node && !event.currentTarget.contains(next)) setMenuFor(null);
                  }}
                >
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) triggers.current.set(p.documentId, node);
                      else triggers.current.delete(p.documentId);
                    }}
                    className="btn btn-ghost size-11 min-h-11 p-0"
                    aria-label={`${t(roster, "actionsFor")} ${p.name}`}
                    aria-controls={menuFor === p.documentId ? `roster-menu-${p.documentId}` : undefined}
                    aria-expanded={menuFor === p.documentId}
                    onClick={() => setMenuFor(menuFor === p.documentId ? null : p.documentId)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
                      <circle cx="10" cy="4" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="10" cy="16" r="1.7" />
                    </svg>
                  </button>
                  {menuFor === p.documentId && (
                    <div
                      role="group"
                      id={`roster-menu-${p.documentId}`}
                      aria-label={`${t(roster, "actionsFor")} ${p.name}`}
                      className="absolute right-2 top-full z-10 w-56 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-lg">
                      {!p.paid && (
                        <button type="button" className={itemClass} onClick={() => choose(onMarkPaid, p)}>
                          {t(roster, isMe(p) ? "iPaid" : "markPaid")}
                        </button>
                      )}
                      <button type="button" className={`${itemClass} text-error`} onClick={() => choose(onCancel, p)}>
                        {t(roster, isMe(p) ? "iCantCome" : "cantCome")}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {canceledPlayers.length > 0 && (
        <Section title={`${t(roster, "bailed")} (${canceledPlayers.length})`}>
          <ol aria-label={t(roster, "bailed")}>
            {canceledPlayers.map((p, i) => (
              <li key={p.documentId} className={`${rowClass} min-h-14 py-1 ${isMe(p) ? "bg-base-200" : ""}`}>
                <span className="w-7 shrink-0 text-right font-display text-lg tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium line-through">{p.name}</span>
                {isMe(p) && youBadge}
                {canReregister && (
                  <button
                    type="button"
                    className="btn btn-secondary min-h-11 shrink-0"
                    aria-label={`${t(roster, "reregister")} ${p.name}`}
                    onClick={() => onReregister({ documentId: p.documentId, name: p.name })}
                  >
                    {t(roster, "reregister")}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </Section>
      )}
    </>
  );
}
