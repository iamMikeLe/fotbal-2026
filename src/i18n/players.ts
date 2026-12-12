import type { Messages } from "../lib/useI18n";

// Player stats page.
type PlayersKey =
  | "title"
  | "name"
  | "games"
  | "cancellations"
  | "unpaid"
  | "lastGame"
  | "noGames"
  | "noDate";

export const players: Messages<PlayersKey> = {
  en: {
    title: "Players",
    name: "Player",
    games: "Games",
    cancellations: "Canceled",
    unpaid: "Unpaid",
    lastGame: "Last game",
    noGames: "No past games yet.",
    noDate: "-",
  },
  cs: {
    title: "Hráči",
    name: "Hráč",
    games: "Zápasy",
    cancellations: "Zrušení",
    unpaid: "Neplaceno",
    lastGame: "Poslední zápas",
    noGames: "Zatím žádné odehrané zápasy.",
    noDate: "-",
  },
};
