import type { ReactNode } from "react";

// Transforme les "*mot*" du texte d'une question en italique (ex. *shukr*,
// *Rida*) — pas un parseur markdown complet, un seul pattern volontairement
// simple, qui correspond à l'unique usage de la banque de questions.
export function renderQuestionText(text: string): ReactNode {
  return text.split(/(\*[^*]+\*)/g).map((part, index) => {
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}
