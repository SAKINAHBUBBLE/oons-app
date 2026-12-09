import type { RandomDrawKind } from "@/data/entre-nous-questions";

// ⚠️ PLACEHOLDER — ces listes ne viennent PAS de l'annexe 1 du PDF (pas encore
// reçu) : ce sont des valeurs d'exemple inventées uniquement pour que le
// mécanisme de tirage soit testable, à remplacer dès que l'annexe arrive.
// Fichier volontairement simple à modifier : une entrée par ligne, ni plus
// ni moins que les comptes du brief (30 mots, 10 couleurs, 12 phrases).
export const MOTS_ALEATOIRES: string[] = [
  "[mot-exemple-01]",
  "[mot-exemple-02]",
  "[mot-exemple-03]",
  "[mot-exemple-04]",
  "[mot-exemple-05]",
  "[mot-exemple-06]",
  "[mot-exemple-07]",
  "[mot-exemple-08]",
  "[mot-exemple-09]",
  "[mot-exemple-10]",
  "[mot-exemple-11]",
  "[mot-exemple-12]",
  "[mot-exemple-13]",
  "[mot-exemple-14]",
  "[mot-exemple-15]",
  "[mot-exemple-16]",
  "[mot-exemple-17]",
  "[mot-exemple-18]",
  "[mot-exemple-19]",
  "[mot-exemple-20]",
  "[mot-exemple-21]",
  "[mot-exemple-22]",
  "[mot-exemple-23]",
  "[mot-exemple-24]",
  "[mot-exemple-25]",
  "[mot-exemple-26]",
  "[mot-exemple-27]",
  "[mot-exemple-28]",
  "[mot-exemple-29]",
  "[mot-exemple-30]",
];

export const COULEURS_ALEATOIRES: string[] = [
  "[couleur-exemple-01]",
  "[couleur-exemple-02]",
  "[couleur-exemple-03]",
  "[couleur-exemple-04]",
  "[couleur-exemple-05]",
  "[couleur-exemple-06]",
  "[couleur-exemple-07]",
  "[couleur-exemple-08]",
  "[couleur-exemple-09]",
  "[couleur-exemple-10]",
];

export const PHRASES_ALEATOIRES: string[] = [
  "[phrase-exemple-01]",
  "[phrase-exemple-02]",
  "[phrase-exemple-03]",
  "[phrase-exemple-04]",
  "[phrase-exemple-05]",
  "[phrase-exemple-06]",
  "[phrase-exemple-07]",
  "[phrase-exemple-08]",
  "[phrase-exemple-09]",
  "[phrase-exemple-10]",
  "[phrase-exemple-11]",
  "[phrase-exemple-12]",
];

export const RANDOM_DRAW_LISTS: Record<RandomDrawKind, string[]> = {
  mots: MOTS_ALEATOIRES,
  couleurs: COULEURS_ALEATOIRES,
  phrases: PHRASES_ALEATOIRES,
};
