"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { getStoredUtmParams } from "@/lib/utmTracking";
import styles from "./page.module.css";

export default function PaiementPage() {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Obligation légale distincte de l'acceptation des CGV à l'inscription :
  // case dédiée, juste avant le paiement, pour la renonciation expresse au
  // droit de rétractation sur un contenu numérique (voir CGV §7).
  const [withdrawalAccepted, setWithdrawalAccepted] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    } else if (hasPurchased === true) {
      // Déjà payé : rien à refaire, direction la roue.
      router.replace("/app");
    }
  }, [user, hasPurchased, router]);

  useEffect(() => {
    // Seulement quand l'écran de paiement est réellement affiché (pas pour
    // les visites qui rebondissent aussitôt vers /connexion ou /app).
    if (user && hasPurchased === false) {
      track("checkout_page_view", getStoredUtmParams());
    }
  }, [user, hasPurchased]);

  async function handlePay() {
    if (!user || !withdrawalAccepted) return;
    track("checkout_click", getStoredUtmParams());
    setLoading(true);
    setError(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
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
      <svg className={styles.wheel} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 50 L50 4 A46 46 0 0 1 93.75 35.79 Z" fill="var(--color-douce-vivid)" />
        <path d="M50 50 L93.75 35.79 A46 46 0 0 1 77.04 87.21 Z" fill="var(--color-profonde-vivid)" />
        <path d="M50 50 L77.04 87.21 A46 46 0 0 1 22.96 87.21 Z" fill="var(--color-spirituelle-vivid)" />
        <path d="M50 50 L22.96 87.21 A46 46 0 0 1 6.25 35.79 Z" fill="var(--color-defi-vivid)" />
        <path d="M50 50 L6.25 35.79 A46 46 0 0 1 50 4 Z" fill="var(--color-ludique-vivid)" />
      </svg>
      <h1 className={styles.title}>Entre Nous</h1>
      <p className={styles.subtitle}>
        Des questions pour se retrouver, se dire les vraies choses et créer des souvenirs.
      </p>

      <div className={styles.priceCard}>
        <p className={styles.price}>19,90 €</p>
        <p className={styles.priceNote}>paiement unique, sans abonnement</p>
      </div>

      <label className={styles.terms}>
        <input
          type="checkbox"
          checked={withdrawalAccepted}
          onChange={(event) => setWithdrawalAccepted(event.target.checked)}
        />
        <span className={styles.checkbox} aria-hidden="true" />
        <span>
          Je demande l&apos;accès immédiat au contenu numérique et je renonce à mon droit de
          rétractation.
        </span>
      </label>

      <button
        type="button"
        className={styles.payButton}
        onClick={handlePay}
        disabled={loading || !withdrawalAccepted}
      >
        {loading ? "Redirection..." : "Payer"}
      </button>
      {error && <p className={styles.error}>{error}</p>}

      <p className={styles.securedBy}>Paiement sécurisé par Stripe</p>

      <p className={styles.legalLinks}>
        <Link href="/cgv">CGV</Link> · <Link href="/confidentialite">Politique de confidentialité</Link>
      </p>
      <p className={styles.contact}>
        Un souci ? <a href="mailto:contact@oons.fr">contact@oons.fr</a>
      </p>
    </main>
  );
}
