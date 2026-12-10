"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import { useAuthUser } from "@/lib/useAuthUser";
import { ENTRE_NOUS_CATEGORIES, ENTRE_NOUS_QUESTIONS, type EntreNousCategoryId } from "@/data/entre-nous-questions";
import { normalizeQuestion } from "@/lib/roulette";
import { QuestionScreen } from "@/components/entre-nous/QuestionScreen";

// Page réservée (ADMIN_EMAILS) : affiche une carte précise du pack Entre Nous,
// sans tirage aléatoire, pour vérifier visuellement qu'une carte donnée (ex.
// présence du chrono) s'affiche correctement avec le vrai composant de jeu.
export default function DebugCartePage() {
  const router = useRouter();
  const user = useAuthUser();
  const [status, setStatus] = useState<"checking" | "forbidden" | "allowed">("checking");
  const [categoryId, setCategoryId] = useState<EntreNousCategoryId>(ENTRE_NOUS_CATEGORIES[0].id);
  const [index, setIndex] = useState(0);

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

  const entries = ENTRE_NOUS_QUESTIONS[categoryId];
  const forcedQuestion = useMemo(() => normalizeQuestion(entries[index]), [entries, index]);

  if (!user || status === "checking") return null;

  if (status === "forbidden") {
    return (
      <main style={{ padding: 24, fontFamily: "sans-serif" }}>
        <p>Accès réservé.</p>
      </main>
    );
  }

  return (
    <div>
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          padding: "10px 14px",
          background: "#16264a",
          color: "#fff",
          fontFamily: "sans-serif",
          fontSize: 13,
        }}
      >
        <select
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value as EntreNousCategoryId);
            setIndex(0);
          }}
        >
          {ENTRE_NOUS_CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>
        <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
          {entries.map((entry, entryIndex) => {
            const normalized = normalizeQuestion(entry);
            const timerTag = normalized.hasTimerSupport ? ` [chrono ${normalized.defaultTimerSeconds}s]` : "";
            return (
              <option key={entryIndex} value={entryIndex}>
                #{entryIndex + 1}
                {timerTag} — {normalized.text.slice(0, 70)}
              </option>
            );
          })}
        </select>
        <span>
          {entries.length} cartes dans &quot;{categoryId}&quot;
        </span>
      </div>

      <QuestionScreen categoryId={categoryId} forcedQuestion={forcedQuestion} />
    </div>
  );
}
