import type { Messages } from "../lib/useI18n";

// Unpaid page. Placeholders ({count}, {name}, {query}) are filled by the page.
type DebtsKey =
  | "title"
  | "pastSessions"
  | "playersOne"
  | "playersMany"
  | "entriesOne"
  | "entriesMany"
  | "searchPlaceholder"
  | "markPaid"
  | "markPaidFailed"
  | "noPhone"
  | "allPaid"
  | "noOutstanding"
  | "noMatch"
  | "noDate"
  | "remind"
  | "remindBySms"
  | "remindByWhatsapp"
  | "reminderIntro"
  | "reminderOutro";

export const debts: Messages<DebtsKey> = {
  en: {
    title: "Unpaid",
    pastSessions: "Across {count} past sessions",
    playersOne: "{count} player",
    playersMany: "{count} players",
    entriesOne: "{count} unpaid entry",
    entriesMany: "{count} unpaid entries",
    searchPlaceholder: "Search name or phone…",
    markPaid: "Mark paid",
    markPaidFailed: "Could not mark as paid",
    noPhone: "no phone",
    allPaid: "Everyone has paid",
    noOutstanding: "No outstanding payments.",
    noMatch: "No one matches “{query}”.",
    noDate: "no date",
    remind: "Remind",
    remindBySms: "SMS",
    remindByWhatsapp: "WhatsApp",
    reminderIntro: "Hi {name}, a reminder that you still owe for these games:",
    reminderOutro: "Thanks!",
  },
  cs: {
    title: "Neplatiči",
    pastSessions: "Za {count} odehraných zápasů",
    playersOne: "{count} hráč",
    playersMany: "{count} hráčů",
    entriesOne: "{count} nezaplacená platba",
    entriesMany: "{count} nezaplacených plateb",
    searchPlaceholder: "Hledat jméno nebo telefon…",
    markPaid: "Zaplaceno",
    markPaidFailed: "Nepodařilo se označit jako zaplaceno",
    noPhone: "bez telefonu",
    allPaid: "Všichni zaplatili",
    noOutstanding: "Žádné dlužné platby.",
    noMatch: "Nikdo neodpovídá „{query}“.",
    noDate: "bez data",
    remind: "Připomenout",
    remindBySms: "SMS",
    remindByWhatsapp: "WhatsApp",
    reminderIntro: "Ahoj {name}, připomínám, že ještě dlužíš za tyto zápasy:",
    reminderOutro: "Díky!",
  },
};
