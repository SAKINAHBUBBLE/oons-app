import {
  ENTRE_NOUS_CATEGORIES,
  ENTRE_NOUS_QUESTIONS,
  type EntreNousCategoryId,
  type EntreNousQuestionEntry,
  type RandomDrawKind,
} from "@/data/entre-nous-questions";
import { RANDOM_DRAW_LISTS } from "@/data/aleatoire-defi";

export interface NormalizedQuestion {
  text: string;
  hasTimerSupport: boolean;
  defaultTimerSeconds?: number;
  // Énigmes (catégorie Défi) : réponse à révéler manuellement (voir
  // QuestionScreen.tsx), jamais affichée tant que ce bouton n'a pas été
  // actionné.
  answer?: string;
}

// Tire des valeurs distinctes (sans remise) dans une liste, pour ne jamais
// obtenir {mot1} == {mot2} sur une même carte.
function pickDistinct(list: string[], count: number): string[] {
  const pool = [...list];
  const picked: string[] = [];
  for (let i = 0; i < count && pool.length > 0; i += 1) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

// Résolu à chaque appel (jamais mémorisé) : voir pickRandomQuestion, qui
// rappelle normalizeQuestion à chaque affichage, donc un nouveau tirage à
// chaque fois que la carte revient, même si c'est la même carte.
function resolveRandomDraw(text: string, kind: RandomDrawKind): string {
  const list = RANDOM_DRAW_LISTS[kind];
  if (list.length === 0) return text;

  if (kind === "mots") {
    const [mot1, mot2] = pickDistinct(list, 2);
    return text.replace("{mot1}", mot1 ?? "").replace("{mot2}", mot2 ?? "");
  }
  if (kind === "couleurs") {
    const [couleur] = pickDistinct(list, 1);
    return text.replace("{couleur}", couleur ?? "");
  }
  const [phrase] = pickDistinct(list, 1);
  return text.replace("{phrase}", phrase ?? "");
}

export function normalizeQuestion(entry: EntreNousQuestionEntry): NormalizedQuestion {
  if (typeof entry === "string") {
    return { text: entry, hasTimerSupport: false };
  }
  return {
    text: entry.randomDraw ? resolveRandomDraw(entry.text, entry.randomDraw) : entry.text,
    hasTimerSupport: entry.hasTimerSupport ?? false,
    defaultTimerSeconds: entry.defaultTimerSeconds,
    answer: entry.answer,
  };
}

export function pickRandomCategory(): EntreNousCategoryId {
  const index = Math.floor(Math.random() * ENTRE_NOUS_CATEGORIES.length);
  return ENTRE_NOUS_CATEGORIES[index].id;
}

const SEEN_STORAGE_PREFIX = "entre-nous-seen-";
const LAST_STORAGE_PREFIX = "entre-nous-last-";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage indisponible (navigation privée, quota...) : on continue sans persister.
  }
}

// Tire une question jamais vue dans cette catégorie depuis le dernier cycle complet
// (une fois toutes épuisées, le cycle recommence) et ne rejoue jamais la question
// affichée juste avant, même à la jonction entre deux cycles.
export function pickRandomQuestion(category: EntreNousCategoryId): NormalizedQuestion {
  const questions = ENTRE_NOUS_QUESTIONS[category];
  const seenKey = SEEN_STORAGE_PREFIX + category;
  const lastKey = LAST_STORAGE_PREFIX + category;

  let seen = new Set(readJson<number[]>(seenKey, []));
  const lastIndex = readJson<number | null>(lastKey, null);

  if (seen.size >= questions.length) {
    seen = new Set();
  }

  let available = questions.map((_, index) => index).filter((index) => !seen.has(index));
  if (available.length > 1 && lastIndex !== null) {
    available = available.filter((index) => index !== lastIndex);
  }

  const chosenIndex = available[Math.floor(Math.random() * available.length)];
  seen.add(chosenIndex);
  writeJson(seenKey, Array.from(seen));
  writeJson(lastKey, chosenIndex);

  return normalizeQuestion(questions[chosenIndex]);
}
