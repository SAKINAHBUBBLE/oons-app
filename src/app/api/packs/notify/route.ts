import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { PACKS_V2 } from "@/data/packs-v2";

const VALID_PACK_IDS = PACKS_V2.filter((pack) => pack.status === "coming-soon").map((pack) => pack.id);

async function requireUser(request: Request): Promise<{ uid: string; email?: string } | null> {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) return null;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

// "Me prévenir" sur un pack "Bientôt disponible" : enregistre l'intérêt pour
// pouvoir prévenir ces comptes par e-mail une fois le pack lancé (lu
// manuellement dans la console Firestore pour l'instant, pas d'envoi auto).
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { packId?: unknown } | null;
  const packId = typeof body?.packId === "string" ? body.packId : "";
  if (!VALID_PACK_IDS.includes(packId)) {
    return NextResponse.json({ error: "Pack invalide." }, { status: 400 });
  }

  await getFirebaseAdminFirestore()
    .collection("packNotifications")
    .doc(`${user.uid}_${packId}`)
    .set({ uid: user.uid, email: user.email ?? null, packId, createdAt: FieldValue.serverTimestamp() }, { merge: true });

  return NextResponse.json({ ok: true });
}

// Liste les packs pour lesquels le compte connecté a déjà demandé à être prévenu.
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const snapshot = await getFirebaseAdminFirestore()
    .collection("packNotifications")
    .where("uid", "==", user.uid)
    .get();

  const packIds = snapshot.docs.map((doc) => doc.data().packId as string);
  return NextResponse.json({ packIds });
}
