"use client";

// Compteur "Question n° X" : propre à la partie en cours (sessionStorage,
// pas localStorage), remis à zéro quand la partie se termine (voir
// resetQuestionCounter, appelé depuis l'écran "Terminer la partie").
const COUNTER_KEY = "oons-question-counter";

export function getNextQuestionNumber(): number {
  if (typeof window === "undefined") return 1;
  try {
    const current = Number(window.sessionStorage.getItem(COUNTER_KEY) ?? "0");
    const next = Number.isFinite(current) ? current + 1 : 1;
    window.sessionStorage.setItem(COUNTER_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export function resetQuestionCounter(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(COUNTER_KEY);
  } catch {
    // sessionStorage indisponible : rien à nettoyer.
  }
}
