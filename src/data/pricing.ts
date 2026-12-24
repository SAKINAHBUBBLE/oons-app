// Source unique du prix d'Entre Nous : lue à la fois par l'affichage
// (paiement, achat confirmé, accès verrouillé) et par la route Stripe
// (api/checkout), pour que les deux ne puissent jamais diverger.
//
// Bascule à deux paliers prévue (prix de lancement puis prix normal) mais pas
// encore activée : aucune date de bascule n'a été fixée (demandé le
// 2026-12-24, réponse : "pour l'instant pas de date"). Tant que
// PRICE_SWITCH_DATE vaut null, le prix de lancement s'applique indéfiniment
// et aucune mention de date n'est affichée. Pour activer la bascule, renseigner
// une vraie date ci-dessous.

export const LAUNCH_PRICE_CENTS = 1990;
export const STANDARD_PRICE_CENTS = 2490;
export const CURRENCY = "eur";

export const PRICE_SWITCH_DATE: Date | null = null;

export function getCurrentPriceCents(now: Date = new Date()): number {
  if (PRICE_SWITCH_DATE && now >= PRICE_SWITCH_DATE) {
    return STANDARD_PRICE_CENTS;
  }
  return LAUNCH_PRICE_CENTS;
}

function formatEuros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: CURRENCY.toUpperCase() }).format(
    cents / 100,
  );
}

const SWITCH_DATE_FORMATTER = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

// Texte à afficher à côté du prix. Sans date de bascule, pas de mention de
// durée limitée (on ne promet pas une échéance qui n'existe pas encore).
export function getPricingDisplay(now: Date = new Date()): { price: string; note: string | null } {
  const price = formatEuros(getCurrentPriceCents(now));
  if (PRICE_SWITCH_DATE && now < PRICE_SWITCH_DATE) {
    return {
      price,
      note: `Jusqu'au ${SWITCH_DATE_FORMATTER.format(PRICE_SWITCH_DATE)} · puis ${formatEuros(STANDARD_PRICE_CENTS)}`,
    };
  }
  return { price, note: null };
}
