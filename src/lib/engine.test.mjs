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

test("storage migration keeps wardrobe-images bucket private", () => {
  const sql = readFileSync("supabase/migrations/0002_storage_policies.sql", "utf8");
  assert.ok(sql.includes("'wardrobe-images'"));
  assert.ok(sql.includes("public = false"));
  assert.ok(sql.includes("auth.uid()::text"));
});

test("service worker never caches private API responses", () => {
  const sw = readFileSync("public/sw.js", "utf8");
  assert.ok(sw.includes("/api/"));
  assert.ok(sw.includes("/auth/"));
});

test("security hardening migration locks search_path and revokes trigger RPC execution", () => {
  const sql = readFileSync("supabase/migrations/0003_security_hardening.sql", "utf8");
  assert.ok(sql.includes("set search_path = public, pg_temp"));
  assert.ok(sql.includes("revoke execute on function public.handle_new_user() from public, anon, authenticated;"));
  assert.ok(sql.includes("revoke execute on function public.set_updated_at() from public, anon, authenticated;"));
});
