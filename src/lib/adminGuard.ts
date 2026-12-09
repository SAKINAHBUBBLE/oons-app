import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

// Liste blanche par variable d'environnement (serveur uniquement) : pas de
// claim "isAdmin" à poser manuellement sur un compte, juste une adresse à
// ajouter dans les Environment Variables Vercel (ADMIN_EMAILS, séparées par
// une virgule).
function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

// Renvoie l'email vérifié si la requête est authentifiée ET figure dans
// ADMIN_EMAILS, sinon null (jeton absent/invalide ou email non autorisé).
export async function requireAdmin(request: Request): Promise<string | null> {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) return null;

  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    const email = decoded.email?.toLowerCase();
    if (!email || !getAdminEmails().includes(email)) return null;
    return email;
  } catch {
    return null;
  }
}
