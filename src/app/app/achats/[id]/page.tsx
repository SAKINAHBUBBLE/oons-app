"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { PackIconV2 } from "@/components/packs/PackIconV2";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import type { PurchaseRecord } from "@/app/api/achats/route";
import { formatAmount, formatPurchaseDate, formatPaymentMethod } from "@/lib/formatPurchase";
import styles from "./page.module.css";

export default function AchatDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const user = useAuthUser();
  const [purchase, setPurchase] = useState<PurchaseRecord | null | "not-found">(null);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    user.getIdToken().then((idToken) =>
      fetch(`/api/achats/${params.id}`, { headers: { Authorization: `Bearer ${idToken}` } })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (!cancelled) setPurchase(data?.purchase ?? "not-found");
        })
        .catch(() => {
          if (!cancelled) setPurchase("not-found");
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [user, params.id]);

  if (!user) {
    return null;
  }

  const pack = purchase && purchase !== "not-found" ? PACKS_V2.find((item) => item.id === purchase.packId) : undefined;

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/achats" className={styles.backButton} aria-label="Retour à mes achats">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
        </div>
        <h1 className={styles.title}>Détail de l&apos;achat</h1>

        {purchase === "not-found" && <p className={styles.notFound}>Achat introuvable.</p>}

        {purchase && purchase !== "not-found" && pack && (
          <div className={styles.card} style={{ background: pack.colors.cardBg }}>
            <div className={styles.iconCircle}>
              <PackIconV2
                kind={pack.icon}
                accent={pack.colors.iconAccent}
                accentStrong={pack.colors.iconAccentStrong}
                size={48}
              />
            </div>
            <p className={styles.packName} style={{ color: pack.colors.title }}>
              {pack.name}
            </p>

            <div className={styles.rows}>
              <div className={styles.row}>
                <span className={styles.rowLabel}>Date</span>
                <span className={styles.rowValue}>{formatPurchaseDate(purchase.createdAt)}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.rowLabel}>Montant</span>
                <span className={styles.rowValue}>{formatAmount(purchase.amountTotal, purchase.currency)}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.rowLabel}>Moyen de paiement</span>
                <span className={styles.rowValue}>{formatPaymentMethod(purchase.paymentMethodType)}</span>
              </div>
            </div>

            {purchase.receiptUrl && (
              <a href={purchase.receiptUrl} target="_blank" rel="noopener noreferrer" className={styles.receiptButton}>
                Voir la facture
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
