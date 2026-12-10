import { NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

const MIN_LENGTH = 5;
const MAX_LENGTH = 4000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let uid: string;
  let email: string | undefined;
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as
    | { message?: unknown; replyEmail?: unknown }
    | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const replyEmail = typeof body?.replyEmail === "string" ? body.replyEmail.trim() : "";
  if (message.length < MIN_LENGTH || message.length > MAX_LENGTH) {
    return NextResponse.json(
      { error: `Le message doit faire entre ${MIN_LENGTH} et ${MAX_LENGTH} caractères.` },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(replyEmail)) {
    return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL_TO || "contact@oons.fr";
  if (!apiKey) {
    console.error("RESEND_API_KEY manquant : message de contact non envoyé.");
    return NextResponse.json({ error: "Une erreur est survenue. Réessaie plus tard." }, { status: 500 });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        // TODO: repasser à "Oons <contact@oons.fr>" une fois le domaine oons.fr
        // affiché "Verified" sur resend.com/domains (vérification DNS encore en
        // cours côté Ionos au moment de ce commit).
        from: "Oons <onboarding@resend.dev>",
        to: [to],
        reply_to: replyEmail,
        subject: "Nouveau message depuis l'app Oons",
        text: `Message envoyé depuis l'app Oons, réponse souhaitée à ${replyEmail} (compte : ${email ?? "sans e-mail"}, uid : ${uid}) :\n\n${message}`,
      }),
    });
    if (!response.ok) {
      console.error("Échec d'envoi Resend", response.status, await response.text().catch(() => ""));
      throw new Error("RESEND_FAILED");
    }
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Une erreur est survenue. Réessaie plus tard." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
