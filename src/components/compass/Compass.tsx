"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { CATEGORY_DESIGN } from "@/data/categoryDesign";
import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import {
  COMPASS_SEGMENTS,
  SEGMENT_ANGLE_DEG,
  categoryForIndex,
  centerAngleForIndex,
  computeTickDelaysMs,
  getRecentCategories,
  pickTargetIndex,
  pushRecentCategory,
} from "./compassLogic";
import { scheduleWheelTicks, scheduleWheelStop } from "@/lib/wheelSound";
import { useTranslations } from "@/lib/i18n/LocaleProvider";
import { RdButton } from "@/components/rd/RdButton";
import styles from "./Compass.module.css";

const EXTRA_SPINS = 5;
const DECEL_MS = 2800;
const BOUNCE_MS = 450;
// Décélération nette (pas de ease-in : l'aiguille part vite et freine fort),
// avec un léger dépassement corrigé par la phase de rebond qui suit.
const DECEL_BEZIER: [number, number, number, number] = [0.12, 0.8, 0.2, 1];
const BOUNCE_BEZIER = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const OVERSHOOT_DEG = 10;
// Marge de sécurité pour que le tirage aléatoire dans le secteur ne
// s'approche jamais du bord voisin.
const JITTER_RANGE = SEGMENT_ANGLE_DEG * 0.25;

const WEDGE_BACKGROUND = `conic-gradient(${COMPASS_SEGMENTS.map(
  (categoryId, index) =>
    `${CATEGORY_DESIGN[categoryId].background} ${index * SEGMENT_ANGLE_DEG}deg ${(index + 1) * SEGMENT_ANGLE_DEG}deg`,
).join(", ")})`;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface CompassProps {
  onLand: (categoryId: EntreNousCategoryId) => void;
  disabled?: boolean;
  // Appelé juste avant de faire tourner la boussole ; si la fonction renvoie
  // false, le tirage est annulé (intercale le poème/les règles au tout
  // premier lancer d'un compte neuf).
  onSpinAttempt?: () => boolean;
}

export interface CompassHandle {
  spin: () => void;
}

export const Compass = forwardRef<CompassHandle, CompassProps>(function Compass(
  { onLand, disabled, onSpinAttempt },
  ref,
) {
  const [rotation, setRotation] = useState(0);
  const [transitionMs, setTransitionMs] = useState(0);
  const [transitionEasing, setTransitionEasing] = useState("linear");
  const [spinning, setSpinning] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const rotationRef = useRef(0);
  const { t } = useTranslations();

  function handleSpin() {
    if (spinning || disabled) return;
    if (onSpinAttempt && !onSpinAttempt()) return;

    // Même index pilote l'angle ET la catégorie (voir compassLogic.ts) :
    // l'aiguille ne peut par construction jamais s'arrêter sur un secteur
    // qui ne correspond pas à la catégorie renvoyée par onLand.
    const targetIndex = pickTargetIndex(getRecentCategories());
    const categoryId = categoryForIndex(targetIndex);
    const centerAngle = centerAngleForIndex(targetIndex);
    const jitter = (Math.random() * 2 - 1) * JITTER_RANGE;
    const targetMod = (centerAngle + jitter + 360) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;

    const reduced = prefersReducedMotion();
    const decelMs = reduced ? 1 : DECEL_MS;
    const bounceMs = reduced ? 1 : BOUNCE_MS;
    const overshoot = reduced ? 0 : OVERSHOOT_DEG;

    const mainRotation = EXTRA_SPINS * 360 + delta + overshoot;
    const finalRotation = rotationRef.current + EXTRA_SPINS * 360 + delta;

    setSpinning(true);
    setAnnouncement("");

    if (!reduced) {
      const tickDelays = computeTickDelaysMs(mainRotation, decelMs, DECEL_BEZIER);
      scheduleWheelTicks(tickDelays);
      scheduleWheelStop(decelMs + bounceMs);
    }

    setTransitionEasing(`cubic-bezier(${DECEL_BEZIER.join(",")})`);
    setTransitionMs(decelMs);
    rotationRef.current += mainRotation;
    setRotation(rotationRef.current);

    window.setTimeout(() => {
      // Phase de rebond : corrige le léger dépassement pour se poser pile
      // sur le centre du secteur.
      setTransitionEasing(BOUNCE_BEZIER);
      setTransitionMs(bounceMs);
      rotationRef.current = finalRotation;
      setRotation(finalRotation);

      window.setTimeout(() => {
        setSpinning(false);
        pushRecentCategory(categoryId);
        setAnnouncement(`${t.wheel.resultAnnouncement} ${CATEGORY_DESIGN[categoryId].label}`);
        onLand(categoryId);
      }, bounceMs);
    }, decelMs);
  }

  useImperativeHandle(ref, () => ({
    spin: () => {
      // Double requestAnimationFrame : garantit qu'un premier paint a bien
      // eu lieu avant de modifier la rotation, sinon la transition CSS ne
      // s'anime pas (même raison que sur l'ancienne roue).
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          handleSpin();
        });
      });
    },
  }));

  return (
    <div className={styles.wrapper}>
      <div className={styles.pointerMark} aria-hidden="true" />
      <div className={styles.dial}>
        <div className={styles.tickRing} aria-hidden="true" />
        <div className={styles.wedges} style={{ background: WEDGE_BACKGROUND }} aria-hidden="true" />
        {COMPASS_SEGMENTS.map((categoryId, index) => {
          const angle = centerAngleForIndex(index);
          const radians = ((angle - 90) * Math.PI) / 180;
          const radius = 33;
          const left = 50 + radius * Math.cos(radians);
          const top = 50 + radius * Math.sin(radians);
          const design = CATEGORY_DESIGN[categoryId];
          return (
            <span
              key={categoryId}
              className={styles.label}
              aria-hidden="true"
              style={{ left: `${left}%`, top: `${top}%`, color: design.text }}
            >
              {design.label}
            </span>
          );
        })}
        <div
          className={styles.needle}
          aria-hidden="true"
          style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${transitionMs}ms ${transitionEasing}` }}
        />
        <div
          className={styles.needleTail}
          aria-hidden="true"
          style={{ transform: `rotate(${rotation + 180}deg)`, transition: `transform ${transitionMs}ms ${transitionEasing}` }}
        />
        <button type="button" className={styles.hub} onClick={handleSpin} disabled={spinning || disabled} aria-label={t.wheel.spin}>
          <span className={styles.hubDot} />
        </button>
      </div>
      <RdButton className={styles.spinButton} fullWidth onClick={handleSpin} disabled={spinning || disabled}>
        {spinning ? t.wheel.spinning : t.wheel.spin}
      </RdButton>
      <span className={styles.visuallyHidden} role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
});
