import { createContext, useContext } from "react";

export type Language = "en" | "cs";

// One area's messages. Both languages must define every key, so a missing
// Czech string fails the build.
export type Messages<Key extends string> = Record<Language, Record<Key, string>>;

type I18nContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: <Key extends string>(messages: Messages<Key>, key: Key) => string;
};

export const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
