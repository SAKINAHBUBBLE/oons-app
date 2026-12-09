"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { useAuthUser } from "@/lib/useAuthUser";
import { refreshPurchaseStatus } from "@/lib/purchase";
import styles from "./page.module.css";

const MAX_ATTEMPTS = 13;
const RETRY_DELAY_MS = 1500;

type Status = "pending" | "confirmed" | "timedOut";

export default function PaiementSuccesPage() {
  const router = useRouter();
  const user = useAuthUser();
  // Le webhook Stripe pose l'accès quelques instants après cette redirection :
  // on sonde le claim Firebase jusqu'à ce qu'il apparaisse plutôt que de
  // prétendre l'accès actif avant qu'il ne le soit vraiment.
  const [status, setStatus] = useState<Status>("pending");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    track("purchase", { pack: "entre-nous" });
  }, []);

  useEffect(() => {
    if (user === null) {
      router.replace("/connexion");
      return;
    }
    if (!user) return;
    const currentUser = user;

    let cancelled = false;

    async function poll() {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        const confirmed = await refreshPurchaseStatus(currentUser);
        if (cancelled) return;
        if (confirmed) {
          setStatus("confirmed");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
      if (!cancelled) setStatus("timedOut");
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [user, router, retryKey]);

  if (status === "confirmed") {
    return (
      <main className={styles.page}>
        <div className={styles.confetti} aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className={styles.confettiPiece} />
          ))}
        </div>

        <svg className={styles.wheel} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="var(--color-accent-gold)" />
          <path d="M50 50 L50 4 A46 46 0 0 1 89.8 27 Z" fill="var(--color-v2-icon-profond-b)" />
          <path d="M50 50 L89.8 27 A46 46 0 0 1 89.8 73 Z" fill="var(--color-v2-icon-defi-b)" />
          <path d="M50 50 L89.8 73 A46 46 0 0 1 50 96 Z" fill="var(--color-v2-icon-decale-b)" />
          <path d="M50 50 L50 96 A46 46 0 0 1 10.2 73 Z" fill="var(--color-v2-icon-spirituel)" />
          <path d="M50 50 L10.2 73 A46 46 0 0 1 10.2 27 Z" fill="var(--color-accent-gold)" />
          <path d="M50 50 L10.2 27 A46 46 0 0 1 50 4 Z" fill="var(--color-v2-icon-profond-b)" />
        </svg>

        <h1 className={styles.title}>Bienvenue chez Oons 🧡</h1>
        <p className={styles.text}>
          Ton paiement est confirmé et ton accès est activé. Installez-vous sans réserve : vous
          êtes en noble compagnie.
        </p>

        <button type="button" className={styles.payButton} onClick={() => router.replace("/app")}>
          Lancer la roue
        </button>
      </main>
    );
  }

  if (status === "timedOut") {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>Ton paiement est confirmé ✨</h1>
        <p className={styles.text}>
          C&apos;est un peu plus long que prévu, ton paiement est bien enregistré.
        </p>
        <button
          type="button"
          className={styles.payButton}
          onClick={() => {
            setStatus("pending");
            setRetryKey((key) => key + 1);
          }}
        >
          Réessayer
        </button>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Ton paiement est confirmé ✨</h1>
      <p className={styles.text}>On prépare ton accès, ça ne prend que quelques secondes.</p>
      <div className={styles.loader} role="status" aria-label="Activation en cours">
        <span className={styles.loaderBar} />
        <span className={styles.loaderBar} />
        <span className={styles.loaderBar} />
      </div>
    </main>
  );
}
