"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { RdHighlight } from "@/components/rd/RdHighlight";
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

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AideContactPage() {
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

  const legalLinks = [
    { label: t.aide.mentionsLegales, href: "/mentions-legales" },
    { label: t.aide.cgv, href: "/cgv" },
    { label: t.aide.confidentialite, href: "/confidentialite" },
    { label: t.aide.mediation, href: "/mediation-consommation" },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/profil" className={styles.backButton} aria-label={t.aide.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.aide.tag}</span>
        </div>

        <h1 className={styles.title}>
          <RdHighlight>{t.aide.title}</RdHighlight>
        </h1>
        <p className={styles.intro}>{t.aide.intro}</p>

        <a className={styles.contactButton} href="mailto:contact@oons.fr">
          {t.aide.contactEmail}
          <ArrowIcon />
        </a>

        <h2 className={styles.sectionTitle}>{t.aide.legalSection}</h2>
        <div className={styles.list}>
          {legalLinks.map((link) => (
            <Link key={link.href} href={link.href} className={styles.linkRow}>
              {link.label}
              <ArrowIcon />
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
