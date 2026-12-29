import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 04 (Oons_04_Relance_partie_inachevee.md).
export function relancePartieInacheveeEmail(
  prenom: string | null,
  unsubscribeUrl: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Et si on reprenait là où on en était ? 💕";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Il te reste encore quelques questions à découvrir dans ta partie offerte !</p>
    <p style="margin:0 0 14px;">
      À l&rsquo;occasion de ton prochain moment entre amies, retrouve Oons et laisse la conversation
      reprendre son cours.
    </p>
    <p style="margin:0 0 14px;">Qui sait ce que les prochaines questions te réservent ?</p>
    <p style="margin:18px 0 0;">À toi de jouer !</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Il te reste encore quelques questions à découvrir dans ta partie offerte !",
    "",
    "Je reprends ma partie gratuite : https://oons.fr/app",
    "",
    "À toi de jouer !",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [{ label: "Je reprends ma partie gratuite →", url: "https://oons.fr/app", primary: true }],
    footerHtml: `<a href="${unsubscribeUrl}" style="color:#9b8590;">Ne plus recevoir les offres et actualités Oons</a>`,
  });

  return { subject, html, text };
}
