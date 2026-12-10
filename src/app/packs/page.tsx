"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { PackCardV2 } from "@/components/packs/PackCardV2";
import { SettingsGearIcon } from "@/components/icons/SettingsGearIcon";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePseudoStatus } from "@/lib/pseudo";
import { fetchNotifiedPackIds, notifyForPack } from "@/lib/packNotify";
import styles from "./page.module.css";

const TOAST_DURATION_MS = 2200;

export default function PacksPage() {
  const router = useRouter();
  const user = useAuthUser();
  const pseudoSet = usePseudoStatus(user);
  const [toast, setToast] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [openPackId, setOpenPackId] = useState<string | null>(null);
  const [notifiedPackIds, setNotifiedPackIds] = useState<string[]>([]);
  const [notifyBusy, setNotifyBusy] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.replace("/");
    } else if (user && pseudoSet === false) {
      // Comptes sans pseudo (créés avant cette fonctionnalité, ou connexion
      // Google) : on le demande une fois, avant d'entrer dans l'app.
      router.replace("/pseudo");
    }
  }, [user, pseudoSet, router]);

  useEffect(() => {
    if (!user) return;
    fetchNotifiedPackIds(user).then((ids) => setNotifiedPackIds(ids));
  }, [user]);

  function handleLocked() {
    setToast(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setToast(false), TOAST_DURATION_MS);
  }

  async function handleNotify(packId: string) {
    if (!user) return;
    setNotifyBusy(true);
    try {
      await notifyForPack(user, packId);
      setNotifiedPackIds((previous) => [...previous, packId]);
    } catch {
      // Silencieux : la personne peut simplement réessayer en rouvrant le panneau.
    } finally {
      setNotifyBusy(false);
    }
  }

  if (!user || pseudoSet === false) {
    return null;
  }

  return (
    <main className={styles.page}>
      <SplashBackdropV2 />
      <div className={styles.content}>
        <div className={styles.topBar}>
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
          <button
            type="button"
            className={styles.settingsButton}
            onClick={handleLocked}
            aria-label="Réglages"
          >
            <SettingsGearIcon />
          </button>
        </div>

        <h1 className={styles.title}>On commence par quoi ?</h1>
        <p className={styles.subtitle}>Des univers pour se rapprocher.</p>

        <div className={styles.grid}>
          {PACKS_V2.map((pack) => (
            <PackCardV2 key={pack.id} pack={pack} onLocked={() => setOpenPackId(pack.id)} />
          ))}
        </div>
      </div>

      {toast && <div className={styles.toast}>Bientôt disponible</div>}

      {openPackId &&
        (() => {
          const pack = PACKS_V2.find((item) => item.id === openPackId);
          if (!pack) return null;
          const alreadyNotified = notifiedPackIds.includes(pack.id);
          return (
            <div className={styles.notifyOverlay} role="dialog" aria-modal="true">
              <div className={styles.notifyPanel}>
                <button
                  type="button"
                  className={styles.notifyClose}
                  onClick={() => setOpenPackId(null)}
                  aria-label="Fermer"
                >
                  ×
                </button>
                <p className={styles.notifyTitle}>{pack.name}</p>
                <p className={styles.notifyText}>
                  {alreadyNotified
                    ? "C'est noté, tu seras prévenue par e-mail dès que ce pack sera disponible."
                    : "Ce pack n'est pas encore disponible. Laisse-nous te prévenir par e-mail dès qu'il sera prêt."}
                </p>
                {!alreadyNotified && (
                  <button
                    type="button"
                    className={styles.notifyButton}
                    onClick={() => handleNotify(pack.id)}
                    disabled={notifyBusy}
                  >
                    {notifyBusy ? "Un instant..." : "Me prévenir"}
                  </button>
                )}
              </div>
            </div>
          );
        })()}
    </main>
  );
}
