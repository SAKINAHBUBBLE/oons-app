import type { RandomDrawKind } from "@/data/entre-nous-questions";

// Listes provisoires de l'annexe 1 du brief (pour les cartes Défi #13, #43,
// #96) — à valider plus tard, fichier volontairement simple à modifier :
// une entrée par ligne, ni plus ni moins que les comptes du brief
// (30 mots, 10 couleurs, 12 phrases).
export const MOTS_ALEATOIRES: string[] = [
  "Thé",
  "Nuage",
  "Miel",
  "Étoile",
  "Rivière",
  "Lune",
  "Jardin",
  "Horizon",
  "Café",
  "Sable",
  "Lumière",
  "Montagne",
  "Pluie",
  "Dattes",
  "Tapis",
  "Voyage",
  "Sourire",
  "Océan",
  "Brise",
  "Cadeau",
  "Rêve",
  "Fenêtre",
  "Dessert",
  "Papillon",
  "Soleil",
  "Chemin",
  "Bougie",
  "Mosaïque",
  "Oasis",
  "Valise",
];

export const COULEURS_ALEATOIRES: string[] = [
  "jaune",
  "rouge",
  "bleu",
  "vert",
  "blanc",
  "noir",
  "orange",
  "rose",
  "violet",
  "marron",
];

export const PHRASES_ALEATOIRES: string[] = [
  "Il fait beau aujourd'hui",
  "J'ai oublié mes clés",
  "Le repas est prêt",
  "On part demain matin",
  "Tu as vu l'heure ?",
  "Ce soir, c'est moi qui cuisine",
  "J'ai une grande nouvelle",
  "Il reste du gâteau",
  "Je n'ai rien compris",
  "Le colis est arrivé",
  "Passe-moi le sel",
  "C'est vraiment ça ?",
];

export const RANDOM_DRAW_LISTS: Record<RandomDrawKind, string[]> = {
  mots: MOTS_ALEATOIRES,
  couleurs: COULEURS_ALEATOIRES,
  phrases: PHRASES_ALEATOIRES,
};
