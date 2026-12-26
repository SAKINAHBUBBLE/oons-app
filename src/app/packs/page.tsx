"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { PACKS_V2 } from "@/data/packs-v2";
import { useAuthUser } from "@/lib/useAuthUser";
import { usePseudoStatus } from "@/lib/pseudo";
import { fetchNotifiedPackIds, notifyForPack } from "@/lib/packNotify";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdGiantNumber } from "@/components/rd/RdGiantNumber";
import { RdSheet } from "@/components/rd/RdSheet";
import { RdButton } from "@/components/rd/RdButton";
import styles from "./page.module.css";

function numberFor(index: number): string {
  return String(index + 1).padStart(2, "0");
}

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

  const openPack = PACKS_V2.find((item) => item.id === openPackId);
  const alreadyNotified = openPack ? notifiedPackIds.includes(openPack.id) : false;

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <Link href="/app/parametres" className={styles.menuLink}>
            {t.packs.menu}
          </Link>
        </div>

        <p className={styles.sectionLabel}>{t.packs.chooseUniverse}</p>

        <div className={styles.list}>
          {PACKS_V2.filter((pack) => pack.status === "active").map((pack) => (
            <Link key={pack.id} href={pack.href} className={styles.featuredCard}>
              <RdStamp variant="outline" className={styles.featuredAvailable}>
                {t.packs.available}
              </RdStamp>
              <RdGiantNumber variant="filled" fillColor="var(--rd-paper)" className={styles.featuredNumber}>
                {numberFor(PACKS_V2.findIndex((item) => item.id === pack.id))}
              </RdGiantNumber>
              <span className={styles.featuredName}>{pack.name}</span>
              <span className={styles.featuredPlay}>
                {t.packs.play}
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </Link>
          ))}
        </div>

        <div className={styles.squareGrid}>
          {PACKS_V2.filter((pack) => pack.status !== "active").map((pack) => (
            <button
              key={pack.id}
              type="button"
              className={styles.square}
              onClick={() => setOpenPackId(pack.id)}
              style={{ background: pack.colors.cardBg }}
            >
              <span className={styles.squareNumber}>
                {numberFor(PACKS_V2.findIndex((item) => item.id === pack.id))}
              </span>
              <span className={styles.squareName}>{pack.name}</span>
              <RdStamp variant="outline" className={styles.squareStamp}>
                {t.packs.comingSoon}
              </RdStamp>
            </button>
          ))}
        </div>
      </div>

      <RdSheet open={!!openPack} onClose={() => setOpenPackId(null)} title={openPack?.name ?? ""}>
        {openPack && (
          <div className={styles.sheetBody}>
            <p className={styles.sheetTitle}>{openPack.name}</p>
            <p className={styles.sheetText}>{alreadyNotified ? t.packs.notifyAlready : t.packs.notifyNotYet}</p>
            {!alreadyNotified && (
              <RdButton fullWidth disabled={notifyBusy} onClick={() => handleNotify(openPack.id)}>
                {notifyBusy ? t.packs.notifyButtonBusy : t.packs.notifyButton}
              </RdButton>
            )}
          </div>
        )}
      </RdSheet>
    </main>
  );
}
