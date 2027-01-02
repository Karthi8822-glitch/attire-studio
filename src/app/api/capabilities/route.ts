import { NextResponse } from "next/server";
import {
  getActiveAiProvider,
  getDailyAiLimit,
  getGeminiModel,
  isCronConfigured,
  isGeminiConfigured,
  isGoogleCalendarConfigured,
  isOpenAIConfigured,
  isPushConfigured,
  isSupabaseConfigured,
  isTryOnConfigured,
} from "@/lib/supabase/env";

export async function GET() {
  const aiProvider = getActiveAiProvider();
  return NextResponse.json(
    {
      supabaseConfigured: isSupabaseConfigured(),
      openaiConfigured: isOpenAIConfigured() || isGeminiConfigured(),
      geminiConfigured: isGeminiConfigured(),
      aiProvider,
      aiModel: aiProvider === "gemini" ? getGeminiModel() : aiProvider === "openai" ? process.env.OPENAI_MODEL || "gpt-4o-mini" : null,
      tryonConfigured: isTryOnConfigured(),
      googleCalendarConfigured: isGoogleCalendarConfigured(),
      pushConfigured: isPushConfigured(),
      cronConfigured: isCronConfigured(),
      vapidPublicKey: isPushConfigured() ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || null : null,
      aiDailyLimit: getDailyAiLimit(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
