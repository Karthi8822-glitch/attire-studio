export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && url.startsWith("https://"));
}

export function isOpenAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.length > 10);
}

export function isTryOnConfigured(): boolean {
  return Boolean(process.env.TRYON_API_URL && process.env.TRYON_API_KEY);
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function getDailyAiLimit(): number {
  const n = Number(process.env.AI_DAILY_LIMIT_PER_USER || 40);
  return Number.isFinite(n) && n > 0 ? Math.min(500, Math.floor(n)) : 40;
}
