import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 09 (Oons_09_Confirmation_resiliation.md) : déclenché quand
// cancel_at_period_end passe à true (customer.subscription.updated), avec la
// date de fin d'accès réelle (fin de la période déjà payée). Envoyé même sans
// consentement marketing — ce n'est pas une communication commerciale (voir
// les instructions du modèle), seul le bouton de réactivation est à adapter
// selon le consentement si jamais il est traité comme tel.
export function confirmationResiliationEmail(
  prenom: string | null,
  accessEndsAtLabel: string | null,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Déjà le moment de se dire au revoir ? 💌";

  const accessLine = accessEndsAtLabel
    ? `Ta demande de résiliation a bien été prise en compte, mais tu peux encore profiter d&rsquo;Oons jusqu&rsquo;au ${accessEndsAtLabel}.`
    : "Ta demande de résiliation a bien été prise en compte.";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">On est sincèrement tristes de te voir partir.</p>
    <p style="margin:0 0 14px;">${accessLine}</p>
    <p style="margin:0 0 14px;">Peut-être n&rsquo;a-t-on pas encore eu le temps de vivre tous ces beaux moments ensemble&hellip;</p>
    <p style="margin:0 0 14px;">Si quelque chose t&rsquo;a manqué dans ton expérience, on aimerait beaucoup le savoir.</p>
  `;

  const text = [
    salutation,
    "",
    "On est sincèrement tristes de te voir partir.",
    "",
    accessEndsAtLabel
      ? `Ta demande de résiliation a bien été prise en compte, mais tu peux encore profiter d'Oons jusqu'au ${accessEndsAtLabel}.`
      : "Ta demande de résiliation a bien été prise en compte.",
    "",
    "Et si tu changes d'avis, il est encore temps de poursuivre l'aventure avec nous : https://oons.fr/paiement",
    "",
    "Merci d'avoir fait partie de l'histoire d'Oons. On espère te retrouver très bientôt, inchaAllah.",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml:
      bodyHtml +
      `<p style="margin:18px 0 0;">Et si tu changes d&rsquo;avis, il est encore temps de poursuivre l&rsquo;aventure avec nous.</p>
       <p style="margin:18px 0 0;">Merci d&rsquo;avoir fait partie de l&rsquo;histoire d&rsquo;Oons.</p>
       <p style="margin:4px 0 0;">On espère te retrouver très bientôt, inchaAllah.</p>
       <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>`,
    buttons: [
      { label: "Je partage mon avis →", url: "https://oons.fr/app/fin", primary: false },
      // Un clic ne doit jamais, à lui seul, annuler la résiliation ni
      // déclencher un paiement (voir les instructions du modèle) : cette
      // page doit demander une confirmation explicite avant toute
      // réactivation réelle. Reste à construire (hors scope de ce commit).
      { label: "Je réactive mon abonnement →", url: "https://oons.fr/paiement", primary: true },
    ],
  });

  return { subject, html, text };
}
