import { NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";

interface ReviewBody {
  rating?: unknown;
  whatItBrought?: unknown;
  anonymous?: unknown;
  isPublic?: unknown;
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const idToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const adminAuth = getFirebaseAdminAuth();

  let uid: string;
  let pseudo: string | undefined;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    const user = await adminAuth.getUser(uid);
    pseudo = user.displayName;
  } catch {
    return NextResponse.json({ error: "Session invalide, reconnecte-toi." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as ReviewBody | null;
  const rating = typeof body?.rating === "number" ? Math.round(body.rating) : NaN;
  const whatItBrought = typeof body?.whatItBrought === "string" ? body.whatItBrought.trim() : "";
  const anonymous = body?.anonymous === true;
  const isPublic = body?.isPublic === true;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Note invalide." }, { status: 400 });
  }
  if (whatItBrought.length === 0 || whatItBrought.length > 500) {
    return NextResponse.json({ error: "Réponse manquante ou trop longue." }, { status: 400 });
  }

  const displayName = anonymous || !pseudo ? "Anonyme" : pseudo;

  await getFirebaseAdminFirestore()
    .collection("reviews")
    .add({
      uid,
      pseudo: displayName,
      rating,
      whatItBrought,
      isPublic,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });

  // Best-effort : un échec d'envoi ne doit jamais faire échouer le dépôt de
  // l'avis, déjà enregistré ci-dessus. Sans ça, elle resterait invisible tant
  // que personne ne va vérifier /admin/avis à la main.
  notifyNewReview({ pseudo: displayName, rating, whatItBrought, isPublic }).catch((err) => {
    console.error("Échec d'envoi Resend (notification avis)", err);
  });

  return NextResponse.json({ ok: true });
}

async function notifyNewReview(review: {
  pseudo: string;
  rating: number;
  whatItBrought: string;
  isPublic: boolean;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY manquant : notification de nouvel avis non envoyée.");
    return;
  }

  const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
  const escapedText = review.whatItBrought
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Oons <contact@oons.fr>",
      to: ["contact@oons.fr"],
      subject: `Nouvel avis Oons (${stars})`,
      html: `
<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#fdf8f3;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf8f3;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 8px;">
                <h1 style="margin:0;font-size:20px;color:#16264a;font-weight:700;">Nouvel avis déposé</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 4px;">
                <p style="margin:0;font-size:18px;color:#fe7a56;">${stars}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 32px 4px;">
                <p style="margin:0;font-size:13px;color:#16264a;opacity:0.65;">${review.pseudo} · ${
                  review.isPublic ? "a accepté qu'il soit rendu public" : "souhaite le garder privé"
                }</p>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 32px 24px;">
                <p style="margin:0;font-size:15px;line-height:1.6;color:#16264a;">${escapedText}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 32px 36px;">
                <a href="https://oons.fr/admin/avis" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#16264a;color:#fdf8f3;font-family:Georgia,serif;font-size:14px;font-weight:700;text-decoration:none;">
                  Modérer cet avis →
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: [
        "Nouvel avis déposé sur Oons",
        "",
        `Note : ${stars}`,
        `De : ${review.pseudo} (${review.isPublic ? "public si approuvé" : "privé"})`,
        "",
        review.whatItBrought,
        "",
        "Modérer : https://oons.fr/admin/avis",
      ].join("\n"),
    }),
  });

  if (!response.ok) {
    console.error("Échec d'envoi Resend (notification avis)", response.status, await response.text().catch(() => ""));
  }
}
