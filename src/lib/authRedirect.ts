"use client";

// Construit l'URL de /connexion avec un retour vers la page actuelle (chemin +
// query déjà présente, ex. un éventuel ?next= de /pseudo) : sans ça, une
// session expirée au milieu d'une page renvoyait systématiquement vers /packs
// après la reconnexion, quelle que soit la page d'origine.
export function connexionUrlWithReturn(): string {
  if (typeof window === "undefined") return "/connexion";
  const current = window.location.pathname + window.location.search;
  return `/connexion?next=${encodeURIComponent(current)}`;
}

// Un "next" vient de l'URL (donc manipulable) : on ne redirige que vers un
// chemin relatif de l'app, jamais vers un domaine externe.
export function isSafeNextPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}
