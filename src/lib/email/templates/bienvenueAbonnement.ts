import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 05 (voir Oons_Emails_de_lancement/Oons_05_Bienvenue_abonnement.md) :
// envoyé une seule fois à l'activation du tout premier abonnement (jamais à
// chaque renouvellement), déclenché depuis le webhook Stripe
// (customer.subscription.created, statut "active").
//
// url_installation : pointe vers /installer (à créer, voir le modèle 05) ;
// url_jeu vers /app (contrôle d'accès déjà géré par la page elle-même).
// Pas de bouton "Mon abonnement" : retiré lors de la validation d'Asma.
export function bienvenueAbonnementEmail(prenom: string | null): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Bienvenue dans l'univers Oons ! 💕";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Merci pour ta confiance et bienvenue chez Oons !</p>
    <p style="margin:0 0 14px;">
      Ton abonnement est désormais actif. L&rsquo;intégralité de l&rsquo;édition Entre Nous t&rsquo;attend,
      avec des centaines de questions et de défis à partager avec tes amies.
    </p>
    <p style="margin:0 0 14px;">
      Il y a des questions qui font sourire, d&rsquo;autres qui restent en nous longtemps après la
      réponse.
    </p>
    <p style="margin:18px 0 0;">On te souhaite de précieux moments et de merveilleux souvenirs.</p>
    <p style="margin:4px 0 0;">À très vite, inchaAllah !</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Merci pour ta confiance et bienvenue chez Oons !",
    "",
    "Ton abonnement est désormais actif. L'intégralité de l'édition Entre Nous t'attend, avec des centaines de questions et de défis à partager avec tes amies.",
    "",
    "On te souhaite de précieux moments et de merveilleux souvenirs. À très vite, inchaAllah !",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [
      { label: "J'installe l'application Oons →", url: "https://oons.fr/installer", primary: true },
      { label: "Je lance ma première partie →", url: "https://oons.fr/app", primary: false },
    ],
  });

  return { subject, html, text };
}
