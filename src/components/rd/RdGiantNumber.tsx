import type { CSSProperties } from "react";
import styles from "./RdGiantNumber.module.css";

interface RdGiantNumberProps {
  children: string;
  variant?: "outline" | "filled";
  fillColor?: string;
  className?: string;
}

// Toujours décoratif : jamais le numéro de la question, seulement celui de
// la catégorie (01 Spirituelle … 05 Décalée) ou un mot stylisé ("OFF", "OUPS").
export function RdGiantNumber({ children, variant = "outline", fillColor, className }: RdGiantNumberProps) {
  const style = variant === "filled" ? ({ "--number-fill": fillColor } as CSSProperties) : undefined;
  const variantClass = variant === "filled" ? styles.filled : styles.outline;
  return (
    <span aria-hidden="true" className={`${styles.number} ${variantClass} ${className ?? ""}`} style={style}>
      {children}
    </span>
  );
}
