import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { ensureMarketingConsent } from "@/lib/marketingConsent";

async function authenticate(request: Request): Promise<string | null> {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) return null;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    return decoded.uid;
  } catch {
    return null;
  }
}

// Lu/écrit par /app/parametres (case à cocher "Communications commerciales").
export async function GET(request: Request) {
  const uid = await authenticate(request);
  if (!uid) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const state = await ensureMarketingConsent(getFirebaseAdminFirestore(), uid);
  return NextResponse.json({ accepted: state.accepted });
}

export async function POST(request: Request) {
  const uid = await authenticate(request);
  if (!uid) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { accepted?: unknown } | null;
  if (typeof body?.accepted !== "boolean") {
    return NextResponse.json({ error: "Valeur invalide." }, { status: 400 });
  }

  const db = getFirebaseAdminFirestore();
  await ensureMarketingConsent(db, uid); // s'assure qu'un jeton de désinscription existe déjà
  await db.collection("users").doc(uid).set({ marketingConsent: { accepted: body.accepted } }, { merge: true });

  return NextResponse.json({ accepted: body.accepted });
}
