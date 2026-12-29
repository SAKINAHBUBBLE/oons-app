// Habillage commun à tous les e-mails Oons (styles en ligne, pas de CSS
// externe : voir le commentaire original dans l'ancien welcome-email/route.ts,
// qui a inspiré cette palette/typo). Chaque modèle (src/lib/email/templates/)
// ne fournit que son contenu propre (paragraphes, boutons, lien de pied de
// page) ; cette fonction s'occupe du conteneur, du logo et de la signature.
const SITE_URL = "https://oons.fr";

export interface EmailButton {
  label: string;
  url: string;
  primary?: boolean;
}

export interface EmailLayoutParams {
  bodyHtml: string;
  buttons?: EmailButton[];
  // Lien de désinscription (communications commerciales) ou autre mention de
  // pied de page, distinct du corps du message — voir les instructions
  // d'intégration de chaque modèle pour savoir s'il est requis ici.
  footerHtml?: string;
}

function buttonHtml({ label, url, primary = true }: EmailButton): string {
  const background = primary ? "#e4006c" : "#ffffff";
  const color = primary ? "#ffffff" : "#2a0a1e";
  return `
    <tr>
      <td align="center" style="padding:8px 32px;">
        <a href="${url}" style="display:inline-block;padding:14px 28px;border:1.5px solid #2a0a1e;border-radius:6px;background:${background};color:${color};font-family:Arial,sans-serif;font-size:14px;font-weight:bold;letter-spacing:0.03em;text-decoration:none;">
          ${label}
        </a>
      </td>
    </tr>`;
}

export function renderEmailHtml({ bodyHtml, buttons = [], footerHtml }: EmailLayoutParams): string {
  return `
<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1.5px solid #2a0a1e;border-radius:10px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:36px 32px 8px;">
                <img src="${SITE_URL}/brand/oons_logo_prune.png" width="140" alt="Oons" style="display:block;" />
              </td>
            </tr>
            <tr>
              <td style="padding:16px 36px 8px;font-size:15px;line-height:1.65;color:#2a0a1e;">
                ${bodyHtml}
              </td>
            </tr>
            ${buttons.map(buttonHtml).join("")}
            <tr>
              <td align="center" style="padding:28px 32px 36px;">
                <p style="margin:0;font-size:13.5px;line-height:1.6;color:#6b5260;">
                  oons.fr
                </p>
              </td>
            </tr>
          </table>
          ${
            footerHtml
              ? `<p style="margin:18px 0 0;max-width:480px;font-size:11.5px;line-height:1.6;color:#9b8590;text-align:center;">${footerHtml}</p>`
              : ""
          }
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
