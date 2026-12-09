"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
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
      router.replace("/connexion");
    } else if (hasPurchased === true) {
      // Déjà payé : rien à refaire, direction la roue.
      router.replace("/app");
    }
  }, [user, hasPurchased, router]);

  async function handlePay() {
    if (!user || !withdrawalAccepted) return;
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
        <circle cx="50" cy="50" r="46" fill="var(--color-accent-gold)" />
        <path d="M50 50 L50 4 A46 46 0 0 1 89.8 27 Z" fill="var(--color-v2-icon-profond-b)" />
        <path d="M50 50 L89.8 27 A46 46 0 0 1 89.8 73 Z" fill="var(--color-v2-icon-defi-b)" />
        <path d="M50 50 L89.8 73 A46 46 0 0 1 50 96 Z" fill="var(--color-v2-icon-decale-b)" />
        <path d="M50 50 L50 96 A46 46 0 0 1 10.2 73 Z" fill="var(--color-v2-icon-spirituel)" />
        <path d="M50 50 L10.2 73 A46 46 0 0 1 10.2 27 Z" fill="var(--color-accent-gold)" />
        <path d="M50 50 L10.2 27 A46 46 0 0 1 50 4 Z" fill="var(--color-v2-icon-profond-b)" />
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
