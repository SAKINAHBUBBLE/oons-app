import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { readTrialState, type TrialState } from "@/lib/trial";
import { readSubscriptionState, type SubscriptionState } from "@/lib/subscription";
import { readMarketingConsent } from "@/lib/marketingConsent";
import { TRIAL_SPINS_TOTAL } from "@/data/pricing";
import { sendEmail } from "@/lib/email/send";
import { relancePartieTermineeEmail } from "@/lib/email/templates/relancePartieTerminee";
import { relancePartieNonCommenceeEmail } from "@/lib/email/templates/relancePartieNonCommencee";
import { relancePartieInacheveeEmail } from "@/lib/email/templates/relancePartieInachevee";
import { demandeAvisEmail } from "@/lib/email/templates/demandeAvis";

const SITE_URL = "https://oons.fr";
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Déclenché une fois par jour par Vercel Cron (voir vercel.json), jamais par
// un navigateur : protégé par CRON_SECRET (variable d'environnement à
// définir sur Vercel — voir https://vercel.com/docs/cron-jobs/manage-cron-jobs,
// "Securing cron jobs"). Sans cette variable, la route refuse toute requête
// plutôt que d'accepter un appel non authentifié qui enverrait de vrais
// e-mails à de vraies utilisatrices. Une fois par jour suffit largement vu
// les délais des relances (48h/3 jours/7 jours) et respecte la limite de
// fréquence des comptes Vercel non "Pro" (1 exécution de cron par jour) —
// un planning plus fréquent a fait échouer le premier déploiement.
function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

interface UserRow {
  uid: string;
  email: string | undefined;
  prenom: string | null;
  trial: TrialState;
  subscription: SubscriptionState;
  marketingAccepted: boolean;
  unsubscribeUrl: string;
}

async function loadRow(doc: FirebaseFirestore.QueryDocumentSnapshot): Promise<UserRow | null> {
  const data = doc.data();
  const consent = readMarketingConsent(data);
  if (!consent?.accepted) return null; // Jamais de relance sans consentement explicite.

  let email: string | undefined;
  try {
    email = (await getFirebaseAdminAuth().getUser(doc.id)).email;
  } catch {
    return null; // Compte supprimé côté Auth mais document Firestore résiduel.
  }
  if (!email) return null;

  return {
    uid: doc.id,
    email,
    prenom: (data.pseudo as string | undefined) ?? null,
    trial: readTrialState(data),
    subscription: readSubscriptionState(data),
    marketingAccepted: true,
    unsubscribeUrl: `${SITE_URL}/api/unsubscribe?uid=${doc.id}&token=${consent.unsubscribeToken}`,
  };
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const db = getFirebaseAdminFirestore();
  const now = Date.now();
  const results = { relance02: 0, relance03: 0, relance04: 0, demandeAvis: 0 };

  // E-mail 02 : partie découverte terminée (5 tours), pas d'abonnement,
  // dernier tour il y a au moins 48h, jamais encore envoyé.
  {
    const cutoff = Timestamp.fromMillis(now - 48 * HOUR_MS);
    const snapshot = await db
      .collection("users")
      .where("trial.spinsUsed", "==", TRIAL_SPINS_TOTAL)
      .where("trial.lastSpinAt", "<=", cutoff)
      .limit(500)
      .get();
    for (const doc of snapshot.docs) {
      const row = await loadRow(doc);
      if (!row) continue;
      if (row.subscription.status === "active" || row.subscription.status === "past_due" || row.subscription.status === "granted") continue;
      if (row.trial.relance02SentAt) continue;
      const { subject, html, text } = relancePartieTermineeEmail(row.prenom, row.unsubscribeUrl);
      if (await sendEmail({ to: row.email!, subject, html, text })) {
        await doc.ref.set({ trial: { relance02SentAt: Timestamp.now() } }, { merge: true });
        results.relance02 += 1;
      }
    }
  }

  // E-mail 03 : accès demandé depuis 3 jours, aucun tour utilisé.
  {
    const cutoff = Timestamp.fromMillis(now - 3 * DAY_MS);
    const snapshot = await db
      .collection("users")
      .where("trial.spinsUsed", "==", 0)
      .where("trial.grantedAt", "<=", cutoff)
      .limit(500)
      .get();
    for (const doc of snapshot.docs) {
      const row = await loadRow(doc);
      if (!row) continue;
      if (row.subscription.status === "active" || row.subscription.status === "past_due" || row.subscription.status === "granted") continue;
      if (row.trial.relance03SentAt) continue;
      const { subject, html, text } = relancePartieNonCommenceeEmail(row.prenom, row.unsubscribeUrl);
      if (await sendEmail({ to: row.email!, subject, html, text })) {
        await doc.ref.set({ trial: { relance03SentAt: Timestamp.now() } }, { merge: true });
        results.relance03 += 1;
      }
    }
  }

  // E-mail 04 : entre 1 et 4 tours utilisés, dernier tour il y a au moins 3
  // jours. Un seul champ peut porter un filtre d'inégalité par requête
  // Firestore : on filtre ici sur lastSpinAt et on vérifie la fourchette de
  // spinsUsed en mémoire (voir le commentaire plus bas sur le passage à
  // l'échelle).
  {
    const cutoff = Timestamp.fromMillis(now - 3 * DAY_MS);
    // À mesure que la base grandit, cette requête (pas de filtre d'égalité
    // disponible ici) deviendra large : envisager une collection dédiée aux
    // essais "en cours" plutôt qu'un scan de tous les lastSpinAt anciens.
    const snapshot = await db.collection("users").where("trial.lastSpinAt", "<=", cutoff).limit(500).get();
    for (const doc of snapshot.docs) {
      const row = await loadRow(doc);
      if (!row) continue;
      if (row.trial.spinsUsed < 1 || row.trial.spinsUsed >= TRIAL_SPINS_TOTAL) continue;
      if (row.subscription.status === "active" || row.subscription.status === "past_due" || row.subscription.status === "granted") continue;
      if (row.trial.relance04SentAt) continue;
      const { subject, html, text } = relancePartieInacheveeEmail(row.prenom, row.unsubscribeUrl);
      if (await sendEmail({ to: row.email!, subject, html, text })) {
        await doc.ref.set({ trial: { relance04SentAt: Timestamp.now() } }, { merge: true });
        results.relance04 += 1;
      }
    }
  }

  // E-mail 06 : abonnement actif depuis au moins 7 jours, au moins 2
  // questions tirées (proxy technique pour "parties jouées", voir
  // Oons_06_Demande_avis.md : "proposition technique à ajuster").
  {
    const cutoff = Timestamp.fromMillis(now - 7 * DAY_MS);
    const snapshot = await db
      .collection("users")
      .where("subscription.status", "==", "active")
      .where("subscription.activatedAt", "<=", cutoff)
      .limit(500)
      .get();
    for (const doc of snapshot.docs) {
      const row = await loadRow(doc);
      if (!row) continue;
      const questionsPickedTotal = (doc.data().questionsPickedTotal as number | undefined) ?? 0;
      if (questionsPickedTotal < 2) continue;
      if (row.subscription.reviewRequestSentAt) continue;
      const { subject, html, text } = demandeAvisEmail(row.prenom, row.unsubscribeUrl);
      if (await sendEmail({ to: row.email!, subject, html, text })) {
        await doc.ref.set({ subscription: { reviewRequestSentAt: Timestamp.now() } }, { merge: true });
        results.demandeAvis += 1;
      }
    }
  }

  return NextResponse.json({ sent: results });
}
