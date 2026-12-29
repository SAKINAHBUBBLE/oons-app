import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { sendEmail } from "@/lib/email/send";
import { partieDecouverteEmail } from "@/lib/email/templates/partieDecouverte";
import { ensureMarketingConsent } from "@/lib/marketingConsent";

const SITE_URL = "https://oons.fr";

// Envoyé une fois juste après la création de compte (voir
// src/app/connexion/page.tsx) — distinct de l'e-mail de vérification
// générique envoyé par Firebase. Échec non bloquant côté appelant : ne doit
// jamais empêcher l'inscription de réussir.
//
// Remplace l'ancien e-mail de bienvenue générique par l'e-mail 01 validé
// (Oons_01_Partie_decouverte.md) : dans cette application, la création de
// compte EST la "demande d'accès à la partie gratuite" (il n'existe pas de
// parcours séparé). Pose trial.grantedAt pour les relances 03/04, qui
// comptent depuis cette date, pas depuis le premier tour joué.
export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let uid: string;
  let email: string | undefined;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email;
  } catch {
    return NextResponse.json({ error: "Session invalide." }, { status: 401 });
  }

  if (!email) {
    return NextResponse.json({ error: "Compte sans e-mail." }, { status: 400 });
  }

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);
  const [consent] = await Promise.all([
    ensureMarketingConsent(db, uid),
    userRef.set({ trial: { grantedAt: Timestamp.now() } }, { merge: true }),
  ]);

  const unsubscribeUrl = `${SITE_URL}/api/unsubscribe?uid=${uid}&token=${consent.unsubscribeToken}`;
  const userDoc = await userRef.get();
  const prenom = (userDoc.data()?.pseudo as string | undefined) ?? null;

  const { subject, html, text } = partieDecouverteEmail(prenom, unsubscribeUrl);
  const sent = await sendEmail({ to: email, subject, html, text });
  if (!sent) {
    return NextResponse.json({ error: "Envoi échoué." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
