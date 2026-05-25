// Pure logic helpers for the game feature.
import type { Goal, Player, Round, Team } from "../../types";

export const DEFAULT_TEAM_NAMES_2 = ["Reds", "Blues"];
export const DEFAULT_TEAM_NAMES_3 = ["Reds", "Blues", "Greens"];
export const DEFAULT_TEAM_COLORS_2 = ["#ef4444", "#3b82f6"];
export const DEFAULT_TEAM_COLORS_3 = ["#ef4444", "#3b82f6", "#22c55e"];

// Palette offered to admins when changing a team's color.
export const TEAM_COLOR_PALETTE: { name: string; value: string }[] = [
  { name: "Red", value: "#ef4444" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#22c55e" },
  { name: "Yellow", value: "#eab308" },
  { name: "Orange", value: "#f97316" },
  { name: "Purple", value: "#a855f7" },
  { name: "Pink", value: "#ec4899" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Gray", value: "#64748b" },
  { name: "Black", value: "#0f172a" },
];

// Resolve the team a goal was scored for. Prefers the snapshotted goal.team
// (set at creation time) and falls back to the player's current team for
// legacy goals saved before the snapshot field existed.
export function goalTeamId(g: Goal): string | undefined {
  return g.team?.documentId ?? g.player?.team?.documentId;
}

// Resolve the color of the team a goal was scored for, by looking up the team
// in the provided list (which carries the up-to-date color).
export function goalTeamColor(g: Goal, teams: Team[]): string | undefined {
  const id = goalTeamId(g);
  if (!id) return undefined;
  return teams.find((t) => t.documentId === id)?.color ?? undefined;
}

// Goals scored by a specific team across the whole session (2-team mode).
export function goalsByTeam(goals: Goal[], teamDocumentId: string): number {
  return goals.filter((g) => goalTeamId(g) === teamDocumentId).length;
}

// Goals scored by a specific team within a single round (3-team mode).
export function goalsByTeamInRound(
  goals: Goal[],
  teamDocumentId: string,
  roundDocumentId: string
): number {
  return goals.filter(
    (g) =>
      goalTeamId(g) === teamDocumentId &&
      g.round?.documentId === roundDocumentId
  ).length;
}

export function goalsByPlayer(goals: Goal[], playerDocumentId: string): number {
  return goals.filter((g) => g.player?.documentId === playerDocumentId).length;
}

// Round-wins per team.
export function winsByTeam(rounds: Round[], teamDocumentId: string): number {
  return rounds.filter((r) => r.winner?.documentId === teamDocumentId).length;
}

// Completed rounds a team participated in.
export function roundsPlayed(rounds: Round[], teamDocumentId: string): number {
  return rounds.filter(
    (r) =>
      !!r.endedAt &&
      (r.teamA?.documentId === teamDocumentId ||
        r.teamB?.documentId === teamDocumentId)
  ).length;
}

// Completed rounds this team played that ended in a draw.
export function drawsByTeam(rounds: Round[], teamDocumentId: string): number {
  return rounds.filter(
    (r) =>
      !!r.endedAt &&
      !r.winner &&
      (r.teamA?.documentId === teamDocumentId ||
        r.teamB?.documentId === teamDocumentId)
  ).length;
}

// Tournament points: 3 per win, 1 per draw.
export function teamPoints(rounds: Round[], teamDocumentId: string): number {
  return winsByTeam(rounds, teamDocumentId) * 3 + drawsByTeam(rounds, teamDocumentId);
}

// Goal difference across completed rounds (goals for - goals against).
export function goalDiff(
  rounds: Round[],
  goals: Goal[],
  teamDocumentId: string
): number {
  let diff = 0;
  for (const r of rounds) {
    if (!r.endedAt) continue;
    const a = r.teamA?.documentId;
    const b = r.teamB?.documentId;
    if (a !== teamDocumentId && b !== teamDocumentId) continue;
    const aG = a ? goalsByTeamInRound(goals, a, r.documentId) : 0;
    const bG = b ? goalsByTeamInRound(goals, b, r.documentId) : 0;
    diff += a === teamDocumentId ? aG - bG : bG - aG;
  }
  return diff;
}

export type StandingsRow = {
  team: Team;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  gd: number; // goal difference
  gf: number; // goals for (across completed rounds)
};

// Rounds beyond this index are "friendly" — played but not counted in standings.
export const MAX_SCORED_ROUNDS = 9;

// Standard football ranking: points desc, goal difference desc, goals for desc.
// Only rounds with index ≤ MAX_SCORED_ROUNDS count; extras are friendly-only.
export function standings(
  teams: Team[],
  rounds: Round[],
  goals: Goal[]
): StandingsRow[] {
  const scored = rounds.filter((r) => r.index <= MAX_SCORED_ROUNDS);
  const rows: StandingsRow[] = teams.map((t) => {
    const wins = winsByTeam(scored, t.documentId);
    const draws = drawsByTeam(scored, t.documentId);
    const played = roundsPlayed(scored, t.documentId);
    const losses = Math.max(0, played - wins - draws);
    const points = wins * 3 + draws;
    const gd = goalDiff(scored, goals, t.documentId);
    let gf = 0;
    for (const r of scored) {
      if (!r.endedAt) continue;
      const a = r.teamA?.documentId;
      const b = r.teamB?.documentId;
      if (a !== t.documentId && b !== t.documentId) continue;
      gf += a === t.documentId
        ? goalsByTeamInRound(goals, a!, r.documentId)
        : goalsByTeamInRound(goals, b!, r.documentId);
    }
    return { team: t, played, wins, draws, losses, points, gd, gf };
  });
  return rows.sort(
    (a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf
  );
}

// Auto-determine the winner of a round from its goals. Returns null on draw.
export function computeRoundWinner(
  round: Round,
  goals: Goal[]
): string | null {
  if (!round.teamA || !round.teamB) return null;
  const aGoals = goalsByTeamInRound(goals, round.teamA.documentId, round.documentId);
  const bGoals = goalsByTeamInRound(goals, round.teamB.documentId, round.documentId);
  if (aGoals === bGoals) return null;
  return aGoals > bGoals ? round.teamA.documentId : round.teamB.documentId;
}

// Strict round-robin schedule for 3 teams (Option C). Each team plays 2 rounds
// out of every 3, regardless of results. The rotation is anchored to round 1's
// resting team and is purely a function of the round index — so it stays
// balanced even if individual rounds are edited, deleted, or reordered.
//
// With round 1's resting team at index r1 (in sorted-by-id team order), the
// resting team at round N is sorted[(r1 + N - 1) mod 3].
//
//   teams sorted = [A, B, C]; R1 rests C  (admin picks)
//   R2: A rests → B vs C
//   R3: B rests → A vs C
//   R4: C rests → A vs B   (cycle repeats every 3 rounds)
export function suggestNextRoundTeams(
  rounds: Round[],
  teams: Team[]
): { teamA: Team; teamB: Team } | null {
  if (teams.length < 3) return null;
  const sorted = [...teams].sort((a, b) => a.id - b.id);
  const played = [...rounds].sort((a, b) => a.index - b.index);
  const r1 = played[0];

  // No rounds yet — admin picks R1's sitter via a dedicated UI; this fallback
  // is only used if the caller invokes the suggestion before any round exists.
  if (!r1 || !r1.teamA || !r1.teamB) {
    return { teamA: sorted[0], teamB: sorted[1] };
  }

  // R1's resting team = the one not stored in r1.teamA/teamB.
  const r1Resting = sorted.find(
    (t) =>
      t.documentId !== r1.teamA!.documentId &&
      t.documentId !== r1.teamB!.documentId
  );
  if (!r1Resting) return { teamA: sorted[0], teamB: sorted[1] };

  const r1RestIdx = sorted.indexOf(r1Resting);
  const nextIdx = played.reduce((m, r) => Math.max(m, r.index), 0) + 1;
  const restIdx = (r1RestIdx + nextIdx - 1) % 3;
  const playing = sorted.filter((_, i) => i !== restIdx);
  return { teamA: playing[0], teamB: playing[1] };
}

// Convenience: find a team by its documentId.
export function findTeam(teams: Team[], documentId: string): Team | undefined {
  return teams.find((t) => t.documentId === documentId);
}

// Players currently unassigned to any team.
export function unassignedPlayers(players: Player[]): Player[] {
  return players.filter((p) => !p.team);
}

// Players belonging to a specific team.
export function playersOfTeam(
  players: Player[],
  teamDocumentId: string
): Player[] {
  return players.filter((p) => p.team?.documentId === teamDocumentId);
}
