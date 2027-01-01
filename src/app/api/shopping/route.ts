import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { detectWardrobeGaps } from "@/lib/engine";
import { checkRateLimit } from "@/lib/rate-limit";
import { isOpenAIConfigured } from "@/lib/supabase/env";
import type { CulturePreference, Garment } from "@/lib/types";

const ShoppingSchema = z.object({
  budget: z.number().min(0).max(5_000_000),
  currency: z.string().max(5).default("INR"),
  goal: z.string().max(240).default("Build a versatile everyday capsule"),
  culture: z.enum(["Western", "Indian", "Balanced", "Fusion"]).default("Balanced"),
  items: z.array(z.any()).max(250).default([]),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`shopping:${ip}`, 10, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });

  try {
    const parsed = ShoppingSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

    const { budget, currency, goal, culture, items } = parsed.data;
    const gaps = detectWardrobeGaps(items as Garment[], culture as CulturePreference);

    const localAdvice = gaps.length
      ? `Before buying anything new, maximize your ${items.length} existing pieces. Your highest-impact gap${gaps.length > 1 ? "s are" : " is"} ${gaps
          .slice(0, 3)
          .map((g) => g.category)
          .join(", ")}. Allocate your ${currency} ${budget.toLocaleString()} budget toward versatile neutrals rather than single-occasion duplicates.`
      : `Your wardrobe already covers core Western/Indian categories. Keep your ${currency} ${budget.toLocaleString()} budget reserved for replacing worn essentials or a single intentional upgrade.`;

    if (!isOpenAIConfigured()) {
      return NextResponse.json({
        mode: "local",
        notice: "No live retailer API or OpenAI key connected. Advice uses local gap detection; prices and stock are never fabricated.",
        advice: localAdvice,
        gaps,
      });
    }

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        max_tokens: 400,
        messages: [
          {
            role: "system",
            content:
              "You are a mindful wardrobe-first shopping advisor. Never fabricate retailer links, live prices, or stock status. Prioritize using owned garments first, then suggest 2-3 intentional staples within budget.",
          },
          {
            role: "user",
            content: JSON.stringify({
              goal,
              culture,
              budget: `${currency} ${budget}`,
              detected_gaps: gaps,
              wardrobe_count: items.length,
            }),
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!aiRes.ok) {
      return NextResponse.json({ mode: "local", advice: localAdvice, gaps });
    }
    const json = await aiRes.json();
    return NextResponse.json({
      mode: "openai",
      notice: "Live retailer stock and pricing APIs are not connected — verify current prices directly with retailers.",
      advice: json.choices?.[0]?.message?.content || localAdvice,
      gaps,
    });
  } catch {
    return NextResponse.json({ error: "Shopping assistant error." }, { status: 500 });
  }
}
