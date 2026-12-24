import type { InputHTMLAttributes, ReactNode } from "react";
import styles from "./RdCheckbox.module.css";
import rowStyles from "./RdTapRow.module.css";

interface RdCheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  children: ReactNode;
}

// La case visible fait 22px (spec), mais la zone cliquable (le <label> qui
// l'entoure) fait au moins 44px de haut : c'est lui qui porte la cible
// tactile, pas la case elle-même.
export function RdCheckbox({ children, className, ...rest }: RdCheckboxProps) {
  return (
    <label className={`${rowStyles.tapRow} ${className ?? ""}`}>
      <input type="checkbox" className={styles.box} {...rest} />
      <span>{children}</span>
    </label>
  );
}
