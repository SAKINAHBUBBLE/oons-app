import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

const REQUIRED_ENV_VARS = {
  FIREBASE_ADMIN_PROJECT_ID: process.env.FIREBASE_ADMIN_PROJECT_ID,
  FIREBASE_ADMIN_CLIENT_EMAIL: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
  FIREBASE_ADMIN_PRIVATE_KEY: process.env.FIREBASE_ADMIN_PRIVATE_KEY,
} as const;

let app: App | null = null;
let auth: Auth | null = null;

function getMissingEnvVars(): string[] {
  return Object.entries(REQUIRED_ENV_VARS)
    .filter(([, value]) => !value)
    .map(([key]) => key);
}

// Initialisation paresseuse (même logique que lib/firebase.ts et lib/stripe.ts) :
// ne fait échouer `next build` que si une route serveur appelle réellement ces
// identifiants. La clé privée vient de Vercel avec des "\n" littéraux (pas de
// vrais retours à la ligne) : on les restitue avant de construire le certificat.
export function getFirebaseAdminAuth(): Auth {
  if (!auth) {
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
    auth = getAuth(app);
  }
  return auth;
}
