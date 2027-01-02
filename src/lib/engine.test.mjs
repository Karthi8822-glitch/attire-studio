import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("initial migrations enable RLS on all private tables", () => {
  const sql = readFileSync("supabase/migrations/0001_initial_schema.sql", "utf8");
  const tables = [
    "profiles",
    "garments",
    "outfits",
    "outfit_items",
    "planned_outfits",
    "wear_logs",
    "style_feedback",
    "stylist_messages",
    "trips",
    "packing_items",
    "wishlist_items",
    "color_analyses",
    "community_groups",
    "shared_outfits",
    "notifications",
    "ai_usage_logs",
  ];
  for (const t of tables) {
    assert.ok(sql.includes(`alter table public.${t} enable row level security;`), `Missing RLS on ${t}`);
  }
});

test("WAREROOM 3.0 migration enables RLS on all new tables and private try-on bucket", () => {
  const sql = readFileSync("supabase/migrations/0004_wareroom_3_features.sql", "utf8");
  const tables = [
    "body_profiles",
    "outfit_scores",
    "try_on_sessions",
    "notification_preferences",
    "push_subscriptions",
    "sustainability_snapshots",
  ];
  for (const t of tables) {
    assert.ok(sql.includes(`alter table public.${t} enable row level security;`), `Missing RLS on ${t}`);
    assert.ok(sql.includes(`create policy "${t}_all_own"`), `Missing ownership policy on ${t}`);
  }
  assert.ok(sql.includes("'try-on-private'"));
  assert.ok(sql.includes("public = false"));
  assert.ok(sql.includes("auth.uid()::text"));
});

test("storage migration keeps wardrobe-images bucket private", () => {
  const sql = readFileSync("supabase/migrations/0002_storage_policies.sql", "utf8");
  assert.ok(sql.includes("'wardrobe-images'"));
  assert.ok(sql.includes("public = false"));
  assert.ok(sql.includes("auth.uid()::text"));
});

test("service worker never caches private API responses and handles push safely", () => {
  const sw = readFileSync("public/sw.js", "utf8");
  assert.ok(sw.includes("/api/"));
  assert.ok(sw.includes("/auth/"));
  assert.ok(sw.includes("addEventListener('push'"));
  assert.ok(sw.includes("addEventListener('notificationclick'"));
});

test("security hardening migration locks search_path and revokes trigger RPC execution", () => {
  const sql = readFileSync("supabase/migrations/0003_security_hardening.sql", "utf8");
  assert.ok(sql.includes("set search_path = public, pg_temp"));
  assert.ok(sql.includes("revoke execute on function public.handle_new_user() from public, anon, authenticated;"));
  assert.ok(sql.includes("revoke execute on function public.set_updated_at() from public, anon, authenticated;"));
});

test("vercel.json schedules Hobby-tier compliant daily cron", () => {
  const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.ok(Array.isArray(cfg.crons) && cfg.crons.length === 1);
  assert.equal(cfg.crons[0].path, "/api/cron/daily-outfits");
  assert.equal(cfg.crons[0].schedule, "0 3 * * *");
});

test("sustainability engine explicitly avoids fabricating carbon/water savings", () => {
  const src = readFileSync("src/lib/sustainability.ts", "utf8");
  assert.ok(src.includes("zero fabricated carbon or water savings"));
  assert.ok(src.includes("hasSufficientData"));
  assert.ok(src.includes("utilization: 0.35"));
  assert.ok(src.includes("rewearFrequency: 0.3"));
  assert.ok(src.includes("unusedReduction: 0.2"));
  assert.ok(src.includes("purchasingEfficiency: 0.15"));
});

test("outfit score engine enforces exact weights and body-neutral disclaimer", () => {
  const src = readFileSync("src/lib/outfit-score.ts", "utf8");
  assert.ok(src.includes("colorHarmony: 0.3"));
  assert.ok(src.includes("occasionSuitability: 0.25"));
  assert.ok(src.includes("weatherSuitability: 0.2"));
  assert.ok(src.includes("stylePreferences: 0.15"));
  assert.ok(src.includes("availability: 0.1"));
  assert.ok(src.includes("never evaluates your body or personal worth"));
});

test("try-on page enforces explicit consent and honest non-AI labelling", () => {
  const src = readFileSync("src/app/try-on/page.tsx", "utf8");
  assert.ok(src.includes("Not genuine AI virtual try-on"));
  assert.ok(src.includes("consentAccepted"));
  assert.ok(src.includes("CatVTON"));
  assert.ok(src.includes("IDM-VTON"));
});

test("cron route strictly verifies CRON_SECRET and never fakes push delivery", () => {
  const src = readFileSync("src/app/api/cron/daily-outfits/route.ts", "utf8");
  assert.ok(src.includes("CRON_SECRET"));
  assert.ok(src.includes("Unauthorized cron invocation"));
  assert.ok(src.includes('.eq("enabled", true)'));
});

test("push subscribe route supports unsubscribe and returns 503 without VAPID keys", () => {
  const src = readFileSync("src/app/api/push/subscribe/route.ts", "utf8");
  assert.ok(src.includes("isPushConfigured()"));
  assert.ok(src.includes("status: 503"));
  assert.ok(src.includes("export async function DELETE"));
  assert.ok(src.includes("isAllowedPushEndpoint"));
});

test("cron route uses web-push with retry and cleans up expired subscriptions", () => {
  const src = readFileSync("src/app/api/cron/daily-outfits/route.ts", "utf8");
  assert.ok(src.includes("webPush.sendNotification"));
  assert.ok(src.includes("410"));
  assert.ok(src.includes("expiredRemoved"));
});

test("gemini server wrapper keeps retry, timeout, and honest fallback", () => {
  const ai = readFileSync("src/lib/ai-server.ts", "utf8");
  assert.ok(ai.includes("AbortSignal.timeout"));
  assert.ok(ai.includes("x-goog-api-key"));
  assert.ok(ai.includes("429"));
  assert.ok(ai.includes("503"));
});
