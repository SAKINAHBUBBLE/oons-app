import type { CSSProperties, ReactNode } from "react";
import styles from "./RdHighlight.module.css";

interface RdHighlightProps {
  children: ReactNode;
  // Couleur du marqueur : fuchsia par défaut, ou la couleur de la catégorie
  // quand le surligneur s'applique dans un contexte catégorisé.
  color?: string;
}

// Marqueur décoratif sous les derniers mots d'un titre (jamais sur le texte
// des questions elles-mêmes, voir planche 6 : "aucun surligneur sur les
// questions").
export function RdHighlight({ children, color }: RdHighlightProps) {
  const style = color ? ({ "--highlight-color": color } as CSSProperties) : undefined;
  return (
    <span className={styles.highlight} style={style}>
      {children}
    </span>
  );
}
