import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { requireAdmin } from "@/lib/adminGuard";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { readSubscriptionState } from "@/lib/subscription";

// Accès gratuit à vie pour les testeuses (voir app/debug/acces-testeuses) :
// jamais via Stripe, jamais de clé secrète touchée. Même claim hasPurchased
// que les abonnées réelles (l'app les traite identiquement partout), mais
// statut d'abonnement distinct ("granted") pour que les relances d'essai/
// paiement (api/cron/relances) et le portail de facturation (api/billing-
// portal) les excluent explicitement — ces comptes ne doivent jamais
// recevoir d'e-mail lié au paiement.
export async function POST(request: Request) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { email?: unknown; grant?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const grant = body?.grant === true;
  if (!email) {
    return NextResponse.json({ error: "Adresse e-mail manquante." }, { status: 400 });
  }

  const auth = getFirebaseAdminAuth();
  let uid: string;
  try {
    uid = (await auth.getUserByEmail(email)).uid;
  } catch {
    return NextResponse.json(
      { error: "Aucun compte Oons avec cette adresse. La testeuse doit d'abord créer son compte." },
      { status: 404 },
    );
  }

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);

  if (grant) {
    await auth.setCustomUserClaims(uid, { hasPurchased: true });
    const doc = await userRef.get();
    const current = readSubscriptionState(doc.data());
    await userRef.set(
      {
        subscription: {
          ...current,
          status: "granted",
          grantedByAdminAt: Timestamp.now(),
        },
      },
      { merge: true },
    );
    return NextResponse.json({ ok: true, uid, email });
  }

  // Retrait : uniquement si le statut est bien "granted", pour éviter qu'une
  // erreur de saisie ne retire par erreur un abonnement Stripe réel.
  const doc = await userRef.get();
  const current = readSubscriptionState(doc.data());
  if (current.status !== "granted") {
    return NextResponse.json(
      { error: "Ce compte n'a pas un accès offert (abonnement réel ou aucun accès) — rien retiré." },
      { status: 409 },
    );
  }
  await auth.setCustomUserClaims(uid, { hasPurchased: false });
  await userRef.set(
    {
      subscription: {
        ...current,
        status: "none",
        grantedByAdminAt: null,
      },
    },
    { merge: true },
  );
  return NextResponse.json({ ok: true, uid, email });
}

// Liste des comptes à accès offert, pour la page de gestion.
export async function GET(request: Request) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const db = getFirebaseAdminFirestore();
  const snapshot = await db.collection("users").where("subscription.status", "==", "granted").get();
  const auth = getFirebaseAdminAuth();
  const testers = await Promise.all(
    snapshot.docs.map(async (doc) => {
      let email: string | undefined;
      try {
        email = (await auth.getUser(doc.id)).email;
      } catch {
        email = undefined;
      }
      const subscription = readSubscriptionState(doc.data());
      return {
        uid: doc.id,
        email: email ?? "(compte introuvable)",
        grantedAt: subscription.grantedByAdminAt?.toMillis() ?? null,
      };
    }),
  );
  testers.sort((a, b) => (b.grantedAt ?? 0) - (a.grantedAt ?? 0));

  return NextResponse.json({ testers });
}
