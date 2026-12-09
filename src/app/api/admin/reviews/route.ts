import { NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/adminGuard";

// Liste les avis "en attente", les plus récents en premier.
export async function GET(request: Request) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const snapshot = await getFirebaseAdminFirestore()
    .collection("reviews")
    .where("status", "==", "pending")
    .orderBy("createdAt", "desc")
    .get();

  const reviews = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      pseudo: data.pseudo,
      rating: data.rating,
      whatItBrought: data.whatItBrought,
      memory: data.memory,
      isPublic: data.isPublic,
      createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    };
  });

  return NextResponse.json({ reviews });
}
