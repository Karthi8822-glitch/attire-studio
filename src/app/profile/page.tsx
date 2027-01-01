"use client";

import React, { useEffect, useState } from "react";
import { Save, MapPin, Download, Smartphone, Laptop, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CURRENCIES, STYLE_ARCHETYPES } from "@/lib/constants";
import type { CulturePreference, CurrencyCode } from "@/lib/types";
import { searchCities, type CityCandidate } from "@/lib/weather";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function ProfilePage() {
  const { state, mode, capabilities, updateProfile, refreshWeather, toast } = useStudio();
  const [name, setName] = useState(state.profile.full_name);
  const [archetype, setArchetype] = useState(state.profile.style_archetype);
  const [culture, setCulture] = useState<CulturePreference>(state.profile.culture_preference);
  const [city, setCity] = useState(state.profile.city);
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.currency);
  const [budget, setBudget] = useState(String(state.profile.budget_monthly));
  const [fit, setFit] = useState(state.profile.body_fit_preference);
  const [reduceMotion, setReduceMotion] = useState(state.profile.reduce_motion);

  const [cityResults, setCityResults] = useState<CityCandidate[]>([]);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setName(state.profile.full_name);
    setArchetype(state.profile.style_archetype);
    setCulture(state.profile.culture_preference);
    setCity(state.profile.city);
    setCurrency(state.profile.currency);
    setBudget(String(state.profile.budget_monthly));
    setFit(state.profile.body_fit_preference);
    setReduceMotion(state.profile.reduce_motion);
  }, [state.profile]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await updateProfile({
      full_name: name.trim(),
      style_archetype: archetype,
      culture_preference: culture,
      city: city.trim() || "Coimbatore",
      currency,
      budget_monthly: Math.max(0, Number(budget) || 0),
      body_fit_preference: fit,
      reduce_motion: reduceMotion,
    });
    toast("Preferences saved.", "success");
  }

  async function lookupCity() {
    try {
      const list = await searchCities(city);
      setCityResults(list);
      if (!list.length) toast("No matching cities found.", "info");
    } catch {
      toast("City geocoding unavailable.", "error");
    }
  }

  return (
    <AppShell
      title="Profile & settings"
      subtitle="Personalize styling defaults, location weather, connected integrations, and PWA installation."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={save} className="editorial-card space-y-4 p-6 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium">Style preferences</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Display name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="editorial-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Style direction</label>
              <select value={archetype} onChange={(e) => setArchetype(e.target.value)} className="editorial-input">
                {STYLE_ARCHETYPES.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Wardrobe culture mix</label>
              <select value={culture} onChange={(e) => setCulture(e.target.value as CulturePreference)} className="editorial-input">
                {(["Balanced", "Western", "Indian", "Fusion"] as CulturePreference[]).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Fit preference</label>
              <select value={fit} onChange={(e) => setFit(e.target.value)} className="editorial-input">
                {["Tailored", "Relaxed", "Oversized", "Fitted", "Draped"].map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="editorial-input">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Monthly budget ({currency})</label>
              <input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className="editorial-input" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Home city (for live Open-Meteo weather)</label>
            <div className="flex gap-2">
              <input value={city} onChange={(e) => setCity(e.target.value)} className="editorial-input" />
              <Button type="button" variant="outline" onClick={lookupCity}>
                <MapPin className="h-4 w-4" />
                Find
              </Button>
            </div>
            {cityResults.length > 0 && (
              <div className="mt-2 divide-y divide-[#EAE6DC] rounded-xl border border-[#DDD9CE] bg-[#F8F5EF]">
                {cityResults.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={async () => {
                      setCity(c.name);
                      setCityResults([]);
                      await updateProfile({
                        city: c.name,
                        country: c.country,
                        latitude: c.latitude,
                        longitude: c.longitude,
                      });
                      await refreshWeather(c.name);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#EAE6DC] cursor-pointer"
                  >
                    <span>{c.name}{c.admin1 ? `, ${c.admin1}` : ""}</span>
                    <span className="text-[#666C61]">{c.country}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#4C5348] cursor-pointer">
            <input
              type="checkbox"
              checked={reduceMotion}
              onChange={(e) => setReduceMotion(e.target.checked)}
              className="accent-[#374B3B]"
            />
            Reduce UI animations
          </label>

          <Button type="submit">
            <Save className="h-4 w-4" />
            Save preferences
          </Button>
        </form>

        <div className="space-y-5 lg:col-span-5">
          {/* Integration Status */}
          <div className="editorial-card p-6">
            <h2 className="font-serif text-2xl font-medium">Connected integrations</h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li className="flex items-center justify-between">
                <span>Storage & Auth (Supabase)</span>
                <Badge variant={mode === "supabase" ? "sage" : capabilities.supabaseConfigured ? "sand" : "outline"}>
                  {mode === "supabase" ? "Connected" : capabilities.supabaseConfigured ? "Ready to sign in" : "Local Mode"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>AI Stylist ({capabilities.aiProvider === "gemini" ? "Gemini AI" : "OpenAI API"})</span>
                <Badge variant={capabilities.openaiConfigured ? "sage" : "outline"}>
                  {capabilities.aiProvider === "gemini"
                    ? `Gemini (${capabilities.aiModel || "connected"})`
                    : capabilities.openaiConfigured
                    ? "Connected"
                    : "Local Rule Engine"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Weather (Open-Meteo)</span>
                <Badge variant="sage"><CheckCircle2 className="h-3 w-3" /> Live</Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Virtual Try-On Model</span>
                <Badge variant={capabilities.tryonConfigured ? "sage" : "outline"}>
                  {capabilities.tryonConfigured ? "Configured" : "Local Simulation"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Google Calendar OAuth</span>
                <Badge variant={capabilities.googleCalendarConfigured ? "sage" : "outline"}>
                  {capabilities.googleCalendarConfigured ? "Configured" : ".ics Export"}
                </Badge>
              </li>
            </ul>
          </div>

          {/* PWA Install */}
          <div className="editorial-card p-6">
            <h2 className="font-serif text-2xl font-medium">Install Attire Studio</h2>
            <p className="mt-1 text-xs text-[#666C61]">
              Add Attire Studio as a standalone app. Shared service-worker caches never store private API responses or clothing photos.
            </p>
            {installEvent && (
              <Button
                className="mt-4 w-full"
                onClick={async () => {
                  await installEvent.prompt();
                  setInstallEvent(null);
                }}
              >
                <Download className="h-4 w-4" />
                Install app now
              </Button>
            )}
            <div className="mt-4 space-y-2.5 text-xs text-[#4C5348]">
              <div className="flex gap-2">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
                <p><strong>iOS Safari:</strong> Tap Share → Add to Home Screen. <strong>Android Chrome:</strong> Menu → Install App.</p>
              </div>
              <div className="flex gap-2">
                <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
                <p><strong>macOS / Windows:</strong> Click the install icon in Chrome/Edge address bar, or Safari File → Add to Dock.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
