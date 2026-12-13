import type { Messages } from "../lib/useI18n";

// Browser tab names for screens that have no title of their own. Session pages
// use the session's title; a missing game uses `common.gameNotFound`.
type TitlesKey = "login" | "sessions" | "players" | "unpaid" | "game" | "pageNotFound";

export const titles: Messages<TitlesKey> = {
  en: {
    login: "Admin login",
    sessions: "Sessions",
    players: "Players",
    unpaid: "Unpaid",
    game: "Game",
    pageNotFound: "Page not found",
  },
  cs: {
    login: "Přihlášení správce",
    sessions: "Zápasy",
    players: "Hráči",
    unpaid: "Neplatiči",
    game: "Zápas",
    pageNotFound: "Stránka nenalezena",
  },
};
