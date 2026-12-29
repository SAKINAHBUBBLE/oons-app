import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 08 (Oons_08_Echec_renouvellement.md) : déclenché par
// invoice.payment_failed côté webhook, uniquement pour une facture de
// renouvellement (billing_reason === "subscription_cycle"), jamais pour un
// simple abandon de panier.
export function echecRenouvellementEmail(prenom: string | null): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Un petit souci avec ton abonnement Oons";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">
      Nous n&rsquo;avons pas pu effectuer le paiement lié au renouvellement de ton abonnement.
    </p>
    <p style="margin:0 0 14px;">
      Pour continuer à profiter d&rsquo;Oons, tu peux vérifier ou mettre à jour ton moyen de paiement.
    </p>
    <p style="margin:18px 0 0;">Si tu rencontres une difficulté, n&rsquo;hésite pas à nous contacter.</p>
    <p style="margin:14px 0 0;">À très vite, inchaAllah !</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Nous n'avons pas pu effectuer le paiement lié au renouvellement de ton abonnement.",
    "",
    "Pour continuer à profiter d'Oons, tu peux vérifier ou mettre à jour ton moyen de paiement : https://oons.fr/app/achats",
    "",
    "Si tu rencontres une difficulté, contacte-nous à contact@oons.fr.",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [
      // Mise à jour du moyen de paiement : géré via le portail client Stripe
      // (voir stripe-webhook et la future page /app/achats), pas via un
      // formulaire maison. À vérifier qu'un lien de portail valable est bien
      // généré pour cette utilisatrice avant envoi réel.
      { label: "Je mets à jour mon moyen de paiement →", url: "https://oons.fr/app/achats", primary: true },
      { label: "Contacter Oons →", url: "https://oons.fr/app/parametres/aide", primary: false },
    ],
  });

  return { subject, html, text };
}
