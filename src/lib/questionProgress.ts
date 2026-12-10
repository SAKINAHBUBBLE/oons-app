"use client";

import type { User } from "firebase/auth";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import type { NormalizedQuestion } from "@/lib/roulette";

export class QuestionPickError extends Error {}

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
  if (!response.ok) {
    throw new QuestionPickError("Impossible de tirer une question.");
  }
  return response.json();
}
