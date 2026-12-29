import { Timestamp } from "firebase-admin/firestore";
import { TRIAL_SPINS_TOTAL } from "@/data/pricing";

// Suivi de l'essai gratuit (5 tours de roue avant abonnement, voir
// data/pricing.ts) sur users/{uid}.trial. Jamais réinitialisé une fois
// entamé : "spinsUsed" ne redescend jamais, y compris après résiliation d'un
// abonnement (voir e-mail 04 : "ne jamais réinitialiser son quota").
export interface TrialState {
  spinsUsed: number;
  // Posée à l'inscription (voir api/welcome-email), pas au premier tour :
  // sert de point de départ aux relances 03 ("accès demandé depuis 3 jours,
  // aucun tour utilisé") même si l'utilisatrice n'a encore jamais joué.
  grantedAt: Timestamp | null;
  startedAt: Timestamp | null;
  lastSpinAt: Timestamp | null;
  // Mémorise l'id (uid, pas de redélivrance possible ici, mais garde le
  // format des autres drapeaux "...SentFor") pour n'envoyer chaque relance
  // qu'une seule fois.
  relance02SentAt: Timestamp | null;
  relance03SentAt: Timestamp | null;
  relance04SentAt: Timestamp | null;
}

export function emptyTrialState(): TrialState {
  return {
    spinsUsed: 0,
    grantedAt: null,
    startedAt: null,
    lastSpinAt: null,
    relance02SentAt: null,
    relance03SentAt: null,
    relance04SentAt: null,
  };
}

export function readTrialState(data: Record<string, unknown> | undefined): TrialState {
  const stored = data?.trial as Partial<TrialState> | undefined;
  return { ...emptyTrialState(), ...stored };
}

export function trialSpinsRemaining(trial: TrialState): number {
  return Math.max(0, TRIAL_SPINS_TOTAL - trial.spinsUsed);
}
