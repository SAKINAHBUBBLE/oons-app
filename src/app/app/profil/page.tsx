"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "firebase/auth";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdButton } from "@/components/rd/RdButton";
import { PACKS_V2 } from "@/data/packs-v2";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthUser } from "@/lib/useAuthUser";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

const ENTRE_NOUS = PACKS_V2.find((pack) => pack.id === "entre-nous")!;

interface AccountRow {
  label: string;
  href: string;
}

function RowButton({ row }: { row: AccountRow }) {
  return (
    <Link href={row.href} className={styles.row}>
      <span className={styles.rowLabel}>{row.label}</span>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

export default function ProfilPage() {
  const router = useRouter();
  const user = useAuthUser();
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  const firstName = user.displayName?.trim() || user.email?.split("@")[0] || "";
  const initial = (firstName || "?").charAt(0).toUpperCase();

  const rows: AccountRow[] = [
    { label: t.profil.myPurchases, href: "/app/achats" },
    { label: t.profil.settings, href: "/app/parametres" },
    { label: t.profil.help, href: "/app/parametres/aide" },
    { label: t.profil.legal, href: "/mentions-legales" },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.profil.tag}</span>
        </div>

        <div className={styles.identityRow}>
          <div className={styles.avatar}>{initial}</div>
          <div className={styles.identityText}>
            <span className={styles.name}>{firstName}</span>
            <span className={styles.memberOf}>
              {t.profil.memberOf} {ENTRE_NOUS.name}
            </span>
          </div>
          <Link href="/pseudo?next=/app/profil" className={styles.editLink}>
            {t.profil.edit}
          </Link>
        </div>

        <RdStamp variant="outline" className={styles.accessStamp}>
          {ENTRE_NOUS.name} · {t.profil.accessBadge}
        </RdStamp>

        <div className={styles.list}>
          {rows.map((row) => (
            <RowButton key={row.label} row={row} />
          ))}
        </div>

        <RdButton
          variant="secondary"
          fullWidth
          arrow={false}
          className={styles.signOutButton}
          onClick={() => signOut(getFirebaseAuth())}
        >
          {t.profil.signOut}
        </RdButton>
      </div>

      <RdBottomNav />
    </main>
  );
}
