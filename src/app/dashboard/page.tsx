"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  CloudSun,
  Plus,
  Sparkles,
  CalendarDays,
  Shirt,
  AlertCircle,
  ArrowUpRight,
  Luggage,
  BarChart3,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { dateKey, formatMoney } from "@/lib/utils";
import { suggestOutfits } from "@/lib/engine";
import { scoreOutfit } from "@/lib/outfit-score";

export default function DashboardPage() {
  const { ready, state, weatherBusy, refreshWeather, saveOutfit, toast } = useStudio();
  const today = dateKey();

  const stats = useMemo(() => {
    const total = state.garments.length;
    const laundryCount = state.garments.filter((g) => g.laundry).length;
    const totalValue = state.garments.reduce((sum, g) => sum + (Number(g.price) || 0), 0);
    const unworn = state.garments.filter((g) => (g.wears || 0) === 0).length;
    return { total, laundryCount, totalValue, unworn };
  }, [state.garments]);

  const todaysPlan = state.planned_outfits.find((p) => p.planned_date === today);
  const todaysOutfit = todaysPlan
    ? state.outfits.find((o) => o.id === todaysPlan.outfit_id)
    : null;

  const dailySuggestion = useMemo(() => {
    return suggestOutfits(state.garments, {
      occasion: "Everyday",
      temp: state.weather?.temperature ?? null,
      culture: state.profile.culture_preference,
      colorSeason: state.profile.color_season,
      count: 1,
    })[0];
  }, [state.garments, state.weather?.temperature, state.profile.culture_preference, state.profile.color_season]);

  const dailyScore = useMemo(() => {
    const activeIds = todaysOutfit?.garment_ids || dailySuggestion?.garment_ids || [];
    if (!activeIds.length) return null;
    return scoreOutfit(activeIds, state.garments, {
      occasion: todaysOutfit?.occasion || dailySuggestion?.occasion || "Everyday",
      temp: state.weather?.temperature ?? null,
      culture: state.profile.culture_preference,
      colorSeason: state.profile.color_season,
    });
  }, [todaysOutfit, dailySuggestion, state.garments, state.weather?.temperature, state.profile.culture_preference, state.profile.color_season]);

  async function saveDailySuggestion() {
    if (!dailySuggestion) return;
    await saveOutfit({
      name: dailySuggestion.name,
      garment_ids: dailySuggestion.garment_ids,
      occasion: dailySuggestion.occasion,
      season: "All",
      culture: dailySuggestion.culture,
      reason: dailySuggestion.reason,
      notes: "",
      rating: null,
      favourite: false,
      source: "generator",
      canvas_layout: [],
      is_ai_generated: false,
    });
    toast("Saved today's pairing to your looks.", "success");
  }

  return (
    <AppShell
      title={state.profile.full_name ? `Good day, ${state.profile.full_name}` : "Your Style Studio"}
      subtitle="An editorial overview of your wardrobe, weather-aware pairings, and upcoming plans."
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/wardrobe">
              <Plus className="h-4 w-4" />
              Add clothing
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/stylist">
              <Sparkles className="h-4 w-4" />
              Ask stylist
            </Link>
          </Button>
        </>
      }
    >
      {!ready ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9]" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Row */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="editorial-card p-5">
              <p className="text-xs text-[#666C61]">Wardrobe pieces</p>
              <p className="mt-1.5 font-serif text-4xl font-medium text-[#252A24]">{stats.total}</p>
              <p className="mt-1 text-[11px] text-[#787E73]">{stats.total - stats.laundryCount} ready to wear</p>
            </div>
            <div className="editorial-card p-5">
              <p className="text-xs text-[#666C61]">Wardrobe value</p>
              <p className="mt-1.5 font-serif text-4xl font-medium text-[#252A24]">
                {formatMoney(stats.totalValue, state.profile.currency)}
              </p>
              <p className="mt-1 text-[11px] text-[#787E73]">Calculated from entered prices</p>
            </div>
            <div className="editorial-card p-5">
              <p className="text-xs text-[#666C61]">Saved outfits</p>
              <p className="mt-1.5 font-serif text-4xl font-medium text-[#252A24]">{state.outfits.length}</p>
              <p className="mt-1 text-[11px] text-[#787E73]">{state.wear_logs.length} wears logged</p>
            </div>
            <div className="editorial-card p-5">
              <p className="text-xs text-[#666C61]">Unworn items</p>
              <p className="mt-1.5 font-serif text-4xl font-medium text-[#252A24]">{stats.unworn}</p>
              <p className="mt-1 text-[11px] text-[#787E73]">
                {stats.laundryCount > 0 ? `${stats.laundryCount} in laundry` : "All items clean"}
              </p>
            </div>
          </section>

          {/* Hero Pair: Today's Edit + Weather */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="editorial-card p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={todaysOutfit ? "sage" : "sand"}>
                      {todaysOutfit ? "Planned for today" : "Suggested pairing"}
                    </Badge>
                    {dailyScore && (
                      <Badge variant={dailyScore.overall >= 75 ? "forest" : "outline"}>
                        Score {dailyScore.overall}/100 · {dailyScore.tier}
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-2 font-serif text-3xl font-medium text-[#252A24]">
                    {todaysOutfit?.name || dailySuggestion?.name || "Build your first outfit"}
                  </h2>
                </div>
                {dailySuggestion && !todaysOutfit && (
                  <Button variant="outline" size="sm" onClick={saveDailySuggestion}>
                    Save look
                  </Button>
                )}
              </div>

              {(todaysOutfit || dailySuggestion) ? (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(todaysOutfit?.garment_ids || dailySuggestion?.garment_ids || [])
                      .map((id) => state.garments.find((g) => g.id === id))
                      .filter((g): g is NonNullable<typeof g> => Boolean(g))
                      .map((g) => (
                        <div key={g.id} className="rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-2">
                          <GarmentVisual garment={g} className="h-32 w-full" />
                          <p className="mt-2 truncate text-xs font-medium text-[#252A24]">{g.name}</p>
                          <p className="text-[11px] text-[#666C61]">{g.color} · {g.category}</p>
                        </div>
                      ))}
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#666C61]">
                    {todaysOutfit?.reason || dailySuggestion?.reason}
                  </p>
                </>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-[#DDD9CE] p-8 text-center">
                  <Shirt className="mx-auto h-7 w-7 text-[#83887D]" />
                  <p className="mt-2 text-sm text-[#666C61]">
                    Add at least a top, bottom, and footwear (or an ethnic/dress piece) to see daily outfit edits.
                  </p>
                  <Button className="mt-4" size="sm" asChild>
                    <Link href="/wardrobe">Add wardrobe items</Link>
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 lg:col-span-4">
              <div className="editorial-card flex flex-1 flex-col justify-between bg-[#E9ECE2] p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374B3B]">
                      <CloudSun className="h-4 w-4" />
                      Local weather
                    </span>
                    <button
                      type="button"
                      onClick={() => refreshWeather()}
                      disabled={weatherBusy}
                      className="text-xs font-medium text-[#374B3B] underline underline-offset-4 cursor-pointer disabled:opacity-50"
                    >
                      {weatherBusy ? "Refreshing…" : "Refresh"}
                    </button>
                  </div>
                  {state.weather ? (
                    <>
                      <p className="mt-4 font-serif text-5xl font-medium text-[#252A24]">
                        {state.weather.temperature}°C
                      </p>
                      <p className="mt-1 text-sm text-[#4A5346]">
                        {state.weather.city}, {state.weather.country} · {state.weather.label}
                      </p>
                      <p className="mt-2 text-xs text-[#5E6659]">
                        {state.weather.temperature >= 29
                          ? "Favor breathable cotton, linen, khadi, or Chanderi silhouettes today."
                          : state.weather.temperature < 20
                          ? "Consider adding an unstructured blazer, knit, or Nehru jacket."
                          : "Mild conditions — ideal for effortless smart-casual or light layering."}
                      </p>
                    </>
                  ) : (
                    <div className="mt-4">
                      <p className="font-serif text-2xl text-[#252A24]">{state.profile.city}</p>
                      <p className="mt-1 text-xs text-[#5E6659]">
                        Pull live Open-Meteo temperature and forecast for weather-aware outfits.
                      </p>
                      <Button
                        size="sm"
                        className="mt-4"
                        onClick={() => refreshWeather()}
                        disabled={weatherBusy}
                      >
                        {weatherBusy ? "Checking weather…" : "Fetch live weather"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {stats.laundryCount > 0 && (
                <div className="flex items-start gap-3 rounded-2xl border border-[#E4CEBA] bg-[#EDDBCB]/55 p-4">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#7C553E]" />
                  <div className="text-xs text-[#4C4338]">
                    <p className="font-medium">
                      {stats.laundryCount} item{stats.laundryCount === 1 ? "" : "s"} in laundry
                    </p>
                    <p className="mt-0.5">
                      Excluded automatically from outfit suggestions until marked clean.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Quick Studio Actions */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { href: "/planner", icon: CalendarDays, title: "Weekly planner", desc: "Schedule upcoming looks and track wear history." },
              { href: "/travel", icon: Luggage, title: "Travel capsule", desc: "Build a destination packing list from owned pieces." },
              { href: "/analytics", icon: BarChart3, title: "Cost per wear", desc: "Inspect real usage, value, and unused items." },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="editorial-card group flex items-start justify-between p-5 transition-colors hover:bg-[#FFFDF9] hover:border-[#374B3B]/40"
                >
                  <div>
                    <Icon className="h-5 w-5 text-[#374B3B]" />
                    <h3 className="mt-3 font-serif text-2xl font-medium text-[#252A24]">{card.title}</h3>
                    <p className="mt-1 text-xs text-[#666C61]">{card.desc}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#8D9288] group-hover:text-[#374B3B]" />
                </Link>
              );
            })}
          </section>

          {/* Recent Additions */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-3xl font-medium text-[#252A24]">From your wardrobe</h2>
              <Link href="/wardrobe" className="text-xs font-medium text-[#374B3B] hover:underline">
                View all ({stats.total})
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
              {state.garments.slice(0, 6).map((g) => (
                <Link
                  key={g.id}
                  href="/wardrobe"
                  className="editorial-card group overflow-hidden p-2.5 transition-colors hover:border-[#374B3B]/40"
                >
                  <GarmentVisual garment={g} className="h-36 w-full" />
                  <p className="mt-2.5 truncate text-xs font-medium text-[#252A24]">{g.name}</p>
                  <p className="truncate text-[11px] text-[#666C61]">
                    {g.color} · {g.culture}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
