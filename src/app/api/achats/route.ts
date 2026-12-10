import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";

export interface PurchaseRecord {
  packId: string;
  amountTotal: number | null;
  currency: string | null;
  createdAt: string | null;
}

// Liste les achats réels du compte connecté (voir src/app/api/stripe-webhook/route.ts
// pour l'écriture), pour /app/achats : jamais tous les packs, seulement ceux payés.
export async function GET(request: Request) {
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

  const snapshot = await getFirebaseAdminFirestore()
    .collection("purchases")
    .where("uid", "==", uid)
    .get();

  const purchases: PurchaseRecord[] = snapshot.docs
    .map((doc) => {
      const data = doc.data();
      const createdAt = data.createdAt?.toDate?.();
      return {
        packId: data.packId as string,
        amountTotal: typeof data.amountTotal === "number" ? data.amountTotal : null,
        currency: typeof data.currency === "string" ? data.currency : null,
        createdAt: createdAt ? createdAt.toISOString() : null,
      };
    })
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

  return NextResponse.json({ purchases });
}
