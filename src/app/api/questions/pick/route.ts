import { NextResponse } from "next/server";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { ENTRE_NOUS_CATEGORIES, ENTRE_NOUS_QUESTIONS, type EntreNousCategoryId } from "@/data/entre-nous-questions";
import { normalizeQuestion } from "@/lib/roulette";
import { readTrialState, trialSpinsRemaining } from "@/lib/trial";

class QuotaExceededError extends Error {}

const CATEGORY_IDS = ENTRE_NOUS_CATEGORIES.map((category) => category.id);

function isValidCategory(value: unknown): value is EntreNousCategoryId {
  return typeof value === "string" && (CATEGORY_IDS as string[]).includes(value);
}

interface QuestionProgress {
  seen: Record<EntreNousCategoryId, number[]>;
  last: Record<EntreNousCategoryId, number | null>;
  completedCycle: Record<EntreNousCategoryId, boolean>;
}

function emptyProgress(): QuestionProgress {
  const seen = {} as Record<EntreNousCategoryId, number[]>;
  const last = {} as Record<EntreNousCategoryId, number | null>;
  const completedCycle = {} as Record<EntreNousCategoryId, boolean>;
  for (const id of CATEGORY_IDS) {
    seen[id] = [];
    last[id] = null;
    completedCycle[id] = false;
  }
  return { seen, last, completedCycle };
}

// Même principe qu'avant (voir lib/roulette.ts, désormais remplacé ici pour
// les comptes authentifiés) : jamais deux fois la carte juste précédente, et
// une catégorie épuisée se remélange silencieusement, sans aucun message.
// En plus : suivi par compte (Firestore, pas localStorage) et détection du
// moment où les 5 catégories ont chacune bouclé un cycle complet depuis la
// dernière "célébration", pour afficher le bandeau une seule fois.
export async function POST(request: Request) {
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

  const body = (await request.json().catch(() => null)) as { category?: unknown } | null;
  if (!isValidCategory(body?.category)) {
    return NextResponse.json({ error: "Catégorie invalide." }, { status: 400 });
  }
  const category = body.category;
  const questions = ENTRE_NOUS_QUESTIONS[category];

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);

  let result: { chosenIndex: number; bannerToShow: boolean };
  try {
    result = await db.runTransaction(async (transaction) => {
    const userDoc = await transaction.get(userRef);
    const data = userDoc.data();

    // Compte non abonné (essai gratuit) : quota de TRIAL_SPINS_TOTAL tours
    // au total, jamais réinitialisé (voir lib/trial.ts). Les comptes abonnés
    // ne passent jamais par ici.
    let trialUpdate: { spinsUsed: number; startedAt: Timestamp; lastSpinAt: Timestamp } | null = null;
    if (!hasPurchased) {
      const trial = readTrialState(data);
      if (trialSpinsRemaining(trial) <= 0) {
        throw new QuotaExceededError();
      }
      trialUpdate = {
        spinsUsed: trial.spinsUsed + 1,
        startedAt: trial.startedAt ?? Timestamp.now(),
        lastSpinAt: Timestamp.now(),
      };
    }

    const stored = data?.questionProgress as QuestionProgress | undefined;
    const progress: QuestionProgress = stored ?? emptyProgress();
    // Comptes déjà existants avant cette fonctionnalité : compléter les
    // catégories manquantes plutôt que de planter.
    for (const id of CATEGORY_IDS) {
      progress.seen[id] ??= [];
      progress.last[id] ??= null;
      progress.completedCycle[id] ??= false;
    }

    let seen = new Set(progress.seen[category]);
    if (seen.size >= questions.length) seen = new Set();

    let available = questions.map((_, index) => index).filter((index) => !seen.has(index));
    if (available.length > 1 && progress.last[category] !== null) {
      available = available.filter((index) => index !== progress.last[category]);
    }
    const chosenIndex = available[Math.floor(Math.random() * available.length)];
    seen.add(chosenIndex);

    const justCompletedCycle = seen.size >= questions.length;
    progress.seen[category] = justCompletedCycle ? [] : Array.from(seen);
    progress.last[category] = chosenIndex;
    if (justCompletedCycle) progress.completedCycle[category] = true;

    const allCategoriesCompleted = CATEGORY_IDS.every((id) => progress.completedCycle[id]);
    let bannerToShow = false;
    if (allCategoriesCompleted) {
      bannerToShow = true;
      for (const id of CATEGORY_IDS) progress.completedCycle[id] = false;
    }

    transaction.set(
      userRef,
      {
        questionProgress: progress,
        // Sert de proxy "parties jouées" pour l'e-mail 06 (demande d'avis),
        // voir api/cron/relances — compté pour toutes les utilisatrices
        // (essai gratuit ou abonnées), pas seulement les abonnées.
        questionsPickedTotal: FieldValue.increment(1),
        ...(trialUpdate ? { trial: trialUpdate } : {}),
      },
      { merge: true },
    );

    return { chosenIndex, bannerToShow };
    });
  } catch (err) {
    if (err instanceof QuotaExceededError) {
      return NextResponse.json({ error: "Essai gratuit épuisé." }, { status: 402 });
    }
    throw err;
  }

  const normalized = normalizeQuestion(questions[result.chosenIndex]);
  return NextResponse.json({ question: normalized, bannerToShow: result.bannerToShow });
}
