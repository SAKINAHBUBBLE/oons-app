import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { readSubscriptionState } from "@/lib/subscription";

const PRODUCTION_ORIGIN = "https://oons.fr";
const ALLOWED_ORIGINS = [PRODUCTION_ORIGIN, "http://localhost:3000"];

function resolveTrustedOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  return origin && ALLOWED_ORIGINS.includes(origin) ? origin : PRODUCTION_ORIGIN;
}

// Portail client Stripe hébergé : mise à jour du moyen de paiement,
// changement ou résiliation d'abonnement, téléchargement des factures —
// aucun de ces parcours n'est reconstruit côté Oons (voir e-mails 08/09/10,
// qui pointent tous vers /app/achats, lequel appelle cette route).
export async function POST(request: Request) {
  const origin = resolveTrustedOrigin(request);

  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let uid: string;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const doc = await getFirebaseAdminFirestore().collection("users").doc(uid).get();
  const { stripeCustomerId, status } = readSubscriptionState(doc.data());
  if (status === "granted") {
    return NextResponse.json({ error: "Accès offert, pas d'abonnement à gérer.", code: "granted_access" }, { status: 409 });
  }
  if (!stripeCustomerId) {
    return NextResponse.json({ error: "Aucun abonnement trouvé pour ce compte." }, { status: 404 });
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${origin}/app/achats`,
  });

  return NextResponse.json({ url: session.url });
}
