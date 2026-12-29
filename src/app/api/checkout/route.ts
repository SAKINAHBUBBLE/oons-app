import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";
import { CURRENCY, priceCentsForPlan, type SubscriptionPlan } from "@/data/pricing";

const PRODUCT_NAME = "Entre Nous";

function isValidPlan(value: unknown): value is SubscriptionPlan {
  return value === "monthly" || value === "annual";
}

// L'en-tête "Origin" d'une requête est fourni par l'appelant, donc falsifiable :
// ne jamais l'utiliser tel quel pour construire une URL de redirection. On ne
// l'accepte que s'il correspond à un domaine de confiance connu, sinon on
// retombe sur le domaine de production.
const PRODUCTION_ORIGIN = "https://oons.fr";
const ALLOWED_ORIGINS = [PRODUCTION_ORIGIN, "http://localhost:3000"];

function resolveTrustedOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  return origin && ALLOWED_ORIGINS.includes(origin) ? origin : PRODUCTION_ORIGIN;
}

export async function POST(request: Request) {
  const origin = resolveTrustedOrigin(request);

  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { plan?: unknown } | null;
  if (!isValidPlan(body?.plan)) {
    return NextResponse.json({ error: "Formule invalide." }, { status: 400 });
  }
  const plan = body.plan;

  // Lève si Firebase Admin n'est pas configuré : erreur serveur (500), distincte
  // d'un jeton invalide (401) géré juste après.
  const adminAuth = getFirebaseAdminAuth();

  let uid: string;
  let email: string | undefined;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    // Identifie l'abonnée pour le webhook (checkout.session.completed) : sert
    // de première identification, mais c'est subscription_data.metadata.uid
    // ci-dessous (reporté sur l'objet Subscription lui-même) qui permet de
    // retrouver l'utilisatrice sur tous les événements suivants (facture
    // payée, échec de paiement, renouvellement, résiliation...), où
    // client_reference_id n'est plus disponible.
    client_reference_id: uid,
    customer_email: email,
    subscription_data: {
      metadata: { uid, plan },
    },
    // Prix défini ici (price_data + recurring), pas via un Price ID Stripe
    // pré-créé dans le Dashboard : évite toute configuration manuelle côté
    // Stripe avant de pouvoir tester. Mentions légales obligatoires sur
    // facture (SIRET, TVA non applicable, voir /mentions-legales) : à
    // vérifier séparément dans Stripe (Dashboard > Factures > Modèle), les
    // sessions d'abonnement n'acceptent pas le paramètre invoice_creation
    // utilisé pour l'achat unique (facturation automatique à chaque échéance).
    line_items: [
      {
        price_data: {
          currency: CURRENCY,
          product_data: { name: `${PRODUCT_NAME} — ${plan === "monthly" ? "mensuel" : "annuel"}` },
          unit_amount: priceCentsForPlan(plan),
          recurring: { interval: plan === "monthly" ? "month" : "year" },
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/paiement/succes?plan=${plan}`,
    cancel_url: `${origin}/paiement/annule`,
  });

  return NextResponse.json({ url: session.url });
}
