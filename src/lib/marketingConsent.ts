import { randomUUID } from "crypto";
import type { Firestore } from "firebase-admin/firestore";

// Consentement aux communications commerciales (e-mails 01 à 04, partie
// promotionnelle) : toujours false par défaut, jamais présumé (opt-in
// explicite requis, voir /app/parametres). Distinct de la résiliation d'un
// abonnement payant — voir les instructions de chaque modèle d'e-mail.
export interface MarketingConsentState {
  accepted: boolean;
  // Jeton opaque permettant au lien de désinscription (cliqué depuis un
  // client mail, donc sans session Firebase active) de retirer le
  // consentement sans authentification complète, tout en empêchant qu'il
  // serve à désinscrire une autre utilisatrice.
  unsubscribeToken: string;
}

export function readMarketingConsent(data: Record<string, unknown> | undefined): MarketingConsentState | null {
  const stored = data?.marketingConsent as Partial<MarketingConsentState> | undefined;
  if (!stored?.unsubscribeToken) return null;
  return { accepted: stored.accepted === true, unsubscribeToken: stored.unsubscribeToken };
}

// Génère le jeton à la demande (première lecture) plutôt qu'à la création du
// compte : évite de devoir migrer les comptes déjà existants.
export async function ensureMarketingConsent(
  db: Firestore,
  uid: string,
): Promise<MarketingConsentState> {
  const userRef = db.collection("users").doc(uid);
  return db.runTransaction(async (transaction) => {
    const doc = await transaction.get(userRef);
    const existing = readMarketingConsent(doc.data());
    if (existing) return existing;
    const created: MarketingConsentState = { accepted: false, unsubscribeToken: randomUUID() };
    transaction.set(userRef, { marketingConsent: created }, { merge: true });
    return created;
  });
}
