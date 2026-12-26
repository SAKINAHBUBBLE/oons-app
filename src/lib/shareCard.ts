import type { EntreNousCategoryId } from "@/data/entre-nous-questions";
import { CATEGORY_DESIGN } from "@/data/categoryDesign";

export type ShareFormat = "story" | "square";

const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

// Les couleurs de CATEGORY_DESIGN référencent des variables CSS (ex.
// "var(--rd-profonde)") : un <canvas> ne les comprend pas, donc on les
// résout nous-mêmes depuis la feuille de styles déjà chargée.
function resolveCssColor(value: string): string {
  const match = value.match(/var\((--[\w-]+)\)/);
  if (!match) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() || "#ffffff";
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Le nom de famille réellement injecté par next/font (ex. "__Anton_abc123")
// n'est connu qu'à l'exécution : on le lit depuis le <html>, qui porte déjà
// toutes les variables de police (voir layout.tsx), pour dessiner avec
// exactement les mêmes polices que le reste du site.
async function loadFont(cssVariable: string, weight: number, size: number): Promise<string> {
  const family = getComputedStyle(document.documentElement).getPropertyValue(cssVariable).trim();
  const spec = `${weight} ${size}px ${family || "sans-serif"}`;
  try {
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

interface GenerateShareImageOptions {
  categoryId: EntreNousCategoryId;
  questionText: string;
  format: ShareFormat;
}

// Dessine l'image de partage dans un <canvas> hors-DOM et renvoie un Blob PNG.
// Toujours appelée côté navigateur (Image, canvas, fonts) — jamais au rendu serveur.
// Fond uni par catégorie (les fonds aquarelle sont abandonnés, planche 3) :
// chiffre géant en contour, tampon de catégorie, question, annotation
// manuscrite, logo.
export async function generateShareImage({
  categoryId,
  questionText,
  format,
}: GenerateShareImageOptions): Promise<Blob> {
  const { width, height } = SIZES[format];
  const design = CATEGORY_DESIGN[categoryId];
  const backgroundColor = resolveCssColor(design.background);
  const textColor = resolveCssColor(design.text);
  const scale = width / 390; // planche 6 dessinée pour un mobile de 390px de large

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D non disponible.");

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  // Chiffre géant en contour, qui déborde du cadre en haut à droite.
  const numberSize = width * 0.62;
  ctx.font = await loadFont("--font-rd-anton", 400, numberSize);
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.lineWidth = 4 * scale;
  ctx.strokeStyle = textColor;
  ctx.strokeText(design.number, width + numberSize * 0.22, numberSize * 0.98);

  // Tampon de catégorie, légèrement penché, en haut à gauche.
  const stampPaddingX = 18 * scale;
  const stampPaddingY = 10 * scale;
  const stampFont = await loadFont("--font-rd-dm-sans", 800, 22 * scale);
  ctx.font = stampFont;
  ctx.textAlign = "left";
  const stampTextWidth = ctx.measureText(design.label.toUpperCase()).width;
  const stampWidth = stampTextWidth + stampPaddingX * 2;
  const stampHeight = 36 * scale + stampPaddingY;
  const stampX = 32 * scale;
  const stampY = 40 * scale;
  ctx.save();
  ctx.translate(stampX + stampWidth / 2, stampY + stampHeight / 2);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.lineWidth = 3 * scale;
  ctx.strokeStyle = textColor;
  ctx.strokeRect(-stampWidth / 2, -stampHeight / 2, stampWidth, stampHeight);
  ctx.fillStyle = textColor;
  ctx.textBaseline = "middle";
  ctx.fillText(design.label.toUpperCase(), -stampWidth / 2 + stampPaddingX, 1);
  ctx.restore();

  // Question : alignée à gauche, dans la moitié inférieure du cadre.
  const cleanText = questionText.replace(/\*([^*]+)\*/g, "$1");
  const maxTextWidth = width * 0.82;
  let fontSize = Math.round(width * 0.09);
  let lines: string[] = [];
  while (fontSize > width * 0.06) {
    ctx.font = await loadFont("--font-rd-dm-sans", 800, fontSize);
    lines = wrapText(ctx, cleanText, maxTextWidth);
    const totalHeight = lines.length * fontSize * 1.15;
    if (totalHeight <= height * 0.32) break;
    fontSize -= Math.round(width * 0.004);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const lineHeight = fontSize * 1.15;
  const textStartY = height * 0.58;
  lines.forEach((line, index) => {
    ctx.fillText(line, width * 0.09, textStartY + index * lineHeight);
  });

  // Annotation manuscrite, sous la question.
  const handY = textStartY + lines.length * lineHeight + 54 * scale;
  ctx.font = await loadFont("--font-rd-hand", 400, 56 * scale);
  ctx.fillText("à toi !", width * 0.09, handY);

  // Logo + "oons.fr" en bas.
  const logoSrc = textColor === resolveCssColor("var(--rd-paper)") ? "/brand/oons_logo_blanc.png" : "/brand/oons_logo_prune.png";
  const logo = await loadImage(logoSrc);
  const logoWidth = width * 0.26;
  const logoHeight = logoWidth * (logo.height / logo.width);
  const logoY = height - height * 0.07 - logoHeight;
  ctx.drawImage(logo, width * 0.09, logoY, logoWidth, logoHeight);

  ctx.font = await loadFont("--font-rd-dm-sans", 700, 22 * scale);
  ctx.textAlign = "right";
  ctx.fillStyle = textColor;
  ctx.fillText("oons.fr", width * 0.91, logoY + logoHeight * 0.7);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Échec de génération de l'image."))), "image/png");
  });
}
