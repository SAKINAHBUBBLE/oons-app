"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdButton } from "@/components/rd/RdButton";
import { RdHighlight } from "@/components/rd/RdHighlight";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import type { PurchaseRecord } from "@/app/api/achats/route";
import { formatAmount, formatPurchaseDate } from "@/lib/formatPurchase";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AchatsPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [purchases, setPurchases] = useState<PurchaseRecord[] | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState(false);
  const [grantedAccess, setGrantedAccess] = useState(false);
  const { t } = useTranslations();

  async function openBillingPortal() {
    if (!user) return;
    setPortalLoading(true);
    setPortalError(false);
    setGrantedAccess(false);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/billing-portal", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.code === "granted_access") {
          setGrantedAccess(true);
          setPortalLoading(false);
          return;
        }
        throw new Error();
      }
      window.location.href = data.url;
    } catch {
      setPortalError(true);
      setPortalLoading(false);
    }
  }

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
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/profil" className={styles.backButton} aria-label={t.achats.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.achats.tag}</span>
        </div>

        <h1 className={styles.title}>
          <RdHighlight>{t.achats.title}</RdHighlight>
        </h1>

        <RdButton fullWidth onClick={openBillingPortal} disabled={portalLoading}>
          {t.achats.manageSubscription}
        </RdButton>
        {grantedAccess && <p className={styles.helperText}>{t.achats.grantedAccessNote}</p>}
        {portalError && <p className={styles.helperText}>{t.achats.manageSubscriptionError}</p>}

        {purchases === null ? null : purchases.length === 0 ? (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>{t.achats.emptyTitle}</h2>
            <p className={styles.emptyText}>{t.achats.emptyText}</p>
            <RdButton onClick={() => router.push("/packs")}>{t.achats.discover}</RdButton>
          </div>
        ) : (
          <>
            <div className={styles.list}>
              {purchases.map((purchase) => {
                const pack = PACKS_V2.find((item) => item.id === purchase.packId);
                if (!pack) return null;
                return (
                  <div key={purchase.id} className={styles.card}>
                    <div className={styles.cardTop}>
                      <div>
                        <p className={styles.packName}>{pack.name}</p>
                        <p className={styles.packDate}>
                          {t.achats.purchasedOn} {formatPurchaseDate(purchase.createdAt)}
                        </p>
                      </div>
                      <p className={styles.packPrice}>{formatAmount(purchase.amountTotal, purchase.currency)}</p>
                    </div>
                    <div className={styles.cardBottom}>
                      <RdStamp variant="outline">{t.achats.accessBadge}</RdStamp>
                      <Link href={`/app/achats/${purchase.id}`} className={styles.detailLink}>
                        {t.achats.detail}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className={styles.helperText}>
              {t.achats.helperText}{" "}
              <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
            </p>
          </>
        )}
      </div>

      <RdBottomNav />
    </main>
  );
}
