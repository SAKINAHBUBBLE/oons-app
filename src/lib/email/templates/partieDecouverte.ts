import { renderEmailHtml } from "@/lib/email/layout";
import { planPriceDisplay } from "@/data/pricing";

// E-mail 01 (Oons_01_Partie_decouverte.md) : envoyé à l'inscription (c'est,
// dans cette application, le moment de la "demande d'accès à la partie
// gratuite" — il n'existe pas de parcours séparé par simple e-mail avant
// création de compte). Remplace l'ancien e-mail de bienvenue générique.
export function partieDecouverteEmail(
  prenom: string | null,
  unsubscribeUrl: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Ta partie découverte Oons t'attend !";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Prête à passer un joli moment entre amies ?</p>
    <p style="margin:0 0 14px;">
      On t&rsquo;offre <strong>5 tours de roue</strong> pour découvrir l&rsquo;univers d&rsquo;Oons, entre
      légèreté, confidences, réflexions et complicité.
    </p>
    <p style="margin:0 0 18px;">Installe-toi avec tes amies et laissez-vous emporter par la conversation.</p>
  `;

  const offerHtml = `
    <p style="margin:18px 0 10px;">
      Et si tu as envie de prolonger ce moment, profite de notre offre de lancement pour accéder à
      des centaines de questions et de défis dans l&rsquo;édition Entre Nous.
    </p>
    <p style="margin:0 0 4px;">Abonnement mensuel : ${planPriceDisplay("monthly")}.</p>
    <p style="margin:0 0 4px;"><strong>Offre de lancement annuelle : ${planPriceDisplay("annual")}.</strong></p>
  `;

  const text = [
    salutation,
    "",
    "Prête à passer un joli moment entre amies ?",
    "",
    "On t'offre 5 tours de roue pour découvrir l'univers d'Oons, entre légèreté, confidences, réflexions et complicité.",
    "",
    "Je découvre ma partie offerte : https://oons.fr/app",
    "",
    `Et si tu as envie de prolonger ce moment : abonnement mensuel ${planPriceDisplay("monthly")}, offre de lancement annuelle ${planPriceDisplay("annual")}.`,
    "",
    "À vous de jouer !",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml: bodyHtml + offerHtml + `<p style="margin:18px 0 0;">À vous de jouer !</p><p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>`,
    buttons: [
      { label: "Je découvre ma partie offerte →", url: "https://oons.fr/app", primary: true },
      { label: `Je choisis l'abonnement mensuel →`, url: "https://oons.fr/paiement", primary: false },
      { label: `Je choisis l'abonnement annuel →`, url: "https://oons.fr/paiement", primary: false },
    ],
    footerHtml: `<a href="${unsubscribeUrl}" style="color:#9b8590;">Ne plus recevoir les offres et actualités Oons</a>`,
  });

  return { subject, html, text };
}
