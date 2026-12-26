import type { CSSProperties, ReactNode } from "react";
import styles from "./RdStamp.module.css";

interface RdStampProps {
  children: ReactNode;
  // "outline" : tampon générique (ex. BIENTÔT), fond blanc, texte/bordure
  // fuchsia. "filled" : tampon de catégorie, fond + texte fournis par l'appelant
  // (voir data/entre-nous-questions.ts pour les couleurs de catégorie).
  variant?: "outline" | "filled";
  background?: string;
  textColor?: string;
  className?: string;
}

export function RdStamp({ children, variant = "outline", background, textColor, className }: RdStampProps) {
  const style =
    variant === "filled"
      ? ({ "--stamp-bg": background, "--stamp-text": textColor } as CSSProperties)
      : undefined;
  const variantClass = variant === "filled" ? styles.filled : styles.outline;
  return (
    <span className={`${styles.stamp} ${variantClass} ${className ?? ""}`} style={style}>
      {children}
    </span>
  );
}
