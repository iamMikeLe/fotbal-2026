import type { Session } from "../types";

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
