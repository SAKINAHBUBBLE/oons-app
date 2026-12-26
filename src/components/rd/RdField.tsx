"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import styles from "./RdField.module.css";

interface RdFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  // Champ mot de passe : ajoute le bouton "VOIR" qui bascule le type
  // text/password, plutôt qu'un simple champ texte.
  revealable?: boolean;
}

export function RdField({ label, revealable, id, type = "text", className, ...rest }: RdFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const [revealed, setRevealed] = useState(false);
  const effectiveType = revealable ? (revealed ? "text" : "password") : type;

  return (
    <div className={`${styles.wrapper} ${className ?? ""}`}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <div className={styles.inputRow}>
        <input
          id={fieldId}
          type={effectiveType}
          className={`${styles.input} ${revealable ? styles.inputWithToggle : ""}`}
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setRevealed((previous) => !previous)}
            aria-pressed={revealed}
          >
            {revealed ? "MASQUER" : "VOIR"}
          </button>
        )}
      </div>
    </div>
  );
}
