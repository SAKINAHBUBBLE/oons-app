// Envoi Resend générique, utilisable aussi bien depuis une route appelée par
// le navigateur (voir api/welcome-email, historique) que depuis du code
// serveur pur sans jeton utilisateur (webhook Stripe, tâches programmées) :
// contrairement à l'ancien welcome-email/route.ts, ceci n'est pas une route
// HTTP, juste une fonction appelée directement là où l'envoi est décidé.
export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error(`RESEND_API_KEY manquant : e-mail "${subject}" non envoyé à ${to}.`);
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Oons <contact@oons.fr>", to: [to], subject, html, text }),
    });
    if (!response.ok) {
      console.error(
        `Échec d'envoi Resend ("${subject}" à ${to})`,
        response.status,
        await response.text().catch(() => ""),
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error(`Échec d'envoi Resend ("${subject}" à ${to})`, err);
    return false;
  }
}
