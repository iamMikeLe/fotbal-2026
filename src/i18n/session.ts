import type { Messages } from "../lib/useI18n";

// Public session page: header, states, payment card and confirmation dialogs.
export type SessionKey =
  | "notFound"
  | "dateTba"
  | "locationTba"
  | "map"
  | "addToCalendar"
  | "inAppBrowserNote"
  | "registered"
  | "badgeClosed"
  | "badgeFull"
  | "badgeOver"
  | "stateFull"
  | "stateClosed"
  | "stateOver"
  | "paymentTitle"
  | "paymentTitleBeforeGame"
  | "paymentHint"
  | "copy"
  | "copied"
  | "paymentQrAlt"
  | "payTitle"
  | "payDescriptionBefore"
  | "payDescriptionAfter"
  | "cancelAction"
  | "confirm"
  | "confirming"
  | "payFailed"
  | "cancelTitle"
  | "cancelDescriptionBefore"
  | "cancelDescriptionAfter"
  | "back"
  | "cancelConfirm"
  | "canceling"
  | "cancelFailed"
  | "reregisterTitle"
  | "reregisterDescriptionBefore"
  | "reregisterDescriptionAfter"
  | "reregisterConfirm"
  | "reregisterFailed";

export const sessionMessages: Messages<SessionKey> = {
  en: {
    notFound: "Session not found.",
    dateTba: "Date TBA",
    locationTba: "Location TBA",
    map: "Map",
    addToCalendar: "Add to calendar",
    inAppBrowserNote:
      "Calendar download doesn't work in the Facebook/Messenger/Instagram in-app browser. Tap ⋯ (or the share icon) and choose \"Open in browser\" first.",
    registered: "registered",
    badgeClosed: "closed",
    badgeFull: "full",
    badgeOver: "over",
    stateFull:
      "This session is full. If someone cancels, a place opens up here, so check back later.",
    stateClosed:
      "Registration for this session is closed. Contact the organiser if you still want to play.",
    stateOver: "This game is over, so you can no longer register.",
    paymentTitle: "Payment info",
    paymentTitleBeforeGame: "Payment info (pay after the game)",
    paymentHint:
      "After paying, open the ⋮ menu by your name and choose “Mark paid”. You will be asked for the phone number you registered with.",
    copy: "Copy",
    copied: "Copied",
    paymentQrAlt: "Payment QR",
    payTitle: "Confirm payment",
    payDescriptionBefore: "Enter the phone number you used when registering as",
    payDescriptionAfter: ". This is only to confirm it is really you.",
    cancelAction: "Cancel",
    confirm: "Confirm",
    confirming: "Confirming…",
    payFailed: "Could not mark as paid",
    cancelTitle: "Cancel your spot?",
    cancelDescriptionBefore: "Enter the phone number you used when registering as",
    cancelDescriptionAfter:
      "to confirm you no longer want to come. You can re-register later from the \"Wall of Shame\" list below if you change your mind.",
    back: "Back",
    cancelConfirm: "Confirm cancellation",
    canceling: "Canceling…",
    cancelFailed: "Could not cancel registration",
    reregisterTitle: "Re-register?",
    reregisterDescriptionBefore: "Enter the phone number you originally registered with as",
    reregisterDescriptionAfter: "to confirm your spot again.",
    reregisterConfirm: "Confirm re-registration",
    reregisterFailed: "Could not re-register",
  },
  cs: {
    notFound: "Událost nebyla nalezena.",
    dateTba: "Datum bude upřesněno",
    locationTba: "Místo bude upřesněno",
    map: "Mapa",
    addToCalendar: "Přidat do kalendáře",
    inAppBrowserNote:
      "Stažení do kalendáře nefunguje v prohlížeči uvnitř Facebooku, Messengeru a Instagramu. Klepněte na ⋯ (nebo ikonu sdílení) a nejdřív zvolte „Otevřít v prohlížeči“.",
    registered: "přihlášeno",
    badgeClosed: "uzavřeno",
    badgeFull: "plno",
    badgeOver: "skončilo",
    stateFull:
      "Tato událost je plná. Když se někdo odhlásí, místo se tu uvolní, takže se podívejte později.",
    stateClosed:
      "Přihlašování na tuto událost je uzavřeno. Chcete-li přesto hrát, kontaktujte organizátora.",
    stateOver: "Tato hra už skončila, takže se nelze přihlásit.",
    paymentTitle: "Platební údaje",
    paymentTitleBeforeGame: "Platební údaje (platí se po hře)",
    paymentHint:
      "Po zaplacení otevřete u svého jména nabídku ⋮ a zvolte „Označit jako zaplaceno“. Budete požádáni o telefonní číslo, se kterým jste se přihlásili.",
    copy: "Kopírovat",
    copied: "Zkopírováno",
    paymentQrAlt: "QR kód pro platbu",
    payTitle: "Potvrdit platbu",
    payDescriptionBefore: "Zadejte telefonní číslo, se kterým jste se přihlásili jako",
    payDescriptionAfter: ". Slouží jen k ověření, že jste to opravdu vy.",
    cancelAction: "Zrušit",
    confirm: "Potvrdit",
    confirming: "Potvrzování…",
    payFailed: "Platbu se nepodařilo označit",
    cancelTitle: "Zrušit své místo?",
    cancelDescriptionBefore: "Zadejte telefonní číslo, se kterým jste se přihlásili jako",
    cancelDescriptionAfter:
      "a potvrďte, že už nechcete přijít. Když si to rozmyslíte, můžete se znovu přihlásit ze seznamu „Lavička hanby“ níže.",
    back: "Zpět",
    cancelConfirm: "Potvrdit zrušení",
    canceling: "Rušení…",
    cancelFailed: "Přihlášku se nepodařilo zrušit",
    reregisterTitle: "Přihlásit znovu?",
    reregisterDescriptionBefore: "Zadejte telefonní číslo, se kterým jste se původně přihlásili jako",
    reregisterDescriptionAfter: "a potvrďte své místo znovu.",
    reregisterConfirm: "Potvrdit nové přihlášení",
    reregisterFailed: "Nové přihlášení se nezdařilo",
  },
};
