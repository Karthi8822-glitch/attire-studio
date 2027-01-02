"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ArrowRight, Sparkles, Clock, Smartphone, Info, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OCCASIONS } from "@/lib/constants";
import {
  DEFAULT_NOTIFICATION_PREFS,
  buildDailyOutfitNotification,
  detectPushEnvironment,
  type NotificationPreferences,
} from "@/lib/notifications-engine";
import { dateKey, formatShortDate } from "@/lib/utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    view[i] = rawData.charCodeAt(i);
  }
  return buffer;
}

const PREFS_STORAGE_KEY = "wareroom-notification-prefs-v1";
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMEZONES = ["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "America/Los_Angeles", "Asia/Singapore", "Asia/Dubai"];

export default function NotificationsPage() {
  const {
    ready,
    mode,
    authUser,
    state,
    capabilities,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    toast,
  } = useStudio();

  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const [pushEnv, setPushEnv] = useState<ReturnType<typeof detectPushEnvironment>>({
    supported: false,
    permission: "unsupported",
    isIos: false,
    isStandalone: false,
    needsIosInstall: false,
  });
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    setPushEnv(detectPushEnvironment());
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) setPrefs((prev) => ({ ...prev, ...JSON.parse(saved) }));
    } catch {
      // ignore storage errors
    }
    if (mode !== "supabase" || !authUser) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    (async () => {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", authUser.id)
        .maybeSingle();
      if (!error && data) {
        setPrefs((prev) => ({
          ...prev,
          enabled: Boolean(data.enabled),
          reminder_time: String(data.reminder_time || prev.reminder_time),
          timezone: String(data.timezone || prev.timezone),
          preferred_days: Array.isArray(data.preferred_days) ? data.preferred_days : prev.preferred_days,
          default_occasion: String(data.default_occasion || prev.default_occasion),
          use_weather: Boolean(data.use_weather),
          use_calendar_events: Boolean(data.use_calendar_events),
          push_enabled: Boolean(data.push_enabled),
          last_sent_key: data.last_sent_key ? String(data.last_sent_key) : null,
        }));
      }
    })();
  }, [mode, authUser]);

  async function savePrefs() {
    const next = { ...prefs, updated_at: new Date().toISOString() };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.from("notification_preferences").upsert({
          user_id: authUser.id,
          enabled: next.enabled,
          reminder_time: next.reminder_time,
          timezone: next.timezone,
          preferred_days: next.preferred_days,
          default_occasion: next.default_occasion,
          use_weather: next.use_weather,
          use_calendar_events: next.use_calendar_events,
          push_enabled: next.push_enabled,
        });
        if (error) {
          toast("Saved locally, but cloud sync failed. Check database permissions.", "error");
          return;
        }
        toast("Notification preferences synced to cloud.", "success");
        return;
      }
    }
    toast("Notification preferences saved.", "success");
  }

  function toggleDay(day: number) {
    setPrefs((p) => ({
      ...p,
      preferred_days: p.preferred_days.includes(day)
        ? p.preferred_days.filter((d) => d !== day)
        : [...p.preferred_days, day].sort((a, b) => a - b),
    }));
  }

  async function requestPushPermission() {
    if (!pushEnv.supported) {
      toast("Web Push is not supported in this browser.", "error");
      return;
    }
    if (pushEnv.needsIosInstall) {
      toast("On iPhone/iPad, add WAREROOM to your Home Screen first to enable push notifications.", "info");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushEnv(detectPushEnvironment());
      if (perm !== "granted") {
        toast("Notification permission was not granted.", "info");
        return;
      }
      if (!capabilities.pushConfigured) {
        setPrefs((p) => ({ ...p, push_enabled: false }));
        toast(
          "Browser permission granted. Server VAPID push keys are not configured yet, so background push delivery is unavailable — in-app recommendations remain active.",
          "info"
        );
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: capabilities.vapidPublicKey
          ? urlBase64ToUint8Array(capabilities.vapidPublicKey)
          : undefined,
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("Server subscription rejected.");
      setPrefs((p) => ({ ...p, push_enabled: true }));
      toast("Web Push subscription saved.", "success");
    } catch {
      toast("Could not activate Web Push on this device.", "error");
    }
  }

  async function unsubscribePush() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
      setPrefs((p) => ({ ...p, push_enabled: false }));
      toast("Unsubscribed from browser push notifications.", "info");
    } catch {
      toast("Could not unsubscribe right now.", "error");
    }
  }

  function generateDailySuggestionNow() {
    const today = dateKey();
    const dedupKey = `${today}@${prefs.timezone}`;
    const plannedToday = prefs.use_calendar_events
      ? state.planned_outfits.find((p) => p.planned_date === today) || null
      : null;

    const notif = buildDailyOutfitNotification({
      garments: state.garments,
      plannedToday,
      temp: prefs.use_weather ? state.weather?.temperature ?? null : null,
      culture: state.profile.culture_preference,
      colorSeason: state.profile.color_season,
      occasion: prefs.default_occasion,
      dedupKey,
    });

    if (!notif) {
      toast("Add at least 2 clean garments to generate a daily recommendation.", "info");
      return;
    }
    addNotification(notif);
    setPrefs((p) => ({ ...p, last_sent_key: dedupKey }));
    toast("Generated today's in-app outfit recommendation.", "success");
  }

  const visibleNotifs = state.notifications.filter((n) => !dismissedIds.includes(n.id));
  const unread = visibleNotifs.filter((n) => !n.is_read).length;

  return (
    <AppShell
      title="Notifications & daily edits"
      subtitle="Configure timezone-aware daily outfit reminders, manage Web Push permissions, and review your recommendation history."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={generateDailySuggestionNow}>
            <Sparkles className="h-4 w-4" />
            Generate today&apos;s edit
          </Button>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-4 w-4" />
              Mark all read ({unread})
            </Button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Preferences Panel */}
        <section className="editorial-card space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-medium">
              <Clock className="h-4 w-4 text-[#374B3B]" /> Daily reminders
            </h2>
            <label htmlFor="notif-enabled" className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                id="notif-enabled"
                name="notif-enabled"
                type="checkbox"
                checked={prefs.enabled}
                onChange={(e) => setPrefs((p) => ({ ...p, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[#374B3B]"
              />
              {prefs.enabled ? "Enabled" : "Off"}
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="notif-time" className="mb-1 block text-xs font-medium">Preferred time</label>
              <input
                id="notif-time"
                name="notif-time"
                type="time"
                value={prefs.reminder_time}
                onChange={(e) => setPrefs((p) => ({ ...p, reminder_time: e.target.value }))}
                className="editorial-input"
              />
            </div>
            <div>
              <label htmlFor="notif-timezone" className="mb-1 block text-xs font-medium">Time zone</label>
              <select
                id="notif-timezone"
                name="notif-timezone"
                value={prefs.timezone}
                onChange={(e) => setPrefs((p) => ({ ...p, timezone: e.target.value }))}
                className="editorial-input"
              >
                {TIMEZONES.map((tz) => <option key={tz}>{tz}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="notif-occasion" className="mb-1 block text-xs font-medium">Default occasion</label>
            <select
              id="notif-occasion"
              name="notif-occasion"
              value={prefs.default_occasion}
              onChange={(e) => setPrefs((p) => ({ ...p, default_occasion: e.target.value }))}
              className="editorial-input"
            >
              {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>

          <div>
            <p id="notif-days-label" className="mb-1.5 block text-xs font-medium">Preferred days</p>
            <div role="group" aria-labelledby="notif-days-label" className="flex flex-wrap gap-1.5">
              {DAY_LABELS.map((label, idx) => {
                const active = prefs.preferred_days.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active
                        ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                        : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 text-xs text-[#4C5348]">
            <label htmlFor="notif-weather" className="flex items-center gap-2 cursor-pointer">
              <input
                id="notif-weather"
                name="notif-weather"
                type="checkbox"
                checked={prefs.use_weather}
                onChange={(e) => setPrefs((p) => ({ ...p, use_weather: e.target.checked }))}
                className="accent-[#374B3B]"
              />
              Factor in local weather forecast
            </label>
            <label htmlFor="notif-calendar" className="flex items-center gap-2 cursor-pointer">
              <input
                id="notif-calendar"
                name="notif-calendar"
                type="checkbox"
                checked={prefs.use_calendar_events}
                onChange={(e) => setPrefs((p) => ({ ...p, use_calendar_events: e.target.checked }))}
                className="accent-[#374B3B]"
              />
              Check scheduled outfit planner events
            </label>
          </div>

          <Button size="sm" onClick={savePrefs} className="w-full">
            <Save className="h-3.5 w-3.5" /> Save reminder preferences
          </Button>

          {/* Web Push & Hosting Plan Transparency */}
          <div className="space-y-2.5 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-3.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium text-[#252A24]">
                <Smartphone className="h-3.5 w-3.5 text-[#374B3B]" /> Web Push status
              </span>
              <Badge variant={capabilities.pushConfigured && pushEnv.permission === "granted" ? "sage" : "outline"}>
                {capabilities.pushConfigured && pushEnv.permission === "granted"
                  ? "Active"
                  : pushEnv.permission === "denied"
                  ? "Blocked"
                  : "In-app only"}
              </Badge>
            </div>
            {pushEnv.needsIosInstall && (
              <p className="text-[#7C553E]">
                iPhone &amp; iPad require installing WAREROOM to your Home Screen (Share → Add to Home Screen) before iOS enables Web Push.
              </p>
            )}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1 text-[11px]" onClick={requestPushPermission}>
                Enable push
              </Button>
              {prefs.push_enabled && (
                <Button size="sm" variant="ghost" className="text-[11px]" onClick={unsubscribePush}>
                  Unsubscribe
                </Button>
              )}
            </div>
            <p className="flex items-start gap-1.5 text-[10px] text-[#666C61]">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              Vercel Hobby cron runs once daily (<code className="rounded bg-[#EAE6DC] px-1">0 3 * * *</code> UTC) with scheduling jitter — exact-minute delivery is not guaranteed on free tiers. Sensitive personal info is excluded from notification previews.
            </p>
          </div>
        </section>

        {/* Notification Centre */}
        <section className="lg:col-span-7">
          {visibleNotifs.length === 0 ? (
            <div className="editorial-card p-12 text-center">
              <Bell className="mx-auto h-7 w-7 text-[#83887D]" />
              <p className="mt-3 font-serif text-2xl text-[#252A24]">You&apos;re all caught up</p>
              <p className="mt-1 text-xs text-[#666C61]">Generate today&apos;s outfit edit anytime using the button above.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EAE6DC] rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9]">
              {visibleNotifs.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                    !n.is_read ? "bg-[#E9ECE2]/55" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[#252A24]">{n.title}</p>
                      <Badge variant={!n.is_read ? "sage" : "outline"} className="text-[10px]">
                        {n.category}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#666C61]">{n.body}</p>
                    <p className="mt-1 text-[10px] text-[#8D9288]" suppressHydrationWarning>
                      {ready ? formatShortDate(n.created_at) : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!n.is_read && (
                      <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id)}>
                        Mark read
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDismissedIds((prev) => [...prev, n.id])}
                    >
                      Dismiss
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={n.href} onClick={() => markNotificationRead(n.id)}>
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
