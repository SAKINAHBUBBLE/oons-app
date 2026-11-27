"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

function readHasPurchasedClaim(user: User, forceRefresh: boolean): Promise<boolean> {
  return user.getIdTokenResult(forceRefresh).then((result) => result.claims.hasPurchased === true);
}

// undefined = statut pas encore connu (claim pas encore lue), true/false = résultat confirmé.
// Force toujours un jeton à jour : sans ça, un paiement tout juste confirmé par le
// webhook Stripe resterait invisible jusqu'au prochain rafraîchissement automatique
// du jeton (jusqu'à 1h), ce qui bloquerait l'accès à tort.
export function usePurchaseStatus(user: User | null | undefined): boolean | undefined {
  const [hasPurchased, setHasPurchased] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- réinitialisation nécessaire au changement d'utilisateur, avant de relire le claim
    setHasPurchased(undefined);
    if (!user) return;
    let cancelled = false;
    readHasPurchasedClaim(user, true).then((value) => {
      if (!cancelled) setHasPurchased(value);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return user ? hasPurchased : undefined;
}

// Pour la page de confirmation de paiement : force un nouveau jeton et renvoie
// directement le résultat, pour sonder jusqu'à ce que le webhook Stripe ait eu
// le temps de poser le claim côté serveur (voir /paiement/succes).
export function refreshPurchaseStatus(user: User): Promise<boolean> {
  return readHasPurchasedClaim(user, true);
}
