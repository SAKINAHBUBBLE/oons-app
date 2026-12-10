"use client";

import type { User } from "firebase/auth";

export async function fetchNotifiedPackIds(user: User): Promise<string[]> {
  const idToken = await user.getIdToken();
  const response = await fetch("/api/packs/notify", {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as { packIds: string[] };
  return data.packIds;
}

export async function notifyForPack(user: User, packId: string): Promise<void> {
  const idToken = await user.getIdToken();
  const response = await fetch("/api/packs/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ packId }),
  });
  if (!response.ok) throw new Error("NOTIFY_FAILED");
}
