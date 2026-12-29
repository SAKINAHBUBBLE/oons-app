import type { Timestamp } from "firebase-admin/firestore";
import type { SubscriptionPlan } from "@/data/pricing";

// État d'abonnement persisté sur users/{uid}.subscription, écrit uniquement
// par le webhook Stripe (voir api/stripe-webhook/route.ts). Les champs
// "...EmailSentFor" mémorisent l'id Stripe (subscription ou facture) pour
// lequel un e-mail donné a déjà été envoyé : Stripe peut redélivrer le même
// événement plusieurs fois, jamais de doublon côté utilisatrice.
export interface SubscriptionState {
  status: "active" | "past_due" | "canceled" | "none";
  plan: SubscriptionPlan | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: Timestamp | null;
  cancelAtPeriodEnd: boolean;
  welcomeEmailSentFor: string | null;
  cancelEmailSentFor: string | null;
  renewalReminderSentFor: string | null;
  // Posée en même temps que welcomeEmailSentFor (première activation) : sert
  // de point de départ à l'e-mail 06 ("au moins 7 jours depuis l'activation
  // de l'abonnement"), distinct de currentPeriodEnd qui change à chaque
  // renouvellement.
  activatedAt: Timestamp | null;
  reviewRequestSentAt: Timestamp | null;
}

export function emptySubscriptionState(): SubscriptionState {
  return {
    status: "none",
    plan: null,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    welcomeEmailSentFor: null,
    cancelEmailSentFor: null,
    renewalReminderSentFor: null,
    activatedAt: null,
    reviewRequestSentAt: null,
  };
}

export function readSubscriptionState(data: Record<string, unknown> | undefined): SubscriptionState {
  const stored = data?.subscription as Partial<SubscriptionState> | undefined;
  return { ...emptySubscriptionState(), ...stored };
}
