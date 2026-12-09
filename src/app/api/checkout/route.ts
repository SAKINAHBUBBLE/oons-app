import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

const AMOUNT_CENTS = 1990;
const CURRENCY = "eur";
const PRODUCT_NAME = "Entre Nous";

export async function POST(request: Request) {
  const origin = request.headers.get("origin") ?? new URL(request.url).origin;

  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  // Lève si Firebase Admin n'est pas configuré : erreur serveur (500), distincte
  // d'un jeton invalide (401) géré juste après.
  const adminAuth = getFirebaseAdminAuth();

  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    // Identifie l'acheteuse pour le webhook (checkout.session.completed) :
    // c'est ce qui permet de savoir QUI débloquer après le paiement.
    client_reference_id: uid,
    line_items: [
      {
        price_data: {
          currency: CURRENCY,
          product_data: { name: PRODUCT_NAME },
          unit_amount: AMOUNT_CENTS,
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/paiement/succes`,
    cancel_url: `${origin}/paiement/annule`,
  });

  return NextResponse.json({ url: session.url });
}
