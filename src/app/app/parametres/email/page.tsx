"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { useAuthUser } from "@/lib/useAuthUser";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function EmailPage() {
  const router = useRouter();
  const user = useAuthUser();
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/parametres" className={styles.backButton} aria-label={t.parametresEmail.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.parametresEmail.tag}</span>
        </div>

        <h1 className={styles.title}>{t.parametresEmail.title}</h1>
        <p className={styles.intro}>{t.parametresEmail.intro}</p>

        <div className={styles.card}>
          <span className={styles.cardLabel}>{t.parametresEmail.cardLabel}</span>
          <span className={styles.cardValue}>{user.email}</span>
        </div>

        <p className={styles.note}>
          {t.parametresEmail.note} <a href="mailto:contact@oons.fr">contact@oons.fr</a>.
        </p>
      </div>
    </main>
  );
}
