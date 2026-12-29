"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { track } from "@vercel/analytics";
import { RdButton } from "@/components/rd/RdButton";
import { RdCheckbox } from "@/components/rd/RdCheckbox";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { getStoredUtmParams } from "@/lib/utmTracking";
import { planPriceDisplay, type SubscriptionPlan } from "@/data/pricing";
import styles from "./page.module.css";

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PaiementPage() {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const [plan, setPlan] = useState<SubscriptionPlan>("annual");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Obligation légale distincte de l'acceptation des CGV à l'inscription :
  // case dédiée, juste avant le paiement, pour la renonciation expresse au
  // droit de rétractation sur un contenu numérique (voir CGV §7). Absente de
  // la maquette (planche 4 ne montre que la liste d'avantages), mais gardée
  // volontairement : c'est une obligation légale, pas un choix esthétique.
  const [withdrawalAccepted, setWithdrawalAccepted] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    } else if (hasPurchased === true) {
      router.replace("/app");
    }
  }, [user, hasPurchased, router]);

  useEffect(() => {
    if (user && hasPurchased === false) {
      track("checkout_page_view", getStoredUtmParams());
    }
  }, [user, hasPurchased]);

  async function handlePay() {
    if (!user || !withdrawalAccepted) return;
    track("checkout_click", { plan, ...getStoredUtmParams() });
    setLoading(true);
    setError(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (!response.ok) {
        throw new Error("La création de la session de paiement a échoué.");
      }
      const { url } = await response.json();
      window.location.href = url;
    } catch {
      setError("Une erreur est survenue. Réessaie dans un instant.");
      setLoading(false);
    }
  }

  if (!user || hasPurchased === true) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>Entre Nous</span>
        </div>

        <h1 className={styles.title}>Débloque Entre Nous</h1>

        <div className={styles.features}>
          <div className={styles.feature}>
            <CheckIcon />
            471 cartes, 5 catégories
          </div>
          <div className={styles.feature}>
            <CheckIcon />
            Accès illimité tant que l&apos;abonnement est actif
          </div>
          <div className={styles.feature}>
            <CheckIcon />
            Carte, Apple Pay, Google Pay, PayPal
          </div>
        </div>

        <div className={styles.planChoice} role="radiogroup" aria-label="Choix de la formule">
          <button
            type="button"
            role="radio"
            aria-checked={plan === "annual"}
            className={`${styles.planOption} ${plan === "annual" ? styles.planOptionSelected : ""}`}
            onClick={() => setPlan("annual")}
          >
            <span className={styles.planBadge}>Offre de lancement</span>
            <span className={styles.planName}>Annuel</span>
            <span className={styles.planPrice}>{planPriceDisplay("annual")}</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={plan === "monthly"}
            className={`${styles.planOption} ${plan === "monthly" ? styles.planOptionSelected : ""}`}
            onClick={() => setPlan("monthly")}
          >
            <span className={styles.planName}>Mensuel</span>
            <span className={styles.planPrice}>{planPriceDisplay("monthly")}</span>
          </button>
        </div>

        <RdCheckbox
          className={styles.withdrawal}
          checked={withdrawalAccepted}
          onChange={(event) => setWithdrawalAccepted(event.target.checked)}
        >
          Je demande l&apos;accès immédiat au contenu numérique et je renonce à mon droit de
          rétractation.
        </RdCheckbox>

        {error && <p className={styles.error}>{error}</p>}

        <RdButton fullWidth onClick={handlePay} disabled={loading || !withdrawalAccepted}>
          {loading ? "Redirection..." : `Je m'abonne · ${planPriceDisplay(plan)}`}
        </RdButton>

        <p className={styles.securedBy}>Paiement sécurisé par Stripe · Résiliable à tout moment</p>

        <p className={styles.legalLinks}>
          <Link href="/cgv">CGV</Link> · <Link href="/confidentialite">Politique de confidentialité</Link>
        </p>
        <p className={styles.contact}>
          Un souci ? <a href="mailto:contact@oons.fr">contact@oons.fr</a>
        </p>
      </div>
    </main>
  );
}
