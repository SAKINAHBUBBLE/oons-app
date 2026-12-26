import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";
import { getCurrentPriceCents, CURRENCY } from "@/data/pricing";

const PRODUCT_NAME = "Entre Nous";

// Mentions légales obligatoires sur une facture française (voir
// src/app/mentions-legales/page.tsx) : reprises ici pour que la facture
// générée par Stripe les contienne toujours, indépendamment du profil
// d'entreprise renseigné (ou non) côté Dashboard Stripe.
const INVOICE_FOOTER =
  "sakinah.bubble — entreprise individuelle, marque OONS — SIRET 104 412 408 00015 — " +
  "TVA non applicable, article 293 B du Code général des impôts (franchise en base de TVA).";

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
    mode: "payment",
    // Identifie l'acheteuse pour le webhook (checkout.session.completed) :
    // c'est ce qui permet de savoir QUI débloquer après le paiement.
    client_reference_id: uid,
    customer_email: email,
    // Lu par le webhook pour savoir quel pack enregistrer dans l'historique
    // d'achats (voir src/app/api/stripe-webhook/route.ts) : un seul pack
    // achetable aujourd'hui, mais ça évite de le deviner côté serveur quand
    // d'autres packs deviendront payants.
    metadata: { packId: "entre-nous" },
    // Force l'envoi d'un reçu par Stripe quel que soit le réglage du compte
    // (Dashboard > Emails clients) : avec receipt_email, Stripe l'envoie
    // toujours, contrairement à l'e-mail saisi sur la page de paiement seul.
    payment_intent_data: email ? { receipt_email: email } : undefined,
    // Génère une vraie facture (numérotée, avec mentions légales), envoyée
    // par Stripe en plus du simple reçu de paiement.
    invoice_creation: {
      enabled: true,
      invoice_data: {
        description: "Entre Nous — accès à l'application Oons",
        footer: INVOICE_FOOTER,
        custom_fields: [{ name: "SIRET", value: "104 412 408 00015" }],
      },
    },
    line_items: [
      {
        price_data: {
          currency: CURRENCY,
          product_data: { name: PRODUCT_NAME },
          unit_amount: getCurrentPriceCents(),
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/paiement/succes`,
    cancel_url: `${origin}/paiement/annule`,
  });

  return NextResponse.json({ url: session.url });
}
