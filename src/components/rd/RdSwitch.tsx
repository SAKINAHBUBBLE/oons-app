"use client";

import styles from "./RdSwitch.module.css";

interface RdSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

// Composant nu (pas de libellé affiché) : à poser dans une RdTapRow aux
// côtés de son texte, pour que la zone cliquable couvre toute la ligne
// plutôt que seulement les 42x24px visibles de l'interrupteur.
export function RdSwitch({ checked, onChange, label }: RdSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`${styles.switch} ${checked ? styles.switchOn : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.knob} />
    </button>
  );
}
