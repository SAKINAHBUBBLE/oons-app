import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 10 (Oons_10_Renouvellement_annuel.md) : déclenché par
// invoice.upcoming (abonnement annuel actif, renouvellement automatique
// activé). Le délai avant l'échéance (combien de jours à l'avance Stripe
// envoie invoice.upcoming) se configure dans le Dashboard Stripe
// (Paramètres > Abonnements), pas ici — à vérifier par Asma avant mise en
// production, comme le demande le modèle.
export function renouvellementAnnuelEmail(
  prenom: string | null,
  dateRenouvellement: string,
  montant: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Et si on continuait à créer de beaux souvenirs ensemble ? 💕";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Voilà bientôt un an qu&rsquo;Oons fait partie de ton quotidien.</p>
    <p style="margin:0 0 14px;">
      On espère avoir contribué à de jolis moments entre amies, à de belles découvertes et à des
      conversations qui comptent.
    </p>
    <p style="margin:0 0 14px;">
      Ton abonnement annuel sera renouvelé le <strong>${dateRenouvellement}</strong>, pour un montant
      de <strong>${montant}</strong>.
    </p>
    <p style="margin:0 0 14px;">Tu peux consulter ou gérer ton abonnement depuis ton espace personnel.</p>
    <p style="margin:18px 0 0;">Merci de continuer à faire grandir cette aventure avec nous.</p>
    <p style="margin:4px 0 0;">Encore tant de choses à se raconter&hellip;</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Voilà bientôt un an qu'Oons fait partie de ton quotidien.",
    "",
    `Ton abonnement annuel sera renouvelé le ${dateRenouvellement}, pour un montant de ${montant}.`,
    "",
    "Tu peux consulter ou gérer ton abonnement depuis ton espace personnel : https://oons.fr/app/achats",
    "",
    "Merci de continuer à faire grandir cette aventure avec nous. Encore tant de choses à se raconter…",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [{ label: "Mon abonnement →", url: "https://oons.fr/app/achats", primary: true }],
  });

  return { subject, html, text };
}
