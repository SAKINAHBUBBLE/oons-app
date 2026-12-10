"use client";

import { useEffect, useRef, useState } from "react";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { generateShareImage, getBackgroundsForCategory, type ShareFormat } from "@/lib/shareCard";
import styles from "./ShareButton.module.css";

const SHARE_TEXT = "Une question pour toi sur Oons 🤍 oons.fr";

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <circle cx="18" cy="5" r="2.6" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="6" cy="12" r="2.6" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="18" cy="19" r="2.6" stroke="currentColor" strokeWidth="2.2" />
      <path d="M8.3 10.7l7.3-4.2M8.3 13.3l7.3 4.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

interface ShareButtonProps {
  categoryId: EntreNousCategoryId;
  questionText: string;
}

export function ShareButton({ categoryId, questionText }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ShareFormat>("story");
  const backgrounds = getBackgroundsForCategory(categoryId);
  const [backgroundPath, setBackgroundPath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOrCopied, setSavedOrCopied] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tirage aléatoire à l'ouverture, indisponible au rendu serveur
    setBackgroundPath((current) => current ?? backgrounds[Math.floor(Math.random() * backgrounds.length)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un seul tirage par ouverture de panneau
  }, [open]);

  useEffect(() => {
    if (!open || !backgroundPath) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- génération de l'aperçu à l'ouverture ou au changement de format/fond, indisponible au rendu serveur
    setGenerating(true);
    setError(null);
    generateShareImage({ categoryId, questionText, format, backgroundPath })
      .then((blob) => {
        if (cancelled) return;
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        setPreviewBlob(blob);
      })
      .catch(() => {
        if (!cancelled) setError("Impossible de générer l'aperçu. Réessaie.");
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- categoryId/questionText fixes pour un bouton donné, seuls format/backgroundPath changent vraiment entre deux générations
  }, [open, format, backgroundPath]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function close() {
    setOpen(false);
    setSavedOrCopied(null);
    setError(null);
    setBackgroundPath(null);
  }

  async function handleNativeShare() {
    if (!previewBlob) return;
    setBusy(true);
    setError(null);
    try {
      const file = new File([previewBlob], "oons-question.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: SHARE_TEXT, title: "Oons" });
      } else {
        await navigator.share({ text: SHARE_TEXT });
      }
    } catch {
      // Annulation du partage par la personne, ou API indisponible : pas une vraie erreur à afficher.
    } finally {
      setBusy(false);
    }
  }

  function handleSaveImage() {
    if (!previewBlob) return;
    const url = URL.createObjectURL(previewBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "oons-question.png";
    link.click();
    URL.revokeObjectURL(url);
    setSavedOrCopied("Image enregistrée.");
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(SHARE_TEXT);
      setSavedOrCopied("Lien copié.");
    } catch {
      setError("Impossible de copier le lien.");
    }
  }

  return (
    <>
      <button type="button" className={styles.shareButton} onClick={() => setOpen(true)}>
        <ShareIcon />
        <span>Partager</span>
      </button>

      {open && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.panel}>
            <button type="button" className={styles.close} onClick={close} aria-label="Fermer">
              ×
            </button>
            <h2 className={styles.title}>Partager cette question</h2>

            <div className={styles.formatRow}>
              <button
                type="button"
                className={`${styles.formatButton} ${format === "story" ? styles.formatActive : ""}`}
                onClick={() => setFormat("story")}
              >
                Story
              </button>
              <button
                type="button"
                className={`${styles.formatButton} ${format === "square" ? styles.formatActive : ""}`}
                onClick={() => setFormat("square")}
              >
                Carré
              </button>
            </div>

            <div className={styles.backgroundRow}>
              {backgrounds.map((path) => (
                // eslint-disable-next-line @next/next/no-img-element -- miniature d'un fond statique (public/), choix volontairement léger sans next/image
                <img
                  key={path}
                  src={path}
                  alt=""
                  aria-hidden="true"
                  onClick={() => setBackgroundPath(path)}
                  className={`${styles.backgroundThumb} ${backgroundPath === path ? styles.backgroundThumbActive : ""}`}
                />
              ))}
            </div>

            <div className={`${styles.previewFrame} ${format === "square" ? styles.previewSquare : styles.previewStory}`}>
              {generating && <span className={styles.previewLoading}>Génération...</span>}
              {previewUrl && !generating && (
                // eslint-disable-next-line @next/next/no-img-element -- aperçu d'une image générée dynamiquement (blob), pas un asset statique
                <img src={previewUrl} alt="Aperçu de l'image à partager" className={styles.previewImage} />
              )}
            </div>

            {error && <p className={styles.error}>{error}</p>}
            {savedOrCopied && <p className={styles.success}>{savedOrCopied}</p>}

            <div className={styles.actions}>
              {canNativeShare && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={handleNativeShare}
                  disabled={busy || !previewBlob}
                >
                  {busy ? "Un instant..." : "Partager"}
                </button>
              )}
              <div className={styles.fallbackRow}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleSaveImage}
                  disabled={!previewBlob}
                >
                  Enregistrer l&apos;image
                </button>
                <button type="button" className={styles.secondaryButton} onClick={handleCopyLink}>
                  Copier le lien
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
