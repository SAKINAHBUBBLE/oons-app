"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Image from "next/image";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { Wheel, type WheelHandle } from "@/components/roulette/Wheel";
import { WheelOnboardingOverlay } from "@/components/onboarding/WheelOnboardingOverlay";
import { PACKS_V2 } from "@/data/packs-v2";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePurchaseStatus } from "@/lib/purchase";
import { prefetchQuestion } from "@/lib/questionProgress";
import { peekOnboardingNeeded, clearOnboardingNeeded } from "@/lib/onboarding";
import { isSoundEnabled, setSoundEnabled } from "@/lib/wheelSound";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import { RdHighlight } from "@/components/rd/RdHighlight";
import styles from "./page.module.css";

const ENTRE_NOUS_INDEX = PACKS_V2.findIndex((pack) => pack.id === "entre-nous");
const ENTRE_NOUS = PACKS_V2[ENTRE_NOUS_INDEX];

function SoundOnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 010 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M19 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

function SoundOffIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
      <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function AppHome() {
  const router = useRouter();
  const user = useAuthUser();
  const hasPurchased = usePurchaseStatus(user);
  const wheelRef = useRef<WheelHandle>(null);
  const needsOnboardingRef = useRef(false);
  const [onboardingStep, setOnboardingStep] = useState<"poem" | "rules" | null>(null);
  // Valeur par défaut alignée sur le rendu serveur ; corrigée juste après le
  // montage (localStorage n'existe pas côté serveur).
  const [soundOn, setSoundOn] = useState(true);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture localStorage, indisponible au rendu serveur
    setSoundOn(isSoundEnabled());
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

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  if (!user || hasPurchased !== true) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.headerLogo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.packLabel}>
            {ENTRE_NOUS.name} · N°{ENTRE_NOUS_INDEX + 1}
          </span>
        </div>

        <h1 className={styles.title}>
          {t.appHome.title1}
          <br />
          <RdHighlight>{t.appHome.title2}</RdHighlight>
        </h1>

        <div className={styles.wheelHeader}>
          <span className={styles.handLabel}>à toi !</span>
          <button
            type="button"
            className={styles.soundToggle}
            onClick={toggleSound}
            aria-label={soundOn ? t.wheel.muteLabel : t.wheel.unmuteLabel}
            aria-pressed={!soundOn}
          >
            {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
          </button>
        </div>

        <Wheel ref={wheelRef} onLand={handleLand} onSpinAttempt={handleSpinAttempt} />
      </div>

      <RdBottomNav />

      {onboardingStep && (
        <WheelOnboardingOverlay step={onboardingStep} onNext={handlePoemNext} onFinish={handleOnboardingFinish} />
      )}
    </main>
  );
}
