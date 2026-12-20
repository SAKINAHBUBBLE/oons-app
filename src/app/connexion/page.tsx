"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  getAdditionalUserInfo,
  GoogleAuthProvider,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { track } from "@vercel/analytics";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import { isSafeNextPath } from "@/lib/authRedirect";
import { getStoredUtmParams } from "@/lib/utmTracking";
import { markOnboardingNeeded } from "@/lib/onboarding";
import { setPseudo as savePseudo } from "@/lib/pseudo";
import { sendWelcomeEmail } from "@/lib/welcomeEmail";
import { isValidPseudoFormat } from "@/lib/pseudoValidation";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { PackIconV2 } from "@/components/packs/PackIconV2";
import { SettingsGearIcon } from "@/components/icons/SettingsGearIcon";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { PACKS_V2 } from "@/data/packs-v2";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import type { Dictionary } from "@/lib/i18n/translations";
import styles from "./page.module.css";

const ENTRE_NOUS = PACKS_V2.find((pack) => pack.id === "entre-nous")!;
const TOAST_DURATION_MS = 2200;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Erreurs de configuration Firebase (domaine non autorisé, Google désactivé) :
// destinées à nous (devs), jamais vues par une vraie utilisatrice, pas traduites.
const DEV_ONLY_ERROR_MESSAGES: Record<string, string> = {
  "auth/unauthorized-domain":
    "Ce domaine n'est pas autorisé côté Firebase. Ajoute-le dans Firebase Console → Authentication → Settings → Authorized domains.",
  "auth/operation-not-allowed":
    "La connexion Google n'est pas encore activée côté Firebase. Active-la dans Firebase Console → Authentication → Sign-in method → Google.",
};

function getErrorMessage(error: unknown, t: Dictionary): string {
  if (error instanceof FirebaseError) {
    const messages: Record<string, string> = {
      "auth/email-already-in-use": t.connexion.errorEmailInUse,
      "auth/weak-password": t.connexion.errorWeakPassword,
      "auth/invalid-email": t.connexion.errorInvalidEmail,
      "auth/invalid-credential": t.connexion.errorInvalidCredential,
      "auth/wrong-password": t.connexion.errorInvalidCredential,
      "auth/user-not-found": t.connexion.errorInvalidCredential,
      "auth/too-many-requests": t.connexion.errorTooManyRequests,
      "auth/popup-closed-by-user": t.connexion.errorPopupClosed,
      "auth/cancelled-popup-request": t.connexion.errorPopupClosed,
      "auth/popup-blocked": t.connexion.errorPopupBlocked,
      ...DEV_ONLY_ERROR_MESSAGES,
    };
    return messages[error.code] ?? t.connexion.errorGeneric;
  }
  if (error instanceof Error) {
    // Nos propres erreurs (ex. configuration Firebase manquante) portent déjà
    // un message clair et actionnable : on l'affiche tel quel.
    return error.message;
  }
  return t.connexion.errorGeneric;
}

function PersonFieldIcon() {
  return (
    <svg className={styles.fieldIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 19.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function EnvelopeFieldIcon() {
  return (
    <svg className={styles.fieldIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3.5 6.5h17a1 1 0 011 1v9a1 1 0 01-1 1h-17a1 1 0 01-1-1v-9a1 1 0 011-1z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M3 7l9 6 9-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockFieldIcon() {
  return (
    <svg className={styles.fieldIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 10.5V8a4 4 0 118 0v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function EyeToggleIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3 3l18 18M10.58 10.58a2 2 0 002.83 2.83M9.36 5.36A9.77 9.77 0 0112 5c5 0 9 4 10 7-.31.94-.9 2-1.71 3M6.53 6.53C4.6 7.86 3.14 9.7 2 12c1 3 5 7 10 7 1.25 0 2.42-.25 3.47-.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M2 12c1-3 5-7 10-7s9 4 10 7c-1 3-5 7-10 7s-9-4-10-7z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function ConnexionPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [isSignUp, setIsSignUp] = useState(false);
  const [mode, setMode] = useState<"form" | "forgot">("form");
  const [pseudoValue, setPseudoValue] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [toast, setToast] = useState(false);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [redirectTarget, setRedirectTarget] = useState("/packs");
  const { t } = useTranslations();

  useEffect(() => {
    if (user) {
      router.replace(redirectTarget);
    }
  }, [user, router, redirectTarget]);

  useEffect(() => {
    // La page de vente pointe ici avec ?mode=inscription pour ouvrir directement
    // l'onglet Inscription plutôt que Connexion. ?next= (posé par les pages
    // protégées qui renvoient ici, voir lib/authRedirect.ts) mémorise où
    // revenir après connexion, pour ne pas toujours retomber sur /packs.
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "inscription") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'URL, indisponible au rendu serveur
      setIsSignUp(true);
    }
    const next = params.get("next");
    if (next && isSafeNextPath(next)) {
      setRedirectTarget(next);
    }
  }, []);

  function handleLocked() {
    setToast(true);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(false), TOAST_DURATION_MS);
  }

  function switchMode(nextIsSignUp: boolean) {
    setIsSignUp(nextIsSignUp);
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (isSignUp) {
      if (!isValidPseudoFormat(pseudoValue.trim())) {
        setError(t.connexion.errorPseudoFormat);
        return;
      }
      if (!PASSWORD_PATTERN.test(password)) {
        setError(t.connexion.errorPasswordFormat);
        return;
      }
      if (password !== confirmPassword) {
        setError(t.connexion.errorPasswordMismatch);
        return;
      }
      if (!acceptedTerms) {
        setError(t.connexion.errorAcceptTerms);
        return;
      }
    }

    setLoading(true);
    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      if (isSignUp) {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await savePseudo(credential.user, pseudoValue.trim());
        } catch (err) {
          // Échec non bloquant ici (ex. pseudo pris entre-temps) : le compte
          // existe déjà, et /packs la renverra directement vers /pseudo pour
          // réessayer, plutôt que de la laisser bloquée sur ce formulaire.
          console.error(err);
        }
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // Échec non bloquant : l'inscription reste valide même si cet
          // e-mail ne part pas (ex. quota Firebase atteint).
        }
        try {
          await sendWelcomeEmail(credential.user);
        } catch {
          // Échec non bloquant : l'inscription reste valide même sans cet e-mail.
        }
        // Le poème + les règles du jeu ne sont plus des pages séparées : ils
        // s'afficheront en overlay au tout premier "Lancer la roue".
        markOnboardingNeeded();
        track("signup", { method: "email", ...getStoredUtmParams() });
        router.replace(redirectTarget);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        router.replace(redirectTarget);
      }
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, t));
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      const isNewUser = getAdditionalUserInfo(credential)?.isNewUser ?? false;
      if (isNewUser) {
        markOnboardingNeeded();
        track("signup", { method: "google", ...getStoredUtmParams() });
        try {
          await sendWelcomeEmail(credential.user);
        } catch {
          // Échec non bloquant : la connexion reste valide même sans cet e-mail.
        }
      }
      router.replace(redirectTarget);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, t));
      setGoogleLoading(false);
    }
  }

  async function handleForgotPassword(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResetLoading(true);
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, t));
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backButton} aria-label={t.connexion.back}>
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
          <button
            type="button"
            className={styles.settingsButton}
            onClick={handleLocked}
            aria-label={t.connexion.settings}
          >
            <SettingsGearIcon />
          </button>
        </div>

        {mode === "form" ? (
          <>
            <PackIconV2
              kind={ENTRE_NOUS.icon}
              accent={ENTRE_NOUS.colors.iconAccent}
              accentStrong={ENTRE_NOUS.colors.iconAccentStrong}
              size={64}
            />
            <h1 className={styles.title}>{ENTRE_NOUS.name}</h1>
            <p className={styles.intro}>{isSignUp ? t.connexion.introSignUp : t.connexion.introSignIn}</p>

            <div className={styles.card}>
              <div className={styles.tabs}>
                <button
                  type="button"
                  className={`${styles.tab} ${!isSignUp ? styles.tabActive : ""}`}
                  onClick={() => switchMode(false)}
                >
                  {t.connexion.tabSignIn}
                </button>
                <button
                  type="button"
                  className={`${styles.tab} ${isSignUp ? styles.tabActive : ""}`}
                  onClick={() => switchMode(true)}
                >
                  {t.connexion.tabSignUp}
                </button>
              </div>

              <form className={styles.form} onSubmit={handleSubmit}>
                {isSignUp && (
                  <div className={styles.field}>
                    <PersonFieldIcon />
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={20}
                      placeholder={t.connexion.placeholderPseudo}
                      className={styles.input}
                      value={pseudoValue}
                      onChange={(event) => setPseudoValue(event.target.value)}
                      autoComplete="nickname"
                    />
                  </div>
                )}

                <div className={styles.field}>
                  <EnvelopeFieldIcon />
                  <input
                    type="email"
                    required
                    placeholder={t.connexion.placeholderEmail}
                    className={styles.input}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                  />
                </div>

                <div className={styles.field}>
                  <LockFieldIcon />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isSignUp ? 8 : 6}
                    placeholder={t.connexion.placeholderPassword}
                    className={styles.input}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    className={styles.eyeToggle}
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={showPassword ? t.connexion.hidePassword : t.connexion.showPassword}
                    aria-pressed={showPassword}
                  >
                    <EyeToggleIcon visible={showPassword} />
                  </button>
                </div>
                {isSignUp && <p className={styles.hint}>{t.connexion.passwordHint}</p>}

                {isSignUp && (
                  <div className={styles.field}>
                    <LockFieldIcon />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      placeholder={t.connexion.placeholderConfirmPassword}
                      className={styles.input}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className={styles.eyeToggle}
                      onClick={() => setShowConfirmPassword((previous) => !previous)}
                      aria-label={showConfirmPassword ? t.connexion.hidePassword : t.connexion.showPassword}
                      aria-pressed={showConfirmPassword}
                    >
                      <EyeToggleIcon visible={showConfirmPassword} />
                    </button>
                  </div>
                )}

                {isSignUp ? (
                  <label className={styles.terms}>
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(event) => setAcceptedTerms(event.target.checked)}
                      required
                    />
                    <span className={styles.checkbox} aria-hidden="true" />
                    <span>
                      {t.connexion.acceptTerms}{" "}
                      <Link href="/cgv" target="_blank" className={styles.termsLink}>
                        {t.connexion.cgv}
                      </Link>{" "}
                      {t.connexion.and}{" "}
                      <Link href="/confidentialite" target="_blank" className={styles.termsLink}>
                        {t.connexion.privacy}
                      </Link>
                      .
                    </span>
                  </label>
                ) : (
                  <div className={styles.optionsRow}>
                    <label className={styles.remember}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(event) => setRememberMe(event.target.checked)}
                      />
                      <span className={styles.checkbox} aria-hidden="true" />
                      {t.connexion.rememberMe}
                    </label>
                    <button
                      type="button"
                      className={styles.forgotLink}
                      onClick={() => {
                        setError(null);
                        setResetSent(false);
                        setMode("forgot");
                      }}
                    >
                      {t.connexion.forgotPassword}
                    </button>
                  </div>
                )}

                <button type="submit" className={styles.submitButton} disabled={loading}>
                  {loading ? t.connexion.submitBusy : isSignUp ? t.connexion.submitSignUp : t.connexion.submitSignIn}
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </form>

              {error && <p className={styles.error}>{error}</p>}

              <div className={styles.divider}>
                <span>{t.connexion.or}</span>
              </div>

              <button
                type="button"
                className={styles.googleButton}
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
              >
                <GoogleIcon />
                {googleLoading ? t.connexion.submitBusy : t.connexion.continueWithGoogle}
              </button>

              {isSignUp && (
                <p className={styles.switchLink}>
                  {t.connexion.alreadyAccount}{" "}
                  <button type="button" className={styles.switchLinkButton} onClick={() => switchMode(false)}>
                    {t.connexion.signIn}
                  </button>
                </p>
              )}
            </div>
          </>
        ) : (
          <div className={styles.forgotCard}>
            {resetSent ? (
              <div className={styles.forgotPanel}>
                <div className={styles.forgotIconAura}>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
                    <path
                      d="M3.5 6.5h17a1 1 0 011 1v9a1 1 0 01-1 1h-17a1 1 0 01-1-1v-9a1 1 0 011-1z"
                      stroke="var(--color-v2-navy)"
                      strokeWidth="1.6"
                    />
                    <path d="M3 7l9 6 9-6" stroke="var(--color-v2-navy)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2 className={styles.forgotTitle}>{t.connexion.sentTitle}</h2>
                <p className={styles.forgotText}>{t.connexion.sentText}</p>
                <button
                  type="button"
                  className={styles.submitButton}
                  onClick={() => {
                    setMode("form");
                    setResetSent(false);
                  }}
                >
                  {t.connexion.backToSignIn}
                </button>
              </div>
            ) : (
              <div className={styles.forgotPanel}>
                <h2 className={styles.forgotTitle}>{t.connexion.forgotTitle}</h2>
                <p className={styles.forgotText}>{t.connexion.forgotText}</p>
                <form className={styles.form} onSubmit={handleForgotPassword}>
                  <div className={styles.field}>
                    <EnvelopeFieldIcon />
                    <input
                      type="email"
                      required
                      placeholder={t.connexion.placeholderEmail}
                      className={styles.input}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                    />
                  </div>
                  {error && <p className={styles.error}>{error}</p>}
                  <button type="submit" className={styles.submitButton} disabled={resetLoading}>
                    {resetLoading ? t.connexion.submitBusy : t.connexion.sendLink}
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </form>
                <button
                  type="button"
                  className={styles.forgotLink}
                  onClick={() => {
                    setError(null);
                    setMode("form");
                  }}
                >
                  ← {t.connexion.backToSignIn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {toast && <div className={styles.toast}>Bientôt disponible</div>}
    </main>
  );
}
