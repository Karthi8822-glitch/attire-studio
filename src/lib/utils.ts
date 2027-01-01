import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CurrencyCode } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatMoney(amount: number, currency: CurrencyCode = "INR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const localeMap: Record<CurrencyCode, string> = {
    INR: "en-IN",
    USD: "en-US",
    EUR: "de-DE",
    GBP: "en-GB",
  };
  return new Intl.NumberFormat(localeMap[currency] || "en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function safeImageSrc(src: string | null | undefined): string | null {
  if (!src) return null;
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(src)) return src;
  if (src.startsWith("/images/") || src.startsWith("/icon")) return src;
  if (src.startsWith("https://")) return src;
  return null;
}

export function exportJsonDownload(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildIcsFile(events: Array<{ title: string; date: string; description: string }>): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Attire Studio//Outfit Planner//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const ev of events) {
    const dt = ev.date.replace(/-/g, "");
    const safeTitle = ev.title.replace(/[\r\n,;]/g, " ");
    const safeDesc = ev.description.replace(/[\r\n]/g, "\\n").replace(/[,;]/g, " ");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid()}@attirestudio`,
      `DTSTAMP:${dt}T070000Z`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${safeTitle}`,
      `DESCRIPTION:${safeDesc}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
