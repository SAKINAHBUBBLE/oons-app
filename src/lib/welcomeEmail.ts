"use client";

import type { User } from "firebase/auth";

// Appelé une fois, juste après la création d'un nouveau compte (email ou
// Google) — jamais bloquant : une erreur réseau ne doit jamais empêcher
// l'inscription de réussir, d'où le try/catch côté appelant.
export async function sendWelcomeEmail(user: User): Promise<void> {
  const idToken = await user.getIdToken();
  await fetch("/api/welcome-email", {
    method: "POST",
    headers: { Authorization: `Bearer ${idToken}` },
  });
}
