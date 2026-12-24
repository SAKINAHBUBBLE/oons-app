"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { connexionUrlWithReturn } from "@/lib/authRedirect";
import Image from "next/image";
import { RdBottomNav } from "@/components/rd/RdBottomNav";
import { RdButton } from "@/components/rd/RdButton";
import { RdStamp } from "@/components/rd/RdStamp";
import { RdHighlight } from "@/components/rd/RdHighlight";
import { HeartIcon } from "@/components/icons/HeartIcon";
import { CATEGORY_DESIGN } from "@/data/categoryDesign";
import { useFavorites } from "@/lib/favorites";
import { useAuthUser } from "@/lib/useAuthUser";
import { renderQuestionText } from "@/lib/formatQuestionText";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import styles from "./page.module.css";

export default function FavorisPage() {
  const router = useRouter();
  const user = useAuthUser();
  const { favorites, removeFavorite } = useFavorites();
  const { t } = useTranslations();

  useEffect(() => {
    if (user === null) {
      router.replace(connexionUrlWithReturn());
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Image className={styles.logo} src="/brand/oons_logo_prune.png" alt="Oons" width={162} height={90} priority />
          <span className={styles.tag}>{t.favoris.tag}</span>
        </div>

        <h1 className={styles.title}>
          {t.favoris.titleStart} <RdHighlight>{t.favoris.titleHighlight}</RdHighlight>
        </h1>

        {favorites.length === 0 ? (
          <div className={styles.empty}>
            <svg viewBox="0 0 24 24" width="56" height="56" fill="none" aria-hidden="true" className={styles.emptyHeart}>
              <path
                d="M12 20.2s-7.2-4.4-9.8-8.7C.6 8 1.7 4.2 5 3c2.2-.9 4.4-.2 5.8 1.5C12.2 2.8 14.4 2.1 16.6 3c3.3 1.2 4.4 5 2.8 8.3C16.8 15.8 12 20.2 12 20.2z"
                stroke="var(--rd-ink)"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <p className={styles.emptyTitle}>{t.favoris.emptyTitle}</p>
            <p className={styles.emptyText}>{t.favoris.emptyText}</p>
            <RdButton onClick={() => router.push("/app")}>{t.favoris.play}</RdButton>
          </div>
        ) : (
          <>
            <p className={styles.count}>
              {favorites.length} {t.favoris.count}
            </p>

            <div className={styles.list}>
              {favorites.map((favorite) => {
                const design = CATEGORY_DESIGN[favorite.categoryId];
                return (
                  <div key={favorite.id} className={styles.row}>
                    <span className={styles.rowNumber}>{design.number}</span>
                    <div className={styles.rowBody}>
                      <p className={styles.question}>{renderQuestionText(favorite.text)}</p>
                      <RdStamp variant="filled" background={design.background} textColor={design.text}>
                        {design.label}
                      </RdStamp>
                    </div>
                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => removeFavorite(favorite.id)}
                      aria-label={t.favoris.remove}
                    >
                      <HeartIcon filled size={22} />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <RdBottomNav />
    </main>
  );
}
