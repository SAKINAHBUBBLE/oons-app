import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Mentions légales — Oons" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales" lastUpdated="23 septembre 2026">
      <h2>1. Éditeur du site</h2>
      <p>
        Le site oons.fr est édité par Asma Selami, entrepreneur individuel (auto-entrepreneuse),
        exerçant sous le nom commercial SAKINAH bubble et la marque OONS.
      </p>
      <p>Adresse : 12 avenue Maurice Benhamou, 93140 Bondy, France</p>
      <p>
        Adresse e-mail : <a href="mailto:contact@oons.fr">contact@oons.fr</a>
      </p>
      <p>Numéro SIRET : 104 412 408 00015</p>
      <p>
        TVA : TVA non applicable, article 293 B du Code général des impôts (régime de la franchise en
        base de TVA).
      </p>

      <h2>2. Directeur de la publication</h2>
      <p>Le directeur de la publication est Asma Selami.</p>

      <h2>3. Hébergeur</h2>
      <p>Le site est hébergé par Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis.</p>
      <p>
        Site :{" "}
        <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">
          vercel.com
        </a>
      </p>

      <h2>4. Propriété intellectuelle</h2>
      <p>
        L&apos;ensemble des contenus présents sur le site et dans l&apos;application OONS (textes,
        questions, visuels, logo, illustrations, interface, code) est protégé par le droit
        d&apos;auteur et le droit de la propriété intellectuelle. Toute reproduction, représentation,
        modification ou diffusion, totale ou partielle, sans autorisation écrite préalable, est
        interdite.
      </p>

      <h2>5. Données personnelles</h2>
      <p>
        Le traitement de vos données personnelles est décrit dans la Politique de confidentialité,
        accessible sur le site. Conformément au RGPD, vous disposez de droits d&apos;accès, de
        rectification et de suppression de vos données. Pour exercer ces droits, contactez{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
      </p>

      <h2>6. Médiation de la consommation</h2>
      <p>
        Conformément aux articles L.616-1 et R.616-1 du Code de la consommation, le consommateur peut
        recourir gratuitement à un médiateur de la consommation en vue de la résolution amiable
        d&apos;un litige. Le médiateur retenu est :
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

      <h2>7. Droit applicable</h2>
      <p>
        Les présentes mentions légales sont soumises au droit français. En cas de litige et à défaut
        de résolution amiable, les tribunaux français compétents seront seuls saisis.
      </p>
    </LegalPage>
  );
}
