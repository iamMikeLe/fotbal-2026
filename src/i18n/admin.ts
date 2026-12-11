import type { Messages } from "../lib/useI18n";

// Admin bar.
type AdminKey = "adminMenu" | "sessions" | "unpaid" | "logOut";

export const admin: Messages<AdminKey> = {
  en: {
    adminMenu: "Admin",
    sessions: "Sessions",
    unpaid: "Unpaid",
    logOut: "Log out",
  },
  cs: {
    adminMenu: "Správa",
    sessions: "Zápasy",
    unpaid: "Neplatiči",
    logOut: "Odhlásit se",
  },
};
