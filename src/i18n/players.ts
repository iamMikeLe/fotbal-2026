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
  | "noDate"
  | "loadFailed";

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
    loadFailed: "Could not load the players. Try again later.",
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
    loadFailed: "Hráče se nepodařilo načíst. Zkuste to později.",
  },
};
