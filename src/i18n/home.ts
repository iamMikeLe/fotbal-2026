import type { Messages } from "../lib/useI18n";

// Home page: next-game card and past games.
export type HomeKey =
  | "nextGame"
  | "pastGames"
  | "noPastGames"
  | "dateTba"
  | "badgeOpen"
  | "badgeFull"
  | "badgeClosed"
  | "registered"
  | "placesLeftOne"
  | "placesLeftFew"
  | "placesLeftMany"
  | "registerNow"
  | "viewSession"
  | "video"
  | "paid";

// {count}, {paid} and {total} are filled in by the page.
export const homeMessages: Messages<HomeKey> = {
  en: {
    nextGame: "Next game",
    pastGames: "Past games",
    noPastGames: "No past sessions yet.",
    dateTba: "Date TBA",
    badgeOpen: "Open",
    badgeFull: "Full",
    badgeClosed: "Registration closed",
    registered: "registered",
    placesLeftOne: "{count} place left",
    placesLeftFew: "{count} places left",
    placesLeftMany: "{count} places left",
    registerNow: "Register now",
    viewSession: "View session",
    video: "video",
    paid: "{paid}/{total} paid",
  },
  cs: {
    nextGame: "Další zápas",
    pastGames: "Minulé zápasy",
    noPastGames: "Zatím žádné minulé zápasy.",
    dateTba: "Datum bude upřesněno",
    badgeOpen: "Otevřeno",
    badgeFull: "Plno",
    badgeClosed: "Registrace uzavřena",
    registered: "přihlášeno",
    placesLeftOne: "Zbývá {count} místo",
    placesLeftFew: "Zbývají {count} místa",
    placesLeftMany: "Zbývá {count} míst",
    registerNow: "Přihlásit se",
    viewSession: "Zobrazit zápas",
    video: "video",
    paid: "{paid}/{total} zaplaceno",
  },
};
