"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import { useAuthUser } from "@/lib/useAuthUser";
import styles from "./page.module.css";

interface Tester {
  uid: string;
  email: string;
  grantedAt: number | null;
}

// Page réservée (ADMIN_EMAILS, voir lib/adminGuard.ts) : seul endroit où
// l'accès gratuit à vie (hors Stripe) peut être accordé ou retiré — jamais
// d'adresse e-mail de testeuse saisie ailleurs que directement ici, par la
// personne qui a ses propres identifiants admin.
export default function AccesTesteusesPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [status, setStatus] = useState<"checking" | "forbidden" | "allowed">("checking");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [testers, setTesters] = useState<Tester[] | null>(null);
  const [stripeMode, setStripeMode] = useState<"test" | "live" | "missing" | "unknown" | null>(null);

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  async function authHeader() {
    const idToken = await user!.getIdToken();
    return { Authorization: `Bearer ${idToken}` };
  }

  async function refreshList() {
    const response = await fetch("/api/admin/grant-access", { headers: await authHeader() });
    if (response.ok) {
      const data = await response.json();
      setTesters(data.testers);
    }
  }

  useEffect(() => {
    if (!user) return;
    (async () => {
      const response = await fetch("/api/admin/whoami", { headers: await authHeader() });
      setStatus(response.ok ? "allowed" : "forbidden");
      if (response.ok) {
        await refreshList();
        const modeResponse = await fetch("/api/admin/stripe-mode", { headers: await authHeader() });
        if (modeResponse.ok) {
          const data = await modeResponse.json();
          setStripeMode(data.mode);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleGrant(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/grant-access", {
        method: "POST",
        headers: { ...(await authHeader()), "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), grant: true }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? "Erreur.");
      } else {
        setMessage(`Accès offert à ${data.email}.`);
        setEmail("");
        await refreshList();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(testerEmail: string) {
    if (!confirm(`Retirer l'accès offert de ${testerEmail} ?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/grant-access", {
        method: "POST",
        headers: { ...(await authHeader()), "Content-Type": "application/json" },
        body: JSON.stringify({ email: testerEmail, grant: false }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? "Erreur.");
      } else {
        setMessage(`Accès retiré pour ${data.email}.`);
        await refreshList();
      }
    } finally {
      setBusy(false);
    }
  }

  if (!user || status === "checking") return null;

  if (status === "forbidden") {
    return (
      <main className={styles.page}>
        <p>Accès réservé.</p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      {stripeMode && (
        <p className={stripeMode === "test" ? styles.stripeModeOk : styles.stripeModeWarning}>
          {stripeMode === "test" && "Mode Stripe actuel : TEST — aucun paiement réel possible, tu peux tester sans risque."}
          {stripeMode === "live" && "⚠️ Mode Stripe actuel : RÉEL — tout paiement sera un vrai paiement, avec une vraie carte."}
          {stripeMode === "missing" && "⚠️ Aucune clé Stripe configurée — les paiements ne fonctionnent pas du tout."}
          {stripeMode === "unknown" && "⚠️ Impossible de déterminer le mode Stripe (clé dans un format inattendu)."}
        </p>
      )}

      <h1 className={styles.title}>Accès offert — testeuses</h1>
      <p className={styles.intro}>
        La personne doit d&apos;abord avoir créé son compte Oons (inscription normale, par e-mail). Saisis ensuite
        son adresse ici : elle aura un accès complet à vie, sans passer par l&apos;abonnement ni par un paiement, et
        ne recevra jamais d&apos;e-mail de paiement, de relance d&apos;achat ou de fin d&apos;essai.
      </p>

      <form className={styles.form} onSubmit={handleGrant}>
        <input
          type="email"
          className={styles.input}
          placeholder="adresse@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={busy}
          required
        />
        <button type="submit" className={styles.button} disabled={busy}>
          Offrir l&apos;accès à vie
        </button>
      </form>

      {message && <p className={styles.message}>{message}</p>}

      <h2 className={styles.subtitle}>Comptes à accès offert ({testers?.length ?? 0})</h2>
      {testers === null ? (
        <p>Chargement…</p>
      ) : testers.length === 0 ? (
        <p className={styles.empty}>Aucun compte pour le moment.</p>
      ) : (
        <ul className={styles.list}>
          {testers.map((tester) => (
            <li key={tester.uid} className={styles.listItem}>
              <span>{tester.email}</span>
              <span className={styles.date}>
                {tester.grantedAt ? new Date(tester.grantedAt).toLocaleDateString("fr-FR") : ""}
              </span>
              <button type="button" className={styles.revokeButton} onClick={() => handleRevoke(tester.email)} disabled={busy}>
                Retirer l&apos;accès
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
