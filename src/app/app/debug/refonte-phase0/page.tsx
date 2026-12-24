"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import { useAuthUser } from "@/lib/useAuthUser";

// Page réservée (ADMIN_EMAILS), temporaire : sert uniquement à valider les
// fondations de la refonte design (phase 0 — polices + couleurs) avant de
// construire les composants (phase 1). Sera supprimée une fois la refonte
// terminée.
const CATEGORIES = [
  { label: "Spirituelle", bg: "var(--rd-spirituelle)", text: "var(--rd-paper)", ratio: "6,63:1" },
  { label: "Douce", bg: "var(--rd-douce)", text: "var(--rd-ink)", ratio: "10,84:1" },
  { label: "Profonde", bg: "var(--rd-profonde)", text: "var(--rd-ink)", ratio: "6,07:1" },
  { label: "Défi", bg: "var(--rd-defi)", text: "var(--rd-paper)", ratio: "4,65:1" },
  { label: "Décalée", bg: "var(--rd-decalee)", text: "var(--rd-ink)", ratio: "8,85:1" },
];

const HAND_PHRASES = ["à toi !", "chiche ?", "bravo !", "bienvenue !"];

const HAND_CANDIDATES = [
  { name: "Caveat Brush", variable: "var(--font-rd-hand-caveat-brush)" },
  { name: "Reenie Beanie", variable: "var(--font-rd-hand-reenie-beanie)" },
  { name: "Nanum Pen Script", variable: "var(--font-rd-hand-nanum-pen-script)" },
];

export default function RefontePhase0Page() {
  const router = useRouter();
  const user = useAuthUser();
  const [status, setStatus] = useState<"checking" | "forbidden" | "allowed">("checking");

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/admin/whoami", {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      setStatus(response.ok ? "allowed" : "forbidden");
    })();
  }, [user]);

  if (!user || status === "checking") return null;

  if (status === "forbidden") {
    return (
      <main style={{ padding: 24, fontFamily: "sans-serif" }}>
        <p>Accès réservé.</p>
      </main>
    );
  }

  return (
    <main style={{ background: "var(--rd-paper)", minHeight: "100vh", padding: 24 }}>
      <h1 style={{ fontFamily: "var(--font-rd-anton), sans-serif", fontSize: 32, color: "var(--rd-ink)" }}>
        Refonte — Phase 0
      </h1>

      <section style={{ marginTop: 32 }}>
        <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
          Couleurs de catégorie (texte sur fond, ratio WCAG)
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
          {CATEGORIES.map((category) => (
            <div
              key={category.label}
              style={{
                background: category.bg,
                color: category.text,
                padding: "20px 24px",
                borderRadius: 6,
                border: "1.5px solid var(--rd-ink)",
                fontFamily: "var(--font-rd-dm-sans), sans-serif",
                minWidth: 160,
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 16, textTransform: "uppercase" }}>{category.label}</div>
              <div style={{ fontSize: 12, marginTop: 6, opacity: 0.85 }}>contraste {category.ratio}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 40 }}>
        <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
          Candidats pour l&apos;annotation manuscrite
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: 12 }}>
          {HAND_CANDIDATES.map((candidate) => (
            <div
              key={candidate.name}
              style={{
                border: "1.5px solid var(--rd-ink)",
                borderRadius: 6,
                padding: 20,
                minWidth: 220,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-rd-dm-sans), sans-serif",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--rd-text-secondary)",
                  marginBottom: 10,
                }}
              >
                {candidate.name}
              </div>
              {HAND_PHRASES.map((phrase) => (
                <div
                  key={phrase}
                  style={{
                    fontFamily: candidate.variable,
                    fontSize: 28,
                    color: "var(--rd-fuchsia)",
                    lineHeight: 1.6,
                  }}
                >
                  {phrase}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 40 }}>
        <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
          Titres / chiffres (Anton) et corps (DM Sans)
        </h2>
        <p style={{ fontFamily: "var(--font-rd-anton), sans-serif", fontSize: 48, color: "var(--rd-ink)", marginTop: 12 }}>
          ON SE LAISSE SURPRENDRE ?
        </p>
        <p style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 34, lineHeight: 1.1, letterSpacing: "-0.8px", color: "var(--rd-ink)", maxWidth: 360 }}>
          Fais un compliment sincère à la personne à ta droite.
        </p>
      </section>
    </main>
  );
}
