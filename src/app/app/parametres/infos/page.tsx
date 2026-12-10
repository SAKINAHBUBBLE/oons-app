"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import styles from "../page.module.css";

export default function InfosPersonnellesPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), user.email);
      setResetSent(true);
    } catch {
      setError("Une erreur est survenue. Réessaie.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/parametres" className={styles.backButton} aria-label="Retour aux paramètres">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
        </div>

        <h1 className={styles.title}>Informations personnelles</h1>

        <div className={styles.card}>
          <div className={styles.row} style={{ cursor: "default" }}>
            <span className={styles.rowLabel}>Pseudo</span>
            <span className={styles.rowValue}>{user.displayName || "—"}</span>
          </div>
          <Link href="/pseudo?next=/app/parametres/infos" className={styles.row}>
            <span className={styles.rowLabel}>Modifier mon pseudo</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <div className={styles.row} style={{ cursor: "default" }}>
            <span className={styles.rowLabel}>Adresse e-mail</span>
            <span className={styles.rowValue}>{user.email}</span>
          </div>
        </div>

        <div className={styles.card}>
          {isGoogleAccount && !hasPasswordProvider ? (
            <div className={styles.row} style={{ cursor: "default" }}>
              <span className={styles.rowLabel}>
                Tu te connectes avec Google : il n&apos;y a pas de mot de passe à gérer ici.
              </span>
            </div>
          ) : resetSent ? (
            <div className={styles.row} style={{ cursor: "default" }}>
              <span className={styles.rowLabel}>
                E-mail envoyé ! Suis le lien reçu par e-mail pour choisir un nouveau mot de passe.
              </span>
            </div>
          ) : (
            <button type="button" className={styles.row} onClick={handleResetPassword} disabled={resetLoading}>
              <span className={styles.rowLabel}>
                {resetLoading ? "Envoi..." : "Changer le mot de passe (lien par e-mail)"}
              </span>
            </button>
          )}
        </div>

        {error && <p style={{ color: "#c0392b", fontSize: 13 }}>{error}</p>}
      </div>
    </main>
  );
}
