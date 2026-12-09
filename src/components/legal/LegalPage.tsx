import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./LegalPage.module.css";

interface LegalPageProps {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}

// Mise en page partagée par les 3 pages légales (mentions, CGV, confidentialité) :
// chaque page n'a qu'à écrire son contenu en <h2>/<p>/<ul>, stylés ici par
// sélecteur d'élément (pas besoin d'exporter des classes CSS Modules).
export function LegalPage({ title, lastUpdated, children }: LegalPageProps) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <Link href="/" className={styles.logoLink} aria-label="Retour à l'accueil Oons">
          {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
          <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
        </Link>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.updated}>Dernière mise à jour : {lastUpdated}</p>
        <div className={styles.body}>{children}</div>
      </div>
    </main>
  );
}
