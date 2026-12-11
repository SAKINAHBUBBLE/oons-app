import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { Timestamp } from "firebase-admin/firestore";
import { getStripe } from "@/lib/stripe";
import { mergeCustomClaims, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { extractPurchaseRecord } from "@/lib/stripePurchaseRecord";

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
    const sessionBase = event.data.object as Stripe.Checkout.Session;
    const uid = sessionBase.client_reference_id;
    if (uid && sessionBase.payment_status === "paid") {
      await mergeCustomClaims(uid, { hasPurchased: true });

      // L'événement webhook ne contient pas le moyen de paiement ni la
      // facture : on les récupère via un second appel (voir aussi
      // src/app/api/admin/achats/backfill/route.ts, qui réutilise exactement
      // la même logique d'extraction pour les achats antérieurs à cette
      // fonctionnalité).
      const session = await getStripe().checkout.sessions.retrieve(sessionBase.id, {
        expand: ["payment_intent.payment_method", "invoice"],
      });
      const record = extractPurchaseRecord(session);

      // Historique d'achats affiché sur /app/achats : doc id = id de session,
      // pour que Stripe puisse réessayer ce webhook sans créer de doublon.
      await getFirebaseAdminFirestore()
        .collection("purchases")
        .doc(session.id)
        .set(
          {
            uid,
            ...record,
            createdAt: Timestamp.fromMillis(record.createdAtSeconds * 1000),
          },
          { merge: true },
        );
    }
  }

  return NextResponse.json({ received: true });
}
