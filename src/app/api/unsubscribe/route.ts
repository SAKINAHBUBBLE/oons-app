import { getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { readMarketingConsent } from "@/lib/marketingConsent";

// Jamais la résiliation d'un abonnement payant (voir les instructions de
// chaque modèle d'e-mail) : uniquement le consentement aux communications
// commerciales. Ouvert directement depuis un client mail, donc sans session
// Firebase : authentifié par le jeton opaque stocké sur le compte
// (lib/marketingConsent.ts), pas par un jeton Firebase.
function confirmationPage(message: string): Response {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Oons</title>
<style>body{font-family:Arial,sans-serif;background:#fff;color:#2a0a1e;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;}
p{max-width:420px;font-size:16px;line-height:1.6;}</style></head>
<body><p>${message}</p></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const uid = url.searchParams.get("uid");
  const token = url.searchParams.get("token");

  if (!uid || !token) {
    return confirmationPage("Lien de désinscription invalide.");
  }

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);
  const doc = await userRef.get();
  const consent = readMarketingConsent(doc.data());

  if (!consent || consent.unsubscribeToken !== token) {
    return confirmationPage("Lien de désinscription invalide ou expiré.");
  }

  await userRef.set({ marketingConsent: { accepted: false } }, { merge: true });

  return confirmationPage(
    "C'est fait : tu ne recevras plus d'offres ni d'actualités Oons par e-mail. Les e-mails liés à ton compte (paiement, sécurité) continuent de t'être envoyés normalement.",
  );
}
