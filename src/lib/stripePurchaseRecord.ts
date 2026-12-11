import type Stripe from "stripe";

export interface StripePurchaseRecord {
  packId: string;
  amountTotal: number | null;
  currency: string | null;
  paymentMethodType: string | null;
  receiptUrl: string | null;
  createdAtSeconds: number;
}

// Partagé entre le webhook (temps réel) et le backfill admin (sessions déjà
// payées) : la session doit avoir été récupérée avec
// expand: ["payment_intent.payment_method", "invoice"].
export function extractPurchaseRecord(session: Stripe.Checkout.Session): StripePurchaseRecord {
  const paymentIntent = typeof session.payment_intent === "object" ? session.payment_intent : null;
  const paymentMethod =
    paymentIntent && typeof paymentIntent.payment_method === "object"
      ? paymentIntent.payment_method
      : null;
  const invoice = typeof session.invoice === "object" ? session.invoice : null;

  return {
    packId: session.metadata?.packId ?? "entre-nous",
    amountTotal: session.amount_total,
    currency: session.currency,
    paymentMethodType: paymentMethod?.type ?? null,
    // La facture générée par invoice_creation (voir /api/checkout) porte les
    // mentions légales : on pointe vers elle plutôt que vers un simple reçu.
    receiptUrl: invoice?.hosted_invoice_url ?? null,
    // Date de création de la session, pas "maintenant" : un achat rétroactif
    // (backfill) doit garder sa vraie date, pas celle du backfill lui-même.
    createdAtSeconds: session.created,
  };
}

// Prévu pour une future page "Mes abonnements" (packs récurrents) : pas
// encore de pack vendu par abonnement aujourd'hui, donc aucune UI ni route
// ne lit ce type pour l'instant — seulement la forme de données à prévoir.
export interface SubscriptionRecord {
  packId: string;
  amountTotal: number | null;
  currency: string | null;
  status: "active" | "past_due" | "canceled";
  nextBillingDate: string | null;
  cancelUrl: string;
}
