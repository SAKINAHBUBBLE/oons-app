// Décide quand proposer le formulaire d'avis après "Terminer la partie" :
// à la 2e ou 3e partie terminée, puis une seule relance 14 jours plus tard
// si la personne a passé la première fois. Jamais plus après ça. Compteur et
// statut en localStorage (léger, pas besoin d'être parfaitement synchronisé
// entre appareils pour une simple relance d'avis).
const GAMES_KEY = "oons-games-completed";
const STATUS_KEY = "oons-review-status";
const SKIP_UNTIL_KEY = "oons-review-skip-until";
const SKIP_RETRY_DAYS = 14;

type ReviewStatus = "not_asked" | "skipped_once" | "done";

function readNumber(key: string): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(key);
  const value = raw ? Number(raw) : 0;
  return Number.isFinite(value) ? value : 0;
}

function readStatus(): ReviewStatus {
  if (typeof window === "undefined") return "not_asked";
  const raw = window.localStorage.getItem(STATUS_KEY);
  return raw === "skipped_once" || raw === "done" ? raw : "not_asked";
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage indisponible : la relance sera simplement moins précise, sans impact critique.
  }
}

// Incrémente le compteur de parties terminées et renvoie s'il faut proposer
// le formulaire d'avis maintenant (à appeler une fois par clic sur
// "Terminer la partie").
export function recordGameCompletedAndShouldPromptReview(): boolean {
  const games = readNumber(GAMES_KEY) + 1;
  write(GAMES_KEY, String(games));

  const status = readStatus();
  if (status === "done") return false;

  if (status === "not_asked") {
    return games === 2 || games === 3;
  }

  // skipped_once : la relance unique, seulement une fois le délai écoulé.
  const skipUntilRaw = window.localStorage.getItem(SKIP_UNTIL_KEY);
  const skipUntil = skipUntilRaw ? Number(skipUntilRaw) : 0;
  return Date.now() >= skipUntil;
}

export function recordReviewSkipped() {
  const status = readStatus();
  if (status === "not_asked") {
    write(STATUS_KEY, "skipped_once");
    write(SKIP_UNTIL_KEY, String(Date.now() + SKIP_RETRY_DAYS * 24 * 60 * 60 * 1000));
  } else {
    // Déjà relancée une fois (ou plus) : on n'insiste plus jamais.
    write(STATUS_KEY, "done");
  }
}

export function recordReviewSubmitted() {
  write(STATUS_KEY, "done");
}
