import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Conditions générales de vente — Oons" };

export default function CgvPage() {
  return (
    <LegalPage title="Conditions Générales de Vente" lastUpdated="23 septembre 2026">
      <h2>1. Objet et champ d&apos;application</h2>
      <p>
        Les présentes Conditions Générales de Vente (CGV) régissent les ventes de packs numériques
        (contenus digitaux) proposés sur l&apos;application et le site OONS, édités par
        sakinah.bubble (entreprise individuelle), à toute personne physique consommatrice
        réalisant un achat (ci-après « le Client »). Toute commande implique l&apos;acceptation
        pleine et entière des présentes CGV.
      </p>

      <h2>2. Vendeur</h2>
      <p>sakinah.bubble, entreprise individuelle, exerçant sous la marque OONS.</p>
      <p>SIRET : 104 412 408 00015</p>
      <p>
        Contact : <a href="mailto:contact@oons.fr">contact@oons.fr</a>
      </p>

      <h2>3. Produits</h2>
      <p>
        OONS propose des packs numériques de questions (jeu conversationnel), vendus à l&apos;unité
        ou sous forme d&apos;accès groupé (« All-Access »), ainsi que des cartes-cadeaux numériques.
        L&apos;édition Entre Nous est accessible par abonnement récurrent (mensuel ou annuel), dont
        le prix, la périodicité et les modalités de résiliation sont indiqués avant la souscription.
        L&apos;abonnement se renouvelle automatiquement à chaque échéance au tarif alors en vigueur,
        sauf résiliation par le Client avant la date de renouvellement ; la résiliation prend effet à
        la fin de la période déjà payée, sans remboursement au prorata. Le Client peut résilier à
        tout moment depuis son espace personnel.
      </p>

      <h2>4. Prix</h2>
      <p>
        Les prix sont indiqués en euros, toutes taxes comprises. Le vendeur relevant du régime de la
        franchise en base de TVA (article 293 B du CGI), la TVA n&apos;est pas applicable et ne
        figure pas sur les factures. Les prix affichés au moment de la commande sont ceux
        applicables ; des offres de lancement à durée limitée peuvent être proposées et sont
        indiquées comme telles sur le site.
      </p>

      <h2>5. Commande et paiement</h2>
      <p>
        La commande est finalisée après validation du panier, saisie des informations de paiement et
        confirmation du paiement sécurisé via Stripe (carte bancaire, Apple Pay, Google Pay). La
        commande n&apos;est définitive qu&apos;à réception de la confirmation de paiement. Un e-mail
        de confirmation est envoyé au Client à l&apos;adresse fournie.
      </p>
      <p>
        Des codes promotionnels et cartes-cadeaux peuvent être utilisés selon les conditions en
        vigueur au moment de leur émission.
      </p>

      <h2>6. Livraison / accès au contenu</h2>
      <p>
        Les packs achetés étant des contenus numériques, l&apos;accès est délivré immédiatement après
        validation du paiement, directement dans l&apos;application OONS, sans support physique.
      </p>

      <h2>7. Droit de rétractation</h2>
      <p>
        Conformément à l&apos;article L221-28, 13° du Code de la consommation, le droit de
        rétractation ne peut être exercé pour la fourniture d&apos;un contenu numérique non fourni
        sur un support matériel dont l&apos;exécution a commencé après accord préalable exprès du
        Client et renoncement exprès à son droit de rétractation.
      </p>
      <p>
        En achetant un pack, le Client reconnaît demander l&apos;exécution immédiate du service et
        renonce expressément à son droit de rétractation dès l&apos;accès au contenu.
      </p>

      <h2>8. Remboursement</h2>
      <p>
        En cas de dysfonctionnement technique avéré empêchant l&apos;accès au contenu acheté, ou
        d&apos;erreur de facturation, le Client peut adresser une demande à{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a> dans un délai de 7 jours suivant
        l&apos;achat. Chaque demande est examinée individuellement. Aucun remboursement n&apos;est
        possible au-delà de ce délai ou en cas d&apos;utilisation normale du contenu ou de violation
        des présentes CGV.
      </p>

      <h2>9. Responsabilité</h2>
      <p>
        OONS s&apos;efforce d&apos;assurer l&apos;exactitude et la mise à jour des contenus proposés.
        Le vendeur ne saurait être tenu responsable des dommages résultant d&apos;une mauvaise
        utilisation du service, d&apos;une interruption temporaire indépendante de sa volonté
        (maintenance, panne d&apos;un prestataire technique tel que Vercel ou Firebase), ou
        d&apos;un usage non conforme aux présentes CGV.
      </p>

      <h2>10. Données personnelles</h2>
      <p>
        Le traitement des données personnelles du Client dans le cadre de la commande est décrit
        dans la Politique de confidentialité, accessible sur le site.
      </p>

      <h2>11. Médiation de la consommation</h2>
      <p>
        Conformément au Code de la consommation, en cas de litige non résolu directement avec le
        vendeur (<a href="mailto:contact@oons.fr">contact@oons.fr</a>), le Client peut recourir
        gratuitement au service de médiation CM2C — Centre de la Médiation de la Consommation de
        Conciliateurs de justice, 49 rue de Ponthieu, 75008 Paris —{" "}
        <a href="https://www.cm2c.net" target="_blank" rel="noopener noreferrer">
          www.cm2c.net
        </a>
        .
      </p>

      <h2>12. Droit applicable et litiges</h2>
      <p>
        Les présentes CGV sont soumises au droit français. À défaut de résolution amiable ou par
        voie de médiation, tout litige relève de la compétence des tribunaux français.
      </p>

      <h2>13. Avis</h2>
      <p>
        Le Client peut, s&apos;il le souhaite, publier un avis sur son expérience OONS, signé de
        son pseudo ou laissé anonyme. Cet avis n&apos;est rendu public sur la page de présentation
        d&apos;OONS qu&apos;après relecture et validation par l&apos;éditeur, et uniquement si le
        Client a expressément accepté sa publication.
      </p>
    </LegalPage>
  );
}
