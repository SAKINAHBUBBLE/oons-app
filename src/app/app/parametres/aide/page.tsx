"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { useAuthUser } from "@/lib/useAuthUser";
import styles from "../page.module.css";

const MIN_LENGTH = 5;
const MAX_LENGTH = 4000;

export default function AideContactPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [message, setMessage] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [emailPrefilled, setEmailPrefilled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    if (user?.email && !emailPrefilled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- pré-remplissage depuis l'utilisateur Firebase, indisponible au rendu serveur
      setReplyEmail(user.email);
      setEmailPrefilled(true);
    }
  }, [user, emailPrefilled]);

  if (!user) {
    return null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    const trimmed = message.trim();
    const trimmedEmail = replyEmail.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError("Ton message est un peu court, dis-nous en un peu plus.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Indique une adresse e-mail valide pour qu'on puisse te répondre.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ message: trimmed, replyEmail: trimmedEmail }),
      });
      if (!response.ok) throw new Error();
      setSent(true);
    } catch {
      setError("Une erreur est survenue. Réessaie dans un instant.");
    } finally {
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

        <h1 className={styles.title}>Aide &amp; contact</h1>
        <p className={styles.subtitle}>Une question, une remarque ? On te répond rapidement.</p>

        <div className={styles.card} style={{ padding: "16px 18px" }}>
          {sent ? (
            <p style={{ fontSize: 14.5, lineHeight: 1.5, color: "var(--color-v2-navy)", textAlign: "center" }}>
              Message envoyé, merci ! On te répond dès que possible.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Ta question, ta remarque..."
                maxLength={MAX_LENGTH}
                rows={6}
                style={{
                  width: "100%",
                  border: "1.5px solid rgba(22, 38, 74, 0.12)",
                  borderRadius: 14,
                  background: "#fff",
                  padding: "12px 14px",
                  fontFamily: "inherit",
                  fontSize: 14,
                  color: "var(--color-v2-navy)",
                  resize: "vertical",
                  marginBottom: 12,
                }}
              />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "var(--color-v2-navy)", marginBottom: 6 }}>
                Adresse e-mail pour te répondre
              </label>
              <input
                type="email"
                value={replyEmail}
                onChange={(event) => setReplyEmail(event.target.value)}
                placeholder="ton@e-mail.fr"
                style={{
                  width: "100%",
                  border: "1.5px solid rgba(22, 38, 74, 0.12)",
                  borderRadius: 14,
                  background: "#fff",
                  padding: "12px 14px",
                  fontFamily: "inherit",
                  fontSize: 14,
                  color: "var(--color-v2-navy)",
                  marginBottom: 12,
                }}
              />
              {error && <p style={{ color: "#c0392b", fontSize: 13, marginBottom: 10 }}>{error}</p>}
              <button
                type="submit"
                disabled={loading || message.trim().length < MIN_LENGTH}
                style={{
                  width: "100%",
                  padding: "14px",
                  borderRadius: 999,
                  border: "none",
                  background: "var(--color-v2-coral)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: message.trim().length < MIN_LENGTH ? 0.5 : 1,
                }}
              >
                {loading ? "Envoi..." : "Envoyer"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
