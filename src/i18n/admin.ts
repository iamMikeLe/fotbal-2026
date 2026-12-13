import type { Messages } from "../lib/useI18n";

// Admin bar and the copy-link button.
type AdminKey =
  | "adminMenu"
  | "sessions"
  | "unpaid"
  | "players"
  | "logOut"
  | "copyLink"
  | "copied"
  | "copyFailed";

export const admin: Messages<AdminKey> = {
  en: {
    adminMenu: "Admin",
    sessions: "Sessions",
    unpaid: "Unpaid",
    players: "Players",
    logOut: "Log out",
    copyLink: "Copy link",
    copied: "Copied",
    copyFailed: "Could not copy the link",
  },
  cs: {
    adminMenu: "Správa",
    sessions: "Zápasy",
    unpaid: "Neplatiči",
    players: "Hráči",
    logOut: "Odhlásit se",
    copyLink: "Kopírovat odkaz",
    copied: "Zkopírováno",
    copyFailed: "Odkaz se nepodařilo zkopírovat",
  },
};
