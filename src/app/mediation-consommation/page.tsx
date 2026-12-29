import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Médiation de la consommation — Oons" };

export default function MediationConsommationPage() {
  return (
    <LegalPage title="Médiation de la consommation" lastUpdated="23 septembre 2026">
      <p>
        Conformément aux articles L.616-1 et R.616-1 du Code de la consommation, tout consommateur a
        le droit de recourir gratuitement à un médiateur de la consommation en vue de la résolution
        amiable d&apos;un litige qui l&apos;opposerait à sakinah.bubble (marque OONS). Le médiateur
        retenu est :
      </p>
      <p>
        CM2C — Centre de la Médiation de la Consommation de Conciliateurs de justice
        <br />
        Association Loi 1901 agréée par la CECMC — n° W751237320
        <br />
        Siège social : 49 rue de Ponthieu, 75008 Paris
        <br />
        Site internet :{" "}
        <a href="https://www.cm2c.net" target="_blank" rel="noopener noreferrer">
          www.cm2c.net
        </a>
      </p>
      <p>
        Cette médiation ne s&apos;applique qu&apos;aux litiges de consommation n&apos;ayant pu être
        résolus par une réclamation écrite préalable directement adressée à{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
      </p>
    </LegalPage>
  );
}
