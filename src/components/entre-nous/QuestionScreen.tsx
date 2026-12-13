"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { SettingsGearIcon } from "@/components/icons/SettingsGearIcon";
import { BottomNav } from "@/components/layout/BottomNav";
import { CategoryIcon } from "@/components/entre-nous/CategoryIcon";
import { QuestionTimer } from "@/components/entre-nous/QuestionTimer";
import { HeartIcon } from "@/components/icons/HeartIcon";
import { ShareButton } from "@/components/entre-nous/ShareButton";
import { QUESTION_SCREENS } from "@/data/question-screens";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { pickRandomQuestion, type NormalizedQuestion } from "@/lib/roulette";
import { pickQuestionRemote, consumePrefetchedQuestion } from "@/lib/questionProgress";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { useFavorites } from "@/lib/favorites";
import { renderQuestionText } from "@/lib/formatQuestionText";
import { getNextQuestionNumber } from "@/lib/questionCounter";
import styles from "./QuestionScreen.module.css";

interface QuestionScreenProps {
  categoryId: EntreNousCategoryId;
  // Réservé à la page de test /app/debug/carte : affiche cette question précise
  // au lieu d'un tirage aléatoire, sans toucher à l'historique "déjà vues".
  forcedQuestion?: NormalizedQuestion;
}

export function QuestionScreen({ categoryId, forcedQuestion }: QuestionScreenProps) {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const config = QUESTION_SCREENS[categoryId];
  const { isFavorite, toggleFavorite } = useFavorites();
  // Tirée uniquement côté client (Math.random + localStorage) : impossible à
  // calculer côté serveur sans provoquer un écart d'hydratation, donc on
  // rend `null` au premier passage puis on tire la question après le montage.
  const [question, setQuestion] = useState<NormalizedQuestion | null>(forcedQuestion ?? null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [showAllSeenBanner, setShowAllSeenBanner] = useState(false);

  useEffect(() => {
    if (forcedQuestion || !user) return;
    let cancelled = false;
    (consumePrefetchedQuestion(categoryId) ?? pickQuestionRemote(user, categoryId))
      .then(({ question: picked, bannerToShow }) => {
        if (cancelled) return;
        setQuestion(picked);
        if (bannerToShow) setShowAllSeenBanner(true);
      })
      .catch(() => {
        // Réseau indisponible : on ne bloque pas la partie, tirage local de secours
        // (le suivi "déjà vues" par compte reprendra normalement au prochain succès).
        if (!cancelled) setQuestion(pickRandomQuestion(categoryId));
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- compteur de partie en sessionStorage, indisponible au rendu serveur
    setQuestionNumber(getNextQuestionNumber());
    return () => {
      cancelled = true;
    };
  }, [categoryId, forcedQuestion, user]);

  function handlePass() {
    // "Passer cette question" relance vraiment la roue (avec son animation),
    // exactement comme depuis l'écran d'accueil : on repart sur /app avec un
    // indicateur qui déclenche le spin automatiquement à l'arrivée.
    try {
      window.sessionStorage.setItem("oons-autospin", "1");
    } catch {
      // sessionStorage indisponible (navigation privée, quota...) : le spin
      // automatique sera simplement ignoré, sans impact critique.
    }
    router.push("/app");
  }

  useEffect(() => {
    // Carte forcée (page de debug admin) : pas de redirection selon l'achat,
    // seule la connexion reste requise (déjà vérifiée en amont par la page).
    if (forcedQuestion) return;
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    } else if (user && hasPurchased === false) {
      router.replace("/paiement");
    }
  }, [user, hasPurchased, router, forcedQuestion]);

  const accessGranted = forcedQuestion ? true : user && hasPurchased === true;
  if (!accessGranted) {
    return null;
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app" className={styles.backButton} aria-label="Retour à la roue">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path
                d="M15 5 8 12l7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
          <Link href="/app/parametres" className={styles.settingsButton} aria-label="Réglages">
            <SettingsGearIcon />
          </Link>
        </div>

        <p className={styles.packLabel}>Entre Nous</p>

        {showAllSeenBanner && (
          <div className={styles.allSeenBanner} role="status">
            <button
              type="button"
              className={styles.allSeenBannerClose}
              onClick={() => setShowAllSeenBanner(false)}
              aria-label="Fermer"
            >
              ×
            </button>
            <p className={styles.allSeenBannerText}>
              Quel beau chemin parcouru ensemble 🤍 Vous avez fait vivre toutes les questions
              d&apos;Oons. Elles vous attendent à nouveau, pour d&apos;autres moments de grâce.
            </p>
            <Link href="/app/fin" className={styles.allSeenBannerCta}>
              Laisser un avis
            </Link>
          </div>
        )}

        <div className={styles.heroAura} style={{ background: config.auraBg }}>
          <CategoryIcon
            kind={categoryId}
            accent={config.iconAccent}
            accentStrong={config.iconAccentStrong}
            size={110}
          />
        </div>

        <h1 className={styles.title} style={{ color: config.color }}>
          {config.title}
        </h1>
        <p className={styles.subtitle} style={{ color: config.color }}>
          {config.baselineLines.map((line, index) => (
            <span key={index}>
              {line}
              {index < config.baselineLines.length - 1 && <br />}
            </span>
          ))}
        </p>

        <p className={styles.questionCounter}>Question n° {questionNumber}</p>

        <div className={styles.card}>
          {question ? (
            <div className={styles.questionFadeIn}>
              <p className={styles.question}>{renderQuestionText(question.text)}</p>
              {question.hasTimerSupport && (
                <QuestionTimer key={question.text} seconds={question.defaultTimerSeconds ?? 45} />
              )}
            </div>
          ) : (
            <div className={styles.questionLoading} aria-hidden="true">
              <span className={styles.questionLoadingBar} />
              <span className={styles.questionLoadingBar} />
              <span className={styles.questionLoadingBar} />
            </div>
          )}
        </div>

        {question && (
          <>
            <div className={`${styles.cardActionsRow} ${styles.questionFadeIn}`}>
              <button
                type="button"
                className={styles.favoriteActionButton}
                onClick={() => toggleFavorite(categoryId, question.text)}
                aria-pressed={isFavorite(categoryId, question.text)}
              >
                <HeartIcon filled={isFavorite(categoryId, question.text)} strokeWidth={2.2} />
                <span>Favori</span>
              </button>
              <ShareButton categoryId={categoryId} questionText={question.text} />
            </div>

            <button
              type="button"
              className={`${styles.passButton} ${styles.questionFadeIn}`}
              onClick={handlePass}
            >
              Question suivante
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path
                  d="M4 12a8 8 0 0113.66-5.66M20 12a8 8 0 01-13.66 5.66"
                  stroke="var(--color-v2-coral)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M17 4v3.5h-3.5M7 20v-3.5h3.5"
                  stroke="var(--color-v2-coral)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <Link href="/app/fin" className={`${styles.endGameLink} ${styles.questionFadeIn}`}>
              Terminer la partie
            </Link>
          </>
        )}
      </div>

      <BottomNav />
    </main>
  );
}
