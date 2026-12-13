import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { I18nContext } from "./useI18n";
import type { Language, Messages } from "./useI18n";

const LANGUAGE_KEY = "language";

function storedLanguage(): Language {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === "cs" ? "cs" : "en";
  } catch {
    return "en"; // storage blocked (private mode, policy)
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(storedLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (next: Language) => {
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // storage blocked: switch for this visit without saving
    }
    setLanguageState(next);
  };

  const t = <Key extends string>(messages: Messages<Key>, key: Key) => messages[language][key];

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>{children}</I18nContext.Provider>
  );
}
