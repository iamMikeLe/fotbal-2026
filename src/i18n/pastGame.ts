import type { Messages } from "../lib/useI18n";

// Past game page: recap, payment settling and the player lists.
export type PastGameKey =
  | "back"
  | "matchRecap"
  | "watchMatch"
  | "payHint"
  | "players"
  | "paidCount"
  | "unpaidCount"
  | "unpaid"
  | "paid"
  | "markPaid"
  | "bailed"
  | "canceled";

export const pastGame: Messages<PastGameKey> = {
  en: {
    back: "Back",
    matchRecap: "Match recap",
    watchMatch: "Watch full match",
    payHint: "Still owe for this game? Pay here, then find your name below and tap “Mark paid”.",
    players: "Players",
    paidCount: "paid",
    unpaidCount: "unpaid",
    unpaid: "Unpaid",
    paid: "Paid",
    markPaid: "Mark paid",
    bailed: "Wall of Shame — bailed",
    canceled: "Canceled",
  },
  cs: {
    back: "Zpět",
    matchRecap: "Shrnutí zápasu",
    watchMatch: "Přehrát celý zápas",
    payHint:
      "Ještě dlužíte za tuto hru? Zaplaťte zde, pak najděte své jméno níže a klepněte na „Označit zaplaceno“.",
    players: "Hráči",
    paidCount: "zaplaceno",
    unpaidCount: "nezaplaceno",
    unpaid: "Nezaplaceno",
    paid: "Zaplaceno",
    markPaid: "Označit zaplaceno",
    bailed: "Lavička hanby — vycouvali",
    canceled: "Zrušeno",
  },
};
