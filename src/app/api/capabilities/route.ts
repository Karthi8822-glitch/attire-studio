import { NextResponse } from "next/server";
import {
  getActiveAiProvider,
  getDailyAiLimit,
  getGeminiModel,
  isGeminiConfigured,
  isGoogleCalendarConfigured,
  isOpenAIConfigured,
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
      aiDailyLimit: getDailyAiLimit(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
