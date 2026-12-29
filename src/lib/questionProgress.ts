"use client";

import type { User } from "firebase/auth";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import type { NormalizedQuestion } from "@/lib/roulette";

export class QuestionPickError extends Error {}

// Distinct de QuestionPickError (réseau indisponible, secours local
// autorisé) : les 5 tours d'essai gratuits sont épuisés, pas d'abonnement
// actif. Ne jamais tirer de question locale de secours dans ce cas (voir
// QuestionScreen) : ce serait contourner le quota serveur.
export class QuotaExceededError extends Error {}

type PickResult = { question: NormalizedQuestion; bannerToShow: boolean };

// Lancé dès que la roue s'arrête sur une catégorie (voir app/page.tsx), avant
// même la transition de page vers /app/question/[category] : par le temps que
// cet écran soit monté, l'aller-retour réseau a souvent déjà une longueur
// d'avance, ce qui raccourcit (ou supprime) l'attente visible avant que la
// question n'apparaisse. Un seul tirage en vol par catégorie à la fois : la
// navigation ne permet pas d'atterrir deux fois sur la même catégorie avant
// que l'écran de question précédent n'ait consommé le tirage en cours.
const pendingPicks = new Map<EntreNousCategoryId, Promise<PickResult>>();

export function prefetchQuestion(user: User, categoryId: EntreNousCategoryId): void {
  if (pendingPicks.has(categoryId)) return;
  pendingPicks.set(categoryId, pickQuestionRemote(user, categoryId));
}

export function consumePrefetchedQuestion(categoryId: EntreNousCategoryId): Promise<PickResult> | null {
  const pending = pendingPicks.get(categoryId);
  if (pending) pendingPicks.delete(categoryId);
  return pending ?? null;
}

// Tirage suivi par compte (Firestore, via /api/questions/pick) : jamais deux
// fois la carte précédente, catégorie épuisée remélangée en silence, et
// détection du moment où les 5 catégories ont chacune bouclé un cycle complet
// (bannerToShow), pour afficher une seule fois le bandeau de fin de cycle.
export async function pickQuestionRemote(
  user: User,
  categoryId: EntreNousCategoryId,
): Promise<{ question: NormalizedQuestion; bannerToShow: boolean }> {
  const idToken = await user.getIdToken();
  const response = await fetch("/api/questions/pick", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ category: categoryId }),
  });
  if (response.status === 402) {
    throw new QuotaExceededError("Quota d'essai gratuit épuisé.");
  }
  if (!response.ok) {
    throw new QuestionPickError("Impossible de tirer une question.");
  }
  return response.json();
}
