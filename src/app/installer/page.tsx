"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { RdButton } from "@/components/rd/RdButton";
import styles from "./page.module.css";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Mode = "checking" | "installed" | "installable" | "ios-instructions" | "in-app-browser" | "manual-instructions";

// Page d'installation "adaptative" demandée par l'e-mail 05
// (Oons_05_Bienvenue_abonnement.md) : remplace /installation (instructions
// statiques, conservée telle quelle pour les liens déjà partagés) par un
// comportement qui s'adapte à la plateforme et au navigateur, sans jamais
// promettre une installation automatique qui n'aurait pas lieu.
export default function InstallerPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("checking");
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    if (standalone) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- détection plateforme, impossible avant le montage
      setMode("installed");
      return;
    }

    const ua = navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/.test(ua);
    // Détection "meilleur effort" des navigateurs intégrés (Instagram,
    // Facebook, LinkedIn...) qui ne permettent pas d'installer une
    // application web : pas de solution fiable à 100%, juste un signal utile
    // pour afficher la bonne instruction plutôt qu'un bouton qui ne ferait
    // rien.
    const isInAppBrowser = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|LinkedInApp/.test(ua);

    if (isInAppBrowser) {
      setMode("in-app-browser");
      return;
    }
    if (isIOS) {
      setMode("ios-instructions");
      return;
    }

    setMode("manual-instructions");

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setMode("installable");
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setMode("manual-instructions");
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />

        {mode === "checking" && null}

        {mode === "installed" && (
          <>
            <h1 className={styles.title}>Oons est déjà installée</h1>
            <p className={styles.text}>Tu peux ouvrir le jeu directement.</p>
            <RdButton fullWidth onClick={() => router.push("/app")}>
              Ouvrir le jeu
            </RdButton>
          </>
        )}

        {mode === "installable" && (
          <>
            <h1 className={styles.title}>Installe Oons sur ton téléphone</h1>
            <p className={styles.text}>
              Ajoute Oons à ton écran d&apos;accueil pour l&apos;ouvrir aussi simplement qu&apos;une
              application classique.
            </p>
            <RdButton fullWidth onClick={handleInstallClick}>
              Installer l&apos;application
            </RdButton>
          </>
        )}

        {mode === "ios-instructions" && (
          <>
            <h1 className={styles.title}>Installe Oons sur ton iPhone</h1>
            <ol className={styles.steps}>
              <li>Ouvre oons.fr dans Safari (ça ne fonctionne pas depuis une autre application).</li>
              <li>
                Appuie sur le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut), en
                bas de l&apos;écran.
              </li>
              <li>
                Fais défiler la liste et appuie sur <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
              </li>
              <li>
                Appuie sur <strong>Ajouter</strong>, en haut à droite.
              </li>
            </ol>
            <RdButton fullWidth onClick={() => router.push("/app")}>
              Continuer sans installer
            </RdButton>
          </>
        )}

        {mode === "in-app-browser" && (
          <>
            <h1 className={styles.title}>Ouvre ce lien dans ton navigateur</h1>
            <p className={styles.text}>
              Pour installer Oons, ouvre d&apos;abord oons.fr dans Safari ou Chrome (pas depuis cette
              application) : utilise le menu &laquo; Ouvrir dans le navigateur &raquo;, en général
              accessible depuis les trois points ou le menu de partage.
            </p>
            <RdButton fullWidth onClick={() => router.push("/app")}>
              Continuer sans installer
            </RdButton>
          </>
        )}

        {mode === "manual-instructions" && (
          <>
            <h1 className={styles.title}>Installe Oons sur ton téléphone</h1>
            <p className={styles.text}>
              Ouvre le menu de ton navigateur (souvent &laquo;&nbsp;⋮&nbsp;&raquo; en haut à droite) et
              choisis &laquo;&nbsp;Installer l&apos;application&nbsp;&raquo; ou &laquo;&nbsp;Ajouter à
              l&apos;écran d&apos;accueil&nbsp;&raquo;.
            </p>
            <RdButton fullWidth onClick={() => router.push("/app")}>
              Continuer sans installer
            </RdButton>
          </>
        )}
      </div>
    </main>
  );
}
