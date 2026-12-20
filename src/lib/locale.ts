"use client";

const STORAGE_KEY = "oons-locale";

export type Locale = "fr" | "en";

export function readLocale(): Locale {
  if (typeof window === "undefined") return "fr";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
}

export function writeLocale(locale: Locale) {
  document.documentElement.setAttribute("lang", locale);
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // localStorage indisponible : le réglage ne sera simplement pas mémorisé.
  }
}
