"use client";

import { useRouter } from "next/navigation";
import { RdButton } from "@/components/rd/RdButton";
import styles from "./page.module.css";

export default function PaiementAnnulePage() {
  const router = useRouter();

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>Paiement annulé</h1>
        <p className={styles.text}>Aucun montant n&apos;a été débité.</p>
        <RdButton fullWidth onClick={() => router.push("/paiement")}>
          Réessayer
        </RdButton>
      </div>
    </main>
  );
}
