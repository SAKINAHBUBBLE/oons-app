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
import { resetQuestionCounter } from "@/lib/questionCounter";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

type Step = "checking" | "thanks-only" | "review-form" | "review-sent";

export default function FinDePartiePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [step, setStep] = useState<Step>("checking");
  const [rating, setRating] = useState(0);
  const [whatItBrought, setWhatItBrought] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pseudo = user?.displayName ?? "";
  const { t, locale } = useTranslations();

  useEffect(() => {
    resetQuestionCounter();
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
          anonymous,
          isPublic,
        }),
      });
      if (!response.ok) throw new Error();
      recordReviewSubmitted();
      setStep("review-sent");
    } catch {
      setError(t.fin.error);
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

        <h1 className={styles.title}>{t.fin.title}</h1>
        <p className={styles.text}>{t.fin.text}</p>

        {step === "thanks-only" && (
          <Link href="/app" className={styles.primaryButton}>
            {t.fin.backHome}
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
                  aria-label={
                    locale === "fr" ? `${value} étoile${value > 1 ? "s" : ""}` : `${value} star${value > 1 ? "s" : ""}`
                  }
                  aria-pressed={rating >= value}
                  onClick={() => setRating(value)}
                >
                  {rating >= value ? "★" : "☆"}
                </button>
              ))}
            </div>

            <label className={styles.label}>
              {t.fin.reviewQuestion}
              <textarea
                required
                className={styles.textarea}
                rows={3}
                maxLength={500}
                value={whatItBrought}
                onChange={(event) => setWhatItBrought(event.target.value)}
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
                {pseudo ? `${t.fin.myPseudo} (${pseudo})` : t.fin.myPseudo}
              </label>
              <label className={styles.radio}>
                <input
                  type="radio"
                  name="signature"
                  checked={anonymous}
                  onChange={() => setAnonymous(true)}
                />
                {t.fin.anonymous}
              </label>
            </div>

            <label className={styles.consent}>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
              />
              <span>{t.fin.consent}</span>
            </label>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.buttonRow}>
              <button type="button" className={styles.secondaryButton} onClick={handleSkip}>
                {t.fin.skip}
              </button>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={loading || rating === 0 || whatItBrought.trim().length === 0}
              >
                {loading ? t.fin.sending : t.fin.send}
              </button>
            </div>
          </form>
        )}

        {step === "review-sent" && (
          <>
            <p className={styles.text}>{t.fin.sentThanks}</p>
            <Link href="/app" className={styles.primaryButton}>
              {t.fin.backHome}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
