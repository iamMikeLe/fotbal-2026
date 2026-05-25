// Read-only game state for the public session page.
import {
  MAX_SCORED_ROUNDS,
  findTeam,
  goalTeamColor,
  goalsByPlayer,
  goalsByTeam,
  goalsByTeamInRound,
  playersOfTeam,
  standings,
  winsByTeam,
} from "./helpers";
import { mediaUrl } from "../../lib/api";
import type { Goal, Round, Session, Team } from "../../types";

type Props = { session: Session };

export default function PublicGameView({ session }: Props) {
  if (!session.mode) return null;
  const teams = session.teams ?? [];
  const goals = session.goals ?? [];
  const players = session.players ?? [];
  const rounds = [...(session.rounds ?? [])].sort((a, b) => a.index - b.index);
  if (teams.length === 0) return null;

  const isRotation = session.mode === "three_teams";
  const ranked = isRotation ? standings(teams, rounds, goals) : [];
  const anyPlayed = ranked.some((r) => r.played > 0);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body gap-4 p-4 sm:p-6">
        <h2 className="card-title text-base sm:text-lg">
          {isRotation ? "Rotation match" : "Match"}
        </h2>

        {isRotation && anyPlayed && (
          <Standings rows={ranked} />
        )}

        <div className="space-y-2">
          {teams.map((t) => (
            <TeamRow
              key={t.documentId}
              team={t}
              players={playersOfTeam(players, t.documentId)}
              goals={goalsByTeam(goals, t.documentId)}
              wins={isRotation ? winsByTeam(rounds, t.documentId) : undefined}
              allGoals={goals}
            />
          ))}
        </div>

        {isRotation && rounds.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2 text-sm opacity-70">Rounds</h3>
            <ul className="space-y-1.5">
              {rounds.map((r) => (
                <RoundLine key={r.documentId} round={r} teams={teams} goals={goals} />
              ))}
            </ul>
          </div>
        )}

        {goals.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2 text-sm opacity-70">Recent goals</h3>
            <ul className="space-y-1.5">
              {[...goals]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 8)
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
                      <span className="badge badge-sm badge-ghost tabular-nums shrink-0">
                        ⚽
                      </span>
                      <span className="text-xs opacity-50 tabular-nums shrink-0">
                        {new Date(g.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </div>
        )}

        <GoalHighlights goals={goals} teams={teams} />

        {isRotation && <HowItWorks />}
      </div>
    </section>
  );
}

// Goal highlight reel — renders every goal that has an attached video.
function GoalHighlights({ goals, teams }: { goals: Goal[]; teams: Team[] }) {
  const clips = [...goals]
    .filter((g) => g.video?.url)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (clips.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold mb-2 text-sm opacity-70">
        Goal highlights <span className="opacity-50">({clips.length})</span>
      </h3>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {clips.map((g) => {
          const c = goalTeamColor(g, teams);
          const teamName = teams.find(
            (t) => t.documentId === (g.team?.documentId ?? g.player?.team?.documentId)
          )?.name;
          return (
            <li key={g.documentId} className="rounded-md bg-base-200 p-2 space-y-2">
              <video
                className="w-full rounded-md bg-black"
                src={mediaUrl(g.video!.url) ?? undefined}
                controls
                preload="metadata"
                playsInline
              />
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: c ?? "transparent" }} />
                <span className="font-medium truncate flex-1 min-w-0">
                  {g.player?.name ?? "?"}
                </span>
                {teamName && (
                  <span className="text-xs opacity-60 truncate">{teamName}</span>
                )}
                <span className="text-xs opacity-50 tabular-nums shrink-0">
                  {new Date(g.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Player-facing explainer for the fixed 3-team round-robin + scoring rules.
function HowItWorks() {
  return (
    <details className="bg-base-200/60 rounded-md group">
      <summary className="flex items-center gap-2 p-3 cursor-pointer list-none text-sm">
        <span aria-hidden>ℹ️</span>
        <span className="font-semibold">How rotation & scoring work</span>
        <span className="ml-auto opacity-50 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-3 pb-3 space-y-3 text-sm opacity-80">
        <div>
          <div className="font-semibold mb-1">Rotation (fair round-robin)</div>
          <ul className="list-disc pl-5 space-y-0.5">
            <li>3 teams, 2 on the pitch, 1 resting each round.</li>
            <li>For round 1 the admin picks which team sits out.</li>
            <li>After that the rotation is <b>fixed</b> and does not depend on
              who won — each team plays 2 rounds, then rests 1, repeating.</li>
            <li>Example with teams A / B / C (C rests round 1):
              <span className="block opacity-70 mt-0.5">
                R1 A·B (C rests) → R2 B·C (A rests) → R3 C·A (B rests) → R4 A·B…
              </span>
            </li>
            <li>Play a <b>multiple of 3 rounds</b> for everyone to get the same
              amount of playing time. e.g. 9 rounds = 6 matches per team.</li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-1">Scoring</div>
          <ul className="list-disc pl-5 space-y-0.5">
            <li><b>3 points</b> for a win, <b>1 point</b> for a draw, 0 for a loss.</li>
            <li>Standings rank by <b>total points</b>. Because the rotation is
              fixed, match counts only differ by 1 mid-cycle and even out every
              3 rounds.</li>
            <li>Tiebreakers: goal difference, then goals scored.</li>
          </ul>
        </div>
      </div>
    </details>
  );
}

function TeamRow({
  team,
  players,
  goals,
  wins,
  allGoals,
}: {
  team: Team;
  players: { documentId: string; name: string }[];
  goals: number;
  wins?: number;
  allGoals: Goal[];
}) {
  return (
    <details className="bg-base-200 rounded-md group" open>
      <summary className="flex items-center gap-2 p-3 cursor-pointer list-none">
        {team.color && (
          <span className="w-3 h-3 rounded-full"
            style={{ backgroundColor: team.color }} />
        )}
        <span className="font-medium flex-1 truncate">{team.name}</span>
        {wins !== undefined && (
          <span className="badge badge-sm">wins {wins}</span>
        )}
        <span className="badge badge-sm badge-ghost">goals {goals}</span>
        <span className="text-xs opacity-50 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-3 pb-3 flex flex-wrap gap-1">
        {players.length === 0 ? (
          <span className="text-xs opacity-50 italic">no players yet</span>
        ) : (
          players.map((p) => {
            const pg = goalsByPlayer(allGoals, p.documentId);
            return (
              <span key={p.documentId} className="badge badge-sm">
                {p.name}
                {pg > 0 && <span className="ml-1 opacity-70">·{pg}</span>}
              </span>
            );
          })
        )}
      </div>
    </details>
  );
}

function RoundLine({ round, teams, goals }: {
  round: Round; teams: Team[]; goals: Goal[];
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

// Standard football table. Rotation keeps match counts within 1 of each other,
// so total points (with goal difference as tiebreaker) is fair and familiar.
function Standings({ rows }: { rows: import("./helpers").StandingsRow[] }) {
  const leader = rows[0];
  const leaderClear =
    leader && leader.played > 0 &&
    (rows.length < 2 || rows[1].points < leader.points);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold text-sm opacity-70">Standings</h3>
        <span className="text-xs opacity-50">ranked by points</span>
      </div>

      {/* Column labels — fixed widths align with the cells in each row below. */}
      <div className="flex items-center gap-2 px-2 text-[10px] uppercase tracking-wider opacity-50">
        <span className="w-4 text-center">#</span>
        <span className="w-2.5" />
        <span className="flex-1">Team</span>
        <span className="w-6 text-center">P</span>
        <span className="w-14 text-center hidden sm:inline">W·D·L</span>
        <span className="w-8 text-center">GD</span>
        <span className="w-10 text-right">Pts</span>
      </div>

      <ul className="space-y-1.5">
        {rows.map((row, i) => (
          <li key={row.team.documentId}
            className={`rounded-md p-2 flex items-center gap-2 text-sm ${
              i === 0 && leaderClear ? "bg-success/10 ring-1 ring-success/40" : "bg-base-200"
            }`}>
            <span className="opacity-50 w-4 text-center text-xs font-medium">{i + 1}</span>
            {row.team.color ? (
              <span className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: row.team.color }} />
            ) : (
              <span className="w-2.5" />
            )}
            <span className="font-medium flex-1 truncate">
              {row.team.name}
              {i === 0 && leaderClear && (
                <span className="ml-1" aria-label="leader">🏆</span>
              )}
            </span>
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

      <p className="text-xs opacity-50 leading-relaxed">
        <b>P</b> rounds played · <b>W·D·L</b> wins/draws/losses ·
        <b> GD</b> goal difference · <b>Pts</b> 3 per win + 1 per draw (ranks the table).
      </p>
    </div>
  );
}
