"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthUser } from "@/lib/useAuthUser";
import styles from "./page.module.css";

interface Review {
  id: string;
  pseudo: string;
  rating: number;
  whatItBrought: string;
  memory: string;
  isPublic: boolean;
  createdAt: string | null;
}

export default function AdminAvisPage() {
  const user = useAuthUser();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/admin/reviews", {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (response.status === 403) {
        setForbidden(true);
        return;
      }
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { reviews: Review[] };
      setReviews(data.reviews);
    } catch {
      setError("Impossible de charger les avis. Réessaie.");
    }
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial depuis l'API, indisponible au rendu serveur
    load();
  }, [load]);

  async function handleDecision(id: string, status: "approved" | "rejected") {
    if (!user) return;
    setBusyId(id);
    setError(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      setReviews((previous) => previous?.filter((review) => review.id !== id) ?? null);
    } catch {
      setError("Une erreur est survenue. Réessaie.");
    } finally {
      setBusyId(null);
    }
  }

  if (!user) {
    return <main className={styles.page}>Connexion requise.</main>;
  }

  if (forbidden) {
    return <main className={styles.page}>Accès réservé.</main>;
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Avis en attente</h1>
      {error && <p className={styles.error}>{error}</p>}
      {reviews === null && <p>Chargement...</p>}
      {reviews?.length === 0 && <p>Aucun avis en attente.</p>}
      <div className={styles.list}>
        {reviews?.map((review) => (
          <div key={review.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.pseudo}>{review.pseudo}</span>
              <span className={styles.rating}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
            </div>
            <p className={styles.field}>
              <strong>Apporté :</strong> {review.whatItBrought}
            </p>
            {review.memory && (
              <p className={styles.field}>
                <strong>Souvenir :</strong> {review.memory}
              </p>
            )}
            <p className={styles.meta}>
              {review.isPublic ? "Accord pour publication" : "Avis privé (pas d'accord de publication)"}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.approve}
                disabled={busyId === review.id}
                onClick={() => handleDecision(review.id, "approved")}
              >
                Approuver
              </button>
              <button
                type="button"
                className={styles.reject}
                disabled={busyId === review.id}
                onClick={() => handleDecision(review.id, "rejected")}
              >
                Rejeter
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
