import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { readTrialState, trialSpinsRemaining } from "@/lib/trial";
import { TRIAL_SPINS_TOTAL } from "@/data/pricing";

// Lu par /app au montage (et après chaque tour) pour savoir combien de tours
// d'essai gratuits il reste à afficher, sans attendre l'échec d'un tirage.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let uid: string;
  let hasPurchased: boolean;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    uid = decoded.uid;
    hasPurchased = decoded.hasPurchased === true;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  if (hasPurchased) {
    return NextResponse.json({ hasPurchased: true, spinsUsed: 0, spinsRemaining: TRIAL_SPINS_TOTAL });
  }

  const doc = await getFirebaseAdminFirestore().collection("users").doc(uid).get();
  const trial = readTrialState(doc.data());

  return NextResponse.json({
    hasPurchased: false,
    spinsUsed: trial.spinsUsed,
    spinsRemaining: trialSpinsRemaining(trial),
  });
}
