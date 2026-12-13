import type { Messages } from "../lib/useI18n";

// Public session page: header, states, payment card and confirmation dialogs.
export type SessionKey =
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
  | "priceLabel"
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
  | "reregisterFailed"
  | "register"
  | "registering"
  | "registerFailed"
  | "nameLabel"
  | "phoneLabel"
  | "phoneHint"
  | "privacyShort"
  | "whyWeAsk"
  | "privacyLong"
  | "nameRequired"
  | "phoneRequired"
  | "phoneInvalid"
  | "nameTaken"
  | "joinWaitlist"
  | "joiningWaitlist"
  | "waitlistHint"
  | "youreOnWaitlist"
  | "leaveWaitlistTitle"
  | "leaveWaitlistDescriptionAfter"
  | "leaveWaitlistConfirm"
  | "leaveWaitlistFailed"
  | "youreIn"
  | "done"
  | "savedOnDevice"
  | "notYou";

export const sessionMessages: Messages<SessionKey> = {
  en: {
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
      "This session is full. Join the waitlist: if someone cancels, the first in line moves up automatically.",
    stateClosed:
      "Registration for this session is closed. Contact the organiser if you still want to play.",
    stateOver: "This game is over, so you can no longer register.",
    paymentTitle: "Payment info",
    paymentTitleBeforeGame: "Payment info (pay after the game)",
    priceLabel: "Price per player",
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
    register: "Register",
    registering: "Registering…",
    registerFailed: "Registration failed",
    nameLabel: "Name",
    phoneLabel: "Phone number",
    phoneHint: "9 digits, e.g. 771594729",
    privacyShort: "Your name is public. Your phone stays private.",
    whyWeAsk: "Why we ask",
    privacyLong:
      "Your name appears in the public roster below. Your phone number is kept private and visible only to the organizer. It is used so we can contact you about changes or cancellations, and as a personal confirmation when you mark your payment. After you register, your name and phone are also saved on this device only, so you don't have to retype them; \"Not you?\" removes them.",
    nameRequired: "Name is required",
    phoneRequired: "Phone number is required",
    phoneInvalid: "Phone must be exactly 9 digits (e.g. 771594729)",
    nameTaken: "This name is already registered",
    joinWaitlist: "Join the waitlist",
    joiningWaitlist: "Joining…",
    waitlistHint: "The session is full. You move up automatically when someone cancels, and your place shows on this page.",
    youreOnWaitlist: "You're on the waitlist, number {number}",
    leaveWaitlistTitle: "Leave the waitlist?",
    leaveWaitlistDescriptionAfter: "to confirm you want to leave the waitlist.",
    leaveWaitlistConfirm: "Leave the waitlist",
    leaveWaitlistFailed: "Could not leave the waitlist",
    youreIn: "You're in, number {number}",
    done: "Done",
    savedOnDevice: "Saved on this device:",
    notYou: "Not you?",
  },
  cs: {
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
      "Tato událost je plná. Zapište se na čekací listinu: když se někdo odhlásí, první v řadě automaticky postoupí.",
    stateClosed:
      "Přihlašování na tuto událost je uzavřeno. Chcete-li přesto hrát, kontaktujte organizátora.",
    stateOver: "Tato hra už skončila, takže se nelze přihlásit.",
    paymentTitle: "Platební údaje",
    paymentTitleBeforeGame: "Platební údaje (platí se po hře)",
    priceLabel: "Cena na hráče",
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
    register: "Přihlásit se",
    registering: "Přihlašování…",
    registerFailed: "Přihlášení se nezdařilo",
    nameLabel: "Jméno",
    phoneLabel: "Telefonní číslo",
    phoneHint: "9 číslic, např. 771594729",
    privacyShort: "Vaše jméno je veřejné. Telefon zůstává soukromý.",
    whyWeAsk: "Proč se ptáme",
    privacyLong:
      "Vaše jméno se zobrazí ve veřejném seznamu níže. Telefonní číslo zůstává soukromé a vidí ho jen organizátor. Slouží k tomu, abychom vás mohli kontaktovat při změnách nebo zrušení, a jako osobní potvrzení, když označíte platbu. Po přihlášení se jméno a telefon uloží také jen v tomto zařízení, abyste je nemuseli psát znovu; „Nejste to vy?“ je smaže.",
    nameRequired: "Zadejte jméno",
    phoneRequired: "Zadejte telefonní číslo",
    phoneInvalid: "Telefon musí mít přesně 9 číslic (např. 771594729)",
    nameTaken: "Toto jméno už je přihlášené",
    joinWaitlist: "Zapsat se na čekací listinu",
    joiningWaitlist: "Zapisování…",
    waitlistHint: "Událost je plná. Když se někdo odhlásí, automaticky postoupíte a své místo uvidíte na této stránce.",
    youreOnWaitlist: "Jste na čekací listině, pořadí {number}",
    leaveWaitlistTitle: "Opustit čekací listinu?",
    leaveWaitlistDescriptionAfter: "a potvrďte, že chcete čekací listinu opustit.",
    leaveWaitlistConfirm: "Opustit čekací listinu",
    leaveWaitlistFailed: "Čekací listinu se nepodařilo opustit",
    youreIn: "Jste v tom, místo číslo {number}",
    done: "Hotovo",
    savedOnDevice: "Uloženo v tomto zařízení:",
    notYou: "Nejste to vy?",
  },
};
