// API helpers for the game feature (teams, rounds, goals, mode).
import { api } from "./api";
import type { GameMode, Goal, Round, Session, Team } from "../types";

type Wrap<T> = { data: T };

// Session mode
export async function setSessionMode(sessionDocumentId: string, mode: GameMode) {
  const { data } = await api.put(`/sessions/${sessionDocumentId}`, {
    data: { mode },
  });
  return data.data;
}

// Teams
export async function createTeam(input: {
  sessionDocumentId: string;
  name: string;
  color?: string;
}): Promise<Team> {
  const { data } = await api.post<Wrap<Team>>("/teams", {
    data: {
      name: input.name,
      color: input.color || null,
      session: input.sessionDocumentId,
    },
  });
  return data.data;
}

export async function updateTeam(
  documentId: string,
  patch: Partial<Pick<Team, "name" | "color">>
): Promise<Team> {
  const { data } = await api.put<Wrap<Team>>(`/teams/${documentId}`, {
    data: patch,
  });
  return data.data;
}

export async function deleteTeam(documentId: string): Promise<void> {
  await api.delete(`/teams/${documentId}`);
}

// Player <-> team assignment
export async function assignPlayerTeam(
  playerDocumentId: string,
  teamDocumentId: string | null
) {
  const { data } = await api.put(`/players/${playerDocumentId}`, {
    data: { team: teamDocumentId },
  });
  return data.data;
}

// Goals
export async function addGoal(input: {
  sessionDocumentId: string;
  playerDocumentId: string;
  roundDocumentId?: string | null;
}): Promise<Goal> {
  const { data } = await api.post<Wrap<Goal>>("/goals", {
    data: {
      player: input.playerDocumentId,
      session: input.sessionDocumentId,
      round: input.roundDocumentId ?? null,
    },
  });
  return data.data;
}

export async function deleteGoal(documentId: string): Promise<void> {
  await api.delete(`/goals/${documentId}`);
}

// Rounds (3-team mode only)
export async function createRound(input: {
  sessionDocumentId: string;
  index: number;
  teamADocumentId: string;
  teamBDocumentId: string;
}): Promise<Round> {
  const { data } = await api.post<Wrap<Round>>("/rounds", {
    data: {
      index: input.index,
      session: input.sessionDocumentId,
      teamA: input.teamADocumentId,
      teamB: input.teamBDocumentId,
    },
  });
  return data.data;
}

export async function endRound(
  documentId: string,
  winnerDocumentId: string | null
): Promise<Round> {
  const { data } = await api.put<Wrap<Round>>(`/rounds/${documentId}`, {
    data: {
      winner: winnerDocumentId,
      endedAt: new Date().toISOString(),
    },
  });
  return data.data;
}

export async function deleteRound(documentId: string): Promise<void> {
  await api.delete(`/rounds/${documentId}`);
}

// Wipe all game state for a session: goals, rounds, teams, mode, and any
// local timer/duration keys. Players and the session itself are kept.
export async function resetSessionGame(session: Session): Promise<void> {
  const goals = session.goals ?? [];
  const rounds = session.rounds ?? [];
  const teams = session.teams ?? [];

  // Order matters: goals reference rounds + players; rounds reference teams.
  for (const g of goals) await deleteGoal(g.documentId);
  for (const r of rounds) await deleteRound(r.documentId);
  // Unassign players from teams so the team delete doesn't fail / orphan refs.
  for (const p of session.players ?? []) {
    if (p.team) await assignPlayerTeam(p.documentId, null);
  }
  for (const t of teams) await deleteTeam(t.documentId);

  await api.put(`/sessions/${session.documentId}`, { data: { mode: null } });

  // Clear persisted timer state for this session.
  const sid = session.documentId;
  try {
    localStorage.removeItem(`ftbl_dur:${sid}`);
    const prefix = `ftbl_timer:${sid}:`;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) localStorage.removeItem(k);
    }
  } catch { /* ignore */ }
}
