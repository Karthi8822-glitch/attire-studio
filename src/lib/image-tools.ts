"use client";

import { GARMENT_COLORS } from "./constants";

const MAX_DIMENSION = 900;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

export async function compressImageFile(file: File, maxDim = MAX_DIMENSION, quality = 0.82): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Please select a JPEG, PNG, or WebP image.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be under 12 MB.");
  }
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas image processing unavailable.");
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Client-side background removal (flood-fill edge matte from image corners).
 * Works cleanly on solid/light studio backgrounds without sending private photos externally.
 */
export async function removeSimpleBackground(dataUrl: string, tolerance = 42): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = imageData;

  // Sample average corner color
  const samples = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let r0 = 0, g0 = 0, b0 = 0;
  for (const idx of samples) {
    r0 += data[idx];
    g0 += data[idx + 1];
    b0 += data[idx + 2];
  }
  r0 /= samples.length;
  g0 /= samples.length;
  b0 /= samples.length;

  const isBg = (idx: number) => {
    const dr = data[idx] - r0;
    const dg = data[idx + 1] - g0;
    const db = data[idx + 2] - b0;
    return Math.sqrt(dr * dr + dg * dg + db * db) <= tolerance;
  };

  // BFS flood fill from outer border pixels
  const visited = new Uint8Array(width * height);
  const queue: number[] = [];

  for (let x = 0; x < width; x++) {
    queue.push(x);
    queue.push((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    queue.push(y * width);
    queue.push(y * width + (width - 1));
  }

  let head = 0;
  while (head < queue.length) {
    const p = queue[head++];
    if (visited[p]) continue;
    visited[p] = 1;
    const idx = p * 4;
    if (!isBg(idx)) continue;
    data[idx + 3] = 0;
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0 && !visited[p - 1]) queue.push(p - 1);
    if (x < width - 1 && !visited[p + 1]) queue.push(p + 1);
    if (y > 0 && !visited[p - width]) queue.push(p - width);
    if (y < height - 1 && !visited[p + width]) queue.push(p + width);
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

/** Detect dominant garment color name from center region of an uploaded image */
export async function detectDominantColorName(dataUrl: string): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "Other";
  ctx.drawImage(img, 0, 0, 64, 64);
  const { data } = ctx.getImageData(16, 16, 32, 32);

  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    rSum += data[i];
    gSum += data[i + 1];
    bSum += data[i + 2];
    count++;
  }
  if (!count) return "Other";
  const r = rSum / count;
  const g = gSum / count;
  const b = bSum / count;

  let bestName = "Other";
  let bestDist = Infinity;
  for (const [name, hex] of Object.entries(GARMENT_COLORS)) {
    if (name === "Other") continue;
    const clean = hex.replace("#", "");
    const hr = parseInt(clean.slice(0, 2), 16);
    const hg = parseInt(clean.slice(2, 4), 16);
    const hb = parseInt(clean.slice(4, 6), 16);
    const dist = Math.sqrt((r - hr) ** 2 + (g - hg) ** 2 + (b - hb) ** 2);
    if (dist < bestDist) {
      bestDist = dist;
      bestName = name;
    }
  }
  return bestName;
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image."));
    img.src = src;
  });
}

/** Generate a clearly simulated flat-lay / overlay visualization preview */
export async function composeLocalTryOnPreview(
  userPhotoUrl: string,
  garmentImageUrls: string[]
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = "#F8F5EF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  try {
    const userImg = await loadImage(userPhotoUrl);
    const scale = Math.min(canvas.width / userImg.width, (canvas.height - 140) / userImg.height);
    const w = userImg.width * scale;
    const h = userImg.height * scale;
    ctx.drawImage(userImg, (canvas.width - w) / 2, 30, w, h);
  } catch {
    ctx.fillStyle = "#E6E1D6";
    ctx.fillRect(40, 30, canvas.width - 80, canvas.height - 180);
  }

  // Draw garments cleanly along side/bottom styling strip
  const valid = garmentImageUrls.slice(0, 4);
  const cardW = 148;
  const cardH = 148;
  const startX = (canvas.width - (valid.length * cardW + (valid.length - 1) * 16)) / 2;
  const y = canvas.height - 178;

  for (let i = 0; i < valid.length; i++) {
    const x = startX + i * (cardW + 16);
    ctx.fillStyle = "#FFFDF9";
    ctx.strokeStyle = "#DDD9CE";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    try {
      const gImg = await loadImage(valid[i]);
      const sc = Math.min((cardW - 18) / gImg.width, (cardH - 18) / gImg.height);
      const gw = gImg.width * sc;
      const gh = gImg.height * sc;
      ctx.drawImage(gImg, x + (cardW - gw) / 2, y + (cardH - gh) / 2, gw, gh);
    } catch {
      // ignore unloadable garment image
    }
  }

  // Subtle honest watermark bar
  ctx.fillStyle = "rgba(55, 75, 59, 0.9)";
  ctx.fillRect(0, canvas.height - 26, canvas.width, 26);
  ctx.fillStyle = "#F8F5EF";
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "SIMULATED STYLE VISUALIZATION — NOT A PHYSICAL FIT GUARANTEE · ATTIRE STUDIO",
    canvas.width / 2,
    canvas.height - 9
  );

  return canvas.toDataURL("image/jpeg", 0.88);
}
