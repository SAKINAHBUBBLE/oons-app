"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import styles from "../page.module.css";

const CONFIRM_WORD = "SUPPRIMER";

export default function SupprimerComptePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  async function handleDelete() {
    if (!user || confirmText !== CONFIRM_WORD) return;
    setError(null);
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!response.ok) throw new Error();
      await signOut(getFirebaseAuth());
      router.replace("/");
    } catch {
      setError("Une erreur est survenue. Réessaie.");
      setLoading(false);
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

        <h1 className={styles.title}>Supprimer mon compte</h1>
        <p className={styles.subtitle}>
          Cette action supprime définitivement ta connexion et ton pseudo. Elle est
          irréversible.
        </p>

        <div className={styles.card} style={{ padding: "16px 18px" }}>
          <p style={{ fontSize: 13.5, lineHeight: 1.5, color: "var(--color-v2-navy)", opacity: 0.85, marginBottom: 10 }}>
            Les avis que tu as déjà publiés restent en ligne. Si tu as déjà payé, la preuve
            d&apos;achat reste conservée par Stripe, indépendamment de ton compte.
          </p>
          <p style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-v2-navy)", marginBottom: 8 }}>
            Tape {CONFIRM_WORD} pour confirmer :
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(event) => setConfirmText(event.target.value)}
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: 14,
              border: "1.5px solid rgba(22, 38, 74, 0.18)",
              fontSize: 15,
              marginBottom: 12,
            }}
          />
          {error && <p style={{ color: "#c0392b", fontSize: 13, marginBottom: 10 }}>{error}</p>}
          <button
            type="button"
            onClick={handleDelete}
            disabled={confirmText !== CONFIRM_WORD || loading}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 999,
              border: "none",
              background: confirmText === CONFIRM_WORD ? "#c0392b" : "rgba(192,57,43,0.4)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 15,
              cursor: confirmText === CONFIRM_WORD ? "pointer" : "not-allowed",
            }}
          >
            {loading ? "Suppression..." : "Supprimer définitivement mon compte"}
          </button>
        </div>
      </div>
    </main>
  );
}
