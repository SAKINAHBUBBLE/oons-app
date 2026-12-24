"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import styles from "./RdButton.module.css";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" className={styles.arrow}>
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface RdButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  fullWidth?: boolean;
  // Flèche → à droite : affichée par défaut (seul l'appelant qui n'en veut
  // vraiment pas, ex. état de chargement avec un libellé différent, la coupe).
  arrow?: boolean;
}

// Bouton du nouveau système ("affiche") : ombre dure décalée de 5px, qui
// disparaît et se confond avec le déplacement du bouton au clic — pas de
// transition de couleur, juste un déplacement net, comme un vrai tampon
// qu'on enfonce.
export const RdButton = forwardRef<HTMLButtonElement, RdButtonProps>(function RdButton(
  { variant = "primary", fullWidth, arrow = true, className, children, ...rest },
  ref,
) {
  const variantClass = variant === "primary" ? styles.primary : styles.secondary;
  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.button} ${variantClass} ${fullWidth ? styles.fullWidth : ""} ${className ?? ""}`}
      // Sans écouteur tactile, Safari iOS n'applique jamais :active (donc
      // jamais l'effet d'enfoncement) sur un simple tap.
      onTouchStart={() => {}}
      {...rest}
    >
      {children}
      {arrow && <ArrowIcon />}
    </button>
  );
});
