import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { FieldValue } from "firebase-admin/firestore";
import { getStripe } from "@/lib/stripe";
import { mergeCustomClaims, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";

// Appelé par Stripe (pas par le navigateur) à chaque paiement confirmé :
// c'est le seul endroit qui pose réellement l'accès côté serveur, via un
// "custom claim" Firebase lu ensuite par lib/purchase.ts.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook Stripe non configuré." }, { status: 400 });
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const uid = session.client_reference_id;
    if (uid && session.payment_status === "paid") {
      await mergeCustomClaims(uid, { hasPurchased: true });
      // Historique d'achats affiché sur /app/achats : doc id = id de session,
      // pour que Stripe puisse réessayer ce webhook sans créer de doublon.
      await getFirebaseAdminFirestore()
        .collection("purchases")
        .doc(session.id)
        .set(
          {
            uid,
            packId: session.metadata?.packId ?? "entre-nous",
            amountTotal: session.amount_total,
            currency: session.currency,
            createdAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );
    }
  }

  return NextResponse.json({ received: true });
}
