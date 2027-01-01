import { NextResponse } from "next/server";
import {
  getDailyAiLimit,
  isGoogleCalendarConfigured,
  isOpenAIConfigured,
  isSupabaseConfigured,
  isTryOnConfigured,
} from "@/lib/supabase/env";

export async function GET() {
  return NextResponse.json(
    {
      supabaseConfigured: isSupabaseConfigured(),
      openaiConfigured: isOpenAIConfigured(),
      tryonConfigured: isTryOnConfigured(),
      googleCalendarConfigured: isGoogleCalendarConfigured(),
      aiDailyLimit: getDailyAiLimit(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
