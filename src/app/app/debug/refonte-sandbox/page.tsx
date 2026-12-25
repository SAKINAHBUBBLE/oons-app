"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import { useAuthUser } from "@/lib/useAuthUser";
import { RdButton } from "@/components/rd/RdButton";
import { RdField } from "@/components/rd/RdField";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdCheckbox } from "@/components/rd/RdCheckbox";
import { RdSwitch } from "@/components/rd/RdSwitch";
import { RdSheet } from "@/components/rd/RdSheet";
import { RdGiantNumber } from "@/components/rd/RdGiantNumber";
import rowStyles from "@/components/rd/RdTapRow.module.css";

// Page réservée (ADMIN_EMAILS), temporaire : bac à sable des composants de
// base du nouveau système (phase 1), pour validation avant propagation aux
// écrans réels (phase 2). Sera supprimée une fois la refonte terminée.
const CATEGORY_SAMPLES = [
  { label: "Spirituelle", bg: "var(--rd-spirituelle)", text: "var(--rd-paper)" },
  { label: "Douce", bg: "var(--rd-douce)", text: "var(--rd-ink)" },
  { label: "Profonde", bg: "var(--rd-profonde)", text: "var(--rd-ink)" },
  { label: "Défi", bg: "var(--rd-defi)", text: "var(--rd-paper)" },
  { label: "Décalée", bg: "var(--rd-decalee)", text: "var(--rd-ink)" },
];

export default function RefonteSandboxPage() {
  const router = useRouter();
  const user = useAuthUser();
  const [status, setStatus] = useState<"checking" | "forbidden" | "allowed">("checking");
  const [checked, setChecked] = useState(false);
  const [switchOn, setSwitchOn] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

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
    <main style={{ background: "var(--rd-paper)", minHeight: "100vh", paddingBottom: 70 }}>
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 32 }}>
        <h1 style={{ fontFamily: "var(--font-rd-anton), sans-serif", fontSize: 32, color: "var(--rd-ink)" }}>
          Refonte — bac à sable (phase 1)
        </h1>

        <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 360 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
            Boutons
          </h2>
          <RdButton variant="primary">Lancer le tirage</RdButton>
          <RdButton variant="secondary">Passer cette question</RdButton>
          <RdButton variant="primary" disabled>
            Ça tourne…
          </RdButton>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 360 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
            Champs
          </h2>
          <RdField label="Pseudo" placeholder="Choisis ton pseudo" />
          <RdField label="Mot de passe" placeholder="••••••••" revealable />
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
            Tampons
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <RdStamp variant="outline">Bientôt</RdStamp>
            {CATEGORY_SAMPLES.map((category) => (
              <RdStamp key={category.label} variant="filled" background={category.bg} textColor={category.text}>
                {category.label}
              </RdStamp>
            ))}
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: 360 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)", marginBottom: 8 }}>
            Case à cocher / interrupteur
          </h2>
          <RdCheckbox checked={checked} onChange={(event) => setChecked(event.target.checked)}>
            J&apos;accepte les CGV et la politique de confidentialité.
          </RdCheckbox>
          <label className={rowStyles.tapRow}>
            <RdSwitch checked={switchOn} onChange={setSwitchOn} label="Son" />
            Son de la boussole
          </label>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 360 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
            Feuille du bas
          </h2>
          <RdButton variant="secondary" onClick={() => setSheetOpen(true)}>
            Ouvrir la feuille
          </RdButton>
          <RdSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Passer cette question ?">
            <p style={{ fontFamily: "var(--font-rd-anton), sans-serif", fontSize: 24, color: "var(--rd-ink)" }}>
              Passer cette question ?
            </p>
            <p style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontSize: 14, color: "var(--rd-text-secondary)", marginTop: 8 }}>
              La boussole repart et tire une nouvelle question, dans n&apos;importe quelle catégorie.
            </p>
            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <RdButton variant="primary" fullWidth onClick={() => setSheetOpen(false)}>
                Relancer la boussole
              </RdButton>
              <RdButton variant="secondary" fullWidth arrow={false} onClick={() => setSheetOpen(false)}>
                Rester sur cette carte
              </RdButton>
            </div>
          </RdSheet>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontWeight: 800, fontSize: 16, color: "var(--rd-ink)" }}>
            Chiffres géants
          </h2>
          <p style={{ fontFamily: "var(--font-rd-dm-sans), sans-serif", fontSize: 12, color: "var(--rd-text-secondary)" }}>
            Décoratifs uniquement — jamais le numéro de la question. Contour = accueil/univers (fond blanc, intérieur
            transparent) ; rempli = cartes-question (couleur de catégorie + contour encre).
          </p>
          <div style={{ display: "flex", gap: 24, alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ background: "var(--rd-douce)", padding: 8 }}>
              <RdGiantNumber variant="outline">01</RdGiantNumber>
            </div>
            <div style={{ background: "var(--rd-paper)", padding: 8 }}>
              <RdGiantNumber variant="filled" fillColor="var(--rd-defi)">
                04
              </RdGiantNumber>
            </div>
          </div>
        </section>
      </div>

      <RdBottomNav />
    </main>
  );
}
