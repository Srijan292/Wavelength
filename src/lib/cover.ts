import type { CSSProperties } from "react";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Curated punchy, high-energy gradient pairs (intentionally avoiding purple).
const FUNKY_PALETTES: [string, string][] = [
  ["#ff4d00", "#ffae00"], // tangerine -> mango
  ["#00d4ff", "#00ff94"], // cyan -> neon mint
  ["#ff2e63", "#ff8c42"], // hot coral -> sunset orange
  ["#a8e000", "#00c9a7"], // acid lime -> electric teal
  ["#0077ff", "#00e5ff"], // cobalt -> aqua
  ["#ff6b35", "#f7c548"], // vermilion -> solar gold
  ["#00b894", "#55efc4"], // emerald -> bright mint
  ["#ff3d77", "#ffbe0b"], // flamingo -> laser yellow
];

/**
 * A stable, generated cover for songs that have no artwork: the same song
 * always gets the same vibrant gradient.
 */
export function coverStyle(seed: string): CSSProperties {
  const h = hash(seed);
  const [colorA, colorB] = FUNKY_PALETTES[h % FUNKY_PALETTES.length];
  const angle = 115 + ((h >>> 4) % 50);
  return {
    backgroundImage: `linear-gradient(${angle}deg, ${colorA}, ${colorB})`,
  };
}

/**
 * Center-crops an image file to a 512x512 square in the browser before upload,
 * keeping cover art crisp and well under the 1 MB storage limit.
 */
export async function cropCoverImage(file: File, size = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.floor((bitmap.width - side) / 2);
    const sy = Math.floor((bitmap.height - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare image canvas.");
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.85);
    });
    if (blob) return blob;

    const fallback = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });
    if (!fallback) throw new Error("Could not encode cover image.");
    return fallback;
  } finally {
    bitmap.close();
  }
}
