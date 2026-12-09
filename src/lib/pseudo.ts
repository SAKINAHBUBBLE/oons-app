"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

function readPseudoSetClaim(user: User, forceRefresh: boolean): Promise<boolean> {
  return user.getIdTokenResult(forceRefresh).then((result) => result.claims.pseudoSet === true);
}

// undefined = statut pas encore connu, true/false = résultat confirmé. Voir
// usePurchaseStatus (même pattern) : un compte existant n'a ce claim que
// depuis l'ajout du pseudo, donc undefined/false route vers /pseudo.
export function usePseudoStatus(user: User | null | undefined): boolean | undefined {
  const [pseudoSet, setPseudoSet] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- réinitialisation nécessaire au changement d'utilisateur, avant de relire le claim
    setPseudoSet(undefined);
    if (!user) return;
    let cancelled = false;
    readPseudoSetClaim(user, true).then((value) => {
      if (!cancelled) setPseudoSet(value);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return user ? pseudoSet : undefined;
}

export class PseudoError extends Error {}

// Appelle l'API serveur (seule à pouvoir garantir l'unicité et poser le
// claim), puis rafraîchit l'utilisateur local pour que displayName et le
// claim soient à jour immédiatement (sans attendre le prochain jeton auto).
export async function setPseudo(user: User, pseudo: string): Promise<void> {
  const idToken = await user.getIdToken();
  const response = await fetch("/api/pseudo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ pseudo }),
  });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new PseudoError(data.error ?? "Une erreur est survenue. Réessaie.");
  }
  await user.reload();
  await user.getIdToken(true);
}
