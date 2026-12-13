import { api } from "./api";
import type { Player } from "../types";

// Strapi v5 response shape: { data: T, meta: ... }
type Wrap<T> = { data: T };

// `waitlist: true` queues the player when the session is full (the server gives a place when there is one).
export async function registerPlayer(
  sessionDocumentId: string,
  input: { name: string; phone: string; waitlist?: boolean }
): Promise<Player> {
  const { data } = await api.post<Wrap<Player>>("/players", {
    data: {
      name: input.name.trim(),
      phone: input.phone.trim(),
      session: sessionDocumentId,
      ...(input.waitlist ? { waitlist: true } : {}),
    },
  });
  return data.data;
}

// Public mark-as-paid: requires the player's own phone number as confirmation.
export async function markPlayerPaid(
  documentId: string,
  phone: string
): Promise<Player> {
  const { data } = await api.put<Wrap<Player>>(`/players/${documentId}`, {
    data: { paid: true, phone: phone.trim() },
  });
  return data.data;
}

// Public self-removal: requires the player's own phone number as confirmation.
export async function cancelPlayer(
  documentId: string,
  phone: string
): Promise<Player> {
  const { data } = await api.put<Wrap<Player>>(`/players/${documentId}`, {
    data: { canceled: true, phone: phone.trim() },
  });
  return data.data;
}

// Public re-registration after canceling: requires the same phone number used
// to register originally, and is subject to the same capacity/open checks.
export async function reregisterPlayer(
  documentId: string,
  phone: string
): Promise<Player> {
  const { data } = await api.put<Wrap<Player>>(`/players/${documentId}`, {
    data: { canceled: false, phone: phone.trim() },
  });
  return data.data;
}

// Admin-only: unconditional toggle (uses JWT).
export async function setPlayerPaid(
  documentId: string,
  paid: boolean
): Promise<Player> {
  const { data } = await api.put<Wrap<Player>>(`/players/${documentId}`, {
    data: { paid },
  });
  return data.data;
}

export async function deletePlayer(documentId: string): Promise<void> {
  await api.delete(`/players/${documentId}`);
}
