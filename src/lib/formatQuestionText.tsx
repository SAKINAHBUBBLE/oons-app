import type { ReactNode } from "react";

// Transforme les "*mot*" du texte d'une question en italique (ex. *shukr*,
// *Rida*), et les retours à la ligne en vrais sauts de ligne visibles (une
// seule carte "en plusieurs étapes", voir le dossier d'ajouts de questions —
// un <p> HTML ignore sinon les \n du texte source).
export function renderQuestionText(text: string): ReactNode {
  return text.split("\n").flatMap((line, lineIndex, lines) => {
    const parts = line.split(/(\*[^*]+\*)/g).map((part, index) => {
      if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
        return <em key={`${lineIndex}-${index}`}>{part.slice(1, -1)}</em>;
      }
      return part;
    });
    return lineIndex < lines.length - 1 ? [...parts, <br key={`br-${lineIndex}`} />] : parts;
  });
}
