// Partagé entre le client (pré-validation avant de créer un compte) et l'API
// serveur (seule source de vérité, qui revalide de toute façon côté serveur).
const PSEUDO_PATTERN = /^[\p{L}\p{N} '_-]{3,20}$/u;

export function isValidPseudoFormat(pseudo: string): boolean {
  return PSEUDO_PATTERN.test(pseudo) && !pseudo.includes("@");
}
