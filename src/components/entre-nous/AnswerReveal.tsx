"use client";

import { useState } from "react";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./AnswerReveal.module.css";

interface AnswerRevealProps {
  answer: string;
}

// Énigmes (catégorie Défi, voir data/entre-nous-questions.ts) : réponse
// masquée tant que le bouton n'a pas été actionné. Remonté avec une `key` par
// question (voir QuestionScreen), comme QuestionTimer : chaque nouvelle
// énigme démarre donc déjà masquée, sans logique de réinitialisation à part.
export function AnswerReveal({ answer }: AnswerRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const { t } = useTranslations();

  if (revealed) {
    return (
      <div className={styles.wrapper}>
        <p className={styles.answer}>{answer}</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <button type="button" className={styles.button} onClick={() => setRevealed(true)}>
        {t.question.revealAnswer}
      </button>
    </div>
  );
}
