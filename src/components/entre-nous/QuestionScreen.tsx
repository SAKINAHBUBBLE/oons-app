"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdGiantNumber } from "@/components/rd/RdGiantNumber";
import { RdButton } from "@/components/rd/RdButton";
import { HeartIcon } from "@/components/icons/HeartIcon";
import { ShareButton } from "@/components/entre-nous/ShareButton";
import { QuestionTimer } from "@/components/entre-nous/QuestionTimer";
import { AnswerReveal } from "@/components/entre-nous/AnswerReveal";
import { CATEGORY_DESIGN } from "@/data/categoryDesign";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { pickRandomQuestion, type NormalizedQuestion } from "@/lib/roulette";
import { pickQuestionRemote, consumePrefetchedQuestion, QuotaExceededError } from "@/lib/questionProgress";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { useFavorites } from "@/lib/favorites";
import { renderQuestionText } from "@/lib/formatQuestionText";
import { getNextQuestionNumber, recordCategoryVisited } from "@/lib/questionCounter";
import { hasFrenchVoice, onVoicesChanged, speak, stopSpeaking } from "@/lib/textToSpeech";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./QuestionScreen.module.css";

interface QuestionScreenProps {
  categoryId: EntreNousCategoryId;
  // Réservé à la page de test /app/debug/carte : affiche cette question précise
  // au lieu d'un tirage aléatoire, sans toucher à l'historique "déjà vues".
  forcedQuestion?: NormalizedQuestion;
}

const MAX_FONT_SIZE = 34;
const MIN_FONT_SIZE = 26;
// Au-delà de cette hauteur, la carte défile plutôt que de continuer à
// réduire la question sous la taille minimale (planche 6).
const CARD_MAX_HEIGHT = 280;

export function QuestionScreen({ categoryId, forcedQuestion }: QuestionScreenProps) {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const design = CATEGORY_DESIGN[categoryId];
  const { isFavorite, toggleFavorite } = useFavorites();
  // Tirée uniquement côté client (Math.random + localStorage) : impossible à
  // calculer côté serveur sans provoquer un écart d'hydratation, donc on
  // rend `null` au premier passage puis on tire la question après le montage.
  const [question, setQuestion] = useState<NormalizedQuestion | null>(forcedQuestion ?? null);
  const [showAllSeenBanner, setShowAllSeenBanner] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [fontSize, setFontSize] = useState(MAX_FONT_SIZE);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const { t } = useTranslations();

  useEffect(() => {
    if (forcedQuestion || !user) return;
    let cancelled = false;
    (consumePrefetchedQuestion(categoryId) ?? pickQuestionRemote(user, categoryId))
      .then(({ question: picked, bannerToShow }) => {
        if (cancelled) return;
        setQuestion(picked);
        if (bannerToShow) setShowAllSeenBanner(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof QuotaExceededError) {
          // Essai gratuit épuisé entre le lancement de la roue et l'arrivée
          // ici (ou tentative directe) : jamais de tirage local de secours,
          // ce serait contourner le quota. Retour à /app, qui affiche la
          // proposition d'abonnement dès que le quota est à zéro.
          router.replace("/app");
          return;
        }
        // Réseau indisponible : on ne bloque pas la partie, tirage local de secours
        // (le suivi "déjà vues" par compte reprendra normalement au prochain succès).
        setQuestion(pickRandomQuestion(categoryId));
      });
    if (!forcedQuestion) {
      // Plus affiché carte par carte (planche 6), mais toujours compté : sert
      // aux statistiques de l'écran "Terminer la partie" (planche 3).
      getNextQuestionNumber();
      recordCategoryVisited(categoryId);
    }
    return () => {
      cancelled = true;
    };
  }, [categoryId, forcedQuestion, user, router]);

  // Bouton "Écouter" masqué plutôt que cassé si aucune voix française n'est
  // installée sur l'appareil (voir lib/textToSpeech.ts).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de speechSynthesis.getVoices(), indisponible au rendu serveur
    setCanSpeak(hasFrenchVoice());
    return onVoicesChanged(() => setCanSpeak(hasFrenchVoice()));
  }, []);

  useEffect(() => {
    stopSpeaking();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- on arrête la lecture à chaque nouvelle question, sans dépendre d'autre chose
    setSpeaking(false);
  }, [question?.text]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  // Réduit automatiquement la taille de la question tant qu'elle déborde de
  // la carte, jusqu'à MIN_FONT_SIZE ; au-delà, la carte défile (planche 6).
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- réinitialise la taille avant de re-mesurer une nouvelle question
    setFontSize(MAX_FONT_SIZE);
  }, [question?.text]);

  useLayoutEffect(() => {
    const el = questionRef.current;
    if (!el || !question) return;
    if (el.scrollHeight > CARD_MAX_HEIGHT && fontSize > MIN_FONT_SIZE) {
      setFontSize((current) => Math.max(MIN_FONT_SIZE, current - 1));
    }
  }, [fontSize, question]);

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

  function handleListen() {
    if (!question) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(question.text, () => setSpeaking(false));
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
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <Link href="/app/parametres" className={styles.menuLink}>
            {t.question.menu}
          </Link>
        </div>

        {showAllSeenBanner && (
          <div className={styles.allSeenBanner} role="status">
            <button
              type="button"
              className={styles.allSeenBannerClose}
              onClick={() => setShowAllSeenBanner(false)}
              aria-label={t.question.close}
            >
              ×
            </button>
            <p className={styles.allSeenBannerText}>{t.question.allSeenText}</p>
            <RdButton onClick={() => router.push("/app/fin")}>{t.question.allSeenCta}</RdButton>
          </div>
        )}

        <div className={styles.cardHeader}>
          <RdStamp variant="filled" background={design.background} textColor={design.text}>
            {design.label}
          </RdStamp>
          <RdGiantNumber variant="filled" fillColor={design.background} className={styles.giantNumber}>
            {design.number}
          </RdGiantNumber>
        </div>
        {categoryId === "defi" && <p className={styles.chiche}>{t.question.chiche}</p>}

        <div className={styles.card}>
          {question ? (
            <p
              ref={questionRef}
              className={styles.question}
              style={{ fontSize }}
              aria-live="polite"
              aria-label={`${design.label}. ${question.text}`}
            >
              {renderQuestionText(question.text)}
            </p>
          ) : (
            <div className={styles.questionLoading} aria-hidden="true">
              <span className={styles.questionLoadingBar} />
              <span className={styles.questionLoadingBar} />
              <span className={styles.questionLoadingBar} />
            </div>
          )}
          {question?.hasTimerSupport && <QuestionTimer key={question.text} seconds={question.defaultTimerSeconds ?? 45} />}
          {question?.answer && <AnswerReveal key={question.text} answer={question.answer} />}
        </div>

        {question && (
          <>
            <div className={`${styles.cardActionsRow} ${styles.questionFadeIn}`}>
              <button
                type="button"
                className={styles.actionItem}
                onClick={() => toggleFavorite(categoryId, question.text)}
                aria-pressed={isFavorite(categoryId, question.text)}
              >
                <HeartIcon filled={isFavorite(categoryId, question.text)} strokeWidth={2.2} />
                <span>{t.question.favorite}</span>
              </button>
              {canSpeak && (
                <button
                  type="button"
                  className={styles.actionItem}
                  onClick={handleListen}
                  aria-pressed={speaking}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                    {speaking ? (
                      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
                    ) : (
                      <>
                        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                        <path d="M16.5 8.5a5 5 0 010 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </>
                    )}
                  </svg>
                  <span>{speaking ? t.question.stopListening : t.question.listen}</span>
                </button>
              )}
              <ShareButton categoryId={categoryId} questionText={question.text} triggerClassName={styles.actionItem} />
            </div>

            <RdButton className={`${styles.passButton} ${styles.questionFadeIn}`} fullWidth onClick={handlePass}>
              {t.question.next}
            </RdButton>

            <Link href="/app/fin" className={`${styles.endGameLink} ${styles.questionFadeIn}`}>
              {t.question.endGame}
            </Link>
          </>
        )}
      </div>

      <RdBottomNav />
    </main>
  );
}
