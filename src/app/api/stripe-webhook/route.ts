import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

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
      await getFirebaseAdminAuth().setCustomUserClaims(uid, { hasPurchased: true });
    }
  }

  return NextResponse.json({ received: true });
}
