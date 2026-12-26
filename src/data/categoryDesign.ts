import type { EntreNousCategoryId } from "./entre-nous-questions";

export interface CategoryDesign {
  // 01 à 05, décoratif uniquement (jamais le numéro de la question) — ordre
  // fixé par la maquette, indépendant de l'ordre déclaré dans
  // ENTRE_NOUS_CATEGORIES (entre-nous-questions.ts).
  number: string;
  // Accord féminin volontaire (maquette). ENTRE_NOUS_CATEGORIES garde un
  // libellé masculin, utilisé ailleurs (API, outils de debug) indépendamment
  // de l'affichage.
  label: string;
  background: string;
  // Texte blanc uniquement sur Spirituelle et Défi ; encre partout ailleurs.
  text: string;
}

export const CATEGORY_DESIGN: Record<EntreNousCategoryId, CategoryDesign> = {
  spirituel: { number: "01", label: "Spirituelle", background: "var(--rd-spirituelle)", text: "var(--rd-paper)" },
  doux: { number: "02", label: "Douce", background: "var(--rd-douce)", text: "var(--rd-ink)" },
  profond: { number: "03", label: "Profonde", background: "var(--rd-profonde)", text: "var(--rd-ink)" },
  defi: { number: "04", label: "Défi", background: "var(--rd-defi)", text: "var(--rd-paper)" },
  decale: { number: "05", label: "Décalée", background: "var(--rd-decalee)", text: "var(--rd-ink)" },
};
