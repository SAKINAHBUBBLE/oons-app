import Image from "next/image";
import { RdButton } from "@/components/rd/RdButton";
import { RdHighlight } from "@/components/rd/RdHighlight";
import styles from "./PoemContent.module.css";

interface PoemContentProps {
  ctaLabel: string;
  onCta: () => void;
}

// Texte verrouillé (planche 1, "première connexion") : à reproduire mot pour
// mot, sans reformulation ni coupe.
export function PoemContent({ ctaLabel, onCta }: PoemContentProps) {
  return (
    <div className={styles.content}>
      <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} />

      <p className={styles.hand}>bienvenue !</p>
      <h1 className={styles.title}>
        Déposez les masques <RdHighlight>et les filtres</RdHighlight>
      </h1>

      <p className={styles.body}>
        Préparez-vous à voyager du rire aux larmes. Ici, chaque émotion est une promesse, un instant de grâce qui
        rapproche et qui lie. Installez-vous sans réserve : vous êtes en noble compagnie.
      </p>
      <p className={styles.body}>
        <strong>Votre confort est la règle.</strong> Vous disposez chacun de plusieurs Jokers : utilisez-les sans
        justification, en toute liberté.
      </p>

      <RdButton fullWidth onClick={onCta}>
        {ctaLabel}
      </RdButton>
    </div>
  );
}
