export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && url.startsWith("https://"));
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

export function isOpenAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10);
}

export function getActiveAiProvider(): "gemini" | "openai" | "none" {
  const preferred = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (preferred === "gemini" && isGeminiConfigured()) return "gemini";
  if (preferred === "openai" && isOpenAIConfigured()) return "openai";
  if (isGeminiConfigured()) return "gemini";
  if (isOpenAIConfigured()) return "openai";
  return "none";
}

export function getGeminiModel(): string {
  const configured = (process.env.GEMINI_MODEL || "").trim();
  return configured || "gemini-2.5-flash";
}

export function isTryOnConfigured(): boolean {
  return Boolean(process.env.TRYON_API_URL && process.env.TRYON_API_KEY);
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY.trim().length > 20
  );
}

export function isCronConfigured(): boolean {
  return Boolean(process.env.CRON_SECRET && process.env.CRON_SECRET.trim().length >= 16);
}

export function getDailyAiLimit(): number {
  const n = Number(process.env.AI_DAILY_LIMIT_PER_USER || 40);
  return Number.isFinite(n) && n > 0 ? Math.min(500, Math.floor(n)) : 40;
}
