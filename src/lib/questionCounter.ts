"use client";

import type { EntreNousCategoryId } from "@/data/entre-nous-questions";

// Compteurs de la partie en cours (sessionStorage, pas localStorage), remis à
// zéro quand la partie se termine (voir resetQuestionCounter, appelé depuis
// l'écran "Terminer la partie"). Le total de questions n'est plus affiché
// carte par carte (planche 6 ne montre plus "Question n° X"), mais reste
// incrémenté : c'est lui qui alimente les statistiques de fin de partie
// (planche 3, "12 questions · 04 catégories").
const COUNTER_KEY = "oons-question-counter";
const CATEGORIES_KEY = "oons-session-categories";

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

export function recordCategoryVisited(categoryId: EntreNousCategoryId): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(CATEGORIES_KEY);
    const visited: string[] = raw ? JSON.parse(raw) : [];
    if (!visited.includes(categoryId)) {
      visited.push(categoryId);
      window.sessionStorage.setItem(CATEGORIES_KEY, JSON.stringify(visited));
    }
  } catch {
    // sessionStorage indisponible : le compteur de catégories sera simplement moins précis.
  }
}

export function getSessionStats(): { questionCount: number; categoryCount: number } {
  if (typeof window === "undefined") return { questionCount: 0, categoryCount: 0 };
  try {
    const questionCount = Number(window.sessionStorage.getItem(COUNTER_KEY) ?? "0");
    const raw = window.sessionStorage.getItem(CATEGORIES_KEY);
    const visited: string[] = raw ? JSON.parse(raw) : [];
    return { questionCount: Number.isFinite(questionCount) ? questionCount : 0, categoryCount: visited.length };
  } catch {
    return { questionCount: 0, categoryCount: 0 };
  }
}

export function resetQuestionCounter(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(COUNTER_KEY);
    window.sessionStorage.removeItem(CATEGORIES_KEY);
  } catch {
    // sessionStorage indisponible : rien à nettoyer.
  }
}
