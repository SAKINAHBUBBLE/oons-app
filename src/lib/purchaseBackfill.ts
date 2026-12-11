import { Timestamp } from "firebase-admin/firestore";
import { getStripe } from "@/lib/stripe";
import { getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { extractPurchaseRecord } from "@/lib/stripePurchaseRecord";

// Reconstitue dans Firestore les achats Stripe déjà payés par ce compte mais
// jamais enregistrés (achats antérieurs à l'existence de la collection
// "purchases", voir /api/stripe-webhook) : parcourt les sessions Stripe
// existantes (pas d'API de recherche par client_reference_id côté Stripe) et
// ne garde que celles de ce compte, absentes de Firestore. Utilisé à la fois
// en auto-guérison (voir /api/achats) et par l'outil admin de réconciliation
// (voir /api/admin/achats/backfill).
export async function backfillPurchasesForUid(uid: string): Promise<number> {
  const stripe = getStripe();
  const firestore = getFirebaseAdminFirestore();
  let createdCount = 0;
  let startingAfter: string | undefined;

  do {
    const page = await stripe.checkout.sessions.list({
      limit: 100,
      starting_after: startingAfter,
      expand: ["data.payment_intent.payment_method", "data.invoice"],
    });

    for (const session of page.data) {
      if (session.client_reference_id !== uid || session.payment_status !== "paid") continue;

      const docRef = firestore.collection("purchases").doc(session.id);
      const existing = await docRef.get();
      if (existing.exists) continue;

      const record = extractPurchaseRecord(session);
      await docRef.set({
        uid,
        ...record,
        createdAt: Timestamp.fromMillis(record.createdAtSeconds * 1000),
      });
      createdCount++;
    }

    startingAfter = page.has_more ? page.data[page.data.length - 1]?.id : undefined;
  } while (startingAfter);

  return createdCount;
}
