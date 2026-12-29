// Source unique des tarifs d'Entre Nous : lue à la fois par l'affichage
// (paiement, achat confirmé, accès verrouillé, e-mails) et par les routes
// Stripe (api/checkout, stripe-webhook), pour que tout reste cohérent.
//
// Passage à l'abonnement (décembre 2026, demande d'Asma) : remplace l'ancien
// achat unique à 19,90 €. Deux formules :
//   - Mensuel : 4,99 €/mois.
//   - Annuel "offre de lancement" : 34,90 €/an.
// Le prix Stripe est créé à la volée à chaque session de paiement
// (price_data + recurring dans api/checkout/route.ts), pas via un Price ID
// pré-créé dans le Dashboard : aucune configuration manuelle côté Stripe
// n'est nécessaire avant de pouvoir tester le parcours d'abonnement.

export const CURRENCY = "eur";

export const MONTHLY_PRICE_CENTS = 499;
export const ANNUAL_PRICE_CENTS = 3490;

// Nombre de tours de roue offerts avant de devoir s'abonner (e-mail 01 :
// "On t'offre 5 tours de roue").
export const TRIAL_SPINS_TOTAL = 5;

export type SubscriptionPlan = "monthly" | "annual";

export function formatEuros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: CURRENCY.toUpperCase() }).format(
    cents / 100,
  );
}

export function priceCentsForPlan(plan: SubscriptionPlan): number {
  return plan === "monthly" ? MONTHLY_PRICE_CENTS : ANNUAL_PRICE_CENTS;
}

export function planLabel(plan: SubscriptionPlan): string {
  return plan === "monthly" ? "Abonnement mensuel" : "Abonnement annuel";
}

export function planPriceDisplay(plan: SubscriptionPlan): string {
  const price = formatEuros(priceCentsForPlan(plan));
  return plan === "monthly" ? `${price}/mois` : `${price}/an`;
}
