import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addGoal, createRound, deleteGoal, endRound } from "../../lib/game";
import { uploadFile } from "../../lib/sessions";
import {
  MAX_SCORED_ROUNDS,
  computeRoundWinner,
  findTeam,
  goalTeamColor,
  goalsByPlayer,
  goalsByTeamInRound,
  playersOfTeam,
  standings,
  suggestNextRoundTeams,
} from "./helpers";
import { useRoundTimer } from "./useRoundTimer";
import type { Round, Session, Team } from "../../types";

/** MM:SS formatter */
function fmt(secs: number): string {
  const s = Math.max(0, secs);
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}

type Props = { session: Session };

export default function LiveGame3({ session }: Props) {
  const qc = useQueryClient();
  const teams = session.teams ?? [];
  const rounds = [...(session.rounds ?? [])].sort((a, b) => a.index - b.index);
  const goals = session.goals ?? [];
  const players = session.players ?? [];

  const current = rounds.find((r) => !r.endedAt) ?? null;
  const [pickFor, setPickFor] = useState<Team | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [restingChoice, setRestingChoice] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["session", session.documentId] });

  const start = useMutation({
    mutationFn: async (restingId: string) => {
      const playing = teams.filter((t) => t.documentId !== restingId);
      if (playing.length !== 2) return;
      await createRound({
        sessionDocumentId: session.documentId,
        index: rounds.length + 1,
        teamADocumentId: playing[0].documentId,
        teamBDocumentId: playing[1].documentId,
      });
    },
    onSuccess: () => { setRestingChoice(null); invalidate(); },
  });

  const finish = useMutation({
    mutationFn: async (round: Round) => {
      const winnerId = computeRoundWinner(round, goals);
      await endRound(round.documentId, winnerId);
    },
    onSuccess: invalidate,
  });

  const timer = useRoundTimer(
    session.documentId,
    current?.documentId ?? null,
    current?.index ?? 0,
    () => { if (current) finish.mutate(current); },
  );

  const score = useMutation({
    mutationFn: async (playerDocumentId: string) => {
      const videoId = videoFile ? await uploadFile(videoFile) : null;
      return addGoal({
        sessionDocumentId: session.documentId,
        playerDocumentId,
        roundDocumentId: current?.documentId ?? null,
        videoId,
      });
    },
    onSuccess: () => { setPickFor(null); setVideoFile(null); invalidate(); },
  });

  const undo = useMutation({
    mutationFn: (id: string) => deleteGoal(id),
    onSuccess: invalidate,
  });

  if (teams.length < 3) {
    return (
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Live game</h2>
          <p className="opacity-60 text-sm">
            Waiting for all 3 teams to be created and have players assigned.
          </p>
        </div>
      </section>
    );
  }

  const currentA = current?.teamA ? findTeam(teams, current.teamA.documentId) : undefined;
  const currentB = current?.teamB ? findTeam(teams, current.teamB.documentId) : undefined;
  const resting =
    current && currentA && currentB
      ? teams.find(
          (t) =>
            t.documentId !== currentA.documentId &&
            t.documentId !== currentB.documentId
        )
      : undefined;

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body gap-3 p-3 sm:p-6">
        <h2 className="card-title text-base sm:text-lg">Live game</h2>

        {current && currentA && currentB ? (
          <div className="bg-base-200 rounded-lg p-3 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs opacity-60">
                Round {current.index} {resting && <>· {resting.name} resting</>}
              </span>
              {current.index > MAX_SCORED_ROUNDS && (
                <span className="badge badge-sm badge-ghost">friendly · not scored</span>
              )}
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
              <TeamScore team={currentA}
                score={goalsByTeamInRound(goals, currentA.documentId, current.documentId)}
                onAdd={() => setPickFor(currentA)} />
              <div className="text-xl sm:text-2xl font-bold opacity-50">vs</div>
              <TeamScore team={currentB}
                score={goalsByTeamInRound(goals, currentB.documentId, current.documentId)}
                onAdd={() => setPickFor(currentB)} />
            </div>

            {/* ── Timer ── */}
            <div className="bg-base-100 rounded-lg px-3 py-2 flex items-center gap-3">
              <span className={`text-3xl font-mono font-bold tabular-nums leading-none ${
                timer.phase === "done" ? "text-error" :
                timer.remaining < 60 ? "text-warning" : ""
              }`}>
                {timer.phase === "done" ? "Time's up!" : fmt(timer.remaining)}
              </span>
              <div className="flex gap-1 ml-auto">
                {timer.phase === "running" && (
                  <button className="btn btn-sm btn-ghost" onClick={timer.pause}
                    title="Pause">⏸</button>
                )}
                {timer.phase === "paused" && (
                  <button className="btn btn-sm btn-ghost" onClick={timer.resume}
                    title="Resume">▶</button>
                )}
                <button className="btn btn-sm btn-ghost" title="Reset timer"
                  onClick={() => setResetConfirmOpen(true)}>↺</button>
              </div>
            </div>

            <button className="btn btn-primary btn-sm sm:btn-md w-full"
              disabled={finish.isPending}
              onClick={() => setEndConfirmOpen(true)}>
              End round
            </button>
          </div>
        ) : rounds.length === 0 ? (
          // Round 1: admin picks who sits. From round 2 onwards the rotation
          // is a fixed round-robin (each team plays 2, rests 1) independent of
          // results, so play time stays balanced over a multiple of 3 rounds.
          (() => {
            const restingId = restingChoice ?? teams[2]?.documentId ?? null;
            return (
              <div className="bg-base-200 rounded-lg p-3 space-y-3">
                {/* Duration picker — set once, applies to all rounds */}
                <div className="flex items-center gap-2">
                  <span className="text-xs opacity-60 flex-1">Round duration</span>
                  <input
                    type="number" min={1} max={60}
                    value={Math.round(timer.durationSecs / 60)}
                    onChange={(e) => timer.setDuration(Math.max(1, parseInt(e.target.value) || 1) * 60)}
                    className="input input-sm w-20 text-center"
                  />
                  <span className="text-xs opacity-60">min</span>
                </div>
                <div className="text-xs opacity-60">
                  Pick the team that sits out round 1
                </div>
                <div className="flex flex-wrap gap-2">
                  {teams.map((t) => {
                    const selected = t.documentId === restingId;
                    return (
                      <button key={t.documentId} type="button"
                        onClick={() => setRestingChoice(t.documentId)}
                        className={`btn btn-sm gap-2 ${selected ? "btn-primary" : "btn-outline"}`}>
                        {t.color && (
                          <span className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: t.color }} />
                        )}
                        <span className="truncate">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="btn btn-primary btn-block"
                  disabled={start.isPending || !restingId}
                  onClick={() => restingId && start.mutate(restingId)}>
                  Start round 1
                </button>
              </div>
            );
          })()
        ) : (
          (() => {
            const suggestion = suggestNextRoundTeams(rounds, teams);
            const nextRestingId = suggestion
              ? teams.find(
                  (t) =>
                    t.documentId !== suggestion.teamA.documentId &&
                    t.documentId !== suggestion.teamB.documentId
                )?.documentId ?? null
              : null;
            const nextResting = nextRestingId
              ? teams.find((t) => t.documentId === nextRestingId)
              : undefined;
            // Round-robin cycles every 3 rounds; surface the cycle position
            // so the admin can see when all teams will be even again.
            const nextIdx = rounds.length + 1;
            const cycleStep = ((nextIdx - 1) % 3) + 1;
            return (
              <div className="bg-base-200 rounded-lg p-3 space-y-3">
                {suggestion && nextResting && (
                  <div className="text-xs opacity-60">
                    Next: {suggestion.teamA.name} vs {suggestion.teamB.name}
                    {" · "}{nextResting.name} rests
                    <span className="opacity-60"> · cycle {cycleStep}/3</span>
                  </div>
                )}
                <button
                  className="btn btn-primary btn-block"
                  disabled={start.isPending || !nextRestingId}
                  onClick={() => nextRestingId && start.mutate(nextRestingId)}
                >
                  Start round {nextIdx}
                </button>
              </div>
            );
          })()
        )}

        <details className="group" open>
          <summary className="flex items-center gap-2 cursor-pointer list-none text-sm opacity-70">
            <span className="font-semibold">Standings</span>
            <span className="text-xs opacity-50 ml-1">ranked by points</span>
            <span className="ml-auto transition-transform group-open:rotate-180">▾</span>
          </summary>

          <div className="flex items-center gap-2 px-2 mt-2 text-[10px] uppercase tracking-wider opacity-50">
            <span className="w-4 text-center">#</span>
            <span className="w-2.5" />
            <span className="flex-1">Team</span>
            <span className="w-6 text-center">P</span>
            <span className="w-14 text-center hidden sm:inline">W·D·L</span>
            <span className="w-8 text-center">GD</span>
            <span className="w-10 text-right">Pts</span>
          </div>

          <ul className="space-y-1.5 mt-1">
            {standings(teams, rounds, goals).map((row, i) => (
              <li key={row.team.documentId}
                className="flex items-center gap-2 text-sm rounded-md bg-base-200 p-2">
                <span className="opacity-50 w-4 text-center text-xs font-medium">{i + 1}</span>
                {row.team.color ? (
                  <span className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: row.team.color }} />
                ) : (
                  <span className="w-2.5" />
                )}
                <span className="font-medium flex-1 truncate">{row.team.name}</span>
                <span className="w-6 text-center text-xs tabular-nums opacity-70">
                  {row.played}
                </span>
                <span className="w-14 text-center text-xs tabular-nums opacity-70 hidden sm:inline">
                  {row.wins}·{row.draws}·{row.losses}
                </span>
                <span className="w-8 text-center text-xs tabular-nums opacity-70">
                  {row.gd >= 0 ? "+" : ""}{row.gd}
                </span>
                <span className="w-10 text-right">
                  <span className="badge badge-sm tabular-nums font-semibold">
                    {row.points}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <p className="text-[11px] opacity-50 leading-relaxed mt-2">
            <b>P</b> rounds played · <b>W·D·L</b> wins/draws/losses ·
            <b> GD</b> goal difference · <b>Pts</b> 3 per win + 1 per draw (ranks the table).
          </p>
        </details>

        {rounds.length > 0 && (
          <details className="group">
            <summary className="flex items-center gap-2 cursor-pointer list-none text-sm opacity-70">
              <span className="font-semibold">Round history</span>
              <span className="opacity-50">({rounds.length})</span>
              <span className="ml-auto transition-transform group-open:rotate-180">▾</span>
            </summary>
            <ul className="space-y-1.5 mt-2">
              {[...rounds].reverse().map((r) => (
                <RoundRow key={r.documentId} round={r}
                  teams={teams} goals={goals} />
              ))}
            </ul>
          </details>
        )}

        <details className="group">
          <summary className="flex items-center gap-2 cursor-pointer list-none text-sm opacity-70">
            <span className="font-semibold">Recent goals</span>
            <span className="opacity-50">({goals.length})</span>
            <span className="ml-auto transition-transform group-open:rotate-180">▾</span>
          </summary>
          <div className="mt-2">
            {goals.length === 0 ? (
              <p className="text-sm opacity-50 italic">No goals yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {[...goals]
                  .sort((g1, g2) => g2.createdAt.localeCompare(g1.createdAt))
                  .slice(0, 10)
                  .map((g) => {
                    const c = goalTeamColor(g, teams);
                    const teamName = teams.find(
                      (t) => t.documentId === (g.team?.documentId ?? g.player?.team?.documentId)
                    )?.name;
                    return (
                      <li key={g.documentId}
                        className="flex items-center gap-2 rounded-md bg-base-200 p-2 text-sm">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c ?? "transparent" }} />
                        <span className="font-medium truncate flex-1 min-w-0">
                          {g.player?.name ?? "?"}
                        </span>
                        {teamName && (
                          <span className="text-xs opacity-60 truncate hidden sm:inline">
                            {teamName}
                          </span>
                        )}
                        <span className="badge badge-sm badge-ghost tabular-nums shrink-0">⚽</span>
                        <span className="text-xs opacity-50 tabular-nums shrink-0">
                          {new Date(g.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <button className="btn btn-ghost btn-xs shrink-0"
                          aria-label="Undo goal"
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

      {/* ── End round confirmation ── */}
      {endConfirmOpen && current && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">End round {current.index}?</h3>
            <p className="text-sm opacity-70 mt-1">
              The winner will be decided by the current score. This cannot be undone.
            </p>
            <div className="modal-action">
              <button className="btn btn-ghost" onClick={() => setEndConfirmOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={finish.isPending}
                onClick={() => { finish.mutate(current); setEndConfirmOpen(false); }}>
                End round
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setEndConfirmOpen(false)} />
        </dialog>
      )}

      {/* ── Reset timer confirmation ── */}
      {resetConfirmOpen && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Reset timer?</h3>
            <p className="text-sm opacity-70 mt-1">
              The timer will reset to {fmt(timer.durationSecs)} and pause.
            </p>
            <div className="modal-action">
              <button className="btn btn-ghost" onClick={() => setResetConfirmOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-error" onClick={() => {
                timer.reset();
                setResetConfirmOpen(false);
              }}>
                Reset
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setResetConfirmOpen(false)} />
        </dialog>
      )}

      {pickFor && (
        <dialog open className="modal modal-bottom sm:modal-middle">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Who scored for {pickFor.name}?</h3>
            <VideoPicker file={videoFile} onChange={setVideoFile} disabled={score.isPending} />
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

// Optional video attachment for a goal. Hidden file input + label trigger.
function VideoPicker({
  file, onChange, disabled,
}: { file: File | null; onChange: (f: File | null) => void; disabled?: boolean }) {
  return (
    <div className="mt-3 flex items-center gap-2 text-sm">
      <label className={`btn btn-sm btn-outline ${disabled ? "btn-disabled" : ""}`}>
        🎥 {file ? "Change video" : "Attach video"}
        <input type="file" accept="video/*" className="hidden" disabled={disabled}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </label>
      {file && (
        <>
          <span className="opacity-70 truncate flex-1 min-w-0">{file.name}</span>
          <button className="btn btn-ghost btn-xs" disabled={disabled}
            onClick={() => onChange(null)} aria-label="Remove video">✕</button>
        </>
      )}
    </div>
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
      <div className="text-3xl sm:text-4xl font-bold tabular-nums">{score}</div>
      <button className="btn btn-xs sm:btn-sm btn-primary" onClick={onAdd}>+ Goal</button>
    </div>
  );
}

function RoundRow({ round, teams, goals }: {
  round: Round; teams: Team[]; goals: import("../../types").Goal[];
}) {
  const a = round.teamA ? findTeam(teams, round.teamA.documentId) : undefined;
  const b = round.teamB ? findTeam(teams, round.teamB.documentId) : undefined;
  const aG = a ? goalsByTeamInRound(goals, a.documentId, round.documentId) : 0;
  const bG = b ? goalsByTeamInRound(goals, b.documentId, round.documentId) : 0;
  const w = round.winner ? findTeam(teams, round.winner.documentId) : undefined;
  const live = !round.endedAt;
  const friendly = round.index > MAX_SCORED_ROUNDS;
  return (
    <li className={`rounded-md p-2 ${live ? "bg-warning/10 ring-1 ring-warning/40" : "bg-base-200"} ${friendly ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2 text-sm">
        <span className="opacity-60 w-8 shrink-0 text-xs font-medium">R{round.index}</span>
        {friendly && <span className="badge badge-xs badge-ghost shrink-0">friendly</span>}
        <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <span className="flex items-center gap-1.5 min-w-0 justify-end">
            <span className={`truncate ${w?.documentId === a?.documentId ? "font-semibold" : ""}`}>
              {a?.name ?? "?"}
            </span>
            {a?.color && (
              <span className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: a.color }} />
            )}
          </span>
          <span className="font-bold tabular-nums text-sm">
            {aG}<span className="opacity-30 mx-1">–</span>{bG}
          </span>
          <span className="flex items-center gap-1.5 min-w-0">
            {b?.color && (
              <span className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: b.color }} />
            )}
            <span className={`truncate ${w?.documentId === b?.documentId ? "font-semibold" : ""}`}>
              {b?.name ?? "?"}
            </span>
          </span>
        </div>
        {live ? (
          <span className="badge badge-warning badge-sm shrink-0">live</span>
        ) : w ? (
          <span className="badge badge-success badge-sm shrink-0">{w.name}</span>
        ) : (
          <span className="badge badge-ghost badge-sm shrink-0">draw</span>
        )}
      </div>
    </li>
  );
}
