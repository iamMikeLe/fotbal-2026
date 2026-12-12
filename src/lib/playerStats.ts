import { isPastGame } from "./sessions";
import type { Player, Session } from "../types";

export type PlayerStats = {
  key: string;
  name: string;
  games: number;
  cancellations: number;
  unpaid: number;
  lastGame: string | null;
};

export type StatsColumn = "name" | "games" | "cancellations" | "unpaid" | "lastGame";
export type SortDirection = "asc" | "desc";

// Same grouping as the debts page: by phone when there is one, else by name.
function playerKey(p: Player): string {
  const phone = p.phone?.trim();
  return phone ? `phone:${phone}` : `name:${p.name.trim().toLowerCase()}`;
}

// One row per person over the past sessions. A canceled spot counts as a cancellation, not a game.
export function collectPlayerStats(sessions: Session[]): PlayerStats[] {
  const byKey = new Map<string, PlayerStats>();

  for (const session of sessions.filter(isPastGame)) {
    const when = session.date ?? session.createdAt;
    for (const player of session.players ?? []) {
      const key = playerKey(player);
      let stats = byKey.get(key);
      if (!stats) {
        stats = { key, name: player.name, games: 0, cancellations: 0, unpaid: 0, lastGame: null };
        byKey.set(key, stats);
      }
      if (player.canceled) {
        stats.cancellations += 1;
        continue;
      }
      stats.games += 1;
      if (!player.paid) stats.unpaid += 1;
      if (!stats.lastGame || when > stats.lastGame) stats.lastGame = when;
    }
  }

  return Array.from(byKey.values());
}

export function sortPlayerStats(
  stats: PlayerStats[],
  column: StatsColumn,
  direction: SortDirection,
): PlayerStats[] {
  const sign = direction === "asc" ? 1 : -1;
  const compare = (a: PlayerStats, b: PlayerStats): number => {
    if (column === "name") return a.name.localeCompare(b.name) * sign;
    if (column === "lastGame") {
      // Players without a game always go last.
      if (!a.lastGame || !b.lastGame) return (a.lastGame ? 0 : 1) - (b.lastGame ? 0 : 1);
      return a.lastGame.localeCompare(b.lastGame) * sign;
    }
    return (a[column] - b[column]) * sign;
  };
  return [...stats].sort((a, b) => compare(a, b) || a.name.localeCompare(b.name));
}
