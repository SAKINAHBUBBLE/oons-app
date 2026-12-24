"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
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
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { RdButton } from "@/components/rd/RdButton";
import { RdField } from "@/components/rd/RdField";
import { RdCheckbox } from "@/components/rd/RdCheckbox";
import { RdHighlight } from "@/components/rd/RdHighlight";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import type { Dictionary } from "@/lib/i18n/translations";
import styles from "./page.module.css";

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

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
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
      // Pas de case "se souvenir de moi" dans le nouveau design (planche 1) :
      // la connexion persiste toujours, comme le comportement par défaut
      // (case cochée) de l'ancien formulaire.
      await setPersistence(auth, browserLocalPersistence);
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
      await setPersistence(auth, browserLocalPersistence);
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

  const tag = mode === "forgot" ? t.connexion.tagForgot : isSignUp ? t.connexion.tabSignUp : t.connexion.tabSignIn;
  const [titleLine1, titleLine2] =
    mode === "forgot"
      ? [t.connexion.titleForgotLine1, t.connexion.titleForgotLine2]
      : isSignUp
        ? [t.connexion.titleSignUpLine1, t.connexion.titleSignUpLine2]
        : [t.connexion.titleSignInLine1, t.connexion.titleSignInLine2];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backButton} aria-label={t.connexion.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{tag}</span>
        </div>

        <h1 className={styles.title}>
          {titleLine1}
          <br />
          <RdHighlight>{titleLine2}</RdHighlight>
        </h1>

        {mode === "form" ? (
            <div className={styles.form}>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => switchMode(false)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    border: "1.5px solid var(--rd-ink)",
                    borderRadius: 6,
                    background: !isSignUp ? "var(--rd-ink)" : "var(--rd-paper)",
                    color: !isSignUp ? "var(--rd-paper)" : "var(--rd-ink)",
                    fontFamily: "var(--font-rd-dm-sans), sans-serif",
                    fontWeight: 700,
                    fontSize: 13,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {t.connexion.tabSignIn}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode(true)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    border: "1.5px solid var(--rd-ink)",
                    borderRadius: 6,
                    background: isSignUp ? "var(--rd-ink)" : "var(--rd-paper)",
                    color: isSignUp ? "var(--rd-paper)" : "var(--rd-ink)",
                    fontFamily: "var(--font-rd-dm-sans), sans-serif",
                    fontWeight: 700,
                    fontSize: 13,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {t.connexion.tabSignUp}
                </button>
              </div>

              <form className={styles.form} onSubmit={handleSubmit}>
                {isSignUp && (
                  <RdField
                    label={t.connexion.placeholderPseudo}
                    type="text"
                    required
                    minLength={3}
                    maxLength={20}
                    placeholder={t.connexion.placeholderPseudo}
                    value={pseudoValue}
                    onChange={(event) => setPseudoValue(event.target.value)}
                    autoComplete="nickname"
                  />
                )}

                <RdField
                  label={t.connexion.placeholderEmail}
                  type="email"
                  required
                  placeholder={t.connexion.placeholderEmail}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                />

                <RdField
                  label={t.connexion.placeholderPassword}
                  revealable
                  required
                  minLength={isSignUp ? 8 : 6}
                  placeholder={t.connexion.placeholderPassword}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                {isSignUp && <p className={styles.hint}>{t.connexion.passwordHint}</p>}

                {isSignUp && (
                  <RdField
                    label={t.connexion.placeholderConfirmPassword}
                    revealable
                    required
                    minLength={8}
                    placeholder={t.connexion.placeholderConfirmPassword}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                )}

                {isSignUp ? (
                  <RdCheckbox checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} required>
                    {t.connexion.acceptTerms}{" "}
                    <Link href="/cgv" target="_blank" style={{ textDecoration: "underline" }}>
                      {t.connexion.cgv}
                    </Link>{" "}
                    {t.connexion.and}{" "}
                    <Link href="/confidentialite" target="_blank" style={{ textDecoration: "underline" }}>
                      {t.connexion.privacy}
                    </Link>
                    .
                  </RdCheckbox>
                ) : (
                  <div className={styles.optionsRow}>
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

                {error && <p className={styles.error}>{error}</p>}

                <RdButton type="submit" fullWidth disabled={loading}>
                  {loading ? t.connexion.submitBusy : isSignUp ? t.connexion.submitSignUp : t.connexion.submitSignIn}
                </RdButton>
              </form>

              <div className={styles.divider}>
                <span>{t.connexion.or}</span>
              </div>

              <RdButton
                type="button"
                variant="secondary"
                fullWidth
                arrow={false}
                className={styles.googleButton}
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
              >
                <GoogleIcon />
                {googleLoading ? t.connexion.submitBusy : t.connexion.continueWithGoogle}
              </RdButton>

              {isSignUp && (
                <p className={styles.switchLink}>
                  {t.connexion.alreadyAccount}{" "}
                  <button type="button" className={styles.switchLinkButton} onClick={() => switchMode(false)}>
                    {t.connexion.signIn}
                  </button>
                </p>
              )}
            </div>
        ) : (
          <div className={styles.form}>
            <form className={styles.form} onSubmit={handleForgotPassword}>
              <RdField
                label={t.connexion.placeholderEmail}
                type="email"
                required
                placeholder={t.connexion.placeholderEmail}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
              {error && <p className={styles.error}>{error}</p>}
              <RdButton type="submit" fullWidth disabled={resetLoading}>
                {resetLoading ? t.connexion.submitBusy : t.connexion.sendLink}
              </RdButton>
            </form>

            {resetSent && (
              <div className={styles.sentNotice} role="status">
                <p className={styles.sentNoticeTitle}>{t.connexion.sentTitle}</p>
                <p className={styles.sentNoticeText}>{t.connexion.sentText}</p>
              </div>
            )}

            <button
              type="button"
              className={styles.backToSignIn}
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
    </main>
  );
}
