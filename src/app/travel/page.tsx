"use client";

import React, { useState } from "react";
import { Luggage, CloudSun, Trash2, CheckSquare, Square } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OCCASIONS } from "@/lib/constants";
import { buildTravelCapsule } from "@/lib/engine";
import { fetchWeatherForCity } from "@/lib/weather";
import type { CulturePreference, TripPlan } from "@/lib/types";
import { dateKey, uid } from "@/lib/utils";

export default function TravelPage() {
  const { state, saveTrip, togglePackedItem, deleteTrip, toast } = useStudio();
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState(dateKey());
  const [days, setDays] = useState("4");
  const [occasion, setOccasion] = useState("Travel");
  const [culture, setCulture] = useState<CulturePreference>(state.profile.culture_preference);
  const [activities, setActivities] = useState("Sightseeing, Dinner, Transit");
  const [tempOverride, setTempOverride] = useState("");
  const [busy, setBusy] = useState(false);

  async function buildTrip(e: React.FormEvent) {
    e.preventDefault();
    if (!destination.trim()) return;
    setBusy(true);
    let weatherSummary = null;
    let temp: number | null = tempOverride.trim() === "" ? null : Number(tempOverride);
    try {
      weatherSummary = await fetchWeatherForCity(destination.trim());
      if (temp === null) temp = weatherSummary.temperature;
    } catch {
      // Weather optional
    }

    const numDays = Math.max(1, Math.min(30, Number(days) || 3));
    const activityList = activities
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const { packing_items, day_itinerary } = buildTravelCapsule(state.garments, {
      destination: destination.trim(),
      days: numDays,
      occasion,
      temp,
      culture,
      activities: activityList,
    });

    const trip: TripPlan = {
      id: uid(),
      name: `${destination.trim()} · ${numDays}d`,
      destination: destination.trim(),
      country: weatherSummary?.country || "",
      start_date: startDate,
      days: numDays,
      occasion,
      activities: activityList,
      culture_preference: culture,
      expected_temp: temp,
      weather_summary: weatherSummary,
      packing_items,
      day_itinerary,
      notes: "",
      created_at: new Date().toISOString(),
    };

    await saveTrip(trip);
    setDestination("");
    setTempOverride("");
    setBusy(false);
    toast(`Created travel capsule for ${trip.destination}.`, "success");
  }

  return (
    <AppShell
      title="Travel & packing"
      subtitle="Build reusable capsule wardrobes sized to your destination forecast, trip length, and activities."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={buildTrip} className="editorial-card space-y-4 p-6 lg:col-span-4">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">Plan a trip</h2>
          <div>
            <label className="mb-1 block text-xs font-medium">Destination city *</label>
            <input
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Goa, Jaipur, London, Tokyo…"
              className="editorial-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Start date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="editorial-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Days</label>
              <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} className="editorial-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Occasion</label>
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="editorial-input">
                {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Style mix</label>
              <select value={culture} onChange={(e) => setCulture(e.target.value as CulturePreference)} className="editorial-input">
                {(["Balanced", "Western", "Indian", "Fusion"] as CulturePreference[]).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Activities (comma-separated)</label>
            <input value={activities} onChange={(e) => setActivities(e.target.value)} className="editorial-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Expected temp °C (optional override)</label>
            <input
              type="number"
              min={-40}
              max={55}
              value={tempOverride}
              onChange={(e) => setTempOverride(e.target.value)}
              placeholder="Auto-fetched if blank"
              className="editorial-input"
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            <Luggage className="h-4 w-4" />
            {busy ? "Building capsule…" : "Generate travel capsule"}
          </Button>
        </form>

        <div className="space-y-5 lg:col-span-8">
          {state.trips.length === 0 ? (
            <div className="editorial-card p-12 text-center">
              <Luggage className="mx-auto h-8 w-8 text-[#83887D]" />
              <p className="mt-3 font-serif text-2xl text-[#252A24]">No trips saved yet</p>
              <p className="mt-1 text-sm text-[#666C61]">
                Create a destination capsule to generate a reusable wardrobe checklist and daily itinerary.
              </p>
            </div>
          ) : (
            state.trips.map((trip) => {
              const packedCount = trip.packing_items.filter((p) => p.packed).length;
              return (
                <article key={trip.id} className="editorial-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-3xl font-medium text-[#252A24]">{trip.destination}</h3>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant="outline">{trip.days} days</Badge>
                        <Badge variant="sand">{trip.occasion}</Badge>
                        {trip.expected_temp !== null && (
                          <Badge variant="sage">
                            <CloudSun className="h-3 w-3" />
                            {Math.round(trip.expected_temp)}°C
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-[#374B3B]">
                        {packedCount}/{trip.packing_items.length} packed
                      </span>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => deleteTrip(trip.id)}
                        aria-label="Delete trip"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {trip.day_itinerary.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs font-medium text-[#444A40]">Suggested day-by-day outfits</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {trip.day_itinerary.map((d) => (
                          <div key={d.day} className="rounded-xl bg-[#F8F5EF] p-3 text-xs">
                            <p className="font-medium text-[#252A24]">Day {d.day} · {d.label}</p>
                            <p className="mt-0.5 text-[#666C61]">{d.outfit_name}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5">
                    <p className="mb-2 text-xs font-medium text-[#444A40]">Packing checklist</p>
                    <div className="divide-y divide-[#EAE6DC] rounded-xl border border-[#EAE6DC]">
                      {trip.packing_items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => togglePackedItem(trip.id, item.id, !item.packed)}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs hover:bg-[#F8F5EF] cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            {item.packed ? (
                              <CheckSquare className="h-4 w-4 text-[#374B3B]" />
                            ) : (
                              <Square className="h-4 w-4 text-[#8D9288]" />
                            )}
                            <span className={item.packed ? "line-through text-[#8D9288]" : "text-[#252A24]"}>
                              {item.custom_label}
                            </span>
                          </span>
                          <Badge variant={item.garment_id ? "default" : "outline"} className="text-[10px]">
                            {item.garment_id ? "Wardrobe" : "Essential"}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
