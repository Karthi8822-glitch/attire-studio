"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Save, MapPin, CheckCircle2, Ruler, Trash2, Sparkles, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { InstallAppCard } from "@/components/install-app-prompt";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { COLOR_NAMES, CURRENCIES, STYLE_ARCHETYPES } from "@/lib/constants";
import {
  DEFAULT_BODY_PROFILE,
  buildStyleGuidance,
  clearBodyMeasurements,
  convertBodyProfileUnits,
  type BodyStyleProfile,
  type MeasurementUnit,
} from "@/lib/body-profile";
import type { CulturePreference, CurrencyCode } from "@/lib/types";
import { searchCities, type CityCandidate } from "@/lib/weather";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const BODY_STORAGE_KEY = "wareroom-body-profile-v1";
const CUT_OPTIONS = ["V-neck", "Mandarin collar", "Crew neck", "Camp collar", "A-line", "Straight cut", "Pleated", "Wrap"];
const COMFORT_OPTIONS = ["Breathable fabrics", "High-rise waistbands", "Stretch ease", "Unstructured shoulders", "No tight collars"];

export default function ProfilePage() {
  const { state, mode, authUser, capabilities, updateProfile, refreshWeather, toast } = useStudio();
  const [name, setName] = useState(state.profile.full_name);
  const [archetype, setArchetype] = useState(state.profile.style_archetype);
  const [culture, setCulture] = useState<CulturePreference>(state.profile.culture_preference);
  const [city, setCity] = useState(state.profile.city);
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.currency);
  const [budget, setBudget] = useState(String(state.profile.budget_monthly));
  const [fit, setFit] = useState(state.profile.body_fit_preference);
  const [reduceMotion, setReduceMotion] = useState(state.profile.reduce_motion);
  const [cityResults, setCityResults] = useState<CityCandidate[]>([]);

  // Private Body & Style Profile (optional)
  const [body, setBody] = useState<BodyStyleProfile>(DEFAULT_BODY_PROFILE);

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
    try {
      const saved = localStorage.getItem(BODY_STORAGE_KEY);
      if (saved) setBody((prev) => ({ ...prev, ...JSON.parse(saved) }));
    } catch {
      // ignore
    }
    if (mode !== "supabase" || !authUser) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    (async () => {
      const { data, error } = await supabase
        .from("body_profiles")
        .select("*")
        .eq("user_id", authUser.id)
        .maybeSingle();
      if (!error && data) {
        setBody((prev) => ({
          ...prev,
          unit: data.unit === "in" ? "in" : "cm",
          height: data.height !== null ? Number(data.height) : null,
          shoulder: data.shoulder !== null ? Number(data.shoulder) : null,
          chest: data.chest !== null ? Number(data.chest) : null,
          waist: data.waist !== null ? Number(data.waist) : null,
          hip: data.hip !== null ? Number(data.hip) : null,
          inseam: data.inseam !== null ? Number(data.inseam) : null,
          preferred_size: String(data.preferred_size || ""),
          preferred_fit: String(data.preferred_fit || prev.preferred_fit),
          favourite_colors: Array.isArray(data.favourite_colors) ? data.favourite_colors : [],
          preferred_cuts: Array.isArray(data.preferred_cuts) ? data.preferred_cuts : [],
          culture_style_notes: data.culture_style_notes || prev.culture_style_notes,
          comfort_preferences: Array.isArray(data.comfort_preferences) ? data.comfort_preferences : [],
          styling_goals: Array.isArray(data.styling_goals) ? data.styling_goals : [],
          updated_at: data.updated_at ? String(data.updated_at) : undefined,
        }));
      }
    })();
  }, [mode, authUser]);

  const guidance = useMemo(() => buildStyleGuidance({ ...body, preferred_fit: fit }), [body, fit]);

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

  async function saveBodyProfile() {
    const next: BodyStyleProfile = {
      ...body,
      preferred_fit: fit,
      updated_at: new Date().toISOString(),
    };
    setBody(next);
    try {
      localStorage.setItem(BODY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.from("body_profiles").upsert({
          user_id: authUser.id,
          unit: next.unit,
          height: next.height,
          shoulder: next.shoulder,
          chest: next.chest,
          waist: next.waist,
          hip: next.hip,
          inseam: next.inseam,
          preferred_size: next.preferred_size,
          preferred_fit: next.preferred_fit,
          favourite_colors: next.favourite_colors,
          preferred_cuts: next.preferred_cuts,
          culture_style_notes: next.culture_style_notes,
          comfort_preferences: next.comfort_preferences,
          styling_goals: next.styling_goals,
        });
        if (error) {
          toast("Saved locally, but cloud sync failed. Check database permissions.", "error");
          return;
        }
        toast("Private body & style profile synced to cloud.", "success");
        return;
      }
    }
    toast("Private body & style profile saved locally.", "success");
  }

  function handleUnitSwitch(unit: MeasurementUnit) {
    setBody((prev) => convertBodyProfileUnits(prev, unit));
  }

  async function handleDeleteMeasurements() {
    const cleared = clearBodyMeasurements(body);
    setBody(cleared);
    try {
      localStorage.setItem(BODY_STORAGE_KEY, JSON.stringify(cleared));
    } catch {
      // ignore
    }
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from("body_profiles")
          .update({
            height: null,
            shoulder: null,
            chest: null,
            waist: null,
            hip: null,
            inseam: null,
            preferred_size: "",
          })
          .eq("user_id", authUser.id);
      }
    }
    toast("Measurement data deleted.", "info");
  }

  function toggleArrayField(field: "favourite_colors" | "preferred_cuts" | "comfort_preferences", val: string) {
    setBody((prev) => {
      const exists = prev[field].includes(val);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== val) : [...prev[field], val],
      };
    });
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

  const numField = (key: "height" | "shoulder" | "chest" | "waist" | "hip" | "inseam", label: string) => (
    <div>
      <label htmlFor={`body-${key}`} className="mb-1 block text-xs font-medium">
        {label} ({body.unit})
      </label>
      <input
        id={`body-${key}`}
        name={`body-${key}`}
        type="number"
        step="0.1"
        min={0}
        max={body.unit === "cm" ? 280 : 110}
        value={body[key] ?? ""}
        onChange={(e) => {
          const raw = e.target.value.trim();
          setBody((prev) => ({
            ...prev,
            [key]: raw === "" ? null : Math.max(0, Number(raw)),
          }));
        }}
        placeholder="Optional"
        className="editorial-input"
      />
    </div>
  );

  return (
    <AppShell
      title="Profile & settings"
      subtitle="Personalize styling defaults, private optional body measurements, location weather, connected integrations, and PWA installation."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={save} className="editorial-card space-y-4 p-6 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium">Style preferences</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-xs font-medium">Display name</label>
              <input id="profile-name" name="profile-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="editorial-input" />
            </div>
            <div>
              <label htmlFor="profile-archetype" className="mb-1 block text-xs font-medium">Style direction</label>
              <select id="profile-archetype" name="profile-archetype" value={archetype} onChange={(e) => setArchetype(e.target.value)} className="editorial-input">
                {STYLE_ARCHETYPES.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="profile-culture" className="mb-1 block text-xs font-medium">Wardrobe culture mix</label>
              <select id="profile-culture" name="profile-culture" value={culture} onChange={(e) => setCulture(e.target.value as CulturePreference)} className="editorial-input">
                {(["Balanced", "Western", "Indian", "Fusion"] as CulturePreference[]).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="profile-fit" className="mb-1 block text-xs font-medium">Preferred fit</label>
              <select id="profile-fit" name="profile-fit" value={fit} onChange={(e) => setFit(e.target.value)} className="editorial-input">
                {["Tailored", "Relaxed", "Oversized", "Fitted", "Draped"].map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="profile-currency" className="mb-1 block text-xs font-medium">Currency</label>
              <select id="profile-currency" name="profile-currency" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="editorial-input">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="profile-budget" className="mb-1 block text-xs font-medium">Monthly budget ({currency})</label>
              <input id="profile-budget" name="profile-budget" type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className="editorial-input" />
            </div>
          </div>

          <div>
            <label htmlFor="profile-city" className="mb-1 block text-xs font-medium">Home city (for live Open-Meteo weather)</label>
            <div className="flex gap-2">
              <input id="profile-city" name="profile-city" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className="editorial-input" />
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

          <label htmlFor="profile-reduce-motion" className="flex items-center gap-2 text-xs text-[#4C5348] cursor-pointer">
            <input
              id="profile-reduce-motion"
              name="profile-reduce-motion"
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
          <div className="editorial-card p-6">
            <h2 className="font-serif text-2xl font-medium">Connected integrations</h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li className="flex items-center justify-between">
                <span>Storage &amp; Auth (Supabase)</span>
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
                  {capabilities.tryonConfigured ? "Configured" : "2D Local Preview"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Daily Push Notifications</span>
                <Badge variant={capabilities.pushConfigured ? "sage" : "outline"}>
                  {capabilities.pushConfigured ? "VAPID Configured" : "In-App Only"}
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

          <InstallAppCard />
        </div>
      </div>

      {/* Private Personal Body & Style Profile */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="editorial-card space-y-5 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-medium">
                <Ruler className="h-4 w-4 text-[#374B3B]" /> Private body &amp; style profile
              </h2>
              <p className="mt-0.5 text-xs text-[#666C61]">
                Completely optional &amp; private. Never inferred from photos or shared publicly.
              </p>
            </div>
            <div className="flex rounded-full border border-[#DDD9CE] bg-[#F8F5EF] p-0.5 text-xs">
              {(["cm", "in"] as MeasurementUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitSwitch(u)}
                  className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                    body.unit === u ? "bg-[#374B3B] text-[#FFFDF9]" : "text-[#51574D]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {numField("height", "Height")}
            {numField("shoulder", "Shoulder")}
            {numField("chest", "Chest / Bust")}
            {numField("waist", "Waist")}
            {numField("hip", "Hip")}
            {numField("inseam", "Inseam")}
          </div>

          <div>
            <label htmlFor="body-preferred-size" className="mb-1 block text-xs font-medium">Preferred clothing size (optional)</label>
            <input
              id="body-preferred-size"
              name="body-preferred-size"
              value={body.preferred_size}
              onChange={(e) => setBody((p) => ({ ...p, preferred_size: e.target.value }))}
              placeholder="e.g. M, 32, UK 10"
              className="editorial-input max-w-xs"
            />
          </div>

          <div>
            <p id="body-colors-label" className="mb-1.5 block text-xs font-medium">Favourite colours</p>
            <div role="group" aria-labelledby="body-colors-label" className="flex flex-wrap gap-1.5">
              {COLOR_NAMES.slice(0, 14).map((c) => {
                const active = body.favourite_colors.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleArrayField("favourite_colors", c)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]" : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p id="body-cuts-label" className="mb-1.5 block text-xs font-medium">Preferred cuts &amp; necklines</p>
            <div role="group" aria-labelledby="body-cuts-label" className="flex flex-wrap gap-1.5">
              {CUT_OPTIONS.map((c) => {
                const active = body.preferred_cuts.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleArrayField("preferred_cuts", c)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active ? "border-[#374B3B] bg-[#DFEBC3] text-[#252A24]" : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p id="body-comfort-label" className="mb-1.5 block text-xs font-medium">Comfort preferences</p>
            <div role="group" aria-labelledby="body-comfort-label" className="flex flex-wrap gap-1.5">
              {COMFORT_OPTIONS.map((c) => {
                const active = body.comfort_preferences.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleArrayField("comfort_preferences", c)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active ? "border-[#374B3B] bg-[#E7ECE0] text-[#374B3B]" : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#EAE6DC] pt-4">
            <Button type="button" onClick={saveBodyProfile}>
              <Save className="h-4 w-4" /> Save body &amp; style profile
            </Button>
            <Button type="button" variant="danger" onClick={handleDeleteMeasurements}>
              <Trash2 className="h-4 w-4" /> Delete measurement data
            </Button>
          </div>
        </div>

        {/* Positive Body-Neutral Styling Guidance */}
        <div className="editorial-card space-y-4 bg-[#F8F5EF] p-6 lg:col-span-5">
          <h3 className="flex items-center gap-2 font-serif text-2xl font-medium">
            <Sparkles className="h-4 w-4 text-[#374B3B]" /> Tailored styling guidance
          </h3>

          <div className="space-y-3 text-xs text-[#444A40]">
            <div>
              <p className="font-semibold text-[#252A24]">Silhouettes &amp; proportions</p>
              <ul className="mt-1 space-y-1">
                {guidance.silhouettes.map((s, i) => <li key={i}>• {s}</li>)}
                {guidance.proportions.slice(0, 1).map((s, i) => <li key={`p${i}`}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#252A24]">Shirt cuts &amp; trouser fits</p>
              <ul className="mt-1 space-y-1">
                {guidance.shirtCuts.slice(0, 2).map((s, i) => <li key={i}>• {s}</li>)}
                {guidance.trouserFits.slice(0, 2).map((s, i) => <li key={`t${i}`}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#252A24]">Indian &amp; Western pairings</p>
              <ul className="mt-1 space-y-1">
                <li>• <strong>Indian:</strong> {guidance.indianOutfits[0]}</li>
                <li>• <strong>Western:</strong> {guidance.westernOutfits[0]}</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#252A24]">Colour combinations</p>
              <ul className="mt-1 space-y-1">
                {guidance.colorCombinations.map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#E4CEBA] bg-[#EDDBCB]/45 p-3 text-[11px] text-[#5A4735]">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{guidance.disclaimer}</p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
