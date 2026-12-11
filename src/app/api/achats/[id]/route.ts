import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import type { PurchaseRecord } from "@/app/api/achats/route";

// Détail d'un achat précis (voir /app/achats/[id]) : même format que la
// liste, un seul document, avec vérification que l'achat appartient bien au
// compte connecté (jamais l'id d'un autre compte).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let uid: string;
  try {
    uid = (await getFirebaseAdminAuth().verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const { id } = await params;
  const doc = await getFirebaseAdminFirestore().collection("purchases").doc(id).get();
  const data = doc.data();
  if (!doc.exists || !data || data.uid !== uid) {
    return NextResponse.json({ error: "Achat introuvable." }, { status: 404 });
  }

  const createdAt = data.createdAt?.toDate?.();
  const purchase: PurchaseRecord = {
    id: doc.id,
    packId: data.packId as string,
    amountTotal: typeof data.amountTotal === "number" ? data.amountTotal : null,
    currency: typeof data.currency === "string" ? data.currency : null,
    paymentMethodType: typeof data.paymentMethodType === "string" ? data.paymentMethodType : null,
    receiptUrl: typeof data.receiptUrl === "string" ? data.receiptUrl : null,
    createdAt: createdAt ? createdAt.toISOString() : null,
  };

  return NextResponse.json({ purchase });
}
