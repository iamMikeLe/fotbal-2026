import { api, uploadApi } from "./api";
import type { Session } from "../types";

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
  endDate?: string;
  location?: string;
  capacity?: number;
  paymentInfo?: string;
  paymentQrId?: number; // uploaded media id
};

// datetime-local strings have no timezone — treat as local and emit proper UTC ISO
export function localToISO(v?: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

// Inverse of localToISO — ISO -> a datetime-local input's local-time string.
export function isoToLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function createSession(input: CreateSessionInput): Promise<Session> {
  const payload = {
    data: {
      title: input.title,
      date: localToISO(input.date),
      endDate: localToISO(input.endDate),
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

// Czech weekday name (pondělí, úterý, …) — capitalized.
function czechWeekday(d: Date): string {
  const name = new Intl.DateTimeFormat("cs-CZ", { weekday: "long" }).format(d);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Whether a location string looks like a clickable URL (bare domains like
// "maps.app.goo.gl/xyz" count too, not just ones with an explicit scheme).
export function isUrlLike(location: string): boolean {
  const trimmed = location.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(trimmed);
}

// A session moves to "past" once its end (or start, if no end) time has elapsed,
// regardless of whether it was ever explicitly closed.
export function isSessionPast(session: Pick<Session, "date" | "endDate">): boolean {
  const ref = session.endDate ?? session.date;
  if (!ref) return false;
  return new Date(ref).getTime() < Date.now();
}

// Whether a session belongs in the "past games" list. Time is the primary rule;
// the second clause keeps closed dateless sessions from vanishing.
export function isPastGame(session: Session): boolean {
  return isSessionPast(session) || (!session.isOpen && !session.date);
}

// Upcoming games (soonest first, dateless last) and past games (newest first).
// A closed session that hasn't happened yet stays upcoming.
export function splitGames(sessions: Session[]): { upcoming: Session[]; past: Session[] } {
  const time = (s: Session) => (s.date ? new Date(s.date).getTime() : null);
  const upcoming = sessions
    .filter((s) => !isPastGame(s))
    .sort((a, b) => {
      const at = time(a);
      const bt = time(b);
      if (at === null || bt === null) return (at === null ? 1 : 0) - (bt === null ? 1 : 0);
      return at - bt;
    });
  const past = sessions
    .filter(isPastGame)
    .sort((a, b) => (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt));
  return { upcoming, past };
}

// Players who still hold a spot (didn't cancel), and how many of them paid.
export function paidCounts(session: Session): { paid: number; total: number } {
  const players = (session.players ?? []).filter((p) => !p.canceled);
  return { paid: players.filter((p) => p.paid).length, total: players.length };
}

// Format a session's date/time for display. Same-day range shows date once.
// Prepends the Czech weekday name everywhere.
export function formatSessionWhen(
  date?: string | null,
  endDate?: string | null,
  fallback = "no date",
): string {
  if (!date) return fallback;
  const start = new Date(date);
  if (!endDate) return `${czechWeekday(start)} · ${start.toLocaleString()}`;
  const end = new Date(endDate);
  const timeOpts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  if (start.toDateString() === end.toDateString()) {
    return `${czechWeekday(start)} · ${start.toLocaleDateString()} · ${start.toLocaleTimeString([], timeOpts)} – ${end.toLocaleTimeString([], timeOpts)}`;
  }
  return `${czechWeekday(start)} · ${start.toLocaleString()} – ${czechWeekday(end)} · ${end.toLocaleString()}`;
}

export async function deleteSession(documentId: string): Promise<void> {
  await api.delete(`/sessions/${documentId}`);
}

export async function updateSession(
  documentId: string,
  patch: Partial<
    Pick<
      Session,
      | "isOpen"
      | "title"
      | "location"
      | "date"
      | "endDate"
      | "paymentInfo"
      | "fullVideoUrl"
      | "description"
      | "capacity"
    >
  > & { paymentQr?: number | null }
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
