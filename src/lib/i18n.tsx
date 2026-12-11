import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { I18nContext } from "./useI18n";
import type { Language, Messages } from "./useI18n";

const LANGUAGE_KEY = "language";

function storedLanguage(): Language {
  return localStorage.getItem(LANGUAGE_KEY) === "cs" ? "cs" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(storedLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (next: Language) => {
    localStorage.setItem(LANGUAGE_KEY, next);
    setLanguageState(next);
  };

  const t = <Key extends string>(messages: Messages<Key>, key: Key) => messages[language][key];

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>{children}</I18nContext.Provider>
  );
}
