"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { BottomNav } from "@/components/layout/BottomNav";
import { PackIconV2 } from "@/components/packs/PackIconV2";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import type { PurchaseRecord } from "@/app/api/achats/route";
import { formatAmount, formatPurchaseDate } from "@/lib/formatPurchase";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

export default function AchatsPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [purchases, setPurchases] = useState<PurchaseRecord[] | null>(null);
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    user.getIdToken().then((idToken) =>
      fetch("/api/achats", { headers: { Authorization: `Bearer ${idToken}` } })
        .then((response) => response.json())
        .then((data) => {
          if (!cancelled) setPurchases(data.purchases ?? []);
        })
        .catch(() => {
          if (!cancelled) setPurchases([]);
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return null;
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/parametres" className={styles.backButton} aria-label={t.achats.back}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
        </div>
        <h1 className={styles.title}>{t.achats.title}</h1>
        <p className={styles.subtitle}>{t.achats.subtitle}</p>

        {purchases === null ? null : purchases.length === 0 ? (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>{t.achats.emptyTitle}</h2>
            <Link href="/packs" className={styles.discoverButton}>
              {t.achats.discover}
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        ) : (
          <div className={styles.list}>
            {purchases.map((purchase) => {
              const pack = PACKS_V2.find((item) => item.id === purchase.packId);
              if (!pack) return null;
              return (
                <Link
                  key={purchase.id}
                  href={`/app/achats/${purchase.id}`}
                  className={styles.card}
                  style={{ background: pack.colors.cardBg }}
                >
                  <div className={styles.iconCircle}>
                    <PackIconV2
                      kind={pack.icon}
                      accent={pack.colors.iconAccent}
                      accentStrong={pack.colors.iconAccentStrong}
                      size={38}
                    />
                  </div>
                  <div className={styles.cardBody}>
                    <p className={styles.packName} style={{ color: pack.colors.title }}>
                      {pack.name}
                    </p>
                    <p className={styles.packDate}>
                      {t.achats.purchasedOn} {formatPurchaseDate(purchase.createdAt)}
                    </p>
                  </div>
                  <p className={styles.packPrice}>{formatAmount(purchase.amountTotal, purchase.currency)}</p>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </main>
  );
}
