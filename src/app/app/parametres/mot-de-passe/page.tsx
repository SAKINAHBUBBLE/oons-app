"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { sendPasswordResetEmail } from "firebase/auth";
import { RdButton } from "@/components/rd/RdButton";
import { getFirebaseAuth } from "@/lib/firebase";
import { authActionCodeSettings } from "@/lib/authAction";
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

export default function MotDePassePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  const isGoogleAccount = user.providerData.some((p) => p.providerId === "google.com");
  const hasPasswordProvider = user.providerData.some((p) => p.providerId === "password");

  async function handleResetPassword() {
    if (!user?.email) return;
    setError(null);
    setLoading(true);
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), user.email, authActionCodeSettings());
      setSent(true);
    } catch {
      setError(t.parametresMotDePasse.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/parametres" className={styles.backButton} aria-label={t.parametresMotDePasse.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.parametresMotDePasse.tag}</span>
        </div>

        <h1 className={styles.title}>{t.parametresMotDePasse.title}</h1>

        {isGoogleAccount && !hasPasswordProvider ? (
          <p className={styles.notice}>{t.parametresMotDePasse.googleAccount}</p>
        ) : sent ? (
          <p className={styles.notice}>{t.parametresMotDePasse.sent}</p>
        ) : (
          <>
            <p className={styles.intro}>{t.parametresMotDePasse.intro}</p>
            {error && <p className={styles.error}>{error}</p>}
            <RdButton fullWidth onClick={handleResetPassword} disabled={loading}>
              {loading ? t.parametresMotDePasse.sending : t.parametresMotDePasse.send}
            </RdButton>
          </>
        )}
      </div>
    </main>
  );
}
