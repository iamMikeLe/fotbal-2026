import type { Messages } from "../lib/useI18n";

// Admin session page: switch, details form, after-game form, player list, dialogs.
type AdminSessionKey =
  | "noLocation"
  | "noDate"
  | "openSwitch"
  | "openSwitchOpen"
  | "openSwitchClosed"
  | "updateFailed"
  | "createNext"
  | "creatingNext"
  | "createNextFailed"
  | "detailsHeading"
  | "title"
  | "start"
  | "end"
  | "location"
  | "capacity"
  | "capacityInvalid"
  | "price"
  | "priceInvalid"
  | "paymentInfo"
  | "paymentQr"
  | "paymentQrAlt"
  | "removeQr"
  | "saveDetails"
  | "saving"
  | "saveDetailsFailed"
  | "afterGameHeading"
  | "videoLabel"
  | "videoPlaceholder"
  | "recapLabel"
  | "recapHint"
  | "recapPlaceholder"
  | "save"
  | "saveAfterGameFailed"
  | "addPlayerHeading"
  | "addPlayerName"
  | "addPlayerPhone"
  | "addPlayerSubmit"
  | "addingPlayer"
  | "addNameRequired"
  | "addPhoneInvalid"
  | "addPlayerFailed"
  | "playerAdded"
  | "cannotAddClosed"
  | "cannotAddFull"
  | "players"
  | "nobodyRegistered"
  | "waitlistSection"
  | "cancelledSection"
  | "cancelledBadge"
  | "noPhone"
  | "paid"
  | "markPaid"
  | "markUnpaid"
  | "remove"
  | "removeTitle"
  | "removeMessage"
  | "removeFailed"
  | "paymentFailed"
  | "cancel"
  | "leaveTitle"
  | "leaveMessage"
  | "leave"
  | "stay";

export const adminSession: Messages<AdminSessionKey> = {
  en: {
    noLocation: "No location",
    noDate: "No date",
    openSwitch: "Open for sign-ups",
    openSwitchOpen: "Open",
    openSwitchClosed: "Closed",
    updateFailed: "Could not update the session",
    createNext: "Create next week's",
    creatingNext: "Creating…",
    createNextFailed: "Could not create next week's game",
    detailsHeading: "Session details",
    title: "Title",
    start: "Start",
    end: "End",
    location: "Location",
    capacity: "Capacity",
    capacityInvalid: "Capacity must be a number from 1 to 50",
    price: "Price per player (Kč)",
    priceInvalid: "Price must be a whole number of crowns, 0 or more",
    paymentInfo: "Payment info (IBAN, notes...)",
    paymentQr: "Payment QR",
    paymentQrAlt: "Payment QR",
    removeQr: "Remove QR",
    saveDetails: "Save details",
    saving: "Saving…",
    saveDetailsFailed: "Could not save the details",
    afterGameHeading: "After the game",
    videoLabel: "Full match video (YouTube link)",
    videoPlaceholder: "https://youtube.com/watch?v=...",
    recapLabel: "Match recap",
    recapHint: "Shown on the past game page",
    recapPlaceholder: "Write a short summary of what happened in this session…",
    save: "Save",
    saveAfterGameFailed: "Could not save the video link and recap",
    addPlayerHeading: "Add player",
    addPlayerName: "Name",
    addPlayerPhone: "Phone (9 digits)",
    addPlayerSubmit: "Add player",
    addingPlayer: "Adding…",
    addNameRequired: "Enter a name",
    addPhoneInvalid: "Phone must be exactly 9 digits",
    addPlayerFailed: "Could not add the player",
    playerAdded: "{name} added",
    cannotAddClosed: "This session is closed. Reopen the session to add players.",
    cannotAddFull: "{taken} of {capacity} places are taken. Raise the capacity to add players.",
    players: "Players",
    nobodyRegistered: "Nobody registered yet.",
    waitlistSection: "Waitlist",
    cancelledSection: "Cancelled",
    cancelledBadge: "cancelled",
    noPhone: "no phone",
    paid: "Paid",
    markPaid: "Mark paid",
    markUnpaid: "Mark as unpaid",
    remove: "Remove",
    removeTitle: "Remove player",
    removeMessage: "Remove {name}?",
    removeFailed: "Could not remove the player",
    paymentFailed: "Could not update the payment",
    cancel: "Cancel",
    leaveTitle: "Leave this page?",
    leaveMessage: "You have unsaved changes. If you leave now, they are lost.",
    leave: "Leave",
    stay: "Stay",
  },
  cs: {
    noLocation: "Bez místa",
    noDate: "Bez data",
    openSwitch: "Otevřeno pro přihlášky",
    openSwitchOpen: "Otevřeno",
    openSwitchClosed: "Zavřeno",
    updateFailed: "Zápas se nepodařilo upravit",
    createNext: "Vytvořit na příští týden",
    creatingNext: "Vytvářím…",
    createNextFailed: "Zápas na příští týden se nepodařilo vytvořit",
    detailsHeading: "Údaje o zápase",
    title: "Název",
    start: "Začátek",
    end: "Konec",
    location: "Místo",
    capacity: "Kapacita",
    capacityInvalid: "Kapacita musí být číslo od 1 do 50",
    price: "Cena na hráče (Kč)",
    priceInvalid: "Cena musí být celé číslo korun, 0 nebo více",
    paymentInfo: "Platební údaje (IBAN, poznámky...)",
    paymentQr: "QR platba",
    paymentQrAlt: "QR platba",
    removeQr: "Odebrat QR",
    saveDetails: "Uložit údaje",
    saving: "Ukládám…",
    saveDetailsFailed: "Údaje se nepodařilo uložit",
    afterGameHeading: "Po zápase",
    videoLabel: "Celý zápas na videu (odkaz na YouTube)",
    videoPlaceholder: "https://youtube.com/watch?v=...",
    recapLabel: "Shrnutí zápasu",
    recapHint: "Zobrazí se na stránce odehraného zápasu",
    recapPlaceholder: "Napiš krátké shrnutí, jak zápas dopadl…",
    save: "Uložit",
    saveAfterGameFailed: "Odkaz na video a shrnutí se nepodařilo uložit",
    addPlayerHeading: "Přidat hráče",
    addPlayerName: "Jméno",
    addPlayerPhone: "Telefon (9 číslic)",
    addPlayerSubmit: "Přidat hráče",
    addingPlayer: "Přidávám…",
    addNameRequired: "Zadej jméno",
    addPhoneInvalid: "Telefon musí mít přesně 9 číslic",
    addPlayerFailed: "Hráče se nepodařilo přidat",
    playerAdded: "Hráč {name} přidán",
    cannotAddClosed: "Zápas je zavřený. Pro přidání hráčů ho znovu otevři.",
    cannotAddFull: "Obsazeno {taken} z {capacity} míst. Pro přidání hráčů zvyš kapacitu.",
    players: "Hráči",
    nobodyRegistered: "Zatím se nikdo nepřihlásil.",
    waitlistSection: "Čekací listina",
    cancelledSection: "Odhlášení",
    cancelledBadge: "odhlášen",
    noPhone: "bez telefonu",
    paid: "Zaplaceno",
    markPaid: "Označit zaplaceno",
    markUnpaid: "Označit jako nezaplaceno",
    remove: "Odebrat",
    removeTitle: "Odebrat hráče",
    removeMessage: "Odebrat hráče {name}?",
    removeFailed: "Hráče se nepodařilo odebrat",
    paymentFailed: "Platbu se nepodařilo upravit",
    cancel: "Zrušit",
    leaveTitle: "Opustit stránku?",
    leaveMessage: "Máš neuložené změny. Když odejdeš, budou ztraceny.",
    leave: "Odejít",
    stay: "Zůstat",
  },
};
