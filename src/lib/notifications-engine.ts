import { suggestOutfits } from "./engine";
import { scoreOutfit } from "./outfit-score";
import type { CulturePreference, Garment, PlannedOutfit, StudioNotification } from "./types";

export interface NotificationPreferences {
  enabled: boolean;
  reminder_time: string; // HH:MM (24h local time)
  timezone: string; // IANA timezone, e.g. Asia/Kolkata
  preferred_days: number[]; // 0 (Sun) .. 6 (Sat)
  default_occasion: string;
  use_weather: boolean;
  use_calendar_events: boolean;
  push_enabled: boolean;
  last_sent_key: string | null; // YYYY-MM-DD in user timezone for deduplication
  updated_at?: string;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  enabled: false,
  reminder_time: "08:00",
  timezone:
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
      : "Asia/Kolkata",
  preferred_days: [1, 2, 3, 4, 5],
  default_occasion: "Everyday",
  use_weather: true,
  use_calendar_events: true,
  push_enabled: false,
  last_sent_key: null,
};

export interface LocalTimeParts {
  dateKey: string; // YYYY-MM-DD
  hour: number;
  minute: number;
  dayOfWeek: number; // 0=Sun..6=Sat
}

export function getLocalTimeParts(date: Date, timezone: string): LocalTimeParts {
  let safeTz = timezone || "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: safeTz }).format(date);
  } catch {
    safeTz = "UTC";
  }

  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  });

  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const hourRaw = Number(map.hour || 0);
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hour: hourRaw === 24 ? 0 : hourRaw,
    minute: Number(map.minute || 0),
    dayOfWeek: weekdayMap[map.weekday || "Mon"] ?? 1,
  };
}

/**
 * Checks whether a user is due for a daily outfit notification right now,
 * respecting opt-in, preferred days, timezone, and daily deduplication.
 */
export function shouldSendDailyNotification(
  prefs: NotificationPreferences,
  now: Date = new Date()
): { due: boolean; dedupKey: string; reason: string } {
  if (!prefs.enabled) {
    return { due: false, dedupKey: "", reason: "Notifications disabled." };
  }

  const local = getLocalTimeParts(now, prefs.timezone);
  const dedupKey = `${local.dateKey}@${prefs.timezone}`;

  if (prefs.last_sent_key === dedupKey || prefs.last_sent_key === local.dateKey) {
    return { due: false, dedupKey, reason: "Already delivered today." };
  }

  if (!prefs.preferred_days.includes(local.dayOfWeek)) {
    return { due: false, dedupKey, reason: "Not a preferred reminder day." };
  }

  const [prefH, prefM] = (prefs.reminder_time || "08:00").split(":").map(Number);
  const nowMinutes = local.hour * 60 + local.minute;
  const prefMinutes = (Number.isFinite(prefH) ? prefH : 8) * 60 + (Number.isFinite(prefM) ? prefM : 0);

  if (nowMinutes < prefMinutes) {
    return { due: false, dedupKey, reason: "Before preferred reminder time." };
  }

  return { due: true, dedupKey, reason: "Ready to deliver." };
}

/**
 * Builds a privacy-safe daily recommendation notification (no sensitive personal info
 * or private photo URLs in the notification preview).
 */
export function buildDailyOutfitNotification(params: {
  garments: Garment[];
  plannedToday?: PlannedOutfit | null;
  temp?: number | null;
  culture?: CulturePreference;
  colorSeason?: string | null;
  occasion?: string;
  dedupKey: string;
}): Omit<StudioNotification, "id" | "created_at" | "is_read"> | null {
  const {
    garments,
    plannedToday = null,
    temp = null,
    culture = "Balanced",
    colorSeason = null,
    occasion = "Everyday",
    dedupKey,
  } = params;

  const activeOccasion = plannedToday?.occasion || occasion || "Everyday";
  const suggestion = suggestOutfits(garments, {
    occasion: activeOccasion,
    temp,
    culture,
    colorSeason,
    count: 1,
  })[0];

  if (!suggestion) return null;

  const score = scoreOutfit(suggestion.garment_ids, garments, {
    occasion: activeOccasion,
    temp,
    culture,
    colorSeason,
  });

  const itemCount = suggestion.garment_ids.length;
  const weatherPart = temp !== null && Number.isFinite(temp) ? ` · ${Math.round(temp)}°C` : "";

  return {
    category: "studio",
    title: `Today's ${activeOccasion} edit (${score.overall}/100)`,
    body: `${suggestion.name}: ${itemCount} ready-to-wear pieces selected${weatherPart}. Open WAREROOM to view and swap items. [${dedupKey}]`,
    href: "/generator",
  };
}

export function detectPushEnvironment(): {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  isIos: boolean;
  isStandalone: boolean;
  needsIosInstall: boolean;
} {
  if (typeof window === "undefined") {
    return {
      supported: false,
      permission: "unsupported",
      isIos: false,
      isStandalone: false,
      needsIosInstall: false,
    };
  }

  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supported = "Notification" in window && "serviceWorker" in navigator;
  const permission: NotificationPermission | "unsupported" = supported
    ? Notification.permission
    : "unsupported";

  return {
    supported,
    permission,
    isIos,
    isStandalone,
    needsIosInstall: isIos && !isStandalone,
  };
}
