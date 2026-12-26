"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuthUser } from "@/lib/useAuthUser";
import {
  recordGameCompletedAndShouldPromptReview,
  recordReviewSkipped,
  recordReviewSubmitted,
} from "@/lib/reviewPrompt";
import { getSessionStats, resetQuestionCounter } from "@/lib/questionCounter";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import { RdButton } from "@/components/rd/RdButton";
import { RdSegmented } from "@/components/rd/RdSegmented";
import { RdCheckbox } from "@/components/rd/RdCheckbox";
import { RdHighlight } from "@/components/rd/RdHighlight";
import styles from "./page.module.css";

type Step = "checking" | "thanks-only" | "review-form" | "review-sent";

export default function FinDePartiePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [step, setStep] = useState<Step>("checking");
  const [stats, setStats] = useState({ questionCount: 0, categoryCount: 0 });
  const [rating, setRating] = useState(0);
  const [whatItBrought, setWhatItBrought] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pseudo = user?.displayName ?? "";
  const { t, locale } = useTranslations();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture sessionStorage avant sa remise à zéro, indisponible au rendu serveur
    setStats(getSessionStats());
    resetQuestionCounter();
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
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.fin.statusTag}</span>
        </div>

        {step === "thanks-only" && (
          <>
            <h1 className={styles.simpleTitle}>{t.fin.thanksOnlyTitle}</h1>
            <p className={styles.simpleText}>{t.fin.thanksOnlyText}</p>
            <RdButton onClick={() => router.push("/app")}>{t.fin.backHome}</RdButton>
          </>
        )}

        {step === "review-form" && (
          <>
            <p className={styles.hand}>{t.fin.hand}</p>
            <h1 className={styles.title}>
              {t.fin.titleStart} <RdHighlight>{t.fin.titleHighlight}</RdHighlight>
            </h1>

            <div className={styles.statsRow}>
              <div className={styles.stat}>
                <span className={styles.statNumber}>{String(stats.questionCount).padStart(2, "0")}</span>
                <span className={styles.statLabel}>{t.fin.statsQuestions}</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.stat}>
                <span className={styles.statNumber}>{String(stats.categoryCount).padStart(2, "0")}</span>
                <span className={styles.statLabel}>{t.fin.statsCategories}</span>
              </div>
            </div>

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
                {t.fin.reviewPrompt}
                <textarea
                  required
                  className={styles.textarea}
                  rows={3}
                  maxLength={500}
                  placeholder={t.fin.reviewPlaceholder}
                  value={whatItBrought}
                  onChange={(event) => setWhatItBrought(event.target.value)}
                />
              </label>

              <RdSegmented
                options={[
                  { value: "pseudo" as const, label: pseudo ? `${t.fin.myPseudo} (${pseudo})` : t.fin.myPseudo },
                  { value: "anonymous" as const, label: t.fin.anonymous },
                ]}
                value={anonymous ? "anonymous" : "pseudo"}
                onChange={(next) => setAnonymous(next === "anonymous")}
              />

              <RdCheckbox checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)}>
                {t.fin.consent}
              </RdCheckbox>

              {error && <p className={styles.error}>{error}</p>}

              <RdButton type="submit" fullWidth disabled={loading || rating === 0 || whatItBrought.trim().length === 0}>
                {loading ? t.fin.sending : t.fin.send}
              </RdButton>
            </form>

            <button type="button" className={styles.backLink} onClick={handleSkip}>
              {t.fin.backHome}
            </button>
          </>
        )}

        {step === "review-sent" && (
          <>
            <p className={styles.simpleText}>{t.fin.sentThanks}</p>
            <Link href="/app" className={styles.backLink}>
              {t.fin.backHome}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
