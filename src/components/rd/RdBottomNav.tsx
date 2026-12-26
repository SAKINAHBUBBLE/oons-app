"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./RdBottomNav.module.css";

const TABS = [
  { href: "/app", labelKey: "home" as const },
  { href: "/app/favoris", labelKey: "favorites" as const },
  { href: "/app/profil", labelKey: "profile" as const },
];

// Même logique de détection d'onglet actif que l'ancien BottomNav (voir
// components/layout/BottomNav.tsx) — seule l'apparence change : plus
// d'icônes, juste le libellé, actif = fond encre/texte blanc.
export function RdBottomNav() {
  const pathname = usePathname();
  const { t } = useTranslations();

  return (
    <nav className={styles.nav}>
      {TABS.map((tab) => {
        const active =
          tab.href === "/app" ? pathname === "/app" || pathname.startsWith("/app/question/") : pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`${styles.tab} ${active ? styles.tabActive : ""}`}
          >
            {t.nav[tab.labelKey]}
          </Link>
        );
      })}
    </nav>
  );
}
