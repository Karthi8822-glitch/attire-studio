"use client";

import React, { useState } from "react";
import { Wand2, Lock, Unlock, Bookmark, CalendarPlus, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { OutfitScoreCard } from "@/components/outfit-score-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OCCASIONS } from "@/lib/constants";
import { suggestOutfits } from "@/lib/engine";
import type { CulturePreference, RecommendedOutfitDraft } from "@/lib/types";
import { dateKey } from "@/lib/utils";

export default function GeneratorPage() {
  const { state, saveOutfit, scheduleOutfit, addFeedback, toast } = useStudio();
  const [occasion, setOccasion] = useState("Everyday");
  const [culture, setCulture] = useState<CulturePreference>(state.profile.culture_preference);
  const [tempInput, setTempInput] = useState<string>(
    state.weather ? String(state.weather.temperature) : ""
  );
  const [keyword, setKeyword] = useState("");
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [results, setResults] = useState<RecommendedOutfitDraft[]>(() =>
    suggestOutfits(state.garments, {
      occasion: "Everyday",
      temp: state.weather?.temperature ?? null,
      culture: state.profile.culture_preference,
      colorSeason: state.profile.color_season,
      count: 4,
    })
  );

  function generate(shuffleExclude: string[] = []) {
    const temp = tempInput.trim() === "" ? null : Number(tempInput);
    const next = suggestOutfits(state.garments, {
      occasion,
      temp: Number.isFinite(temp) ? temp : null,
      keyword,
      culture,
      lockedIds,
      excludeIds: [...excludedIds, ...shuffleExclude],
      feedback: state.feedback,
      colorSeason: state.profile.color_season,
      count: 4,
    });
    setResults(next);
    if (!next.length) toast("Not enough clean items to complete an outfit with those locks.", "info");
  }

  function toggleLock(id: string) {
    setLockedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setExcludedIds((prev) => prev.filter((x) => x !== id));
  }

  async function saveDraft(draft: RecommendedOutfitDraft, scheduleToday = false) {
    const saved = await saveOutfit({
      name: draft.name,
      garment_ids: draft.garment_ids,
      occasion: draft.occasion,
      season: "All",
      culture: draft.culture,
      reason: draft.reason,
      notes: "",
      rating: null,
      favourite: false,
      source: "generator",
      canvas_layout: [],
      is_ai_generated: false,
    });
    if (scheduleToday) {
      await scheduleOutfit(dateKey(), saved.id, "all_day", draft.occasion);
      toast(`Saved & scheduled "${saved.name}" for today.`, "success");
    } else {
      toast(`Saved "${saved.name}" to your looks.`, "success");
    }
  }

  return (
    <AppShell
      title="Outfit generator"
      subtitle="Lock a hero garment, tune occasion and weather, and cycle through balanced Western, Indian, or fusion pairings."
    >
      <div className="editorial-card mb-6 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="gen-occasion" className="mb-1 block text-xs font-medium">Occasion</label>
            <select id="gen-occasion" name="gen-occasion" value={occasion} onChange={(e) => setOccasion(e.target.value)} className="editorial-input">
              {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="gen-culture" className="mb-1 block text-xs font-medium">Style mix</label>
            <select
              id="gen-culture"
              name="gen-culture"
              value={culture}
              onChange={(e) => setCulture(e.target.value as CulturePreference)}
              className="editorial-input"
            >
              {(["Balanced", "Western", "Indian", "Fusion"] as CulturePreference[]).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gen-temp" className="mb-1 block text-xs font-medium">Temp °C (optional)</label>
            <input
              id="gen-temp"
              name="gen-temp"
              type="number"
              min={-50}
              max={60}
              value={tempInput}
              onChange={(e) => setTempInput(e.target.value)}
              placeholder="e.g. 24"
              className="editorial-input"
            />
          </div>
          <div>
            <label htmlFor="gen-keyword" className="mb-1 block text-xs font-medium">Fabric / keyword</label>
            <input
              id="gen-keyword"
              name="gen-keyword"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Linen, kurta, olive…"
              className="editorial-input"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button className="w-full" onClick={() => generate()}>
              <Wand2 className="h-4 w-4" />
              Generate
            </Button>
          </div>
        </div>

        {/* Anchor Garment Locking */}
        <div className="mt-4 border-t border-[#EAE6DC] pt-4">
          <div className="mb-2 flex items-center justify-between text-xs text-[#666C61]">
            <span>Lock specific pieces to build outfits around ({lockedIds.length} locked)</span>
            {lockedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setLockedIds([])}
                className="font-medium text-[#374B3B] underline cursor-pointer"
              >
                Clear locks
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {state.garments.filter((g) => !g.laundry).map((g) => {
              const locked = lockedIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleLock(g.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                    locked
                      ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                      : "border-[#DDD9CE] bg-[#F8F5EF] text-[#51574D]"
                  }`}
                >
                  {locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3 opacity-50" />}
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Output Grid */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD9CE] bg-[#FFFDF9] p-12 text-center text-sm text-[#666C61]">
          Add more clean items to your wardrobe or clear locked filters to generate combinations.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {results.map((draft) => {
            const garments = draft.garment_ids
              .map((id) => state.garments.find((g) => g.id === id))
              .filter((g): g is NonNullable<typeof g> => Boolean(g));
            return (
              <article key={draft.id} className="editorial-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#252A24]">{draft.name}</h2>
                    <p className="text-xs text-[#666C61]">{draft.occasion} · {draft.culture}</p>
                  </div>
                  <Badge variant="sage">{draft.harmony_score}% harmony</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {garments.map((g) => (
                    <div key={g.id} className="rounded-xl bg-[#F8F5EF] p-2">
                      <GarmentVisual garment={g} className="h-28 w-full" />
                      <p className="mt-1.5 truncate text-[11px] font-medium text-[#252A24]">{g.name}</p>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#666C61]">{draft.reason}</p>

                <div className="mt-3">
                  <OutfitScoreCard
                    garmentIds={draft.garment_ids}
                    wardrobe={state.garments}
                    occasion={draft.occasion}
                    temp={tempInput.trim() === "" ? state.weather?.temperature ?? null : Number(tempInput)}
                    culture={draft.culture}
                    colorSeason={state.profile.color_season}
                    feedback={state.feedback}
                    compact
                    onSwapGarment={(replaceId, withId) => {
                      setResults((prev) =>
                        prev.map((item) =>
                          item.id === draft.id
                            ? {
                                ...item,
                                garment_ids: item.garment_ids.map((id) =>
                                  id === replaceId ? withId : id
                                ),
                              }
                            : item
                        )
                      );
                      toast("Swapped garment and recalculated outfit score.", "success");
                    }}
                    onFeedback={(signal) => {
                      addFeedback({ signal, context: { source: "generator", occasion: draft.occasion } });
                      toast(signal === "like" ? "Thanks — saved positive feedback." : "Noted — we'll adjust future pairings.", "info");
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => saveDraft(draft)}>
                    <Bookmark className="h-3.5 w-3.5" />
                    Save look
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => saveDraft(draft, true)}>
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Schedule today
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => generate([draft.garment_ids[0]])}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Shuffle
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
