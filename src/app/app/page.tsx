"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import { SettingsGearIcon } from "@/components/icons/SettingsGearIcon";
import { InfoIcon } from "@/components/icons/InfoIcon";
import { BottomNav } from "@/components/layout/BottomNav";
import { Wheel, type WheelHandle } from "@/components/roulette/Wheel";
import { WheelOnboardingOverlay } from "@/components/onboarding/WheelOnboardingOverlay";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { prefetchQuestion } from "@/lib/questionProgress";
import { peekOnboardingNeeded, clearOnboardingNeeded } from "@/lib/onboarding";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

export default function AppHome() {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const wheelRef = useRef<WheelHandle>(null);
  const needsOnboardingRef = useRef(false);
  const [onboardingStep, setOnboardingStep] = useState<"poem" | "rules" | null>(null);
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    } else if (user && hasPurchased === false) {
      router.replace("/paiement");
    }
  }, [user, hasPurchased, router]);

  useEffect(() => {
    needsOnboardingRef.current = peekOnboardingNeeded();
  }, []);

  useEffect(() => {
    // La roue n'est montée (voir "if (!user || hasPurchased !== true) return
    // null" plus bas) qu'une fois `user` ET `hasPurchased` résolus. `user` se
    // résout presque toujours avant `hasPurchased` (qui attend un aller-retour
    // réseau pour relire le claim Firebase) : en ne dépendant que de `user`,
    // cet effet consommait le drapeau et appelait spin() sur wheelRef.current
    // encore `null` (roue pas montée), perdant l'auto-spin pour de bon —
    // c'était le bug derrière "Question suivante" qui ne relançait pas la roue.
    if (!user || hasPurchased !== true) return;
    let shouldAutospin = false;
    try {
      shouldAutospin = window.sessionStorage.getItem("oons-autospin") === "1";
      if (shouldAutospin) window.sessionStorage.removeItem("oons-autospin");
    } catch {
      // sessionStorage indisponible : pas de spin automatique, sans impact critique.
    }
    if (shouldAutospin) {
      wheelRef.current?.spin();
    }
  }, [user, hasPurchased]);

  function handleLand(category: EntreNousCategoryId) {
    // Lance le tirage réseau avant même la transition de page (voir
    // lib/questionProgress.ts) : réduit voire supprime l'attente visible sur
    // l'écran de question qui suit.
    if (user) prefetchQuestion(user, category);
    router.push(`/app/question/${category}`);
  }

  function handleSpinAttempt(): boolean {
    if (needsOnboardingRef.current) {
      setOnboardingStep("poem");
      return false;
    }
    return true;
  }

  function handlePoemNext() {
    setOnboardingStep("rules");
  }

  function handleOnboardingFinish() {
    clearOnboardingNeeded();
    needsOnboardingRef.current = false;
    setOnboardingStep(null);
    wheelRef.current?.spin();
  }

  if (!user || hasPurchased !== true) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.v2Blob} data-position="top-left" />
      <div className={styles.v2Blob} data-position="top-right" />
      <div className={styles.v2Blob} data-position="bottom-left" />
      <div className={styles.v2Blob} data-position="bottom-right" />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/packs" className={styles.backButton} aria-label={t.appHome.back}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
              <path
                d="M15 5 8 12l7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset recadré depuis l'image de référence, pas d'optimisation Next nécessaire pour un petit logo statique */}
          <img className={styles.headerLogo} src="/brand/oons-logo-primary.svg" alt="Oons" />
          <Link href="/bienvenue/joker" className={styles.infoButton} aria-label={t.appHome.rules}>
            <InfoIcon />
          </Link>
          <Link href="/app/parametres" className={styles.settingsButton} aria-label={t.appHome.settings}>
            <SettingsGearIcon />
          </Link>
        </div>

        <h1 className={styles.title}>
          {t.appHome.title1}
          <br />
          {t.appHome.title2}
        </h1>

        <Wheel ref={wheelRef} onLand={handleLand} onSpinAttempt={handleSpinAttempt} />
      </div>

      <BottomNav />

      {onboardingStep && (
        <WheelOnboardingOverlay
          step={onboardingStep}
          onNext={handlePoemNext}
          onFinish={handleOnboardingFinish}
        />
      )}
    </main>
  );
}
