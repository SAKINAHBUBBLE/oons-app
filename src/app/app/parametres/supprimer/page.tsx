"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "firebase/auth";
import { RdButton } from "@/components/rd/RdButton";
import { RdCheckbox } from "@/components/rd/RdCheckbox";
import { RdHighlight } from "@/components/rd/RdHighlight";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SupprimerComptePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [understood, setUnderstood] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  async function handleDelete() {
    if (!user || !understood) return;
    setError(null);
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!response.ok) throw new Error();
      await signOut(getFirebaseAuth());
      router.replace("/");
    } catch {
      setError(t.supprimer.error);
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/app/parametres" className={styles.backButton} aria-label={t.supprimer.back}>
            <BackIcon />
          </Link>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.supprimer.tag}</span>
        </div>

        <h1 className={styles.title}>
          <RdHighlight>{t.supprimer.title}</RdHighlight>
        </h1>
        <p className={styles.intro}>{t.supprimer.intro}</p>

        <div className={styles.noticeBox}>
          <span className={styles.noticeLabel}>{t.supprimer.noticeLabel}</span>
          <p className={styles.noticeText}>{t.supprimer.noticeText}</p>
        </div>

        <RdCheckbox
          className={styles.checkboxRow}
          checked={understood}
          onChange={(event) => setUnderstood(event.target.checked)}
        >
          {t.supprimer.confirmCheckbox}
        </RdCheckbox>

        {error && <p className={styles.error}>{error}</p>}

        <RdButton
          fullWidth
          arrow={false}
          disabled={!understood || loading}
          onClick={handleDelete}
          className={styles.deleteButton}
          style={{ background: "var(--rd-ink)", color: "var(--rd-paper)", borderColor: "var(--rd-ink)" }}
        >
          {loading ? t.supprimer.deleting : t.supprimer.confirmButton}
        </RdButton>

        <Link href="/app/parametres" className={styles.cancelLink}>
          {t.supprimer.cancel}
        </Link>
      </div>
    </main>
  );
}
