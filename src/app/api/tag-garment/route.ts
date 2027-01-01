import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { isOpenAIConfigured } from "@/lib/supabase/env";

const TagSchema = z.object({
  imageDataUrl: z.string().max(4_000_000).optional(),
  filename: z.string().max(180).optional().default(""),
  dominantColor: z.string().max(40).optional().default("Other"),
});

function inferFromFilename(filename: string, color: string) {
  const f = filename.toLowerCase();
  let category = "Top";
  let subcategory = "Shirt";
  let culture = "Western";
  let material = "Cotton";

  if (/kurta|saree|lehenga|anarkali|sherwani|salwar|dupatta|ethnic/.test(f)) {
    category = f.includes("dupatta") ? "Accessory" : "Ethnic";
    culture = "Indian";
    subcategory = f.includes("saree") ? "Saree" : f.includes("lehenga") ? "Lehenga" : f.includes("dupatta") ? "Dupatta" : "Kurta";
    material = f.includes("silk") || f.includes("chanderi") ? "Chanderi" : "Cotton";
  } else if (/nehru|bandhgala/.test(f)) {
    category = "Outerwear";
    culture = "Fusion";
    subcategory = "Nehru Jacket";
    material = "Silk";
  } else if (/shoe|sneaker|loafer|boot|heel|sandal|jutti/.test(f)) {
    category = "Shoes";
    culture = f.includes("jutti") ? "Indian" : "Western";
    subcategory = f.includes("loafer") ? "Loafers" : f.includes("jutti") ? "Juttis / Mojaris" : "Sneakers";
    material = "Leather";
  } else if (/jean|denim|trouser|pant|skirt|short|palazzo/.test(f)) {
    category = "Bottom";
    subcategory = f.includes("denim") || f.includes("jean") ? "Denim" : "Trousers";
    material = f.includes("denim") || f.includes("jean") ? "Denim" : "Cotton";
  } else if (/blazer|coat|jacket|cardigan|trench/.test(f)) {
    category = "Outerwear";
    subcategory = f.includes("blazer") ? "Blazer" : "Jacket";
    material = f.includes("wool") ? "Wool" : "Cotton";
  } else if (/bag|tote|belt|watch|scarf|jhumka/.test(f)) {
    category = "Accessory";
    subcategory = f.includes("tote") ? "Tote bag" : "Accessory";
  } else if (/dress|gown/.test(f)) {
    category = "Dress";
    subcategory = "Midi dress";
  }

  const cleanName = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

  return {
    name: cleanName && cleanName.length > 2 ? cleanName.slice(0, 80) : `${color} ${subcategory}`,
    category,
    subcategory,
    culture,
    color: color || "Other",
    pattern: "Solid",
    material,
    seasons: ["All"],
    occasions: culture === "Indian" ? ["Festive", "Wedding"] : ["Everyday"],
  };
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`tag:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: `Please wait ${rl.resetInSec}s.` }, { status: 429 });
  }

  try {
    const parsed = TagSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid image payload." }, { status: 400 });
    }

    const { imageDataUrl, filename, dominantColor } = parsed.data;
    const heuristic = inferFromFilename(filename, dominantColor);

    if (!isOpenAIConfigured() || !imageDataUrl || !/^data:image\/(jpeg|png|webp);base64,/.test(imageDataUrl)) {
      return NextResponse.json({
        mode: "local",
        notice: isOpenAIConfigured()
          ? "No image sent — used filename & dominant color heuristic."
          : "OpenAI Vision not configured — tagged using local color & filename analysis. Please review before saving.",
        attributes: heuristic,
      });
    }

    const model = process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        max_tokens: 280,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Identify this garment (Western or Indian). Return JSON with keys: name, category (Top|Bottom|Shoes|Outerwear|Accessory|Dress|Ethnic|Activewear), subcategory, culture (Western|Indian|Fusion), color, pattern, material, seasons (array), occasions (array).`,
              },
              {
                type: "image_url",
                image_url: { url: imageDataUrl },
              },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) {
      return NextResponse.json({
        mode: "local",
        notice: "Vision API failed — fell back to local color & filename analysis.",
        attributes: heuristic,
      });
    }

    const json = await res.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ mode: "local", attributes: heuristic });
    }
    return NextResponse.json({
      mode: "openai",
      attributes: { ...heuristic, ...JSON.parse(content) },
    });
  } catch {
    return NextResponse.json({ error: "Garment tagging unavailable." }, { status: 500 });
  }
}
