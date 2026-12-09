import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";

// Droit à l'effacement (RGPD) : supprime le compte Firebase (connexion,
// pseudo réservé). Les avis déjà publiés restent en ligne tels quels (choix
// explicite), et la preuve de paiement reste de toute façon chez Stripe,
// indépendamment de ce compte — rien à faire ici de ce côté.
export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const adminAuth = getFirebaseAdminAuth();

  let uid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);
  const userDoc = await userRef.get();
  const pseudoKey = userDoc.data()?.pseudoKey as string | undefined;

  const batch = db.batch();
  if (pseudoKey) batch.delete(db.collection("usernames").doc(pseudoKey));
  batch.delete(userRef);
  await batch.commit();

  await adminAuth.deleteUser(uid);

  return NextResponse.json({ ok: true });
}
