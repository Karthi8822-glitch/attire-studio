"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Shirt,
  Sparkles,
  Wand2,
  Palette,
  Layers,
  Bookmark,
  CalendarDays,
  Camera,
  Luggage,
  ShoppingBag,
  Heart,
  BarChart3,
  Users,
  Bell,
  UserCircle,
  ShieldCheck,
  Menu,
  X,
  CloudSun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStudio } from "@/components/providers/studio-provider";
import { Badge } from "@/components/ui/badge";

const NAV_GROUPS = [
  {
    label: "Atelier",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
      { href: "/stylist", label: "AI Stylist", icon: Sparkles },
      { href: "/generator", label: "Outfit Generator", icon: Wand2 },
      { href: "/studio", label: "Creation Studio", icon: Layers },
      { href: "/looks", label: "Saved Outfits", icon: Bookmark },
    ],
  },
  {
    label: "Planning & Style",
    items: [
      { href: "/planner", label: "Outfit Planner", icon: CalendarDays },
      { href: "/try-on", label: "Virtual Try-On", icon: Camera },
      { href: "/color-analysis", label: "Colour Analysis", icon: Palette },
      { href: "/travel", label: "Travel & Packing", icon: Luggage },
    ],
  },
  {
    label: "Discover & Insights",
    items: [
      { href: "/shopping", label: "Shopping Assistant", icon: ShoppingBag },
      { href: "/wishlist", label: "Wishlist", icon: Heart },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/community", label: "Community", icon: Users },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/profile", label: "Profile & Settings", icon: UserCircle },
      { href: "/privacy", label: "Privacy & Account", icon: ShieldCheck },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/wardrobe", label: "Closet", icon: Shirt },
  { href: "/stylist", label: "Stylist", icon: Sparkles },
  { href: "/planner", label: "Plan", icon: CalendarDays },
  { href: "/looks", label: "Looks", icon: Bookmark },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { state, mode, capabilities, weatherBusy, refreshWeather } = useStudio();

  const unreadCount = state.notifications.filter((n) => !n.is_read).length;

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Link href="/" className="group inline-flex items-baseline gap-0.5">
          <span className="font-serif text-[34px] font-semibold leading-none tracking-tight text-[#252A24]">
            attire
          </span>
          <span className="font-serif text-[34px] font-semibold leading-none text-[#7E9263]">.</span>
        </Link>
        <p className="mt-1 text-[10px] tracking-[0.2em] text-[#666C61] uppercase">
          Personal Style Studio
        </p>
      </div>

      <nav className="flex-1 space-y-3.5 overflow-y-auto px-3 pb-4" aria-label="Studio navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="mb-1 px-3 text-[10px] font-semibold tracking-[0.16em] text-[#83887D] uppercase">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-1.5 text-[13px] transition-colors",
                      active
                        ? "bg-[#E7ECE0] font-medium text-[#374B3B]"
                        : "text-[#51574D] hover:bg-[#F0ECE2] hover:text-[#252A24]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[#374B3B]" : "text-[#787E73]")} />
                      {item.label}
                    </span>
                    {item.href === "/notifications" && unreadCount > 0 && (
                      <span className="rounded-full bg-[#374B3B] px-1.5 py-0.5 text-[10px] font-medium text-[#FFFDF9]">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#E6E2D8] p-4">
        <Link
          href="/profile"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-[#F0ECE2]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DFEBC3] font-serif text-lg font-medium text-[#252A24]">
            {(state.profile.full_name || "A")[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#252A24]">
              {state.profile.full_name || "Your Studio"}
            </p>
            <p className="truncate text-[11px] text-[#666C61]">
              {mode === "supabase" ? "Cloud synced" : "Local workspace"} · {state.profile.city}
            </p>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-[#252A24]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-[#DDD9CE] bg-[#FFFDF9] lg:block">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#252A24]/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative h-full w-[272px] max-w-[82vw] border-r border-[#DDD9CE] bg-[#FFFDF9] shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-5 rounded-lg p-1.5 text-[#666C61] hover:bg-[#EAE7DC]"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#DDD9CE] bg-[#FFFDF9]/95 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-1.5 text-[#374B3B] hover:bg-[#F0ECE2]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/dashboard" className="font-serif text-2xl font-semibold tracking-tight text-[#252A24]">
            attire<span className="text-[#7E9263]">.</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={capabilities.openaiConfigured ? "sage" : "outline"} className="text-[10px]">
            {capabilities.openaiConfigured ? "AI Live" : "Local"}
          </Badge>
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative rounded-lg p-1.5 text-[#51574D] hover:bg-[#F0ECE2]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#374B3B]" />
            )}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="lg:pl-[248px]">
        {/* Desktop Status Bar */}
        <div className="hidden h-14 items-center justify-between border-b border-[#E6E2D8] bg-[#F8F5EF]/90 px-8 backdrop-blur lg:flex">
          <div className="flex items-center gap-2 text-xs text-[#666C61]">
            <Link href="/dashboard" className="hover:text-[#252A24]">
              Studio
            </Link>
            <span>/</span>
            <span className="font-medium text-[#252A24]">{title}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => refreshWeather()}
              disabled={weatherBusy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD9CE] bg-[#FFFDF9] px-3 py-1 text-xs text-[#4C5348] hover:bg-[#F0ECE2] disabled:opacity-50"
            >
              <CloudSun className="h-3.5 w-3.5 text-[#374B3B]" />
              {state.weather
                ? `${state.weather.city} ${state.weather.temperature}°C`
                : weatherBusy
                ? "Checking…"
                : `${state.profile.city} weather`}
            </button>
            <Badge variant={mode === "supabase" ? "sage" : "outline"}>
              {mode === "supabase" ? "Cloud DB" : "Local Mode"}
            </Badge>
            <Badge variant={capabilities.openaiConfigured ? "forest" : "sand"}>
              {capabilities.aiProvider === "gemini"
                ? "Gemini AI Connected"
                : capabilities.openaiConfigured
                ? "OpenAI Connected"
                : "Local Stylist Engine"}
            </Badge>
          </div>
        </div>

        <main className="mx-auto max-w-[1380px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <h1 className="font-serif text-[34px] font-medium leading-[1.08] tracking-tight text-[#252A24] sm:text-[42px]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 max-w-2xl text-sm text-[#666C61]">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
          </header>

          {children}

          <footer className="mt-14 border-t border-[#E6E2D8] pt-6 text-[11px] text-[#7A8075]">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <span>Attire Studio © 2027 · Thoughtful dressing, built privately.</span>
              <span>
                {capabilities.aiProvider === "gemini"
                  ? "Live Gemini AI stylist enabled server-side."
                  : capabilities.openaiConfigured
                  ? "Live OpenAI stylist enabled server-side."
                  : "Running deterministic local rules where AI keys are unconfigured."}
              </span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#DDD9CE] bg-[#FFFDF9]/95 px-1 pb-safe pt-1.5 backdrop-blur lg:hidden"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium",
                active ? "text-[#374B3B]" : "text-[#7A8075]"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-[#374B3B]")} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
