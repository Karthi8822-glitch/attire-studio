"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Shirt,
  CloudSun,
  CalendarDays,
  Palette,
  Luggage,
  BarChart3,
  ShieldCheck,
  ChevronDown,
  Check,
  ArrowUpRight,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";

const SHOWCASES = [
  {
    key: "western",
    label: "Everyday Western",
    title: "Quietly tailored from morning to dinner",
    copy: "Pair crisp ivory linen, sand pleated trousers, and an unstructured olive wool blazer with espresso loafers. WAREROOM tracks wear counts and suggests effortless swaps when items are in laundry.",
    image: "/images/flatlay-western.jpg",
    tags: ["Ivory Linen", "Sand Trousers", "Olive Blazer", "22°C Mild"],
  },
  {
    key: "indian",
    label: "Modern Indian",
    title: "Heritage craftsmanship, thoughtfully styled",
    copy: "Organize Chanderi kurtas, silk sarees, dupattas, Nehru jackets, and juttis right alongside your everyday denim. Filter by festive, puja, wedding, or Indo-western fusion in one tap.",
    image: "/images/flatlay-indian.jpg",
    tags: ["Chanderi Kurta", "Sage Organza", "Festive Edit", "Fusion Ready"],
  },
  {
    key: "color",
    label: "Colour Harmony",
    title: "Dress within your natural undertone",
    copy: "Discover your seasonal colour palette and see immediately which existing pieces harmonize together before buying anything new.",
    image: "/images/color-atelier.jpg",
    tags: ["Soft Autumn", "Undertone Match", "Zero Guesswork", "Capsule Ready"],
  },
];

const STEPS = [
  {
    step: "01",
    title: "Digitize your closet",
    body: "Upload photos in bulk, snap garments with your camera, clean light backgrounds locally, and let smart tagging organize your Western and Indian wardrobe.",
  },
  {
    step: "02",
    title: "Set your context",
    body: "Choose your occasion, live Open-Meteo city forecast, cultural styling preference, and personal colour season.",
  },
  {
    step: "03",
    title: "Wear, plan & refine",
    body: "Generate valid outfit pairings strictly from garments you own, schedule them onto your calendar, pack travel capsules, and learn your true cost per wear.",
  },
];

const FEATURES = [
  {
    icon: Shirt,
    title: "Private digital wardrobe",
    body: "Track category, fabric, pattern, season, occasion, brand, laundry status, purchase price, and wear counts in a private encrypted workspace.",
  },
  {
    icon: Sparkles,
    title: "Wardrobe-first AI stylist",
    body: "Every recommended outfit validates garment IDs against your actual available closet. Optional shopping ideas are always separated.",
  },
  {
    icon: CloudSun,
    title: "Live weather awareness",
    body: "Integrated Open-Meteo forecasts adapt layering advice for your city and upcoming travel itinerary without guesswork.",
  },
  {
    icon: CalendarDays,
    title: "Weekly & monthly planner",
    body: "Plan outfits ahead, log daily wears, view history calendars, and export .ics schedules whenever you prefer.",
  },
  {
    icon: Luggage,
    title: "Travel capsule builder",
    body: "Generate reusable packing checklists and day-by-day outfit plans sized to your destination weather and activities.",
  },
  {
    icon: BarChart3,
    title: "Real closet analytics",
    body: "Calculate genuine cost per wear, unused pieces, category and colour distribution, and monthly expenditure from your logged data.",
  },
  {
    icon: Palette,
    title: "Personal colour studio",
    body: "Explore undertone, contrast, and seasonal palettes matched straight back to items already hanging in your wardrobe.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by default",
    body: "Wardrobes and clothing photos stay strictly private. Row Level Security isolates every account, and community sharing is opt-in.",
  },
];

const FAQS = [
  {
    q: "Do I need to pay or connect an AI API key to start?",
    a: "No. WAREROOM runs immediately in Local Mode with deterministic wardrobe styling, color harmony scoring, live Open-Meteo weather, analytics, and travel capsules. When a server configures Google Gemini (or OpenAI) API credentials, live WareRoom AI conversational styling activates automatically.",
  },
  {
    q: "Does WAREROOM support both Indian and Western wardrobes?",
    a: "Yes. Categories and subcategories include everyday Western tailoring alongside Indian essentials such as kurtas, sarees, lehengas, dupattas, Nehru jackets, sherwanis, anarkalis, juttis, and Indo-western fusion edits.",
  },
  {
    q: "Are my wardrobe photos shared publicly?",
    a: "Never by default. Private clothing images live inside user-scoped Supabase storage buckets with Row Level Security. Only outfits you explicitly publish appear inside opt-in community circles.",
  },
  {
    q: "Are virtual try-on previews a physical fit guarantee?",
    a: "No. Any virtual try-on view is explicitly labeled as a generated style visualization to help you evaluate colour and silhouette pairing — never a physical sizing or fit guarantee.",
  },
  {
    q: "Can I install WAREROOM as an app on my phone or desktop?",
    a: "Yes. WAREROOM is a Progressive Web App (PWA) installable on iOS, Android, macOS, and Windows browsers that support home-screen or desktop installation. Private authenticated API data is never cached in shared caches.",
  },
];

export default function LandingPage() {
  const [activeShowcase, setActiveShowcase] = useState("western");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const current = SHOWCASES.find((s) => s.key === activeShowcase) || SHOWCASES[0];

  return (
    <div className="min-h-[100dvh] bg-[#F8F5EF] text-[#252A24]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#DDD9CE]/80 bg-[#F8F5EF]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <Link href="/" className="inline-flex items-center shrink-0" aria-label={BRAND.name}>
            <BrandLogo variant="horizontal" tone="light" className="h-[19px] sm:h-[22px] w-auto max-w-[175px] sm:max-w-none" priority />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#51574D] md:flex">
            <a href="#showcase" className="hover:text-[#252A24]">Lookbook</a>
            <a href="#how-it-works" className="hover:text-[#252A24]">How it works</a>
            <a href="#features" className="hover:text-[#252A24]">Capabilities</a>
            <a href="#faq" className="hover:text-[#252A24]">FAQ</a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="sm" asChild className="px-2.5 sm:px-3">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild className="px-3 sm:px-4">
              <Link href="/dashboard">Open</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:pb-24 lg:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="lg:col-span-6"
        >
          <Badge variant="sage" className="mb-5 px-3 py-1 text-xs">
            {BRAND.tagline}
          </Badge>
          <h1 className="font-serif text-[42px] font-medium leading-[1.03] tracking-tight text-[#252A24] sm:text-[62px] lg:text-[68px]">
            Wear more of what you already own.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5D6358] sm:text-lg">
            {BRAND.name} brings calm, editorial organization to your Western and Indian wardrobe —
            pairing weather-aware {BRAND.aiName} styling, colour analysis, travel capsules, and honest
            closet analytics inside one private space.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link href="/signup">
                Create free studio
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/dashboard">Explore local workspace</Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#666C61]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#374B3B]" /> Private by default
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#374B3B]" /> Western & Indian wardrobes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#374B3B]" /> Installable PWA
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-[22px] border border-[#DDD9CE] bg-[#FFFDF9] p-3">
            <div className="overflow-hidden rounded-[16px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-editorial.jpg"
                alt="Curated capsule wardrobe of ivory linen, olive wool blazer, and sand trousers hanging on a brass rail"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
            <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-[#666C61]">
              <span>Autumn / Everyday Capsule Edit</span>
              <span className="font-medium text-[#374B3B]">100% owned pieces</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Interactive Lookbook Showcase */}
      <section id="showcase" className="border-y border-[#DDD9CE] bg-[#FFFDF9] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-serif text-[36px] font-medium leading-tight text-[#252A24] sm:text-[44px]">
                Built for how you actually dress.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#666C61]">
                Switch between everyday tailoring, festive Indian ensembles, and seasonal colour pairings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {SHOWCASES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveShowcase(s.key)}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    activeShowcase === s.key
                      ? "bg-[#374B3B] text-[#FFFDF9]"
                      : "border border-[#DDD9CE] bg-[#F8F5EF] text-[#51574D] hover:bg-[#EAE6DC]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#E6E2D8] bg-[#F8F5EF] p-5 lg:grid-cols-12 lg:p-8">
            <div className="overflow-hidden rounded-xl border border-[#DDD9CE] lg:col-span-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.image}
                alt={current.title}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 lg:pl-4">
              <div className="flex flex-wrap gap-2">
                {current.tags.map((t) => (
                  <Badge key={t} variant="sand">{t}</Badge>
                ))}
              </div>
              <h3 className="mt-5 font-serif text-3xl font-medium leading-snug text-[#252A24]">
                {current.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5D6358]">{current.copy}</p>
              <div className="mt-6">
                <Button variant="outline" asChild>
                  <Link href="/stylist">Try the stylist studio</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-serif text-[36px] font-medium leading-tight text-[#252A24] sm:text-[44px]">
            How {BRAND.name} works
          </h2>
          <p className="mt-2 text-sm text-[#666C61]">
            From snapping a single shirt to planning an entire wedding week or international trip.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item) => (
            <div key={item.step} className="rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9] p-7">
              <span className="font-serif text-3xl text-[#7E9263]">{item.step}</span>
              <h3 className="mt-4 font-serif text-2xl font-medium text-[#252A24]">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#666C61]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-y border-[#DDD9CE] bg-[#FFFDF9] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-[36px] font-medium leading-tight text-[#252A24] sm:text-[44px]">
              Quietly comprehensive tools
            </h2>
            <p className="mt-2 text-sm text-[#666C61]">
              Every screen serves real clothing ownership — no invented prices, no cluttered feeds, no fake AI badges.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-xl border border-[#E6E2D8] bg-[#F8F5EF] p-5">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#DFEBC3] text-[#374B3B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-medium text-[#252A24]">{f.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#666C61]">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <h2 className="text-center font-serif text-[36px] font-medium text-[#252A24] sm:text-[44px]">
          Frequently asked questions
        </h2>
        <div className="mt-10 divide-y divide-[#DDD9CE] rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9]">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="p-5 sm:px-7">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left font-medium text-[#252A24] cursor-pointer"
                aria-expanded={openFaq === idx}
              >
                <span className="text-sm sm:text-base">{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#666C61] transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-sm leading-relaxed text-[#666C61]">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[22px] border border-[#374B3B] bg-[#374B3B] p-8 text-[#FFFDF9] sm:p-12 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <BrandLogo variant="horizontal" tone="dark" className="mb-5 h-[22px] w-auto" />
            <h2 className="font-serif text-[34px] font-medium leading-tight sm:text-[44px]">
              Begin your digital wardrobe today.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DFEBC3]">
              Start immediately in your browser or install {BRAND.name} to your phone and laptop.
              Connect your Supabase account whenever you want private multi-device cloud sync.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="accent" size="lg" asChild>
              <Link href="/signup">Sign up free</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-[#DFEBC3]/40 bg-transparent text-[#FFFDF9] hover:bg-[#FFFDF9]/10"
              asChild
            >
              <Link href="/profile">
                <Download className="h-4 w-4" />
                Install app
              </Link>
            </Button>
          </div>
        </div>
      </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#DDD9CE] bg-[#FFFDF9] py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 text-xs text-[#666C61] sm:flex-row sm:items-center sm:px-8">
          <div>
            <BrandLogo variant="horizontal" tone="light" className="h-[19px] w-auto" />
            <p className="mt-2">{BRAND.tagline} AI personal stylist & digital wardrobe.</p>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/dashboard" className="hover:text-[#252A24]">Dashboard</Link>
            <Link href="/onboarding" className="hover:text-[#252A24]">Onboarding</Link>
            <Link href="/privacy" className="hover:text-[#252A24]">Privacy</Link>
            <Link href="/login" className="hover:text-[#252A24]">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
