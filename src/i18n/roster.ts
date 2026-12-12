import type { Messages } from "../lib/useI18n";

// Player roster on the public session page.
type RosterKey =
  | "players"
  | "firstToRegister"
  | "paid"
  | "actionsFor"
  | "markPaid"
  | "cantCome"
  | "bailed"
  | "reregister"
  | "you"
  | "iPaid"
  | "iCantCome"
  | "waitlist"
  | "leaveWaitlist";

export const roster: Messages<RosterKey> = {
  en: {
    players: "Players",
    firstToRegister: "Be the first to register.",
    paid: "Paid",
    actionsFor: "Actions for",
    markPaid: "Mark paid",
    cantCome: "Can't come",
    bailed: "Wall of Shame — bailed",
    reregister: "Re-register",
    you: "You",
    iPaid: "I paid",
    iCantCome: "I can't come",
    waitlist: "Waitlist",
    leaveWaitlist: "Leave the waitlist",
  },
  cs: {
    players: "Hráči",
    firstToRegister: "Buďte první, kdo se přihlásí.",
    paid: "Zaplaceno",
    actionsFor: "Akce pro",
    markPaid: "Označit jako zaplaceno",
    cantCome: "Nemůžu přijít",
    bailed: "Lavička hanby — vycouvali",
    reregister: "Přihlásit znovu",
    you: "Vy",
    iPaid: "Zaplatil/a jsem",
    iCantCome: "Nemůžu přijít",
    waitlist: "Čekací listina",
    leaveWaitlist: "Opustit čekací listinu",
  },
};
