"use client";

import type { ActionCodeSettings } from "firebase/auth";

// Envoyée à sendEmailVerification/sendPasswordResetEmail pour que le lien
// dans l'e-mail (Firebase, modèle par défaut) ramène vers notre propre écran
// (/action) plutôt que vers la page générique hébergée par Firebase.
export function authActionCodeSettings(): ActionCodeSettings {
  return { url: `${window.location.origin}/action` };
}
