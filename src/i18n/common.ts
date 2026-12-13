import type { Messages } from "../lib/useI18n";

// Header, admin login, auth guard and the shared error states.
type CommonKey =
  | "brand"
  | "language"
  | "loading"
  | "loginTitle"
  | "identifierLabel"
  | "passwordLabel"
  | "signIn"
  | "signingIn"
  | "loginFailed"
  | "close"
  | "retry"
  | "backHome"
  | "loadFailed"
  | "gameNotFound"
  | "pageNotFound";

export const common: Messages<CommonKey> = {
  en: {
    brand: "Amatérský Fotbal",
    language: "Language",
    loading: "Loading",
    loginTitle: "Admin login",
    identifierLabel: "Email or username",
    passwordLabel: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    loginFailed: "Login failed",
    close: "Close",
    retry: "Retry",
    backHome: "Back to home",
    loadFailed: "The app couldn't load this. Check your connection and try again.",
    gameNotFound: "This game doesn't exist",
    pageNotFound: "This page doesn't exist",
  },
  cs: {
    brand: "Amatérský Fotbal",
    language: "Jazyk",
    loading: "Načítání",
    loginTitle: "Přihlášení správce",
    identifierLabel: "E-mail nebo uživatelské jméno",
    passwordLabel: "Heslo",
    signIn: "Přihlásit se",
    signingIn: "Přihlašování…",
    loginFailed: "Přihlášení se nezdařilo",
    close: "Zavřít",
    retry: "Zkusit znovu",
    backHome: "Zpět na úvod",
    loadFailed: "Aplikaci se to nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.",
    gameNotFound: "Tento zápas neexistuje",
    pageNotFound: "Tato stránka neexistuje",
  },
};
