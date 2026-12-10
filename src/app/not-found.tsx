import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      {/* eslint-disable-next-line @next/next/no-img-element -- asset vectoriel maître unique */}
      <img className={styles.logo} src="/brand/oons-logo-primary.svg" alt="Oons" />
      <h1 className={styles.title}>Cette page n&apos;existe pas.</h1>
      <p className={styles.text}>Elle a peut-être changé d&apos;adresse, ou n&apos;a jamais existé.</p>
      <Link href="/" className={styles.cta}>
        Retour à l&apos;accueil →
      </Link>
    </main>
  );
}
