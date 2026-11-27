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

  useEffect(() => {
    if (user === null) {
      router.replace("/connexion");
    } else if (hasPurchased === true) {
      // Déjà payé : rien à refaire, direction la roue.
      router.replace("/app");
    }
  }, [user, hasPurchased, router]);

  async function handlePay() {
    if (!user) return;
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
      <p className={styles.price}>19,90 €</p>
      <button
        type="button"
        className={styles.payButton}
        onClick={handlePay}
        disabled={loading}
      >
        {loading ? "Redirection..." : "Payer"}
      </button>
      {error && <p className={styles.error}>{error}</p>}
    </main>
  );
}
