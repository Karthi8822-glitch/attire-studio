import { getActiveAiProvider, getGeminiModel } from "./supabase/env";

export interface AiCompletionResult {
  provider: "gemini" | "openai";
  model: string;
  text: string;
  estimatedTokens: number;
}

export interface AiMessage {
  role: "user" | "assistant";
  content: string;
}

export async function generateAiTextOrJson(options: {
  systemPrompt: string;
  userPrompt: string;
  history?: AiMessage[];
  imageDataUrl?: string;
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
}): Promise<AiCompletionResult | null> {
  const provider = getActiveAiProvider();
  if (provider === "none") return null;

  const {
    systemPrompt,
    userPrompt,
    history = [],
    imageDataUrl,
    jsonMode = false,
    temperature = 0.55,
    maxTokens = 750,
  } = options;

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const model = getGeminiModel();

    const contents: Array<{
      role: "user" | "model";
      parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
    }> = history.slice(-6).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      { text: userPrompt },
    ];

    if (imageDataUrl && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.test(imageDataUrl)) {
      const match = imageDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (match) {
        userParts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        });
      }
    }

    contents.push({ role: "user", parts: userParts });

    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    };

    let res: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25_000),
        }
      );
      if (res.ok || (res.status !== 429 && res.status !== 503)) break;
      await new Promise((r) => setTimeout(r, 700));
    }

    if (!res || !res.ok) {
      console.error("[ai-server] Gemini request failed with status:", res?.status);
      return null;
    }
    const json = await res.json();
    const text = (json.candidates?.[0]?.content?.parts || [])
      .map((p: { text?: string }) => p.text || "")
      .join("")
      .trim();

    if (!text) {
      console.error("[ai-server] Gemini returned empty text candidate");
      return null;
    }
    return {
      provider: "gemini",
      model,
      text,
      estimatedTokens: Number(json.usageMetadata?.totalTokenCount || 0),
    };
  }

  // OpenAI fallback provider
  const model = imageDataUrl
    ? process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini"
    : process.env.OPENAI_MODEL || "gpt-4o-mini";

  const userContent = imageDataUrl
    ? [
        { type: "text", text: userPrompt },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ]
    : userPrompt;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: userContent },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) return null;
  const json = await res.json();
  const text = String(json.choices?.[0]?.message?.content || "").trim();
  if (!text) return null;
  return {
    provider: "openai",
    model,
    text,
    estimatedTokens: Number(json.usage?.total_tokens || 0),
  };
}
