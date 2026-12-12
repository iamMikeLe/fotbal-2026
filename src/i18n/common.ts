import type { Messages } from "../lib/useI18n";

// Header, admin login and auth guard.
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
  | "close";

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
  },
};
