import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Installer l'application — Oons" };

export default function InstallationPage() {
  return (
    <LegalPage title="Installer Oons sur ton téléphone" lastUpdated="10 décembre 2026">
      <p>
        Oons est une application web : pas besoin de passer par l&apos;App Store ou le Play Store.
        Tu peux l&apos;ajouter directement sur ton écran d&apos;accueil, pour l&apos;ouvrir aussi
        simplement qu&apos;une application classique.
      </p>

      <h2>Sur iPhone (avec Safari)</h2>
      <ol>
        <li>Ouvre oons.fr dans Safari (ça ne fonctionne pas depuis une autre application).</li>
        <li>
          Appuie sur le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut), en
          bas de l&apos;écran.
        </li>
        <li>
          Fais défiler la liste et appuie sur <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
        </li>
        <li>
          Appuie sur <strong>Ajouter</strong>, en haut à droite.
        </li>
      </ol>

      <h2>Sur Android (avec Chrome)</h2>
      <ol>
        <li>Ouvre oons.fr dans Chrome.</li>
        <li>
          Appuie sur le menu <strong>⋮</strong>, en haut à droite.
        </li>
        <li>
          Appuie sur <strong>« Installer l&apos;application »</strong> ou{" "}
          <strong>« Ajouter à l&apos;écran d&apos;accueil »</strong>.
        </li>
        <li>Confirme.</li>
      </ol>

      <p>
        Une fois installée, l&apos;icône Oons apparaît sur ton écran d&apos;accueil comme n&apos;importe
        quelle autre application.
      </p>
    </LegalPage>
  );
}
