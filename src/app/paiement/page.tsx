"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
    </main>
  );
}
