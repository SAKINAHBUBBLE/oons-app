"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdButton } from "@/components/rd/RdButton";
import { Compass, type CompassHandle } from "@/components/compass/Compass";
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
import { planPriceDisplay } from "@/data/pricing";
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
  const wheelRef = useRef<CompassHandle>(null);
  const needsOnboardingRef = useRef(false);
  const [onboardingStep, setOnboardingStep] = useState<"poem" | "rules" | null>(null);
  // Valeur par défaut alignée sur le rendu serveur ; corrigée juste après le
  // montage (localStorage n'existe pas côté serveur).
  const [soundOn, setSoundOn] = useState(true);
  // undefined = pas encore connu, null = compte abonné (non pertinent). Relu
  // après chaque atterrissage de la roue (voir handleLand) pour refléter le
  // tour qui vient d'être consommé côté serveur sans attendre un rechargement.
  const [trialSpinsRemaining, setTrialSpinsRemaining] = useState<number | undefined>(undefined);
  const { t } = useTranslations();

  async function refreshTrialStatus() {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/trial/status", { headers: { Authorization: `Bearer ${idToken}` } });
      if (!response.ok) return;
      const data = (await response.json()) as { spinsRemaining: number };
      setTrialSpinsRemaining(data.spinsRemaining);
    } catch {
      // Hors-ligne ou erreur réseau : on retente à la prochaine occasion
      // (atterrissage suivant ou remontage), sans bloquer l'écran.
    }
  }

  useEffect(() => {
    if (!user || hasPurchased !== false) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture serveur nécessaire au montage (quota d'essai), pas un simple dérivé d'état local
    refreshTrialStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshTrialStatus est stable en pratique (ne dépend que de `user`, déjà dans les deps)
  }, [user, hasPurchased]);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
    // hasPurchased === false n'est plus redirigé automatiquement vers
    // /paiement : l'écran "Entre Nous est verrouillé" (planche 4) s'affiche
    // à la place (voir le rendu plus bas), avec un bouton explicite vers
    // /paiement plutôt qu'un renvoi silencieux.
  }, [user, router]);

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
    // Décompte optimiste (le serveur fait foi : voir api/questions/pick) pour
    // que le bandeau "il te reste X tours" reflète ce tour sans attendre le
    // prochain montage de cette page.
    if (hasPurchased === false) {
      setTrialSpinsRemaining((remaining) => (remaining ? remaining - 1 : remaining));
    }
    router.push(`/app/question/${category}`);
  }

  function handleSpinAttempt(): boolean {
    if (needsOnboardingRef.current) {
      setOnboardingStep("poem");
      return false;
    }
    // Défense en profondeur : le vrai quota est appliqué côté serveur (voir
    // api/questions/pick), mais ce composant ne devrait de toute façon jamais
    // monter la roue une fois le quota à 0 (voir le rendu plus bas).
    if (hasPurchased === false && trialSpinsRemaining === 0) {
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

  if (!user || hasPurchased === undefined) {
    return null;
  }

  // Essai gratuit épuisé (ou jamais entamé mais déjà à zéro, cas impossible
  // en pratique) : proposition d'abonnement à la place de l'ancien écran
  // "verrouillé" à prix unique. Tant que trialSpinsRemaining n'est pas encore
  // connu, ne rien afficher plutôt qu'un flash de cet écran à tort.
  if (hasPurchased === false && trialSpinsRemaining === 0) {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <div className={styles.topBar}>
            <Image className={styles.headerLogo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
            <span className={styles.packLabel}>{ENTRE_NOUS.name}</span>
          </div>

          <div className={styles.lockIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none">
              <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" />
              <path d="M8 11V8a4 4 0 118 0v3" stroke="currentColor" strokeWidth="2" fill="none" />
            </svg>
          </div>

          <h1 className={styles.title}>
            Ton essai gratuit <RdHighlight>est terminé</RdHighlight>
          </h1>
          <p className={styles.lockedText}>
            Tes 5 tours offerts sont utilisés. Abonne-toi pour continuer à tirer des questions sans
            limite. Déjà abonnée ? Connecte-toi avec le bon compte.
          </p>

          <RdButton fullWidth onClick={() => router.push("/paiement")}>
            Je m&apos;abonne · {planPriceDisplay("annual")}
          </RdButton>
          <button
            type="button"
            className={styles.alreadyBoughtLink}
            // Déjà connectée (sinon on ne serait pas sur cet écran) : il faut
            // se déconnecter d'abord, sinon /connexion renvoie aussitôt vers
            // ce même compte (toujours non abonné) sans jamais proposer le
            // formulaire de connexion.
            onClick={async () => {
              await signOut(getFirebaseAuth());
              router.push("/connexion?next=/app");
            }}
          >
            J&apos;ai déjà un abonnement
          </button>
        </div>

        <RdBottomNav />
      </main>
    );
  }

  if (hasPurchased === false && trialSpinsRemaining === undefined) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.headerLogo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <Link href="/packs" className={styles.packLabel}>
            {ENTRE_NOUS.name} · N°{ENTRE_NOUS_INDEX + 1}
          </Link>
        </div>

        <h1 className={styles.title}>
          {t.appHome.title1}
          <br />
          <RdHighlight>{t.appHome.title2}</RdHighlight>
        </h1>

        {hasPurchased === false && trialSpinsRemaining !== undefined && (
          <p className={styles.trialBanner}>
            {trialSpinsRemaining > 1
              ? `Il te reste ${trialSpinsRemaining} tours gratuits`
              : "Il te reste 1 tour gratuit"}
          </p>
        )}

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

        <Compass ref={wheelRef} onLand={handleLand} onSpinAttempt={handleSpinAttempt} />
      </div>

      <RdBottomNav />

      {onboardingStep && (
        <WheelOnboardingOverlay step={onboardingStep} onNext={handlePoemNext} onFinish={handleOnboardingFinish} />
      )}
    </main>
  );
}
