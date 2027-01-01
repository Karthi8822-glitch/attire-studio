"use client";

import React, { useMemo, useState } from "react";
import { Palette, Check } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GARMENT_COLORS } from "@/lib/constants";
import { computeColorAnalysis } from "@/lib/engine";

export default function ColorAnalysisPage() {
  const { state, saveColorAnalysis, toast } = useStudio();
  const [undertone, setUndertone] = useState<"Warm" | "Cool" | "Neutral" | "Olive">(
    state.color_analysis?.undertone || "Olive"
  );
  const [contrast, setContrast] = useState<"Low" | "Medium" | "High">(
    state.color_analysis?.contrast_level || "Medium"
  );
  const [depth, setDepth] = useState<"Light" | "Medium" | "Deep">(
    state.color_analysis?.value_depth || "Medium"
  );

  const active = state.color_analysis;

  const matchingGarments = useMemo(() => {
    if (!active) return [];
    return state.garments.filter((g) => active.recommended_colors.includes(g.color));
  }, [active, state.garments]);

  async function runAnalysis() {
    const result = computeColorAnalysis({
      undertone,
      contrast_level: contrast,
      value_depth: depth,
    });
    await saveColorAnalysis(result);
    toast(`Assigned ${result.season_palette} palette.`, "success");
  }

  return (
    <AppShell
      title="Personal colour analysis"
      subtitle="Identify your undertone and seasonal palette — and see which pieces in your closet harmonize instantly."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="editorial-card space-y-5 p-6 lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[#DDD9CE]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/color-atelier.jpg" alt="Fabric swatches on travertine table" className="h-44 w-full object-cover" />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#444A40]">Skin undertone</label>
            <div className="grid grid-cols-2 gap-2">
              {(["Warm", "Cool", "Neutral", "Olive"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUndertone(u)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    undertone === u ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]" : "border-[#DDD9CE] text-[#51574D]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#444A40]">Contrast between hair, eyes & skin</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Low", "Medium", "High"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setContrast(c)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    contrast === c ? "border-[#374B3B] bg-[#E7ECE0] text-[#252A24]" : "border-[#DDD9CE] text-[#51574D]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#444A40]">Overall value depth</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Light", "Medium", "Deep"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDepth(d)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    depth === d ? "border-[#374B3B] bg-[#E7ECE0] text-[#252A24]" : "border-[#DDD9CE] text-[#51574D]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <Button className="w-full" onClick={runAnalysis}>
            <Palette className="h-4 w-4" />
            Save my seasonal palette
          </Button>
        </div>

        <div className="space-y-6 lg:col-span-7">
          {active ? (
            <>
              <div className="editorial-card p-6">
                <Badge variant="sage">Your colour season</Badge>
                <h2 className="mt-2 font-serif text-4xl font-medium text-[#252A24]">{active.season_palette}</h2>
                <p className="mt-2 text-sm text-[#666C61]">{active.notes}</p>
                <p className="mt-2 text-xs text-[#374B3B]">
                  <strong>Recommended metals:</strong> {active.metal_recommendation}
                </p>

                <div className="mt-5">
                  <p className="mb-2 text-xs font-medium text-[#444A40]">Flattering hues</p>
                  <div className="flex flex-wrap gap-2">
                    {active.recommended_colors.map((c) => (
                      <div key={c} className="flex items-center gap-2 rounded-full border border-[#DDD9CE] bg-[#F8F5EF] px-3 py-1 text-xs">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-[#252A24]/15"
                          style={{ backgroundColor: GARMENT_COLORS[c] || "#999" }}
                        />
                        {c}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 text-xs font-medium text-[#666C61]">Use more sparingly near the face</p>
                  <div className="flex flex-wrap gap-2">
                    {active.avoid_colors.map((c) => (
                      <div key={c} className="flex items-center gap-2 rounded-full border border-[#E6E2D8] px-3 py-1 text-xs text-[#7A8075]">
                        <span
                          className="h-3 w-3 rounded-full opacity-75"
                          style={{ backgroundColor: GARMENT_COLORS[c] || "#999" }}
                        />
                        {c}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="editorial-card p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl font-medium text-[#252A24]">
                    Matches inside your wardrobe
                  </h3>
                  <Badge variant="outline">
                    <Check className="h-3 w-3" />
                    {matchingGarments.length} piece{matchingGarments.length === 1 ? "" : "s"}
                  </Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {matchingGarments.slice(0, 8).map((g) => (
                    <div key={g.id} className="rounded-xl bg-[#F8F5EF] p-2">
                      <GarmentVisual garment={g} className="h-24 w-full" />
                      <p className="mt-1 truncate text-[11px] font-medium">{g.name}</p>
                      <p className="text-[10px] text-[#666C61]">{g.color}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="editorial-card p-12 text-center">
              <Palette className="mx-auto h-8 w-8 text-[#83887D]" />
              <p className="mt-3 font-serif text-2xl text-[#252A24]">Discover your palette</p>
              <p className="mt-1 text-sm text-[#666C61]">
                Select your undertone, contrast, and depth on the left to unlock palette-matched outfit scoring.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
