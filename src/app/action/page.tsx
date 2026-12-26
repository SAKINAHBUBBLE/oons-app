"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
  checkActionCode,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { getFirebaseAuth } from "@/lib/firebase";
import { RdButton } from "@/components/rd/RdButton";
import { RdField } from "@/components/rd/RdField";
import { RdHighlight } from "@/components/rd/RdHighlight";
import styles from "./page.module.css";

// Reçoit les liens des e-mails Firebase par défaut (confirmation de compte,
// mot de passe oublié) : voir lib/authAction.ts, qui pointe ces e-mails ici
// (/action?mode=...&oobCode=...) plutôt que vers la page générique hébergée
// par Firebase. Lecture "à la main" des query params (pas useSearchParams),
// même convention que /connexion, pour rester une page statique.
type Status =
  | "checking"
  | "resetForm"
  | "resetDone"
  | "verifyDone"
  | "invalid";

function errorMessage(err: unknown): string {
  if (err instanceof FirebaseError) {
    if (err.code === "auth/expired-action-code") return "Ce lien a expiré. Refais une demande.";
    if (err.code === "auth/invalid-action-code") return "Ce lien n'est plus valide. Refais une demande.";
    if (err.code === "auth/weak-password") return "Mot de passe trop faible (8 caractères minimum).";
  }
  return "Une erreur est survenue. Réessaie.";
}

export default function ActionPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const code = params.get("oobCode");
    if (!mode || !code) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- query params lisibles seulement côté client, indisponibles au rendu serveur
      setStatus("invalid");
      return;
    }
    setOobCode(code);
    const auth = getFirebaseAuth();

    if (mode === "resetPassword") {
      verifyPasswordResetCode(auth, code)
        .then(() => setStatus("resetForm"))
        .catch(() => setStatus("invalid"));
      return;
    }

    if (mode === "verifyEmail") {
      checkActionCode(auth, code)
        .then(() => applyActionCode(auth, code))
        .then(() => setStatus("verifyDone"))
        .catch(() => setStatus("invalid"));
      return;
    }

    // Autres modes Firebase (ex. recoverEmail) : pas encore gérés par cet écran.
    setStatus("invalid");
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!oobCode) return;
    setError(null);
    setLoading(true);
    try {
      await confirmPasswordReset(getFirebaseAuth(), oobCode, password);
      setStatus("resetDone");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
        </div>

        {status === "checking" && <p className={styles.text}>Vérification du lien…</p>}

        {status === "invalid" && (
          <>
            <h1 className={styles.title}>
              <RdHighlight>Lien invalide</RdHighlight>
            </h1>
            <p className={styles.text}>
              Ce lien a expiré ou a déjà été utilisé. Refais une demande depuis l&apos;écran de
              connexion.
            </p>
            <RdButton fullWidth onClick={() => router.push("/connexion")}>
              Retour à la connexion
            </RdButton>
          </>
        )}

        {status === "resetForm" && (
          <>
            <h1 className={styles.title}>
              <RdHighlight>Nouveau mot de passe</RdHighlight>
            </h1>
            <form className={styles.form} onSubmit={handleSubmit}>
              <RdField
                label="Nouveau mot de passe"
                type="password"
                revealable
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className={styles.hint}>8 caractères minimum, avec une lettre et un chiffre.</p>
              {error && <p className={styles.error}>{error}</p>}
              <RdButton fullWidth disabled={loading} type="submit">
                {loading ? "Enregistrement..." : "Valider"}
              </RdButton>
            </form>
          </>
        )}

        {status === "resetDone" && (
          <>
            <h1 className={styles.title}>
              <RdHighlight>Mot de passe changé</RdHighlight>
            </h1>
            <p className={styles.text}>Tu peux maintenant te connecter avec ton nouveau mot de passe.</p>
            <RdButton fullWidth onClick={() => router.push("/connexion")}>
              Se connecter
            </RdButton>
          </>
        )}

        {status === "verifyDone" && (
          <>
            <h1 className={styles.title}>
              <RdHighlight>E-mail confirmé</RdHighlight>
            </h1>
            <p className={styles.text}>Ton adresse e-mail est confirmée. Merci !</p>
            <RdButton fullWidth onClick={() => router.push("/packs")}>
              Continuer
            </RdButton>
          </>
        )}
      </div>
    </main>
  );
}
