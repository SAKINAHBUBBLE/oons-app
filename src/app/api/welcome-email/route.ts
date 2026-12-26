import { NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";

const SITE_URL = "https://oons.fr";

// HTML volontairement simple (styles en ligne, pas de CSS externe ni de
// grille complexe) : c'est ce qui passe le mieux à travers les différents
// clients mail (Gmail, Outlook, Apple Mail...).
// Palette/typo alignées sur la nouvelle identité (fond blanc, encre #2A0A1E,
// fuchsia #E4006C), mais sans les polices web (Anton, DM Sans) : les clients
// mail n'embarquent pas de polices personnalisées de façon fiable, d'où une
// pile système "poster" (Impact/Arial Black) pour les titres et Arial pour
// le corps, qui s'affiche partout sans dépendre d'un chargement de police.
function welcomeEmailHtml(): string {
  return `
<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1.5px solid #2a0a1e;border-radius:10px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:36px 32px 8px;">
                <img src="${SITE_URL}/brand/oons_logo_prune.png" width="140" alt="Oons" style="display:block;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 32px 4px;">
                <h1 style="margin:0;font-family:Impact,'Arial Black',Arial,sans-serif;font-size:26px;text-transform:uppercase;color:#2a0a1e;font-weight:400;">Bienvenue chez Oons</h1>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:12px 36px 8px;">
                <p style="margin:0;font-size:15px;line-height:1.6;color:#2a0a1e;">
                  Ton compte est prêt. Une roue. Une question. Et tout peut arriver.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 32px 8px;">
                <a href="${SITE_URL}" style="display:inline-block;padding:14px 28px;border:1.5px solid #2a0a1e;border-radius:6px;background:#e4006c;color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;letter-spacing:0.05em;text-transform:uppercase;text-decoration:none;">
                  Découvrir Entre Nous →
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 32px 36px;">
                <p style="margin:0;font-size:13.5px;line-height:1.6;color:#6b5260;">
                  À très vite, l&rsquo;équipe Oons
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0;font-size:12px;color:#6b5260;">oons.fr</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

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
        html: welcomeEmailHtml(),
        text: [
          "Bienvenue sur Oons,",
          "",
          "Ton compte est prêt. Une roue. Une question. Et tout peut arriver.",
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
