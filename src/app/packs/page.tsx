"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SplashBackdropV2 } from "@/components/splash/SplashBackdropV2";
import { PackCardV2 } from "@/components/packs/PackCardV2";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePseudoStatus } from "@/lib/pseudo";
import { fetchNotifiedPackIds, notifyForPack } from "@/lib/packNotify";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

export default function PacksPage() {
  const router = useRouter();
  const user = useAuthUser();
  const pseudoSet = usePseudoStatus(user);
  const [openPackId, setOpenPackId] = useState<string | null>(null);
  const [notifiedPackIds, setNotifiedPackIds] = useState<string[]>([]);
  const [notifyBusy, setNotifyBusy] = useState(false);
  const { t } = useTranslations();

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
        </div>

        <h1 className={styles.title}>{t.packs.title}</h1>
        <p className={styles.subtitle}>{t.packs.subtitle}</p>

        <div className={styles.grid}>
          {PACKS_V2.map((pack) => (
            <PackCardV2 key={pack.id} pack={pack} onLocked={() => setOpenPackId(pack.id)} />
          ))}
        </div>
      </div>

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
                  aria-label={t.packs.notifyClose}
                >
                  ×
                </button>
                <p className={styles.notifyTitle}>{pack.name}</p>
                <p className={styles.notifyText}>
                  {alreadyNotified ? t.packs.notifyAlready : t.packs.notifyNotYet}
                </p>
                {!alreadyNotified && (
                  <button
                    type="button"
                    className={styles.notifyButton}
                    onClick={() => handleNotify(pack.id)}
                    disabled={notifyBusy}
                  >
                    {notifyBusy ? t.packs.notifyButtonBusy : t.packs.notifyButton}
                  </button>
                )}
              </div>
            </div>
          );
        })()}
    </main>
  );
}
