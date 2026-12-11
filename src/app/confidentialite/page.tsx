import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Politique de confidentialité — Oons" };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité" lastUpdated="11 décembre 2026">
      <h2>1. Responsable du traitement</h2>
      <p>
        sakinah.bubble, entreprise individuelle (marque OONS) — SIRET 104 412 408 00015 —{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a>, est responsable du traitement des
        données personnelles collectées via le site et l&apos;application OONS.
      </p>

      <h2>2. Données collectées</h2>
      <p>Dans le cadre de l&apos;utilisation d&apos;OONS, les données suivantes peuvent être collectées :</p>
      <ul>
        <li>Données de compte : adresse e-mail, mot de passe (chiffré) ;</li>
        <li>
          Données de commande : historique d&apos;achats, packs débloqués, statut de paiement
          (traitées par Stripe, voir §4) ;
        </li>
        <li>
          Données d&apos;usage : parties jouées, préférences de packs, interactions avec
          l&apos;application, à des fins d&apos;amélioration du service ;
        </li>
        <li>
          Données techniques : adresse IP, type d&apos;appareil, journaux de connexion (à des fins
          de sécurité) ;
        </li>
        <li>
          Avis et pseudo : si l&apos;utilisatrice choisit de publier un avis sur son expérience
          OONS, son pseudo, sa note et le contenu de son avis sont enregistrés.
        </li>
      </ul>
      <p>
        Avec l&apos;accord exprès de l&apos;utilisatrice (case à cocher dédiée), cet avis peut
        être affiché publiquement sur la page de présentation d&apos;OONS, après relecture par
        l&apos;éditeur. Sans cet accord, l&apos;avis reste strictement privé.
      </p>

      <h2>3. Finalités du traitement</h2>
      <p>
        Les données sont traitées pour : la création et la gestion du compte utilisateur ; le
        traitement des commandes et paiements ; l&apos;accès aux contenus achetés ;
        l&apos;amélioration du service et l&apos;assistance client ; le respect des obligations
        légales et comptables.
      </p>

      <h2>4. Destinataires et sous-traitants</h2>
      <p>
        Les données sont hébergées et traitées par les prestataires techniques suivants, agissant en
        qualité de sous-traitants :
      </p>
      <ul>
        <li>Firebase (Google) — authentification et base de données ;</li>
        <li>Stripe — traitement sécurisé des paiements ;</li>
        <li>
          Vercel Inc. — hébergement du site et de l&apos;application, ainsi que mesure
          d&apos;audience anonyme (Vercel Analytics, voir §8).
        </li>
      </ul>
      <p>
        Ces prestataires peuvent être situés hors de l&apos;Union européenne (États-Unis,
        notamment) ; leurs traitements reposent sur des garanties appropriées (clauses
        contractuelles types ou certification équivalente). Aucune donnée n&apos;est vendue à des
        tiers.
      </p>

      <h2>5. Durée de conservation</h2>
      <p>
        Les données de compte sont conservées pendant toute la durée d&apos;utilisation du service,
        puis supprimées ou anonymisées dans un délai raisonnable après suppression du compte, sous
        réserve des durées de conservation légales applicables (notamment comptables et fiscales).
      </p>

      <h2>6. Vos droits</h2>
      <p>
        Conformément au Règlement Général sur la Protection des Données (RGPD) et à la loi
        Informatique et Libertés, vous disposez d&apos;un droit d&apos;accès, de rectification,
        d&apos;effacement, de limitation, d&apos;opposition et de portabilité de vos données. Vous
        pouvez exercer ces droits en écrivant à <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
        Vous disposez également du droit d&apos;introduire une réclamation auprès de la CNIL (
        <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
          www.cnil.fr
        </a>
        ).
      </p>

      <h2>7. Sécurité</h2>
      <p>
        Des mesures techniques et organisationnelles raisonnables sont mises en œuvre pour protéger
        vos données contre tout accès, modification ou divulgation non autorisés (chiffrement des
        mots de passe, connexions sécurisées HTTPS, accès restreint aux données).
      </p>

      <h2>8. Cookies et mesure d&apos;audience</h2>
      <p>
        Le site et l&apos;application peuvent utiliser des cookies strictement nécessaires au
        fonctionnement du service (session, authentification). Aucun cookie publicitaire tiers
        n&apos;est utilisé à ce jour.
      </p>
      <p>
        Une mesure d&apos;audience anonyme (Vercel Analytics) est utilisée pour comprendre la
        fréquentation du site : pages consultées, provenance des visites (réseau social, lien
        direct, campagne). Cette mesure ne dépose aucun cookie, ne permet pas d&apos;identifier une
        personne et n&apos;est associée à aucune donnée de compte (e-mail, pseudo). Conformément
        aux recommandations de la CNIL sur les outils de mesure d&apos;audience exemptés de
        consentement, aucun bandeau cookies n&apos;est donc nécessaire pour cet usage.
      </p>

      <h2>9. Contact</h2>
      <p>
        Pour toute question relative à cette politique ou à vos données personnelles :{" "}
        <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
      </p>
    </LegalPage>
  );
}
