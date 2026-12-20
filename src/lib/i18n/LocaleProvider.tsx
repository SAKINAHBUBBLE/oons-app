"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { readLocale, writeLocale, type Locale } from "@/lib/locale";
import { translations, type Dictionary } from "./translations";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dictionary;
}

// "fr" par défaut (y compris au tout premier rendu client) pour rester
// cohérent entre serveur et client : la vraie préférence (localStorage)
// n'est connue qu'après le montage, comme pour le thème clair/sombre.
const LocaleContext = createContext<LocaleContextValue>({
  locale: "fr",
  setLocale: () => {},
  t: translations.fr,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fr");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture localStorage, indisponible au rendu serveur
    setLocaleState(readLocale());
  }, []);

  function setLocale(next: Locale) {
    writeLocale(next);
    setLocaleState(next);
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: translations[locale] }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useTranslations(): LocaleContextValue {
  return useContext(LocaleContext);
}
