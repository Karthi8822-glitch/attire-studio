"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { CURRENCIES, SEASON_PALETTES, STYLE_ARCHETYPES } from "@/lib/constants";
import type { CulturePreference, CurrencyCode } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";

export default function OnboardingPage() {
  const router = useRouter();
  const { state, updateProfile, refreshWeather, removeSampleGarments, toast } = useStudio();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.profile.full_name);
  const [styleArchetype, setStyleArchetype] = useState(state.profile.style_archetype);
  const [culture, setCulture] = useState<CulturePreference>(state.profile.culture_preference);
  const [city, setCity] = useState(state.profile.city);
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.currency);
  const [budget, setBudget] = useState(String(state.profile.budget_monthly));
  const [fit, setFit] = useState(state.profile.body_fit_preference);
  const [season, setSeason] = useState<string>(state.profile.color_season || "Soft Autumn");
  const [keepSample, setKeepSample] = useState(true);
  const [aiConsent, setAiConsent] = useState(state.profile.ai_consent);

  async function finish() {
    await updateProfile({
      full_name: name.trim(),
      style_archetype: styleArchetype,
      culture_preference: culture,
      city: city.trim() || "Coimbatore",
      currency,
      budget_monthly: Math.max(0, Number(budget) || 0),
      body_fit_preference: fit,
      color_season: season,
      ai_consent: aiConsent,
      onboarding_completed: true,
    });
    if (!keepSample) await removeSampleGarments();
    refreshWeather(city.trim() || "Coimbatore").catch(() => {});
    toast("Style profile ready. Welcome to your studio.", "success");
    router.push("/dashboard");
  }

  return (
    <div className="min-h-[100dvh] bg-[#F8F5EF] px-5 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center" aria-label={BRAND.name}>
            <BrandLogo variant="horizontal" tone="light" className="h-[20px] w-auto" priority />
          </Link>
          <span className="text-xs text-[#666C61]">Step {step + 1} of 4</span>
        </div>

        <div className="mb-8 flex gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx <= step ? "bg-[#374B3B]" : "bg-[#DDD9CE]"
              }`}
            />
          ))}
        </div>

        <div className="rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9] p-6 sm:p-9">
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-4xl font-medium text-[#252A24]">
                  Tell us about your style
                </h1>
                <p className="mt-2 text-sm text-[#666C61]">
                  Body-neutral preferences help us prioritize silhouettes and fabrics you love wearing.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#444A40]">Your name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="How should your studio greet you?"
                  className="editorial-input"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-medium text-[#444A40]">Style direction</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STYLE_ARCHETYPES.map((arch) => (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => setStyleArchetype(arch)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                        styleArchetype === arch
                          ? "border-[#374B3B] bg-[#E7ECE0] text-[#252A24]"
                          : "border-[#DDD9CE] bg-[#FFFDF9] text-[#5D6358] hover:bg-[#F4F0E7]"
                      }`}
                    >
                      {arch}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-medium text-[#444A40]">Preferred silhouette</label>
                <div className="flex flex-wrap gap-2">
                  {["Tailored", "Relaxed", "Oversized", "Fitted", "Draped"].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFit(option)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-medium cursor-pointer ${
                        fit === option
                          ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                          : "border-[#DDD9CE] text-[#51574D]"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-4xl font-medium text-[#252A24]">
                  Wardrobe mix & climate
                </h1>
                <p className="mt-2 text-sm text-[#666C61]">
                  {BRAND.name} adapts daily recommendations to Western, Indian, or fusion wardrobes and local weather.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(["Balanced", "Western", "Indian", "Fusion"] as CulturePreference[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setCulture(opt)}
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      culture === opt
                        ? "border-[#374B3B] bg-[#E7ECE0]"
                        : "border-[#DDD9CE] hover:bg-[#F4F0E7]"
                    }`}
                  >
                    <p className="font-serif text-xl font-medium text-[#252A24]">{opt}</p>
                    <p className="mt-1 text-xs text-[#666C61]">
                      {opt === "Balanced" && "Seamless mix of Western & Indian looks"}
                      {opt === "Western" && "Shirts, denim, blazers, dresses, tailoring"}
                      {opt === "Indian" && "Kurtas, sarees, lehengas, ethnic essentials"}
                      {opt === "Fusion" && "Indo-western capes, Nehru jackets, modern drapes"}
                    </p>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#444A40]">Home city (weather)</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} className="editorial-input" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#444A40]">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="editorial-input"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-4xl font-medium text-[#252A24]">
                  Colour season & budget
                </h1>
                <p className="mt-2 text-sm text-[#666C61]">
                  Pick a starting colour direction (refine anytime in Colour Analysis) and an intentional monthly shopping ceiling.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Object.entries(SEASON_PALETTES).map(([key, info]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSeason(key)}
                    className={`rounded-xl border p-4 text-left cursor-pointer ${
                      season === key
                        ? "border-[#374B3B] bg-[#E7ECE0]"
                        : "border-[#DDD9CE] hover:bg-[#F4F0E7]"
                    }`}
                  >
                    <p className="font-serif text-xl font-medium text-[#252A24]">{key}</p>
                    <p className="mt-1 text-xs text-[#666C61]">{info.undertone} undertone</p>
                  </button>
                ))}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#444A40]">
                  Monthly clothing budget ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="editorial-input"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-4xl font-medium text-[#252A24]">
                  Privacy & starting wardrobe
                </h1>
                <p className="mt-2 text-sm text-[#666C61]">
                  You stay in control of what data leaves your device and whether sample garments remain for testing.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#DDD9CE] bg-[#F8F5EF] p-4">
                <input
                  type="checkbox"
                  checked={keepSample}
                  onChange={(e) => setKeepSample(e.target.checked)}
                  className="mt-1 accent-[#374B3B]"
                />
                <span className="text-sm">
                  <strong className="font-medium text-[#252A24]">Keep 12 sample garments to explore</strong>
                  <span className="block text-xs text-[#666C61]">
                    Includes Western and Indian starter pieces (you can remove them in one click later).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#DDD9CE] bg-[#F8F5EF] p-4">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="mt-1 accent-[#374B3B]"
                />
                <span className="text-sm">
                  <strong className="font-medium text-[#252A24]">Allow AI metadata styling when configured</strong>
                  <span className="block text-xs text-[#666C61]">
                    Sends only garment metadata (never private wardrobe photos) to the configured server-side AI endpoint.
                  </span>
                </span>
              </label>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[#EAE6DC] pt-6">
            <Button
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 3 ? (
              <Button onClick={() => setStep((s) => Math.min(3, s + 1))}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={finish}>
                <Check className="h-4 w-4" />
                Enter {BRAND.name}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
