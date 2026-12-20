"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import { readTheme, applyTheme, type Theme } from "@/lib/theme";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

const NOTIFICATIONS_STORAGE_KEY = "oons-pref-notifications";

function readNotificationsPref(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    return raw === null ? true : raw === "1";
  } catch {
    return true;
  }
}

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.5 19.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <rect x="3.5" y="6" width="17" height="12" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function PhoneDownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <rect x="6.5" y="2.5" width="11" height="19" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 17.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 6v6M9.2 9.3 12 12l2.8-2.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M4 7h16M9.5 7V5a1 1 0 011-1h3a1 1 0 011 1v2M6.5 7l1 13a1 1 0 001 1h7a1 1 0 001-1l1-13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9.5 9.3a2.5 2.5 0 114 2c-.9.7-1.5 1.2-1.5 2.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M6 3.5h9l3 3v14a1 1 0 01-1 1H6a1 1 0 01-1-1v-16a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8.5 12.5h7M8.5 16h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M12 3.5l7 2.6v5.3c0 4.6-3 7.9-7 9.1-4-1.2-7-4.5-7-9.1V6.1l7-2.6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true">
      <path
        d="M15.5 4.5l4 4L8 20H4v-4l11.5-11.5z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <path d="M9 4H6a1 1 0 00-1 1v14a1 1 0 001 1h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M13 8l4 4-4 4M17 12H9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ParametresPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [notifications, setNotifications] = useState(true);
  const [theme, setTheme] = useState<Theme>("light");
  const { t, locale, setLocale } = useTranslations();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture localStorage, indisponible au rendu serveur
    setNotifications(readNotificationsPref());
    setTheme(readTheme());
  }, []);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  function toggleNotifications() {
    setNotifications((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // localStorage indisponible : la préférence ne sera simplement pas mémorisée.
      }
      return next;
    });
  }

  function toggleTheme() {
    setTheme((previous) => {
      const next: Theme = previous === "dark" ? "light" : "dark";
      applyTheme(next);
      return next;
    });
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/profil" className={styles.backButton} aria-label={t.parametres.back}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
        </div>

        <h1 className={styles.title}>{t.parametres.title}</h1>
        {user.displayName?.trim() && (
          <span className={styles.pseudoBadge}>
            {user.displayName.trim()}
            <Link
              href="/pseudo?next=/app/parametres"
              className={styles.pseudoEdit}
              aria-label={t.parametres.editPseudo}
            >
              <PencilIcon />
            </Link>
          </span>
        )}
        <p className={styles.subtitle}>{t.parametres.subtitle}</p>

        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>{t.parametres.appPrefs}</h2>
          <div className={styles.row}>
            <BellIcon />
            <span className={styles.rowLabel}>{t.parametres.notifications}</span>
            <button
              type="button"
              className={`${styles.toggle} ${notifications ? styles.toggleOn : ""}`}
              role="switch"
              aria-checked={notifications}
              aria-label={t.parametres.notifications}
              onClick={toggleNotifications}
            >
              <span className={styles.toggleKnob} />
            </button>
          </div>
          <div className={styles.row}>
            <GlobeIcon />
            <span className={styles.rowLabel}>{t.parametres.language}</span>
            <span className={styles.rowValue}>{locale === "fr" ? "FR" : "EN"}</span>
            <button
              type="button"
              className={`${styles.toggle} ${locale === "en" ? styles.toggleOn : ""}`}
              role="switch"
              aria-checked={locale === "en"}
              aria-label={t.parametres.language}
              onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            >
              <span className={styles.toggleKnob} />
            </button>
          </div>
          <div className={styles.row}>
            <MoonIcon />
            <span className={styles.rowLabel}>{t.parametres.darkMode}</span>
            <button
              type="button"
              className={`${styles.toggle} ${theme === "dark" ? styles.toggleOn : ""}`}
              role="switch"
              aria-checked={theme === "dark"}
              aria-label={t.parametres.darkMode}
              onClick={toggleTheme}
            >
              <span className={styles.toggleKnob} />
            </button>
          </div>
        </div>

        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>{t.parametres.myAccount}</h2>
          <Link href="/app/parametres/infos" className={styles.row}>
            <PersonIcon />
            <span className={styles.rowLabel}>{t.parametres.personalInfo}</span>
            <ChevronIcon />
          </Link>
          <Link href="/app/achats" className={styles.row}>
            <CardIcon />
            <span className={styles.rowLabel}>{t.parametres.myPurchases}</span>
            <ChevronIcon />
          </Link>
          <Link href="/app/parametres/supprimer" className={styles.row}>
            <TrashIcon />
            <span className={styles.rowLabel}>{t.parametres.deleteAccount}</span>
            <ChevronIcon />
          </Link>
        </div>

        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>{t.parametres.helpSection}</h2>
          <Link href="/app/parametres/aide" className={styles.row}>
            <HelpIcon />
            <span className={styles.rowLabel}>{t.parametres.help}</span>
            <ChevronIcon />
          </Link>
          <Link href="/installation" className={styles.row}>
            <PhoneDownloadIcon />
            <span className={styles.rowLabel}>{t.parametres.installApp}</span>
            <ChevronIcon />
          </Link>
          <Link href="/cgv" className={styles.row}>
            <DocIcon />
            <span className={styles.rowLabel}>{t.parametres.cgv}</span>
            <ChevronIcon />
          </Link>
          <Link href="/mentions-legales" className={styles.row}>
            <DocIcon />
            <span className={styles.rowLabel}>{t.parametres.legal}</span>
            <ChevronIcon />
          </Link>
          <Link href="/confidentialite" className={styles.row}>
            <ShieldIcon />
            <span className={styles.rowLabel}>{t.parametres.privacy}</span>
            <ChevronIcon />
          </Link>
        </div>

        <button type="button" className={styles.signOutButton} onClick={() => signOut(getFirebaseAuth())}>
          <LogoutIcon />
          {t.parametres.signOut}
        </button>
      </div>
    </main>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M6 10.5a6 6 0 0112 0c0 3.6 1 5 1.6 5.8H4.4C5 15.5 6 14.1 6 10.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 19a2 2 0 004 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.8 12h16.4M12 3.8c2.3 2.2 3.5 5.1 3.5 8.2s-1.2 6-3.5 8.2c-2.3-2.2-3.5-5.1-3.5-8.2s1.2-6 3.5-8.2z" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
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

