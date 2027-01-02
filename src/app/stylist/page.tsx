"use client";

import React, { useState } from "react";
import {
  Send,
  Sparkles,
  Bookmark,
  RefreshCw,
  CalendarPlus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { OutfitScoreCard } from "@/components/outfit-score-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";
import type { RecommendedOutfitDraft, StylistMessage } from "@/lib/types";
import { dateKey, uid } from "@/lib/utils";
import { suggestOutfits } from "@/lib/engine";

const QUICK_PROMPTS = [
  "What should I wear to an office presentation tomorrow?",
  "Style an Indian festive look for Diwali using my closet",
  "Create a relaxed Indo-western fusion brunch outfit",
  "What travels easily for a warm 3-day weekend trip?",
];

export default function StylistPage() {
  const {
    state,
    capabilities,
    appendStylistMessages,
    clearStylistHistory,
    saveOutfit,
    scheduleOutfit,
    addWishlistItem,
    addFeedback,
    toast,
  } = useStudio();

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState("");

  async function ask(questionText?: string) {
    const q = (questionText ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);

    const userMsg: StylistMessage = {
      id: uid(),
      role: "user",
      content: q,
      mode: "local",
      recommended_outfits: [],
      optional_purchases: [],
      created_at: new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          items: state.garments.map((g) => ({
            id: g.id,
            name: g.name,
            category: g.category,
            subcategory: g.subcategory,
            culture: g.culture,
            color: g.color,
            pattern: g.pattern,
            material: g.material,
            seasons: g.seasons,
            occasions: g.occasions,
            wears: g.wears,
            laundry: g.laundry,
            favourite: g.favourite,
          })),
          profile: {
            style_archetype: state.profile.style_archetype,
            culture_preference: state.profile.culture_preference,
            color_season: state.profile.color_season,
            budget_monthly: state.profile.budget_monthly,
            currency: state.profile.currency,
            body_fit_preference: state.profile.body_fit_preference,
          },
          weather: state.weather
            ? {
                city: state.weather.city,
                temperature: state.weather.temperature,
                label: state.weather.label,
              }
            : null,
          history: state.stylist_messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Stylist request failed.");
      }
      const data = await res.json();
      setFallbackNotice(data.mode === "local" && data.notice ? String(data.notice) : "");
      const assistantMsg: StylistMessage = {
        id: uid(),
        role: "assistant",
        content: String(data.text || "Here are your wardrobe-validated pairings."),
        mode: data.mode === "gemini" ? "gemini" : data.mode === "openai" ? "openai" : "local",
        recommended_outfits: Array.isArray(data.recommended_outfits) ? data.recommended_outfits : [],
        optional_purchases: Array.isArray(data.optional_purchases) ? data.optional_purchases : [],
        created_at: new Date().toISOString(),
      };
      await appendStylistMessages([userMsg, assistantMsg]);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not reach stylist.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDraft(draft: RecommendedOutfitDraft, scheduleToday = false) {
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
      source: "stylist",
      canvas_layout: [],
      is_ai_generated: draft.is_ai_generated,
    });
    await addFeedback({ outfit_id: saved.id, signal: "save" });
    if (scheduleToday) {
      await scheduleOutfit(dateKey(), saved.id, "all_day", draft.occasion);
      toast(`Saved & scheduled "${saved.name}" for today.`, "success");
    } else {
      toast(`Saved "${saved.name}".`, "success");
    }
  }

  async function handleRemix(draft: RecommendedOutfitDraft) {
    const remixed = suggestOutfits(state.garments, {
      occasion: draft.occasion,
      culture: draft.culture,
      excludeIds: [draft.garment_ids[0]],
      temp: state.weather?.temperature ?? null,
      count: 1,
    })[0];
    if (!remixed) {
      toast("Not enough alternate clean items to remix this look.", "info");
      return;
    }
    await handleSaveDraft({ ...remixed, name: `${draft.occasion} Remix` });
  }

  return (
    <AppShell
      title="AI personal stylist"
      subtitle="Conversational styling validated strictly against your available wardrobe. Optional shopping ideas are kept separate."
      actions={
        <>
          <Badge variant={capabilities.openaiConfigured ? "forest" : "sand"}>
            {capabilities.aiProvider === "gemini"
              ? "Gemini AI live"
              : capabilities.openaiConfigured
              ? "OpenAI API live"
              : "Local wardrobe engine"}
          </Badge>
          {state.stylist_messages.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearStylistHistory}>
              <Trash2 className="h-3.5 w-3.5" />
              Clear chat
            </Button>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation Column */}
        <div className="editorial-card flex flex-col p-5 lg:col-span-8">
          {fallbackNotice && (
            <div className="mb-3 rounded-xl border border-[#E4CEBA] bg-[#EDDBCB]/55 px-3.5 py-2 text-xs text-[#5A4735]">
              {fallbackNotice}
            </div>
          )}
          <div className="flex-1 space-y-5 overflow-y-auto pr-1" style={{ maxHeight: "62vh", minHeight: "360px" }}>
            {state.stylist_messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DFEBC3] text-[#374B3B]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-serif text-3xl font-medium text-[#252A24]">
                  What are you dressing for?
                </h2>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#666C61]">
                  {capabilities.openaiConfigured
                    ? `Connected to ${capabilities.aiProvider === "gemini" ? "Google Gemini" : "OpenAI"} server-side. Every garment ID returned is verified against your closet.`
                    : "No AI key is configured yet — responses run honestly via our deterministic local styling engine using your real garments and live weather."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => ask(prompt)}
                      className="rounded-full border border-[#DDD9CE] bg-[#F8F5EF] px-3.5 py-2 text-xs text-[#374B3B] hover:bg-[#E7ECE0] cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              state.stylist_messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === "user" ? "flex justify-end" : "space-y-4"}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#374B3B] text-[#FFFDF9]"
                        : "border border-[#E6E2D8] bg-[#F8F5EF] text-[#252A24]"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="mb-1.5 flex items-center gap-2">
                        <BrandLogo variant="symbol" className="h-3 w-auto" />
                        <span className="text-[11px] font-semibold text-[#374B3B]">{BRAND.aiName}</span>
                        <Badge variant={msg.mode === "gemini" || msg.mode === "openai" ? "sage" : "outline"} className="text-[10px]">
                          {msg.mode === "gemini" ? "Gemini AI" : msg.mode === "openai" ? "OpenAI" : "Local Rule Engine"}
                        </Badge>
                      </div>
                    )}
                    <p>{msg.content}</p>
                  </div>

                  {/* Owned Outfit Recommendations */}
                  {msg.recommended_outfits.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {msg.recommended_outfits.map((outfit) => {
                        const resolved = outfit.garment_ids
                          .map((id) => state.garments.find((g) => g.id === id))
                          .filter((g): g is NonNullable<typeof g> => Boolean(g));
                        if (!resolved.length) return null;
                        return (
                          <div key={outfit.id} className="rounded-xl border border-[#DDD9CE] bg-[#FFFDF9] p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-serif text-xl font-medium text-[#252A24]">{outfit.name}</p>
                                <p className="text-[11px] text-[#666C61]">
                                  {outfit.occasion} · {outfit.culture} · Owned items only
                                </p>
                              </div>
                              <Badge variant="sage">{outfit.harmony_score}% match</Badge>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              {resolved.slice(0, 4).map((g) => (
                                <div key={g.id} className="rounded-lg bg-[#F8F5EF] p-1.5">
                                  <GarmentVisual garment={g} className="h-24 w-full" />
                                  <p className="mt-1 truncate text-[10px] font-medium text-[#252A24]">{g.name}</p>
                                </div>
                              ))}
                            </div>
                            <p className="mt-2.5 text-[11px] leading-relaxed text-[#666C61]">{outfit.reason}</p>
                            <div className="mt-2.5">
                              <OutfitScoreCard
                                garmentIds={outfit.garment_ids}
                                wardrobe={state.garments}
                                occasion={outfit.occasion}
                                temp={state.weather?.temperature ?? null}
                                culture={outfit.culture}
                                colorSeason={state.profile.color_season}
                                feedback={state.feedback}
                                compact
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              <Button size="sm" onClick={() => handleSaveDraft(outfit)}>
                                <Bookmark className="h-3.5 w-3.5" />
                                Save
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => handleSaveDraft(outfit, true)}>
                                <CalendarPlus className="h-3.5 w-3.5" />
                                Wear today
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => handleRemix(outfit)}>
                                <RefreshCw className="h-3.5 w-3.5" />
                                Remix
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Separated Optional Purchases */}
                  {msg.optional_purchases.length > 0 && (
                    <div className="rounded-xl border border-[#E4CEBA] bg-[#EDDBCB]/35 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[#5A4735]">
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Optional additions (not in your wardrobe)
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {msg.optional_purchases.map((p, i) => (
                          <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFFDF9] p-2.5 text-xs">
                            <div>
                              <p className="font-medium text-[#252A24]">{p.title}</p>
                              <p className="text-[11px] text-[#666C61]">{p.reason}</p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                await addWishlistItem({
                                  name: p.title,
                                  category: p.category,
                                  culture: state.profile.culture_preference === "Indian" ? "Indian" : "Western",
                                  color: "Ivory",
                                  brand: "",
                                  target_price: 0,
                                  priority: "medium",
                                  source_url: "",
                                  notes: p.reason,
                                });
                                toast("Added to Wishlist.", "success");
                              }}
                            >
                              Save to wishlist
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
            className="mt-4 flex flex-col gap-2 border-t border-[#EAE6DC] pt-4 sm:flex-row"
          >
            <input
              id="stylist-prompt"
              name="stylist-prompt"
              aria-label="Ask WareRoom AI"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={600}
              enterKeyHint="send"
              placeholder="Ask WareRoom AI about an occasion, weather, or capsule remix…"
              className="editorial-input flex-1"
            />
            <Button type="submit" disabled={busy || !input.trim()} className="shrink-0">
              {busy ? "Styling…" : <><Send className="h-4 w-4" /> Send</>}
            </Button>
          </form>
        </div>

        {/* Context Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <div className="editorial-card p-5">
            <h3 className="font-serif text-2xl font-medium text-[#252A24]">Stylist context</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#666C61]">Available garments</dt>
                <dd className="font-medium">{state.garments.filter((g) => !g.laundry).length} clean</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666C61]">Style direction</dt>
                <dd className="font-medium">{state.profile.style_archetype}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666C61]">Wardrobe mix</dt>
                <dd className="font-medium">{state.profile.culture_preference}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666C61]">Colour season</dt>
                <dd className="font-medium">{state.profile.color_season || "Not set"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666C61]">Weather</dt>
                <dd className="font-medium">
                  {state.weather ? `${state.weather.city} ${state.weather.temperature}°C` : "Not fetched"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666C61]">AI daily limit</dt>
                <dd className="font-medium">{capabilities.aiDailyLimit} req/day</dd>
              </div>
            </dl>
          </div>

          <div className="editorial-card bg-[#E9ECE2] p-5 text-xs leading-relaxed text-[#3F483B]">
            <p className="font-medium text-[#252A24]">Hallucination guard active</p>
            <p className="mt-1.5">
              Every outfit ID suggested by the server is checked against your authenticated, clean
              wardrobe before display. Missing staples are never mixed into owned outfits.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
