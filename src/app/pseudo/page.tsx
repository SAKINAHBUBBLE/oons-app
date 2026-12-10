"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePseudoStatus, setPseudo, PseudoError } from "@/lib/pseudo";
import styles from "./page.module.css";

// Sert à la fois de passage obligé (compte sans pseudo, renvoyé ici depuis
// /packs) et d'écran de modification (depuis le profil, avec ?next=...) :
// même formulaire, seule la redirection de retour change. Lu "à la main"
// (pas useSearchParams) pour rester une page statique, comme ?mode= sur
// /connexion.
export default function PseudoPage() {
  const router = useRouter();
  const user = useAuthUser();
  const pseudoSet = usePseudoStatus(user);
  const [value, setValue] = useState("");
  const [prefilled, setPrefilled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/packs");

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'URL, indisponible au rendu serveur
    if (next) setNextPath(next);
  }, []);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    // Seulement si un pseudo a déjà été posé (écran de modification) : sinon,
    // pour un compte Google, displayName est le vrai nom/prénom de la
    // personne (posé par Firebase lui-même, pas par nous) et le préremplir
    // inviterait à publier son vrai nom comme "pseudo" par inadvertance.
    if (pseudoSet === true && user?.displayName && !prefilled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- pré-remplissage depuis l'utilisateur Firebase, indisponible au rendu serveur
      setValue(user.displayName);
      setPrefilled(true);
    }
  }, [pseudoSet, user, prefilled]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      await setPseudo(user, value);
      router.replace(nextPath);
    } catch (err) {
      setError(err instanceof PseudoError ? err.message : "Une erreur est survenue. Réessaie.");
      setLoading(false);
    }
  }

  if (!user || pseudoSet === undefined) {
    return null;
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
        <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />

        <h1 className={styles.title}>{pseudoSet ? "Modifie ton pseudo" : "Choisis ton pseudo"}</h1>
        <p className={styles.intro}>
          C&apos;est le nom affiché si tu publies un avis sur la page de présentation d&apos;Oons.
          Il ne sera jamais ton e-mail.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="text"
            required
            minLength={3}
            maxLength={20}
            placeholder="Ton pseudo (3 à 20 caractères)"
            className={styles.input}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="nickname"
            autoFocus
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submitButton} disabled={loading}>
            {loading ? "Un instant..." : "Valider"}
          </button>
        </form>
      </div>
    </main>
  );
}
