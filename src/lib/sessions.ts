import { api, uploadApi } from "./api";
import type { Session, Player } from "../types";

// Strapi v5 response shape: { data: T, meta: ... }
type Wrap<T> = { data: T };

export async function listSessions(): Promise<Session[]> {
  const { data } = await api.get<Wrap<Session[]>>("/sessions", {
    params: { populate: "*", sort: "createdAt:desc" },
  });
  return data.data;
}

export async function getSession(documentId: string): Promise<Session> {
  const { data } = await api.get<Wrap<Session>>(`/sessions/${documentId}`, {
    params: { populate: "*" },
  });
  return data.data;
}

export type CreateSessionInput = {
  title: string;
  date?: string;
  location?: string;
  capacity?: number;
  paymentInfo?: string;
  paymentQrId?: number; // uploaded media id
};

export async function createSession(input: CreateSessionInput): Promise<Session> {
  const payload = {
    data: {
      title: input.title,
      date: input.date || null,
      location: input.location || null,
      capacity: input.capacity ?? 15,
      paymentInfo: input.paymentInfo || null,
      isOpen: true,
      paymentQr: input.paymentQrId ?? null,
    },
  };
  const { data } = await api.post<Wrap<Session>>("/sessions", payload, {
    params: { populate: "*" },
  });
  return data.data;
}

export async function deleteSession(documentId: string): Promise<void> {
  await api.delete(`/sessions/${documentId}`);
}

export async function updateSession(
  documentId: string,
  patch: Partial<Pick<Session, "isOpen" | "title" | "location" | "date" | "paymentInfo">>
): Promise<Session> {
  const { data } = await api.put<Wrap<Session>>(
    `/sessions/${documentId}`,
    { data: patch },
    { params: { populate: "*" } }
  );
  return data.data;
}

// Upload single file -> Strapi /upload, returns media id
export async function uploadFile(file: File): Promise<number> {
  const form = new FormData();
  form.append("files", file);
  const { data } = await uploadApi.post<{ id: number }[]>("/upload", form);
  return data[0].id;
}

// Players
export async function registerPlayer(
  sessionDocumentId: string,
  input: { name: string; phone: string }
): Promise<Player> {
  const { data } = await api.post<Wrap<Player>>("/players", {
    data: {
      name: input.name.trim(),
      phone: input.phone.trim(),
      session: sessionDocumentId,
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
