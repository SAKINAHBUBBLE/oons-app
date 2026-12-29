"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Image from "next/image";
import { track } from "@vercel/analytics";
import { RdButton } from "@/components/rd/RdButton";
import { RdHighlight } from "@/components/rd/RdHighlight";
import { useAuthUser } from "@/lib/useAuthUser";
import { refreshPurchaseStatus } from "@/lib/purchase";
import { getStoredUtmParams } from "@/lib/utmTracking";
import { planPriceDisplay, planLabel, type SubscriptionPlan } from "@/data/pricing";
import styles from "./page.module.css";

function readPlan(value: string | null): SubscriptionPlan {
  return value === "monthly" ? "monthly" : "annual";
}

const MAX_ATTEMPTS = 13;
const RETRY_DELAY_MS = 1500;

type Status = "pending" | "confirmed" | "timedOut";

export default function PaiementSuccesPage() {
  return (
    <Suspense fallback={null}>
      <PaiementSuccesContent />
    </Suspense>
  );
}

function PaiementSuccesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = readPlan(searchParams.get("plan"));
  const user = useAuthUser();
  // Le webhook Stripe pose l'accès quelques instants après cette redirection :
  // on sonde le claim Firebase jusqu'à ce qu'il apparaisse plutôt que de
  // prétendre l'accès actif avant qu'il ne le soit vraiment.
  const [status, setStatus] = useState<Status>("pending");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    track("purchase", { pack: "entre-nous", ...getStoredUtmParams() });
  }, []);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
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
        <div className={styles.content}>
          <div className={styles.topBar}>
            <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
            <span className={styles.tag}>Merci</span>
          </div>

          <h1 className={styles.title}>
            <RdHighlight>C&apos;est débloqué</RdHighlight>
          </h1>
          <p className={styles.text}>
            Merci pour ta confiance. Entre Nous est à toi, pour toutes tes soirées entre amies.
          </p>

          <div className={styles.card}>
            <div>
              <p className={styles.cardName}>{planLabel(plan)}</p>
              <p className={styles.cardNote}>Reçu envoyé par e-mail</p>
            </div>
            <p className={styles.cardPrice}>{planPriceDisplay(plan)}</p>
          </div>

          <RdButton fullWidth onClick={() => router.replace("/app")}>
            Jouer maintenant
          </RdButton>
        </div>
      </main>
    );
  }

  if (status === "timedOut") {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <div className={styles.topBar}>
            <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          </div>
          <h1 className={styles.title}>Ton paiement est confirmé</h1>
          <p className={styles.text}>
            C&apos;est un peu plus long que prévu, ton paiement est bien enregistré.
          </p>
          <RdButton
            fullWidth
            onClick={() => {
              setStatus("pending");
              setRetryKey((key) => key + 1);
            }}
          >
            Réessayer
          </RdButton>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
        </div>
        <h1 className={styles.title}>Ton paiement est confirmé</h1>
        <p className={styles.text}>On prépare ton accès, ça ne prend que quelques secondes.</p>
        <div className={styles.loader} role="status" aria-label="Activation en cours">
          <span className={styles.loaderBar} />
          <span className={styles.loaderBar} />
          <span className={styles.loaderBar} />
        </div>
      </div>
    </main>
  );
}
