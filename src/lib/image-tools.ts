"use client";

import { GARMENT_COLORS } from "./constants";

const MAX_DIMENSION = 900;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

export type ExportImageFormat = "webp" | "png" | "jpeg";
export type BackdropMode = "transparent" | "cream" | "original";

function formatToMime(format: ExportImageFormat): string {
  if (format === "png") return "image/png";
  if (format === "webp") return "image/webp";
  return "image/jpeg";
}

export async function compressImageFile(
  file: File,
  maxDim = MAX_DIMENSION,
  quality = 0.82,
  format: ExportImageFormat = "webp"
): Promise<string> {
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
  const preferredMime = formatToMime(format);
  const out = canvas.toDataURL(preferredMime, quality);
  if (format === "webp" && !out.startsWith("data:image/webp")) {
    return canvas.toDataURL("image/jpeg", quality);
  }
  return out;
}

export interface BgRemovalOptions {
  tolerance?: number; // 15..90
  feather?: number; // 0..24
  backdrop?: BackdropMode;
  format?: ExportImageFormat;
  quality?: number;
  maxWorkingDim?: number;
  onProgress?: (pct: number, stage: string) => void;
}

/**
 * Enhanced local client-side garment segmentation & background removal.
 * Uses multi-border adaptive median color sampling + BFS flood fill + soft alpha feathering.
 * Zero external uploads, zero AGPL dependency, mobile-memory safe.
 * Note: For complex cluttered scenes, optional local Python `rembg` (MIT) is recommended.
 */
export async function removeSimpleBackground(
  dataUrl: string,
  tolerance = 42,
  options: BgRemovalOptions = {}
): Promise<string> {
  const {
    feather = 14,
    backdrop = "transparent",
    format = backdrop === "transparent" ? "png" : "webp",
    quality = 0.88,
    maxWorkingDim = 760,
    onProgress,
  } = options;

  if (backdrop === "original") return dataUrl;

  onProgress?.(10, "Loading garment image…");
  const img = await loadImage(dataUrl);

  const scale = Math.min(1, maxWorkingDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(img, 0, 0, w, h);

  onProgress?.(25, "Sampling background edges…");
  const imageData = ctx.getImageData(0, 0, w, h);
  const { data } = imageData;

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const stepX = Math.max(1, Math.floor(w / 10));
  const stepY = Math.max(1, Math.floor(h / 10));
  const pushSample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 200) return;
    rs.push(data[idx]);
    gs.push(data[idx + 1]);
    bs.push(data[idx + 2]);
  };
  for (let x = 0; x < w; x += stepX) {
    pushSample(x, 0);
    pushSample(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushSample(0, y);
    pushSample(w - 1, y);
  }

  if (rs.length === 0) {
    onProgress?.(100, "Already transparent.");
    return canvas.toDataURL(formatToMime(format), quality);
  }

  const median = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  const r0 = median(rs);
  const g0 = median(gs);
  const b0 = median(bs);

  const colorDist = (idx: number) => {
    const dr = data[idx] - r0;
    const dg = data[idx + 1] - g0;
    const db = data[idx + 2] - b0;
    return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.75;
  };

  onProgress?.(50, "Segmenting garment silhouette…");
  const totalPixels = w * h;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let qHead = 0;
  let qTail = 0;

  const enqueue = (p: number) => {
    if (visited[p]) return;
    visited[p] = 1;
    queue[qTail++] = p;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  const softOuter = tolerance + Math.max(0, feather);
  let removedCount = 0;

  while (qHead < qTail) {
    const p = queue[qHead++];
    const idx = p * 4;
    const dist = colorDist(idx);
    if (dist > softOuter) continue;

    if (dist <= tolerance) {
      data[idx + 3] = 0;
      removedCount++;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) enqueue(p - 1);
      if (x < w - 1) enqueue(p + 1);
      if (y > 0) enqueue(p - w);
      if (y < h - 1) enqueue(p + w);
    } else if (feather > 0) {
      const alphaFactor = Math.max(0, Math.min(1, (dist - tolerance) / feather));
      data[idx + 3] = Math.round(data[idx + 3] * alphaFactor);
    }
  }

  if (removedCount > totalPixels * 0.96) {
    throw new Error("Could not isolate garment from background. Try lowering tolerance or using a contrasting backdrop.");
  }

  onProgress?.(80, "Applying edge finish…");
  ctx.putImageData(imageData, 0, 0);

  if (backdrop === "cream") {
    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) throw new Error("Canvas unavailable.");
    outCtx.fillStyle = "#F8F5EF";
    outCtx.fillRect(0, 0, w, h);
    outCtx.drawImage(canvas, 0, 0);
    onProgress?.(100, "Complete.");
    const out = outCanvas.toDataURL(formatToMime(format), quality);
    if (format === "webp" && !out.startsWith("data:image/webp")) {
      return outCanvas.toDataURL("image/jpeg", quality);
    }
    return out;
  }

  onProgress?.(100, "Complete.");
  return canvas.toDataURL("image/png");
}

export async function cropImageDataUrl(
  dataUrl: string,
  insetPct: { top: number; right: number; bottom: number; left: number },
  format: ExportImageFormat = "png",
  quality = 0.88
): Promise<string> {
  const img = await loadImage(dataUrl);
  const left = Math.round(img.width * Math.max(0, Math.min(0.4, insetPct.left)));
  const top = Math.round(img.height * Math.max(0, Math.min(0.4, insetPct.top)));
  const right = Math.round(img.width * Math.max(0, Math.min(0.4, insetPct.right)));
  const bottom = Math.round(img.height * Math.max(0, Math.min(0.4, insetPct.bottom)));
  const cw = Math.max(24, img.width - left - right);
  const ch = Math.max(24, img.height - top - bottom);

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(img, left, top, cw, ch, 0, 0, cw, ch);
  const out = canvas.toDataURL(formatToMime(format), quality);
  if (format === "webp" && !out.startsWith("data:image/webp")) {
    return canvas.toDataURL("image/jpeg", quality);
  }
  return out;
}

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

export interface TryOnComposeOptions {
  layout?: "board" | "layered";
  overlayScale?: number;
  overlayOffsetY?: number;
  garmentLabels?: string[];
}

export async function composeLocalTryOnPreview(
  userPhotoUrl: string,
  garmentImageUrls: string[],
  options: TryOnComposeOptions = {}
): Promise<string> {
  const { layout = "board", overlayScale = 0.58, overlayOffsetY = 0, garmentLabels = [] } = options;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = "#F8F5EF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  try {
    const userImg = await loadImage(userPhotoUrl);
    const maxH = layout === "layered" ? canvas.height - 52 : canvas.height - 220;
    const scale = Math.min(canvas.width / userImg.width, maxH / userImg.height);
    const w = userImg.width * scale;
    const h = userImg.height * scale;
    ctx.drawImage(userImg, (canvas.width - w) / 2, 22, w, h);
  } catch {
    ctx.fillStyle = "#E6E1D6";
    ctx.fillRect(40, 24, canvas.width - 80, canvas.height - 230);
  }

  const valid = garmentImageUrls.slice(0, 4);

  if (layout === "layered" && valid.length > 0) {
    try {
      const topImg = await loadImage(valid[0]);
      const gw = canvas.width * overlayScale;
      const gh = (topImg.height / Math.max(1, topImg.width)) * gw;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.shadowColor = "rgba(37, 42, 36, 0.16)";
      ctx.shadowBlur = 16;
      ctx.drawImage(
        topImg,
        (canvas.width - gw) / 2,
        canvas.height * 0.24 + overlayOffsetY,
        gw,
        gh
      );
      ctx.restore();
    } catch {
      // keep base photo if garment fails
    }

    if (valid.length > 1) {
      const rest = valid.slice(1, 4);
      const sz = 92;
      for (let i = 0; i < rest.length; i++) {
        const x = canvas.width - (rest.length - i) * (sz + 10) - 16;
        const y = canvas.height - sz - 42;
        ctx.fillStyle = "rgba(255, 253, 249, 0.94)";
        ctx.strokeStyle = "#DDD9CE";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, y, sz, sz, 10);
        ctx.fill();
        ctx.stroke();
        try {
          const gImg = await loadImage(rest[i]);
          const sc = Math.min((sz - 12) / gImg.width, (sz - 12) / gImg.height);
          ctx.drawImage(
            gImg,
            x + (sz - gImg.width * sc) / 2,
            y + (sz - gImg.height * sc) / 2,
            gImg.width * sc,
            gImg.height * sc
          );
        } catch {
          // skip
        }
      }
    }
  } else {
    const count = Math.max(1, valid.length);
    const cardW = count === 4 ? 152 : 164;
    const cardH = 152;
    const startX = (canvas.width - (count * cardW + (count - 1) * 14)) / 2;
    const y = canvas.height - 196;

    for (let i = 0; i < valid.length; i++) {
      const x = startX + i * (cardW + 14);
      ctx.fillStyle = "#FFFDF9";
      ctx.strokeStyle = "#DDD9CE";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      try {
        const gImg = await loadImage(valid[i]);
        const sc = Math.min((cardW - 18) / gImg.width, (cardH - 34) / gImg.height);
        const gw = gImg.width * sc;
        const gh = gImg.height * sc;
        ctx.drawImage(gImg, x + (cardW - gw) / 2, y + 10 + (cardH - 34 - gh) / 2, gw, gh);
      } catch {
        ctx.fillStyle = "#E6E1D6";
        ctx.fillRect(x + 14, y + 14, cardW - 28, cardH - 42);
      }

      const label = (garmentLabels[i] || "").slice(0, 18);
      if (label) {
        ctx.fillStyle = "#444A40";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, x + cardW / 2, y + cardH - 10);
      }
    }
  }

  ctx.fillStyle = "rgba(55, 75, 59, 0.94)";
  ctx.fillRect(0, canvas.height - 30, canvas.width, 30);
  ctx.fillStyle = "#F8F5EF";
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "2D STYLING PREVIEW (NOT AI VIRTUAL TRY-ON OR FIT GUARANTEE) · WAREROOM",
    canvas.width / 2,
    canvas.height - 11
  );

  return canvas.toDataURL("image/png");
}

export function downloadDataUrl(filename: string, dataUrl: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
