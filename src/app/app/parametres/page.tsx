"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { useAuthUser } from "@/lib/useAuthUser";
import { isSoundEnabled, setSoundEnabled } from "@/lib/wheelSound";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import { RdSwitch } from "@/components/rd/RdSwitch";
import { RdHighlight } from "@/components/rd/RdHighlight";
import styles from "./page.module.css";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ParametresPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [soundOn, setSoundOn] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState<boolean | null>(null);
  const { t, locale, setLocale } = useTranslations();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture localStorage, indisponible au rendu serveur
    setSoundOn(isSoundEnabled());
  }, []);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    user
      .getIdToken()
      .then((idToken) => fetch("/api/marketing-consent", { headers: { Authorization: `Bearer ${idToken}` } }))
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setMarketingConsent(data.accepted === true);
      })
      .catch(() => {
        if (!cancelled) setMarketingConsent(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return null;
  }

  function toggleSound(next: boolean) {
    setSoundOn(next);
    setSoundEnabled(next);
  }

  async function toggleMarketingConsent(next: boolean) {
    if (!user) return;
    setMarketingConsent(next);
    const idToken = await user.getIdToken();
    await fetch("/api/marketing-consent", {
      method: "POST",
      headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ accepted: next }),
    }).catch(() => {
      // Pas de blocage de l'interface sur un échec réseau : la case reflète
      // l'intention de l'utilisatrice, qui pourra réessayer en rouvrant
      // l'écran si la valeur n'a pas été enregistrée côté serveur.
    });
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/profil" className={styles.backButton} aria-label={t.parametres.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.parametres.tag}</span>
        </div>

        <h1 className={styles.title}>
          <RdHighlight>{t.parametres.title}</RdHighlight>
        </h1>

        <div className={styles.list}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t.parametres.sound}</span>
            <RdSwitch checked={soundOn} onChange={toggleSound} label={t.parametres.sound} />
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t.parametres.language}</span>
            <span className={styles.rowValue}>{locale === "fr" ? "FR" : "EN"}</span>
            <RdSwitch
              checked={locale === "en"}
              onChange={(next) => setLocale(next ? "en" : "fr")}
              label={t.parametres.language}
            />
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t.parametres.marketingConsent}</span>
            <RdSwitch
              checked={marketingConsent === true}
              onChange={toggleMarketingConsent}
              label={t.parametres.marketingConsent}
            />
          </div>
        </div>

        <h2 className={styles.sectionTitle}>{t.parametres.accountSection}</h2>
        <div className={styles.list}>
          <Link href="/pseudo?next=/app/parametres" className={styles.linkRow}>
            <div className={styles.linkRowText}>
              <span className={styles.rowLabel}>{t.parametres.pseudo}</span>
              {user.displayName?.trim() && <span className={styles.rowValue}>{user.displayName.trim()}</span>}
            </div>
            <ChevronIcon />
          </Link>
          <Link href="/app/parametres/email" className={styles.linkRow}>
            <div className={styles.linkRowText}>
              <span className={styles.rowLabel}>{t.parametres.email}</span>
              {user.email && <span className={styles.rowValue}>{user.email}</span>}
            </div>
            <ChevronIcon />
          </Link>
          <Link href="/app/parametres/mot-de-passe" className={styles.linkRow}>
            <span className={styles.rowLabel}>{t.parametres.changePassword}</span>
            <ChevronIcon />
          </Link>
        </div>

        <Link href="/app/parametres/supprimer" className={styles.deleteLink}>
          {t.parametres.deleteAccount}
        </Link>
      </div>
    </main>
  );
}
