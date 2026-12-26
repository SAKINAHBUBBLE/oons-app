import { ENTRE_NOUS_CATEGORIES, type EntreNousCategoryId } from "@/data/entre-nous-questions";

// Ordre des 5 secteurs de la boussole, fixe (sens horaire depuis midi),
// conforme à la maquette (planche 2) et à CATEGORY_DESIGN (01 Spirituelle →
// 05 Décalée). Remplace WHEEL_SEGMENTS (ancienne roue, 10 secteurs répétés) :
// la boussole n'affiche qu'un secteur par catégorie, l'aiguille pointe
// directement dessus plutôt que de faire tourner tout le disque.
export const COMPASS_SEGMENTS: EntreNousCategoryId[] = ENTRE_NOUS_CATEGORIES.map((category) => category.id).sort(
  (a, b) => {
    const order: EntreNousCategoryId[] = ["spirituel", "doux", "profond", "defi", "decale"];
    return order.indexOf(a) - order.indexOf(b);
  },
);

export const SEGMENT_ANGLE_DEG = 360 / COMPASS_SEGMENTS.length;

// Mémorise les dernières catégories tirées (localStorage) pour mieux
// alterner — même principe que l'ancienne roue (RECENT_HISTORY_*).
const RECENT_HISTORY_KEY = "oons-compass-recent-categories";
const RECENT_HISTORY_SIZE = 2;

export function getRecentCategories(): EntreNousCategoryId[] {
  try {
    const raw = window.localStorage.getItem(RECENT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EntreNousCategoryId[]) : [];
  } catch {
    return [];
  }
}

export function pushRecentCategory(categoryId: EntreNousCategoryId) {
  try {
    const history = [categoryId, ...getRecentCategories()].slice(0, RECENT_HISTORY_SIZE);
    window.localStorage.setItem(RECENT_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // localStorage indisponible : l'alternance sera juste moins lissée, sans impact critique.
  }
}

// Même index pilote l'angle ET la catégorie : par construction, l'aiguille
// ne peut jamais s'arrêter sur un secteur qui ne correspond pas à la
// catégorie retournée. C'est ce que teste compassLogic.test.ts.
export function pickTargetIndex(recentCategories: EntreNousCategoryId[]): number {
  const eligible = COMPASS_SEGMENTS.map((_, index) => index).filter(
    (index) => !recentCategories.includes(COMPASS_SEGMENTS[index]),
  );
  const pool = eligible.length > 0 ? eligible : COMPASS_SEGMENTS.map((_, index) => index);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function categoryForIndex(index: number): EntreNousCategoryId {
  return COMPASS_SEGMENTS[index];
}

// Angle (sens horaire, 0 = haut) du centre du secteur `index`.
export function centerAngleForIndex(index: number): number {
  return index * SEGMENT_ANGLE_DEG + SEGMENT_ANGLE_DEG / 2;
}

function cubicBezierY(x1: number, y1: number, x2: number, y2: number, x: number): number {
  function bezierComponent(t: number, p1: number, p2: number): number {
    const inverse = 1 - t;
    return 3 * inverse * inverse * t * p1 + 3 * inverse * t * t * p2 + t * t * t;
  }

  let low = 0;
  let high = 1;
  let t = x;
  for (let i = 0; i < 20; i++) {
    const guessX = bezierComponent(t, x1, x2);
    if (Math.abs(guessX - x) < 1e-4) break;
    if (guessX < x) {
      low = t;
    } else {
      high = t;
    }
    t = (low + high) / 2;
  }
  return bezierComponent(t, y1, y2);
}

// En dessous de cet écart, l'oreille ne distingue plus des "tac" séparés
// (constaté sur l'ancienne roue, voir l'historique de ce fichier) : on force
// un espacement minimal entre deux clics émis.
const MIN_TICK_GAP_MS = 100;

// Calcule les instants (ms) auxquels l'aiguille franchit chaque limite de
// secteur PENDANT LA PHASE DE DÉCÉLÉRATION (pas le léger rebond qui suit),
// en suivant la même easing CSS que cette phase — les clics ralentissent
// donc naturellement avec l'aiguille, sans minutage codé en dur.
export function computeTickDelaysMs(
  totalRotationDeg: number,
  durationMs: number,
  bezier: [number, number, number, number] = [0.12, 0.8, 0.2, 1],
): number[] {
  const boundaryCount = Math.floor(totalRotationDeg / SEGMENT_ANGLE_DEG);
  if (boundaryCount <= 0) return [];

  const targetFractions = Array.from(
    { length: boundaryCount },
    (_, index) => ((index + 1) * SEGMENT_ANGLE_DEG) / totalRotationDeg,
  );

  const rawDelays: number[] = [];
  const samples = 600;
  let prevT = 0;
  let prevProgress = 0;
  let boundaryIndex = 0;

  for (let sample = 1; sample <= samples; sample++) {
    const t = sample / samples;
    const progress = cubicBezierY(bezier[0], bezier[1], bezier[2], bezier[3], t);

    while (
      boundaryIndex < targetFractions.length &&
      targetFractions[boundaryIndex] >= prevProgress &&
      targetFractions[boundaryIndex] <= progress
    ) {
      const fraction = targetFractions[boundaryIndex];
      const ratio = progress === prevProgress ? 0 : (fraction - prevProgress) / (progress - prevProgress);
      const time = prevT + ratio * (t - prevT);
      rawDelays.push(time * durationMs);
      boundaryIndex++;
    }

    prevT = t;
    prevProgress = progress;
  }

  const delays: number[] = [];
  let lastKept = -Infinity;
  for (const delay of rawDelays) {
    if (delay - lastKept >= MIN_TICK_GAP_MS) {
      delays.push(delay);
      lastKept = delay;
    }
  }

  return delays;
}
