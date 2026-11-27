"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { useAuthUser } from "@/lib/useAuthUser";
import { refreshPurchaseStatus } from "@/lib/purchase";
import styles from "../page.module.css";

const MAX_ATTEMPTS = 6;
const RETRY_DELAY_MS = 1500;

export default function PaiementSuccesPage() {
  const router = useRouter();
  const user = useAuthUser();
  // Le webhook Stripe pose l'accès quelques instants après cette redirection :
  // on sonde le claim Firebase jusqu'à ce qu'il apparaisse plutôt que de
  // prétendre l'accès actif avant qu'il ne le soit vraiment.
  const [timedOut, setTimedOut] = useState(false);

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
          router.replace("/app");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
      if (!cancelled) setTimedOut(true);
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [user, router]);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Paiement réussi</h1>
      {timedOut ? (
        <>
          <p className={styles.price}>
            Ton paiement est confirmé. L&apos;activation prend juste un peu plus de temps que
            prévu.
          </p>
          <Link href="/app" className={styles.payButton}>
            Continuer
          </Link>
        </>
      ) : (
        <p className={styles.price}>Merci ! Ton accès premium est activé.</p>
      )}
    </main>
  );
}
