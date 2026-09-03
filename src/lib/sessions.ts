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
// the second clause keeps dateless legacy sessions that were closed after a game
// was actually played from vanishing.
export function isPastGame(session: Session): boolean {
  return (
    isSessionPast(session) ||
    Boolean(!session.isOpen && session.mode && (session.teams?.length ?? 0) > 0)
  );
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

// ── Calendar (.ics) export ────────────────────────────────────────────────
const pad2 = (n: number) => n.toString().padStart(2, "0");

// ISO → "20260115T100000Z" (UTC basic format per RFC 5545)
function toIcsUtc(iso: string): string {
  const d = new Date(iso);
  return (
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}` +
    `T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
  );
}

// RFC 5545 §3.3.11 text escaping
function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function buildSessionIcs(session: Session, url: string): string {
  if (!session.date) return "";
  const start = session.date;
  // Default to 90 min if no explicit end time.
  const end =
    session.endDate ??
    new Date(new Date(start).getTime() + 90 * 60 * 1000).toISOString();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//fotbal-2026//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:session-${session.documentId}@fotbal-2026`,
    `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${icsEscape(session.title)}`,
    session.location ? `LOCATION:${icsEscape(session.location)}` : "",
    `URL:${url}`,
    `DESCRIPTION:${icsEscape(`Details: ${url}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.join("\r\n");
}

// Facebook/Messenger/Instagram etc. open links in an embedded in-app browser
// that blocks blob: downloads and the `download` attribute entirely — there's
// no way to make the native "Add to Calendar" flow work inside them.
export function isInAppBrowser(): boolean {
  const ua = navigator.userAgent || "";
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|MicroMessenger|TikTok/i.test(ua);
}

export function downloadSessionIcs(session: Session, url: string): void {
  const ics = buildSessionIcs(session, url);
  if (!ics) return;

  if (isInAppBrowser()) {
    // Blob/download-attribute downloads don't work in these webviews; a plain
    // data: URI navigation is the only thing with a chance of being handled
    // (and still may not work — the button shows a hint to open in a real browser).
    window.open(`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`, "_blank");
    return;
  }

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `${session.title.replace(/[^a-z0-9-]+/gi, "-") || "session"}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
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
