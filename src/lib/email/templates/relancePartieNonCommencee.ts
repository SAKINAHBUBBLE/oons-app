import { renderEmailHtml } from "@/lib/email/layout";

// E-mail 03 (Oons_03_Relance_partie_non_commencee.md).
export function relancePartieNonCommenceeEmail(
  prenom: string | null,
  unsubscribeUrl: string,
): { subject: string; html: string; text: string } {
  const salutation = prenom ? `Salam ${prenom},` : "Salam,";
  const subject = "Ta partie offerte t'attend toujours 💕";

  const bodyHtml = `
    <p style="margin:0 0 14px;">${salutation}</p>
    <p style="margin:0 0 14px;">Et si tu profitais de ton prochain moment entre amies pour découvrir Oons ?</p>
    <p style="margin:0 0 14px;">Tes 5 tours de roue offerts t&rsquo;attendent toujours.</p>
    <p style="margin:0 0 14px;">
      Une belle occasion de sortir des conversations habituelles, de redécouvrir tes amies et de
      créer de nouveaux souvenirs.
    </p>
    <p style="margin:18px 0 0;">À très vite, inchaAllah !</p>
    <p style="margin:14px 0 0;font-weight:bold;">Oons ♡</p>
  `;

  const text = [
    salutation,
    "",
    "Et si tu profitais de ton prochain moment entre amies pour découvrir Oons ? Tes 5 tours de roue offerts t'attendent toujours.",
    "",
    "Je lance ma partie gratuite : https://oons.fr/app",
    "",
    "À très vite, inchaAllah !",
    "",
    "Oons ♡",
  ].join("\n");

  const html = renderEmailHtml({
    bodyHtml,
    buttons: [{ label: "Je lance ma partie gratuite →", url: "https://oons.fr/app", primary: true }],
    footerHtml: `<a href="${unsubscribeUrl}" style="color:#9b8590;">Ne plus recevoir les offres et actualités Oons</a>`,
  });

  return { subject, html, text };
}
