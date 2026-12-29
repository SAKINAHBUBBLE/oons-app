import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 06 (Oons_06_Demande_avis.md) : pas de contenu promotionnel, mais
// soumis comme les autres au contrôle des préférences de communication
// (voir les instructions du modèle).
export function demandeAvisEmail(
  prenom: string | null,
  unsubscribeUrl: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Et si, cette fois, c'était nous qui t'écoutions ? 💕";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Depuis quelque temps, Oons t&rsquo;invite à poser des questions à tes amies.</p>
    <p style="margin:0 0 14px;">
      Aujourd&rsquo;hui, c&rsquo;est à notre tour de t&rsquo;en poser une : comment se passe ton
      expérience avec Oons ?
    </p>
    <p style="margin:0 0 14px;">
      Ce que tu aimes, ce qui te manque, ce que tu aimerais découvrir&hellip; Ton avis compte et nous
      aide à faire grandir Oons.
    </p>
    <p style="margin:18px 0 0;">Merci de faire partie de cette aventure.</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Comment se passe ton expérience avec Oons ? Ton avis compte et nous aide à faire grandir Oons.",
    "",
    "Je partage mon avis : https://oons.fr/app/fin",
    "",
    "Merci de faire partie de cette aventure.",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [{ label: "Je partage mon avis →", url: "https://oons.fr/app/fin", primary: true }],
    footerHtml: `<a href="${unsubscribeUrl}" style="color:#9b8590;">Ne plus recevoir les offres et actualités Oons</a>`,
  });

  return { subject, html, text };
}
