import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";

interface ReviewBody {
  rating?: unknown;
  whatItBrought?: unknown;
  memory?: unknown;
  anonymous?: unknown;
  isPublic?: unknown;
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const adminAuth = getFirebaseAdminAuth();

  let uid: string;
  let pseudo: string | undefined;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    const user = await adminAuth.getUser(uid);
    pseudo = user.displayName;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as ReviewBody | null;
  const rating = typeof body?.rating === "number" ? Math.round(body.rating) : NaN;
  const whatItBrought = typeof body?.whatItBrought === "string" ? body.whatItBrought.trim() : "";
  const memory = typeof body?.memory === "string" ? body.memory.trim() : "";
  const anonymous = body?.anonymous === true;
  const isPublic = body?.isPublic === true;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Note invalide." }, { status: 400 });
  }
  if (whatItBrought.length === 0 || whatItBrought.length > 300) {
    return NextResponse.json({ error: "Réponse manquante ou trop longue." }, { status: 400 });
  }
  if (memory.length > 2000) {
    return NextResponse.json({ error: "Texte trop long." }, { status: 400 });
  }

  await getFirebaseAdminFirestore()
    .collection("reviews")
    .add({
      uid,
      pseudo: anonymous || !pseudo ? "Anonyme" : pseudo,
      rating,
      whatItBrought,
      memory,
      isPublic,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });

  return NextResponse.json({ ok: true });
}
