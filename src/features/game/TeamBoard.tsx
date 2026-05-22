import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignPlayerTeam, updateTeam } from "../../lib/game";
import { playersOfTeam, unassignedPlayers, TEAM_COLOR_PALETTE } from "./helpers";
import type { Player, Session } from "../../types";

type Props = { session: Session };

const UNASSIGNED = "__unassigned__";

function PlayerChip({ player }: { player: Player }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: player.documentId,
  });
  // touchAction: none prevents the browser from scrolling instead of dragging on mobile.
  const style: React.CSSProperties = {
    touchAction: "none",
    ...(transform
      ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
      : {}),
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`badge badge-lg cursor-grab active:cursor-grabbing select-none ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      {player.name}
    </div>
  );
}

function Column({
  id,
  title,
  color,
  players,
  onRename,
  onColorChange,
}: {
  id: string;
  title: string;
  color?: string | null;
  players: Player[];
  onRename?: (name: string) => void;
  onColorChange?: (color: string) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });
  const [editing, setEditing] = useState(false);
  const [pickingColor, setPickingColor] = useState(false);
  const [draft, setDraft] = useState(title);
  return (
    <div
      ref={setNodeRef}
      className={`card bg-base-200 min-h-32 transition-colors ${
        isOver ? "ring-2 ring-primary" : ""
      }`}
    >
      <div className="card-body p-3 gap-2">
        <div className="flex items-center gap-2">
          {onColorChange ? (
            <button
              type="button"
              className="w-4 h-4 rounded-full shrink-0 ring-1 ring-base-content/20"
              style={{ backgroundColor: color || "#94a3b8" }}
              onClick={() => setPickingColor((v) => !v)}
              title="Change color"
            />
          ) : (
            color && (
              <span className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: color }} />
            )
          )}
          {editing && onRename ? (
            <form
              className="flex-1 flex gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                onRename(draft.trim() || title);
                setEditing(false);
              }}
            >
              <input
                className="input input-xs input-bordered flex-1"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn btn-xs btn-primary">OK</button>
            </form>
          ) : (
            <>
              <h3 className="font-semibold flex-1 truncate">{title}</h3>
              <span className="text-xs opacity-60">{players.length}</span>
              {onRename && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => { setDraft(title); setEditing(true); }}
                >
                  ✎
                </button>
              )}
            </>
          )}
        </div>
        {pickingColor && onColorChange && (
          <div className="flex flex-wrap gap-1">
            {TEAM_COLOR_PALETTE.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                onClick={() => { onColorChange(c.value); setPickingColor(false); }}
                className={`w-6 h-6 rounded-full ring-1 ring-base-content/20 hover:scale-110 transition ${
                  color === c.value ? "ring-2 ring-primary" : ""
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-1 min-h-12">
          {players.length === 0 && (
            <span className="text-xs opacity-40 italic">drop players here</span>
          )}
          {players.map((p) => (
            <PlayerChip key={p.documentId} player={p} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TeamBoard({ session }: Props) {
  const qc = useQueryClient();
  const players = session.players ?? [];
  const teams = session.teams ?? [];

  // PointerSensor covers mouse, touch, and pen. With `touch-action: none` on the
  // chips themselves the browser won't try to scroll when a user drags them.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const assign = useMutation({
    mutationFn: (v: { playerId: string; teamId: string | null }) =>
      assignPlayerTeam(v.playerId, v.teamId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", session.documentId] }),
  });

  const rename = useMutation({
    mutationFn: (v: { teamId: string; name: string }) =>
      updateTeam(v.teamId, { name: v.name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", session.documentId] }),
  });

  const recolor = useMutation({
    mutationFn: (v: { teamId: string; color: string }) =>
      updateTeam(v.teamId, { color: v.color }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", session.documentId] }),
  });

  const onDragEnd = (e: DragEndEvent) => {
    const playerId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;
    const teamId = overId === UNASSIGNED ? null : overId;
    const player = players.find((p) => p.documentId === playerId);
    if (player && (player.team?.documentId ?? null) !== teamId) {
      assign.mutate({ playerId, teamId });
    }
  };

  const unassignedCount = unassignedPlayers(players).length;
  return (
    <details className="card bg-base-100 shadow group">
      <summary className="card-body cursor-pointer list-none flex-row items-center gap-2">
        <h2 className="card-title flex-1">Teams</h2>
        <span className="text-xs opacity-50">
          {teams.length} team{teams.length === 1 ? "" : "s"}
          {unassignedCount > 0 && ` · ${unassignedCount} unassigned`}
        </span>
        <span className="text-xs opacity-50 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="card-body pt-0">
        <p className="text-xs opacity-60">
          Drag players between columns. Tap the colored dot to change a team's color.
        </p>
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
            {unassignedCount > 0 && (
              <Column
                id={UNASSIGNED}
                title="Unassigned"
                players={unassignedPlayers(players)}
              />
            )}
            {teams.map((t) => (
              <Column
                key={t.documentId}
                id={t.documentId}
                title={t.name}
                color={t.color}
                players={playersOfTeam(players, t.documentId)}
                onRename={(name) => rename.mutate({ teamId: t.documentId, name })}
                onColorChange={(color) =>
                  recolor.mutate({ teamId: t.documentId, color })
                }
              />
            ))}
          </div>
        </DndContext>
      </div>
    </details>
  );
}
