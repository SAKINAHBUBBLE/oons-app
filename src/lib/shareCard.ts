import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { QUESTION_SCREENS } from "@/data/question-screens";

export type ShareFormat = "story" | "square";

const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

// Les configs de catégorie référencent des variables CSS (ex.
// "var(--color-v2-wheel-defi-bg)") : un <canvas> ne les comprend pas, donc on
// les résout nous-mêmes depuis la feuille de styles déjà chargée.
function resolveCssColor(value: string): string {
  const match = value.match(/var\((--[\w-]+)\)/);
  if (!match) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() || "#ffffff";
}

const WHEEL_VIVID_VARS = [
  "--color-douce-vivid",
  "--color-profonde-vivid",
  "--color-spirituelle-vivid",
  "--color-defi-vivid",
  "--color-ludique-vivid",
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Le nom de famille réellement injecté par next/font (ex. "__Nunito_abc123")
// n'est connu qu'à l'exécution : on le lit depuis un élément qui porte déjà
// la variable --font-nunito (le <body>, voir globals.css), pour dessiner
// avec exactement la même police que le reste du site.
async function loadNunito(weight: number, size: number): Promise<string> {
  const family = getComputedStyle(document.body).fontFamily;
  const spec = `${weight} ${size}px ${family}`;
  try {
    // Charge explicitement ce poids/cette taille si pas déjà fait (ex. premier
    // partage avant que ce poids n'ait servi ailleurs sur la page).
    await document.fonts.load(spec);
  } catch {
    // Si le navigateur refuse ce rechargement explicite (observé en sandbox
    // headless) alors que la police est déjà chargée via next/font pour le
    // reste de la page, on continue : document.fonts.ready suffit en pratique.
  }
  await document.fonts.ready;
  return spec;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  const colors = WHEEL_VIVID_VARS.map((name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
  );
  const slice = (Math.PI * 2) / colors.length;
  colors.forEach((color, index) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, -Math.PI / 2 + index * slice, -Math.PI / 2 + (index + 1) * slice);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
}

interface GenerateShareImageOptions {
  categoryId: EntreNousCategoryId;
  questionText: string;
  format: ShareFormat;
}

// Dessine l'image de partage dans un <canvas> hors-DOM et renvoie un Blob PNG.
// Toujours appelée côté navigateur (Image, canvas, fonts) — jamais au rendu serveur.
export async function generateShareImage({
  categoryId,
  questionText,
  format,
}: GenerateShareImageOptions): Promise<Blob> {
  const { width, height } = SIZES[format];
  const config = QUESTION_SCREENS[categoryId];
  const bg = resolveCssColor(config.auraBg);
  const textColor = resolveCssColor(config.color);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D non disponible.");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const wheelRadius = width * 0.14;
  const wheelCy = format === "story" ? height * 0.22 : height * 0.26;
  drawWheel(ctx, width / 2, wheelCy, wheelRadius);

  // Texte final : sans les *astérisques* de mise en forme (italique à
  // l'écran), inutiles sur une image.
  const cleanText = questionText.replace(/\*([^*]+)\*/g, "$1");

  const maxTextWidth = width * 0.8;
  let fontSize = Math.round(width * 0.065);
  let lines: string[] = [];
  while (fontSize > 32) {
    ctx.font = await loadNunito(800, fontSize);
    lines = wrapText(ctx, cleanText, maxTextWidth);
    const totalHeight = lines.length * fontSize * 1.35;
    if (totalHeight <= height * 0.4) break;
    fontSize -= 4;
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lineHeight = fontSize * 1.35;
  const textStartY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, textStartY + index * lineHeight);
  });

  // Logo discret + "oons.fr" en bas.
  const logo = await loadImage("/brand/oons-logo-primary.svg");
  const logoWidth = width * 0.22;
  const logoHeight = logoWidth * (logo.height / logo.width);
  const logoY = height - height * 0.09 - logoHeight;
  ctx.drawImage(logo, (width - logoWidth) / 2, logoY, logoWidth, logoHeight);

  ctx.font = await loadNunito(600, Math.round(width * 0.028));
  ctx.fillStyle = textColor;
  ctx.fillText("oons.fr", width / 2, logoY + logoHeight + width * 0.045);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Échec de génération de l'image."))), "image/png");
  });
}
