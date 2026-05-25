import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addGoal, deleteGoal } from "../../lib/game";
import { uploadFile } from "../../lib/sessions";
import { goalTeamColor, goalsByPlayer, goalsByTeam, playersOfTeam } from "./helpers";
import type { Session, Team } from "../../types";

type Props = { session: Session };

export default function LiveGame2({ session }: Props) {
  const qc = useQueryClient();
  const teams = session.teams ?? [];
  const goals = session.goals ?? [];
  const players = session.players ?? [];
  const [pickFor, setPickFor] = useState<Team | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const score = useMutation({
    mutationFn: async (playerDocumentId: string) => {
      const videoId = videoFile ? await uploadFile(videoFile) : null;
      return addGoal({
        sessionDocumentId: session.documentId,
        playerDocumentId,
        roundDocumentId: null,
        videoId,
      });
    },
    onSuccess: () => {
      setPickFor(null);
      setVideoFile(null);
      qc.invalidateQueries({ queryKey: ["session", session.documentId] });
    },
  });

  const undo = useMutation({
    mutationFn: (goalDocumentId: string) => deleteGoal(goalDocumentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", session.documentId] }),
  });

  if (teams.length < 2) {
    return (
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Live game</h2>
          <p className="opacity-60 text-sm">
            Waiting for both teams to be created and have players assigned.
          </p>
        </div>
      </section>
    );
  }

  const [a, b] = teams;
  const aGoals = goalsByTeam(goals, a.documentId);
  const bGoals = goalsByTeam(goals, b.documentId);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body gap-3 p-3 sm:p-6">
        <h2 className="card-title text-base sm:text-lg">Live game</h2>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
          <TeamScore team={a} score={aGoals} onAdd={() => setPickFor(a)} />
          <div className="text-xl sm:text-3xl font-bold opacity-50">vs</div>
          <TeamScore team={b} score={bGoals} onAdd={() => setPickFor(b)} />
        </div>

        <details className="group" open>
          <summary className="flex items-center gap-2 cursor-pointer list-none text-sm opacity-70">
            <span className="font-semibold">Goal log</span>
            <span className="opacity-50">({goals.length})</span>
            <span className="ml-auto transition-transform group-open:rotate-180">▾</span>
          </summary>
          <div className="mt-2">
            {goals.length === 0 ? (
              <p className="text-sm opacity-50 italic">No goals yet.</p>
            ) : (
              <ul className="space-y-1">
                {[...goals]
                  .sort((g1, g2) => g2.createdAt.localeCompare(g1.createdAt))
                  .map((g) => {
                    const c = goalTeamColor(g, teams);
                    return (
                      <li key={g.documentId}
                        className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c ?? "transparent" }} />
                          <span className="font-medium truncate">{g.player?.name ?? "?"}</span>
                          <span className="opacity-50 shrink-0">
                            {new Date(g.createdAt).toLocaleTimeString()}
                          </span>
                        </span>
                        <button className="btn btn-ghost btn-xs shrink-0"
                          onClick={() => undo.mutate(g.documentId)}>
                          ↶
                        </button>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </details>
      </div>

      {pickFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Who scored for {pickFor.name}?</h3>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <label className={`btn btn-sm btn-outline ${score.isPending ? "btn-disabled" : ""}`}>
                🎥 {videoFile ? "Change video" : "Attach video"}
                <input type="file" accept="video/*" className="hidden"
                  disabled={score.isPending}
                  onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} />
              </label>
              {videoFile && (
                <>
                  <span className="opacity-70 truncate flex-1 min-w-0">{videoFile.name}</span>
                  <button className="btn btn-ghost btn-xs" disabled={score.isPending}
                    onClick={() => setVideoFile(null)} aria-label="Remove video">✕</button>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {playersOfTeam(players, pickFor.documentId).map((p) => (
                <button key={p.documentId} className="btn btn-sm"
                  disabled={score.isPending}
                  onClick={() => score.mutate(p.documentId)}>
                  {p.name}
                  <span className="badge badge-xs badge-neutral ml-1">
                    {goalsByPlayer(goals, p.documentId)}
                  </span>
                </button>
              ))}
              {playersOfTeam(players, pickFor.documentId).length === 0 && (
                <p className="opacity-60 text-sm">No players in this team yet.</p>
              )}
            </div>
            {score.isPending && (
              <p className="text-xs opacity-60 mt-2">
                {videoFile ? "Uploading video…" : "Saving…"}
              </p>
            )}
            <div className="modal-action">
              <button className="btn btn-ghost" disabled={score.isPending}
                onClick={() => { setPickFor(null); setVideoFile(null); }}>
                Cancel
              </button>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}

function TeamScore({ team, score, onAdd }: { team: Team; score: number; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center gap-1 sm:gap-2 min-w-0">
      <div className="flex items-center gap-1.5 min-w-0">
        {team.color && (
          <span className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: team.color }} />
        )}
        <span className="font-medium truncate text-sm sm:text-base">{team.name}</span>
      </div>
      <div className="text-4xl sm:text-5xl font-bold tabular-nums">{score}</div>
      <button className="btn btn-xs sm:btn-sm btn-primary" onClick={onAdd}>+ Goal</button>
    </div>
  );
}
