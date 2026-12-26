"use client";

import { useEffect, useRef, useState } from "react";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { generateShareImage } from "@/lib/shareCard";
import { RdSheet } from "@/components/rd/RdSheet";
import { RdButton } from "@/components/rd/RdButton";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./ShareButton.module.css";

const SHARE_TEXT = "Une question pour toi sur Oons 🤍 oons.fr";

interface ShareButtonProps {
  categoryId: EntreNousCategoryId;
  questionText: string;
  // Style de la ligne d'actions partagée (Favori/Écouter/Partager), fournie
  // par l'écran appelant pour que les trois boutons restent visuellement
  // identiques sans dupliquer la règle CSS à plusieurs endroits.
  triggerClassName?: string;
}

export function ShareButton({ categoryId, questionText, triggerClassName }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const { t } = useTranslations();

  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function";

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- génération de l'aperçu à l'ouverture, indisponible au rendu serveur
    setGenerating(true);
    setError(null);
    generateShareImage({ categoryId, questionText, format: "story" })
      .then((blob) => {
        if (cancelled) return;
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        setPreviewBlob(blob);
      })
      .catch(() => {
        if (!cancelled) setError(t.share.error);
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- categoryId/questionText fixes à l'ouverture d'un panneau donné
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function close() {
    setOpen(false);
    setNotice(null);
    setError(null);
  }

  async function shareFile() {
    if (!previewBlob) return false;
    const file = new File([previewBlob], "oons-question.png", { type: "image/png" });
    if (!navigator.canShare?.({ files: [file] })) return false;
    try {
      await navigator.share({ files: [file], text: SHARE_TEXT, title: "Oons" });
      return true;
    } catch {
      // Annulation du partage par la personne : pas une vraie erreur à afficher.
      return true;
    }
  }

  function saveImage() {
    if (!previewBlob) return;
    const url = URL.createObjectURL(previewBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "oons-question.png";
    link.click();
    URL.revokeObjectURL(url);
  }

  // Aucune des trois plateformes n'accepte un fichier joint via une simple
  // URL web : sur un appareil qui sait partager un fichier (la plupart des
  // mobiles), les trois boutons ouvrent la feuille de partage native du
  // système, où WhatsApp/Instagram/Facebook apparaissent si installées —
  // un tour de main en plus, mais l'image jointe arrive correctement.
  // Sur desktop (sans partage de fichier), on retombe sur ce que chaque
  // réseau accepte réellement par lien web.
  async function handleNetwork(network: "whatsapp" | "instagram" | "facebook") {
    if (canShareFiles) {
      const shared = await shareFile();
      if (shared) return;
    }
    if (network === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`, "_blank", "noopener,noreferrer");
    } else if (network === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://oons.fr")}`,
        "_blank",
        "noopener,noreferrer",
      );
    } else {
      // Instagram n'offre aucun partage par lien web : on enregistre l'image
      // pour qu'elle puisse être postée manuellement depuis l'application.
      saveImage();
      setNotice(t.share.instagramNotice);
    }
  }

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
          <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{t.share.trigger}</span>
      </button>

      <RdSheet open={open} onClose={close} title={t.share.sheetTitle}>
        <div className={styles.sheetBody}>
          <p className={styles.sheetTitle}>{t.share.sheetTitle}</p>
          <div className={styles.row}>
            <div className={styles.previewFrame}>
              {generating && <span className={styles.previewLoading}>{t.share.generating}</span>}
              {previewUrl && !generating && (
                // eslint-disable-next-line @next/next/no-img-element -- aperçu d'une image générée dynamiquement (blob), pas un asset statique
                <img src={previewUrl} alt={t.share.sheetTitle} className={styles.previewImage} />
              )}
            </div>
            <p className={styles.sheetText}>{t.share.caption}</p>
          </div>

          {error && <p className={styles.error}>{error}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}

          <div className={styles.grid}>
            <RdButton variant="secondary" arrow={false} disabled={!previewBlob} onClick={() => handleNetwork("whatsapp")}>
              WhatsApp
            </RdButton>
            <RdButton variant="secondary" arrow={false} disabled={!previewBlob} onClick={() => handleNetwork("instagram")}>
              Instagram
            </RdButton>
            <RdButton variant="secondary" arrow={false} disabled={!previewBlob} onClick={() => handleNetwork("facebook")}>
              Facebook
            </RdButton>
            <RdButton variant="secondary" arrow={false} disabled={!previewBlob} onClick={saveImage}>
              {t.share.save}
            </RdButton>
          </div>
        </div>
      </RdSheet>
    </>
  );
}
