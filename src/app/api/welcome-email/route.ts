import { NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

// Email de bienvenue personnalisé (Resend), envoyé une fois juste après la
// création de compte (voir src/app/connexion/page.tsx) — distinct de l'e-mail
// de vérification générique envoyé par Firebase. Échec non bloquant côté
// appelant : ne doit jamais empêcher l'inscription de réussir.
export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let email: string | undefined;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    email = decoded.email;
  } catch {
    return NextResponse.json({ error: "Session invalide." }, { status: 401 });
  }

  if (!email) {
    return NextResponse.json({ error: "Compte sans e-mail." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY manquant : e-mail de bienvenue non envoyé.");
    return NextResponse.json({ error: "Service d'e-mail non configuré." }, { status: 500 });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Oons <contact@oons.fr>",
        to: [email],
        subject: "Bienvenue sur Oons 🧡",
        text: [
          "Bienvenue sur Oons,",
          "",
          "Ton compte est prêt. Entre Nous t'attend : une roue, une question, et une conversation qui prend son temps.",
          "",
          "On est vraiment contentes de t'accueillir.",
          "",
          "À très vite,",
          "L'équipe Oons",
          "oons.fr",
        ].join("\n"),
      }),
    });
    if (!response.ok) {
      console.error("Échec d'envoi Resend (bienvenue)", response.status, await response.text().catch(() => ""));
      return NextResponse.json({ error: "Envoi échoué." }, { status: 502 });
    }
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Envoi échoué." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
