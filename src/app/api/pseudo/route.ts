import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore, mergeCustomClaims } from "@/lib/firebaseAdmin";
import { isValidPseudoFormat } from "@/lib/pseudoValidation";

function normalizePseudoKey(pseudo: string): string {
  return pseudo.trim().toLowerCase();
}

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

  const body = (await request.json().catch(() => null)) as { pseudo?: unknown } | null;
  const pseudo = typeof body?.pseudo === "string" ? body.pseudo.trim() : "";

  if (!isValidPseudoFormat(pseudo)) {
    return NextResponse.json(
      {
        error:
          "Le pseudo doit contenir entre 3 et 20 caractères (lettres, chiffres, espaces, - ou _) et ne peut pas être une adresse e-mail.",
      },
      { status: 400 },
    );
  }

  const newKey = normalizePseudoKey(pseudo);
  const db = getFirebaseAdminFirestore();
  const usernamesRef = db.collection("usernames");
  const userRef = db.collection("users").doc(uid);

  try {
    await db.runTransaction(async (transaction) => {
      const [newKeyDoc, userDoc] = await Promise.all([
        transaction.get(usernamesRef.doc(newKey)),
        transaction.get(userRef),
      ]);

      if (newKeyDoc.exists && newKeyDoc.data()?.uid !== uid) {
        throw new Error("PSEUDO_TAKEN");
      }

      const previousKey = userDoc.data()?.pseudoKey as string | undefined;
      if (previousKey && previousKey !== newKey) {
        transaction.delete(usernamesRef.doc(previousKey));
      }

      transaction.set(usernamesRef.doc(newKey), { uid });
      transaction.set(userRef, { pseudo, pseudoKey: newKey });
    });
  } catch (err) {
    if (err instanceof Error && err.message === "PSEUDO_TAKEN") {
      return NextResponse.json({ error: "Ce pseudo est déjà pris, essaie un autre." }, { status: 409 });
    }
    console.error(err);
    return NextResponse.json({ error: "Une erreur est survenue. Réessaie." }, { status: 500 });
  }

  await adminAuth.updateUser(uid, { displayName: pseudo });
  await mergeCustomClaims(uid, { pseudoSet: true });

  return NextResponse.json({ pseudo });
}
