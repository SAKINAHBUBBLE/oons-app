"use client";

import { useEffect, useState } from "react";
import styles from "./Testimonials.module.css";

interface Review {
  pseudo: string;
  rating: number;
  whatItBrought: string;
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className={styles.stars} aria-label={`Note : ${rating} sur 5`}>
      {"★".repeat(rating)}
      <span className={styles.starsEmpty}>{"★".repeat(5 - rating)}</span>
    </span>
  );
}

// N'affiche rien tant qu'aucun avis approuvé et public n'existe — jamais de
// témoignage inventé ni de "pas encore d'avis" sur la page de vente.
export function Testimonials() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetch("/api/reviews/public")
      .then((response) => response.json())
      .then((data: { reviews: Review[] }) => setReviews(data.reviews))
      .catch(() => {
        // Silencieux : la section reste simplement masquée.
      });
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className={styles.section}>
      <p className={styles.eyebrow}>Elles en parlent</p>
      <h2 className={styles.title}>Ce que ça a changé pour elles</h2>

      <div className={styles.row}>
        {reviews.map((review, index) => (
          <div key={index} className={styles.card}>
            <Stars rating={review.rating} />
            <p className={styles.text}>{review.whatItBrought}</p>
            <p className={styles.signature}>{review.pseudo}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
