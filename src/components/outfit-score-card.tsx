"use client";

import React, { useMemo, useState } from "react";
import { Sparkles, ArrowLeftRight, ThumbsUp, ThumbsDown, AlertCircle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { scoreOutfit, type OutfitScoreResult } from "@/lib/outfit-score";
import type { CulturePreference, Garment, StyleFeedback } from "@/lib/types";

const TIER_VARIANT: Record<OutfitScoreResult["tier"], "forest" | "sage" | "sand" | "outline"> = {
  Excellent: "forest",
  Strong: "sage",
  Good: "sand",
  "Needs improvement": "outline",
  "Consider alternatives": "outline",
};

export function OutfitScoreCard({
  garmentIds,
  wardrobe,
  occasion,
  temp = null,
  culture = "Balanced",
  colorSeason = null,
  feedback = [],
  compact = false,
  onSwapGarment,
  onFeedback,
}: {
  garmentIds: string[];
  wardrobe: Garment[];
  occasion: string;
  temp?: number | null;
  culture?: CulturePreference;
  colorSeason?: string | null;
  feedback?: StyleFeedback[];
  compact?: boolean;
  onSwapGarment?: (replaceId: string, withId: string) => void;
  onFeedback?: (signal: "like" | "dislike") => void;
}) {
  const [aiExplanation, setAiExplanation] = useState<string>("");
  const [aiMode, setAiMode] = useState<"gemini" | "openai" | "local" | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [expanded, setExpanded] = useState(!compact);
  const [voted, setVoted] = useState<"like" | "dislike" | null>(null);

  const score = useMemo(
    () =>
      scoreOutfit(garmentIds, wardrobe, {
        occasion,
        temp,
        culture,
        colorSeason,
        feedback,
      }),
    [garmentIds, wardrobe, occasion, temp, culture, colorSeason, feedback]
  );

  const garmentNames = useMemo(
    () =>
      garmentIds
        .map((id) => wardrobe.find((g) => g.id === id)?.name)
        .filter((n): n is string => Boolean(n)),
    [garmentIds, wardrobe]
  );

  async function requestExplanation() {
    if (explaining || !garmentNames.length) return;
    setExplaining(true);
    try {
      const res = await fetch("/api/outfit-score/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          overall: score.overall,
          tier: score.tier,
          occasion,
          temp,
          garmentNames,
          breakdown: score.breakdown,
          reasons: score.reasons,
          improvements: score.improvements,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAiExplanation(String(data.explanation || ""));
      setAiMode(data.mode === "gemini" ? "gemini" : data.mode === "openai" ? "openai" : "local");
    } catch {
      setAiExplanation("Unable to generate an explanation right now. Review the breakdown bars above.");
      setAiMode("local");
    } finally {
      setExplaining(false);
    }
  }

  const rows: Array<{ label: string; weight: string; value: number }> = [
    { label: "Colour harmony", weight: "30%", value: score.breakdown.colorHarmony },
    { label: "Occasion fit", weight: "25%", value: score.breakdown.occasionSuitability },
    { label: "Weather fit", weight: "20%", value: score.breakdown.weatherSuitability },
    { label: "Style preference", weight: "15%", value: score.breakdown.stylePreferences },
    { label: "Availability", weight: "10%", value: score.breakdown.availability },
  ];

  return (
    <div className="rounded-xl border border-[#DDD9CE] bg-[#F8F5EF]/80 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#374B3B]/20 bg-[#FFFDF9] font-serif text-lg font-semibold text-[#374B3B]">
            {score.overall}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-[#252A24]">Outfit score</span>
              <Badge variant={TIER_VARIANT[score.tier]} className="text-[10px]">
                {score.tier}
              </Badge>
            </div>
            <p className="text-[11px] text-[#666C61]">{score.colorSummary}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onFeedback && (
            <>
              <button
                type="button"
                aria-label="Score feels helpful"
                onClick={() => {
                  setVoted("like");
                  onFeedback("like");
                }}
                className={`rounded-md border p-1.5 cursor-pointer ${
                  voted === "like" ? "border-[#374B3B] bg-[#DFEBC3] text-[#252A24]" : "border-[#DDD9CE] bg-[#FFFDF9] text-[#666C61]"
                }`}
              >
                <ThumbsUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                aria-label="Score needs adjustment"
                onClick={() => {
                  setVoted("dislike");
                  onFeedback("dislike");
                }}
                className={`rounded-md border p-1.5 cursor-pointer ${
                  voted === "dislike" ? "border-[#9B3F36] bg-[#FBF2F1] text-[#9B3F36]" : "border-[#DDD9CE] bg-[#FFFDF9] text-[#666C61]"
                }`}
              >
                <ThumbsDown className="h-3 w-3" />
              </button>
            </>
          )}
          {compact && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="rounded-md border border-[#DDD9CE] bg-[#FFFDF9] px-2.5 py-1 text-[11px] font-medium text-[#374B3B] cursor-pointer"
            >
              {expanded ? "Hide breakdown" : "Breakdown"}
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-[#E6E2D8] pt-3">
          {/* Category bars */}
          <div className="space-y-1.5">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[120px_1fr_36px] items-center gap-2 text-[11px]">
                <span className="text-[#51574D]">
                  {r.label} <span className="text-[#8D9288]">({r.weight})</span>
                </span>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#E6E2D8]">
                  <div
                    className="h-full rounded-full bg-[#374B3B] transition-all"
                    style={{ width: `${r.value}%` }}
                  />
                </div>
                <span className="text-right font-medium text-[#252A24]">{r.value}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {score.reasons.length > 0 && (
              <div className="rounded-lg bg-[#E9ECE2]/75 p-2.5">
                <p className="mb-1 flex items-center gap-1 font-medium text-[#374B3B]">
                  <CheckCircle2 className="h-3 w-3" /> Why it works
                </p>
                <ul className="space-y-0.5 text-[11px] text-[#4C5348]">
                  {score.reasons.map((r, i) => <li key={i}>• {r}</li>)}
                </ul>
              </div>
            )}
            {score.improvements.length > 0 && (
              <div className="rounded-lg bg-[#EDDBCB]/55 p-2.5">
                <p className="mb-1 flex items-center gap-1 font-medium text-[#7C553E]">
                  <AlertCircle className="h-3 w-3" /> Suggested refinements
                </p>
                <ul className="space-y-0.5 text-[11px] text-[#5A4735]">
                  {score.improvements.map((r, i) => <li key={i}>• {r}</li>)}
                </ul>
              </div>
            )}
          </div>

          {score.alternatives.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#374B3B]">Wardrobe-validated swaps</p>
              {score.alternatives.map((alt) => (
                <div
                  key={`${alt.replaceGarmentId}-${alt.withGarmentId}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] px-2.5 py-1.5 text-[11px]"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#252A24]">
                      Swap {alt.replaceGarmentName} → {alt.withGarmentName}
                    </span>
                    <span className="ml-1.5 text-[#374B3B]">(+{alt.scoreDelta} pts)</span>
                    <p className="text-[10px] text-[#666C61]">{alt.reason}</p>
                  </div>
                  {onSwapGarment && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[10px]"
                      onClick={() => onSwapGarment(alt.replaceGarmentId, alt.withGarmentId)}
                    >
                      <ArrowLeftRight className="h-3 w-3" /> Swap
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-[11px]"
              disabled={explaining}
              onClick={requestExplanation}
            >
              <Sparkles className="h-3 w-3" />
              {explaining ? "Explaining…" : "Explain score with AI"}
            </Button>
            <span className="text-[10px] text-[#7A8075]">{score.weatherNote}</span>
          </div>

          {aiExplanation && (
            <div className="rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] p-2.5 text-[11px] leading-relaxed text-[#374B3B]">
              <Badge variant={aiMode === "gemini" || aiMode === "openai" ? "sage" : "outline"} className="mb-1 text-[9px]">
                {aiMode === "gemini" ? "Gemini AI explanation" : aiMode === "openai" ? "OpenAI explanation" : "Deterministic explanation"}
              </Badge>
              <p>{aiExplanation}</p>
            </div>
          )}

          <p className="text-[10px] text-[#8D9288]">{score.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
