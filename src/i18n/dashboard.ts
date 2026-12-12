import type { Messages } from "../lib/useI18n";

// Admin dashboard: session list, create form, delete dialog and the copy-link button.
type DashboardKey =
  | "sessions"
  | "upcoming"
  | "past"
  | "noSessions"
  | "newSession"
  | "statusOpen"
  | "statusClosed"
  | "statusFull"
  | "players"
  | "unpaid"
  | "noDate"
  | "noLocation"
  | "delete"
  | "deleteSession"
  | "deleteMessage"
  | "deleteFailed"
  | "cancel"
  | "copyLink"
  | "copied"
  | "copyFailed"
  | "createTitle"
  | "title"
  | "start"
  | "end"
  | "location"
  | "capacity"
  | "capacityInvalid"
  | "paymentInfo"
  | "paymentNew"
  | "paymentQrOnly"
  | "paymentSaved"
  | "paymentQr"
  | "savedQr"
  | "usingSelectedQr"
  | "clear"
  | "paymentNotes"
  | "createSession"
  | "creating"
  | "createFailed";

export const dashboardMessages: Messages<DashboardKey> = {
  en: {
    sessions: "Sessions",
    upcoming: "Upcoming",
    past: "Past",
    noSessions: "No sessions yet.",
    newSession: "New session",
    statusOpen: "Open",
    statusClosed: "Closed",
    statusFull: "Full",
    players: "players",
    unpaid: "unpaid",
    noDate: "No date",
    noLocation: "No location",
    delete: "Delete",
    deleteSession: "Delete session?",
    deleteMessage: "“{title}” and its players will be removed. This can't be undone.",
    deleteFailed: "Could not delete the session",
    cancel: "Cancel",
    copyLink: "Copy link",
    copied: "Copied",
    copyFailed: "Could not copy the link",
    createTitle: "Create new session",
    title: "Title",
    start: "Start",
    end: "End",
    location: "Location",
    capacity: "Capacity",
    capacityInvalid: "Capacity must be a number from 1 to 50",
    paymentInfo: "Payment info",
    paymentNew: "New (type manually)",
    paymentQrOnly: "QR code only",
    paymentSaved: "Saved payment",
    paymentQr: "Payment QR code",
    savedQr: "Saved QR",
    usingSelectedQr: "Using selected QR",
    clear: "Clear",
    paymentNotes: "Payment notes (IBAN, notes...)",
    createSession: "Create session",
    creating: "Creating…",
    createFailed: "Could not create the session",
  },
  cs: {
    sessions: "Zápasy",
    upcoming: "Nadcházející",
    past: "Minulé",
    noSessions: "Zatím žádné zápasy.",
    newSession: "Nový zápas",
    statusOpen: "Otevřeno",
    statusClosed: "Zavřeno",
    statusFull: "Plno",
    players: "hráčů",
    unpaid: "nezaplaceno",
    noDate: "Bez data",
    noLocation: "Bez místa",
    delete: "Smazat",
    deleteSession: "Smazat zápas?",
    deleteMessage: "„{title}“ a jeho hráči budou odstraněni. Tuto akci nelze vrátit.",
    deleteFailed: "Zápas se nepodařilo smazat",
    cancel: "Zrušit",
    copyLink: "Kopírovat odkaz",
    copied: "Zkopírováno",
    copyFailed: "Odkaz se nepodařilo zkopírovat",
    createTitle: "Vytvořit nový zápas",
    title: "Název",
    start: "Začátek",
    end: "Konec",
    location: "Místo",
    capacity: "Kapacita",
    capacityInvalid: "Kapacita musí být číslo od 1 do 50",
    paymentInfo: "Platební údaje",
    paymentNew: "Nové (zadat ručně)",
    paymentQrOnly: "Pouze QR kód",
    paymentSaved: "Uložená platba",
    paymentQr: "QR kód k platbě",
    savedQr: "Uložený QR kód",
    usingSelectedQr: "Použit vybraný QR kód",
    clear: "Zrušit výběr",
    paymentNotes: "Poznámka k platbě (IBAN, ...)",
    createSession: "Vytvořit zápas",
    creating: "Vytváření…",
    createFailed: "Zápas se nepodařilo vytvořit",
  },
};
