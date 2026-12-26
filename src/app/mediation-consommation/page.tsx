import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Médiation de la consommation — Oons" };

// Contenu provisoire : il manque le nom et les coordonnées du médiateur de la
// consommation auprès duquel sakinah.bubble est effectivement inscrite (ou la
// confirmation qu'aucune inscription n'est requise). Texte à remplacer dès que
// cette information est fournie — voir le rapport de cette tâche.
export default function MediationConsommationPage() {
  return (
    <LegalPage title="Médiation de la consommation" lastUpdated="à compléter">
      <p>
        Conformément aux articles L.616-1 et R.616-1 du Code de la consommation, tout consommateur a
        le droit de recourir gratuitement à un médiateur de la consommation en vue de la résolution
        amiable d&apos;un litige qui l&apos;opposerait à sakinah.bubble (marque OONS).
      </p>
      <p>
        <strong>
          Le nom et les coordonnées du médiateur compétent seront précisés sur cette page
          prochainement.
        </strong>{" "}
        En attendant, pour tout litige, vous pouvez nous contacter directement à{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
      </p>
    </LegalPage>
  );
}
