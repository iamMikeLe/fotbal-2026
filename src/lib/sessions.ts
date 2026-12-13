import { api, uploadApi } from "./api";
import type { Player, Session } from "../types";
import type { Language } from "./useI18n";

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
  price?: number; // whole crowns; left out when the session has none
};

// Price field text -> whole crowns. Empty means no price (value null).
export function parsePrice(text: string): { valid: boolean; value: number | null } {
  const trimmed = text.trim();
  if (trimmed === "") return { valid: true, value: null };
  return /^\d+$/.test(trimmed)
    ? { valid: true, value: Number(trimmed) }
    : { valid: false, value: null };
}

// "150 Kč" (grouped by the language: "1,500 Kč" / "1 500 Kč").
export function formatPrice(amount: number, language: Language): string {
  const number = new Intl.NumberFormat(language === "cs" ? "cs-CZ" : "en-GB", {
    maximumFractionDigits: 0,
  }).format(amount);
  return number + "\u00a0Kč";
}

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

// A start or end moved 7 days on the calendar, keeping the local wall-clock time
// (18:00 stays 18:00 across a daylight-saving change). Returns a datetime-local string.
function weekLater(iso?: string | null): string | undefined {
  if (!iso) return undefined;
  const moved = new Date(iso);
  if (isNaN(moved.getTime())) return undefined;
  moved.setDate(moved.getDate() + 7);
  return isoToLocal(moved.toISOString());
}

// The input for next week's game: same details, payment info (QR and price included),
// start and end a week later. A missing date or end stays missing. Players are not copied.
export function nextWeekInput(session: Session): CreateSessionInput {
  return {
    title: session.title,
    date: weekLater(session.date),
    endDate: weekLater(session.endDate),
    location: session.location ?? undefined,
    capacity: session.capacity,
    paymentInfo: session.paymentInfo ?? undefined,
    paymentQrId: session.paymentQr?.id,
    price: session.price ?? undefined,
  };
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
      // Only sent when set, so a server without the field never sees it.
      ...(input.price !== undefined && { price: input.price }),
      isOpen: true,
      paymentQr: input.paymentQrId ?? null,
    },
  };
  const { data } = await api.post<Wrap<Session>>("/sessions", payload, {
    params: { populate: "*" },
  });
  return data.data;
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

// The people waiting for a place in a full session, first in line first (the order the server promotes in).
export function waitlistQueue(players: Player[]): Player[] {
  return players
    .filter((p) => !p.canceled && p.waitlisted)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// Players who hold a place (didn't cancel, not queued), and how many of them paid.
export function paidCounts(session: Session): { paid: number; total: number } {
  const players = (session.players ?? []).filter((p) => !p.canceled && !p.waitlisted);
  return { paid: players.filter((p) => p.paid).length, total: players.length };
}

// Format a session's date/time for display, e.g. "Fri 11 Dec · 18:00–19:30" (English) or
// "Pá 11. 12. · 18:00–19:30" (Czech). A same-day range shows the date once; no seconds.
export function formatSessionWhen(
  date?: string | null,
  endDate?: string | null,
  fallback = "no date",
  language: Language = "en",
): string {
  if (!date) return fallback;
  const locale = language === "cs" ? "cs-CZ" : "en-GB";
  const part = (d: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { hourCycle: "h23", ...options }).format(d);
  const dayMonth: Intl.DateTimeFormatOptions =
    language === "cs" ? { day: "numeric", month: "numeric" } : { day: "numeric", month: "short" };
  const day = (d: Date) => {
    const weekday = part(d, { weekday: "short" });
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${part(d, dayMonth)}`;
  };
  const time = (d: Date) => part(d, { hour: "2-digit", minute: "2-digit" });

  const start = new Date(date);
  if (!endDate) return `${day(start)} · ${time(start)}`;
  const end = new Date(endDate);
  if (start.toDateString() === end.toDateString()) {
    return `${day(start)} · ${time(start)}–${time(end)}`;
  }
  return `${day(start)} · ${time(start)} – ${day(end)} · ${time(end)}`;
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
      | "price"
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
