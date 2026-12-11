import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { backfillPurchasesForUid } from "@/lib/purchaseBackfill";

export interface PurchaseRecord {
  id: string;
  packId: string;
  amountTotal: number | null;
  currency: string | null;
  paymentMethodType: string | null;
  receiptUrl: string | null;
  createdAt: string | null;
}

function toPurchaseRecord(doc: FirebaseFirestore.QueryDocumentSnapshot): PurchaseRecord {
  const data = doc.data();
  const createdAt = data.createdAt?.toDate?.();
  return {
    id: doc.id,
    packId: data.packId as string,
    amountTotal: typeof data.amountTotal === "number" ? data.amountTotal : null,
    currency: typeof data.currency === "string" ? data.currency : null,
    paymentMethodType: typeof data.paymentMethodType === "string" ? data.paymentMethodType : null,
    receiptUrl: typeof data.receiptUrl === "string" ? data.receiptUrl : null,
    createdAt: createdAt ? createdAt.toISOString() : null,
  };
}

// Liste les achats réels du compte connecté (voir src/app/api/stripe-webhook/route.ts
// pour l'écriture), pour /app/achats : jamais tous les packs, seulement ceux payés.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const adminAuth = getFirebaseAdminAuth();
  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const firestore = getFirebaseAdminFirestore();
  let snapshot = await firestore.collection("purchases").where("uid", "==", uid).get();

  // Auto-guérison : un achat réel fait avant l'existence de cette collection
  // (voir lib/purchaseBackfill.ts) ne remonterait jamais sinon. On ne tente
  // ça que si le compte a réellement payé (claim hasPurchased), pour ne pas
  // interroger Stripe à chaque ouverture par un compte qui n'a jamais acheté.
  if (snapshot.empty) {
    const user = await adminAuth.getUser(uid);
    if (user.customClaims?.hasPurchased === true) {
      const createdCount = await backfillPurchasesForUid(uid).catch(() => 0);
      if (createdCount > 0) {
        snapshot = await firestore.collection("purchases").where("uid", "==", uid).get();
      }
    }
  }

  const purchases: PurchaseRecord[] = snapshot.docs
    .map(toPurchaseRecord)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

  return NextResponse.json({ purchases });
}
