import type { Messages } from "../lib/useI18n";

// Unpaid page. Placeholders ({count}, {name}, {query}) are filled by the page.
export type DebtsKey =
  | "title"
  | "pastSessionsOne"
  | "pastSessionsFew"
  | "pastSessionsOther"
  | "playersOne"
  | "playersFew"
  | "playersOther"
  | "entriesOne"
  | "entriesFew"
  | "entriesOther"
  | "totalOutstanding"
  | "owes"
  | "searchPlaceholder"
  | "searchLabel"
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
    pastSessionsOne: "Across {count} past session",
    pastSessionsFew: "Across {count} past sessions",
    pastSessionsOther: "Across {count} past sessions",
    playersOne: "{count} player",
    playersFew: "{count} players",
    playersOther: "{count} players",
    entriesOne: "{count} unpaid entry",
    entriesFew: "{count} unpaid entries",
    entriesOther: "{count} unpaid entries",
    totalOutstanding: "Total outstanding: {amount}",
    owes: "Owes {amount}",
    searchPlaceholder: "Search name or phone…",
    searchLabel: "Search unpaid players",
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
    pastSessionsOne: "Za {count} odehraný zápas",
    pastSessionsFew: "Za {count} odehrané zápasy",
    pastSessionsOther: "Za {count} odehraných zápasů",
    playersOne: "{count} hráč",
    playersFew: "{count} hráči",
    playersOther: "{count} hráčů",
    entriesOne: "{count} nezaplacená platba",
    entriesFew: "{count} nezaplacené platby",
    entriesOther: "{count} nezaplacených plateb",
    totalOutstanding: "Celkem k zaplacení: {amount}",
    owes: "Dluží {amount}",
    searchPlaceholder: "Hledat jméno nebo telefon…",
    searchLabel: "Hledat mezi neplatiči",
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
