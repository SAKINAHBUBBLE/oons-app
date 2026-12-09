"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { useAuthUser } from "@/lib/useAuthUser";
import {
  recordGameCompletedAndShouldPromptReview,
  recordReviewSkipped,
  recordReviewSubmitted,
} from "@/lib/reviewPrompt";
import styles from "./page.module.css";

type Step = "checking" | "thanks-only" | "review-form" | "review-sent";

export default function FinDePartiePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [step, setStep] = useState<Step>("checking");
  const [rating, setRating] = useState(0);
  const [whatItBrought, setWhatItBrought] = useState("");
  const [memory, setMemory] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pseudo = user?.displayName ?? "";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- décision tirée du localStorage, indisponible au rendu serveur
    setStep(recordGameCompletedAndShouldPromptReview() ? "review-form" : "thanks-only");
  }, []);

  function handleSkip() {
    recordReviewSkipped();
    router.push("/app");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user || rating === 0 || whatItBrought.trim().length === 0) return;
    setError(null);
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          rating,
          whatItBrought: whatItBrought.trim(),
          memory: memory.trim(),
          anonymous,
          isPublic,
        }),
      });
      if (!response.ok) throw new Error();
      recordReviewSubmitted();
      setStep("review-sent");
    } catch {
      setError("Une erreur est survenue. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
        <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />

        <h1 className={styles.title}>Merci d&apos;avoir joué 🧡</h1>
        <p className={styles.text}>
          Ce moment compte pour nous. Qu&apos;est-ce que cette partie a changé dans ta journée ou
          entre vous ?
        </p>

        {step === "thanks-only" && (
          <Link href="/app" className={styles.primaryButton}>
            Retour à l&apos;accueil
          </Link>
        )}

        {step === "review-form" && (
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={styles.star}
                  aria-label={`${value} étoile${value > 1 ? "s" : ""}`}
                  aria-pressed={rating >= value}
                  onClick={() => setRating(value)}
                >
                  {rating >= value ? "★" : "☆"}
                </button>
              ))}
            </div>

            <label className={styles.label}>
              Qu&apos;est-ce que cette partie t&apos;a apporté ?
              <input
                type="text"
                required
                maxLength={120}
                className={styles.input}
                value={whatItBrought}
                onChange={(event) => setWhatItBrought(event.target.value)}
              />
            </label>

            <label className={styles.label}>
              Un souvenir, une question qui t&apos;a marquée ? Raconte-nous un peu.
              <textarea
                className={styles.textarea}
                rows={3}
                maxLength={2000}
                value={memory}
                onChange={(event) => setMemory(event.target.value)}
              />
            </label>

            <div className={styles.signatureRow}>
              <label className={styles.radio}>
                <input
                  type="radio"
                  name="signature"
                  checked={!anonymous}
                  onChange={() => setAnonymous(false)}
                />
                {pseudo ? `Mon pseudo (${pseudo})` : "Mon pseudo"}
              </label>
              <label className={styles.radio}>
                <input
                  type="radio"
                  name="signature"
                  checked={anonymous}
                  onChange={() => setAnonymous(true)}
                />
                Anonyme
              </label>
            </div>

            <label className={styles.consent}>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
              />
              <span>
                J&apos;accepte que mon avis soit affiché publiquement sur la page de présentation
                d&apos;Oons.
              </span>
            </label>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.buttonRow}>
              <button type="button" className={styles.secondaryButton} onClick={handleSkip}>
                Passer
              </button>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={loading || rating === 0 || whatItBrought.trim().length === 0}
              >
                {loading ? "Envoi..." : "Envoyer mon avis"}
              </button>
            </div>
          </form>
        )}

        {step === "review-sent" && (
          <>
            <p className={styles.text}>Merci beaucoup pour ton avis 🧡</p>
            <Link href="/app" className={styles.primaryButton}>
              Retour à l&apos;accueil
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
