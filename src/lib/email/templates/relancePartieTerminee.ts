import { renderEmailHtml } from "@/lib/email/layout";
import { planPriceDisplay } from "@/data/pricing";

// E-mail 02 (Oons_02_Relance_partie_terminee.md).
export function relancePartieTermineeEmail(
  prenom: string | null,
  unsubscribeUrl: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Et si on prolongeait ce moment ? 💌";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Alors, comment s&rsquo;est passée ta première partie Oons ?</p>
    <p style="margin:0 0 14px;">
      On espère que ces quelques questions t&rsquo;ont permis de partager un joli moment avec tes
      amies.
    </p>
    <p style="margin:0 0 14px;">Et si ce n&rsquo;était que le début ?</p>
    <p style="margin:0 0 14px;">
      Des centaines de questions et de défis t&rsquo;attendent dans l&rsquo;édition Entre Nous, pour
      découvrir de nouvelles facettes de tes amies et créer encore plus de souvenirs.
    </p>
    <p style="margin:0 0 4px;">Profite de notre offre de lancement :</p>
    <p style="margin:0 0 4px;">Abonnement mensuel : ${planPriceDisplay("monthly")}.</p>
    <p style="margin:0 0 14px;"><strong>Abonnement annuel : ${planPriceDisplay("annual")}.</strong></p>
    <p style="margin:18px 0 0;">Au plaisir de te retrouver autour d&rsquo;une prochaine question.</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Alors, comment s'est passée ta première partie Oons ?",
    "",
    "Des centaines de questions et de défis t'attendent dans l'édition Entre Nous.",
    "",
    `Abonnement mensuel ${planPriceDisplay("monthly")}, abonnement annuel ${planPriceDisplay("annual")} : https://oons.fr/paiement`,
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [
      { label: "Je choisis l'abonnement mensuel →", url: "https://oons.fr/paiement", primary: true },
      { label: "Je choisis l'abonnement annuel →", url: "https://oons.fr/paiement", primary: false },
    ],
    footerHtml: `<a href="${unsubscribeUrl}" style="color:#9b8590;">Ne plus recevoir les offres et actualités Oons</a>`,
  });

  return { subject, html, text };
}
