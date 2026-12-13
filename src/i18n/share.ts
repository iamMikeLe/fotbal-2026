import type { Messages } from "../lib/useI18n";

// The share button and the text it sends. {count} is replaced with the spots left.
type ShareKey =
  | "share"
  | "shareFailed"
  | "dateTba"
  | "spotsLeftOne"
  | "spotsLeftFew"
  | "spotsLeftMany"
  | "noSpotsLeft";

export const shareMessages: Messages<ShareKey> = {
  en: {
    share: "Share",
    shareFailed: "Could not share the game",
    dateTba: "date TBA",
    spotsLeftOne: "{count} spot left",
    spotsLeftFew: "{count} spots left",
    spotsLeftMany: "{count} spots left",
    noSpotsLeft: "full",
  },
  cs: {
    share: "Sdílet",
    shareFailed: "Zápas se nepodařilo sdílet",
    dateTba: "termín upřesníme",
    spotsLeftOne: "zbývá {count} místo",
    spotsLeftFew: "zbývají {count} místa",
    spotsLeftMany: "zbývá {count} míst",
    noSpotsLeft: "obsazeno",
  },
};
