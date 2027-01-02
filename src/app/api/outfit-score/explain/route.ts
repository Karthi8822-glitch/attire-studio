import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { generateAiTextOrJson } from "@/lib/ai-server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getActiveAiProvider } from "@/lib/supabase/env";

const ExplainSchema = z.object({
  overall: z.number().min(0).max(100),
  tier: z.string().max(40),
  occasion: z.string().max(60),
  temp: z.number().nullable().optional(),
  garmentNames: z.array(z.string().max(100)).min(1).max(8),
  breakdown: z.object({
    colorHarmony: z.number().min(0).max(100),
    occasionSuitability: z.number().min(0).max(100),
    weatherSuitability: z.number().min(0).max(100),
    stylePreferences: z.number().min(0).max(100),
    availability: z.number().min(0).max(100),
  }),
  reasons: z.array(z.string().max(240)).max(6).optional().default([]),
  improvements: z.array(z.string().max(240)).max(6).optional().default([]),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`score-explain:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: `Please wait ${rl.resetInSec}s.` }, { status: 429 });
  }

  try {
    const parsed = ExplainSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid score payload." }, { status: 400 });
    }

    const d = parsed.data;
    const localSummary = `This ${d.occasion.toLowerCase()} pairing (${d.garmentNames.join(", ")}) earned ${d.overall}/100 (${d.tier}). ${
      d.reasons[0] || `Colour harmony scored ${d.breakdown.colorHarmony}% and occasion fit scored ${d.breakdown.occasionSuitability}%.`
    }${d.improvements[0] ? ` Tip: ${d.improvements[0]}` : ""}`;

    if (getActiveAiProvider() === "none") {
      return NextResponse.json({
        mode: "local",
        explanation: localSummary,
        notice: "No live AI provider configured — showing deterministic explanation.",
      });
    }

    const ai = await generateAiTextOrJson({
      systemPrompt:
        "You are WareRoom AI. Explain an ALREADY COMPUTED deterministic outfit score in 2-3 warm, body-neutral sentences covering both Western and Indian style nuance. Do NOT invent new numeric scores, do NOT judge the user's body or attractiveness, and do NOT invent unowned items.",
      userPrompt: JSON.stringify(d),
      temperature: 0.45,
      maxTokens: 220,
    });

    if (!ai) {
      return NextResponse.json({
        mode: "local",
        explanation: localSummary,
        notice: "Live AI explanation unavailable right now — showing deterministic summary.",
      });
    }

    return NextResponse.json({
      mode: ai.provider,
      model: ai.model,
      explanation: ai.text,
    });
  } catch {
    return NextResponse.json({ error: "Could not explain outfit score." }, { status: 500 });
  }
}
