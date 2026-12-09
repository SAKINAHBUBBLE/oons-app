import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const REQUIRED_ENV_VARS = {
  FIREBASE_ADMIN_PROJECT_ID: process.env.FIREBASE_ADMIN_PROJECT_ID,
  FIREBASE_ADMIN_CLIENT_EMAIL: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
  FIREBASE_ADMIN_PRIVATE_KEY: process.env.FIREBASE_ADMIN_PRIVATE_KEY,
} as const;

let app: App | null = null;
let auth: Auth | null = null;
let firestore: Firestore | null = null;

function getMissingEnvVars(): string[] {
  return Object.entries(REQUIRED_ENV_VARS)
    .filter(([, value]) => !value)
    .map(([key]) => key);
}

// Initialisation paresseuse (même logique que lib/firebase.ts et lib/stripe.ts) :
// ne fait échouer `next build` que si une route serveur appelle réellement ces
// identifiants. La clé privée vient de Vercel avec des "\n" littéraux (pas de
// vrais retours à la ligne) : on les restitue avant de construire le certificat.
function getAdminApp(): App {
  if (!app) {
    const missing = getMissingEnvVars();
    if (missing.length > 0) {
      throw new Error(
        `Configuration Firebase Admin incomplète. Variable(s) manquante(s) : ${missing.join(", ")}. ` +
          "Ajoute-les dans les Environment Variables Vercel (clé de compte de service Firebase, voir .env.local.example).",
      );
    }
    const privateKey = REQUIRED_ENV_VARS.FIREBASE_ADMIN_PRIVATE_KEY!.replace(/\\n/g, "\n");
    app =
      getApps()[0] ??
      initializeApp({
        credential: cert({
          projectId: REQUIRED_ENV_VARS.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: REQUIRED_ENV_VARS.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey,
        }),
      });
  }
  return app;
}

export function getFirebaseAdminAuth(): Auth {
  if (!auth) {
    auth = getAuth(getAdminApp());
  }
  return auth;
}

export function getFirebaseAdminFirestore(): Firestore {
  if (!firestore) {
    firestore = getFirestore(getAdminApp());
  }
  return firestore;
}

// setCustomUserClaims REMPLACE tous les claims existants : sans fusion, poser
// un claim écraserait silencieusement les autres (ex. hasPurchased perdu en
// posant pseudoSet, ou l'inverse). Centralise donc toute écriture de claim ici.
export async function mergeCustomClaims(uid: string, patch: Record<string, unknown>): Promise<void> {
  const adminAuth = getFirebaseAdminAuth();
  const user = await adminAuth.getUser(uid);
  await adminAuth.setCustomUserClaims(uid, { ...user.customClaims, ...patch });
}
