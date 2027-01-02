import { test } from "node:test";
import assert from "node:assert/strict";

// Dynamically compiled unit test runner for WAREROOM 3.0 pure logic modules
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const tmpOut = mkdtempSync(path.join(process.cwd(), ".tmp-wareroom-tests-"));

try {
  execFileSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    [
      "tsc",
      "--outDir",
      tmpOut,
      "--module",
      "commonjs",
      "--target",
      "es2022",
      "--esModuleInterop",
      "--skipLibCheck",
      "--moduleResolution",
      "node",
      "src/lib/outfit-score.ts",
      "src/lib/body-profile.ts",
      "src/lib/notifications-engine.ts",
      "src/lib/sustainability.ts",
      "src/lib/password-policy.ts",
    ],
    { stdio: "inherit" }
  );
} catch (err) {
  rmSync(tmpOut, { recursive: true, force: true });
  throw err;
}

const require = createRequire(import.meta.url);
const { scoreOutfit, getScoreTier } = require(path.join(tmpOut, "outfit-score.js"));
const {
  cmToInches,
  inchesToCm,
  convertBodyProfileUnits,
  clearBodyMeasurements,
  buildStyleGuidance,
  DEFAULT_BODY_PROFILE,
} = require(path.join(tmpOut, "body-profile.js"));
const {
  shouldSendDailyNotification,
  getLocalTimeParts,
  buildDailyOutfitNotification,
  DEFAULT_NOTIFICATION_PREFS,
} = require(path.join(tmpOut, "notifications-engine.js"));
const { computeSustainabilityMetrics } = require(path.join(tmpOut, "sustainability.js"));
const { evaluatePasswordStrength } = require(path.join(tmpOut, "password-policy.js"));

const SAMPLE = [
  {
    id: "g1",
    name: "Ivory Linen Shirt",
    category: "Top",
    subcategory: "Shirt",
    culture: "Western",
    color: "Ivory",
    pattern: "Solid",
    material: "Linen",
    brand: "",
    size: "M",
    seasons: ["Summer", "All"],
    occasions: ["Everyday", "Office"],
    price: 2000,
    purchase_date: "2026-12-01",
    wears: 5,
    laundry: false,
    favourite: true,
    image_url: "",
    bg_removed: false,
    ai_tagged: false,
    notes: "",
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "g2",
    name: "Olive Chinos",
    category: "Bottom",
    subcategory: "Chinos",
    culture: "Western",
    color: "Olive",
    pattern: "Solid",
    material: "Cotton",
    brand: "",
    size: "32",
    seasons: ["All"],
    occasions: ["Everyday", "Office"],
    price: 2500,
    purchase_date: "2026-12-02",
    wears: 4,
    laundry: false,
    favourite: false,
    image_url: "",
    bg_removed: false,
    ai_tagged: false,
    notes: "",
    created_at: "2026-12-02T00:00:00Z",
  },
  {
    id: "g3",
    name: "Laundry Kurta",
    category: "Ethnic",
    subcategory: "Kurta",
    culture: "Indian",
    color: "Maroon",
    pattern: "Embroidered",
    material: "Silk",
    brand: "",
    size: "M",
    seasons: ["All"],
    occasions: ["Festive", "Wedding"],
    price: 4000,
    purchase_date: "2026-11-10",
    wears: 0,
    laundry: true,
    favourite: false,
    image_url: "",
    bg_removed: false,
    ai_tagged: false,
    notes: "",
    created_at: "2026-11-10T00:00:00Z",
  },
  {
    id: "g4",
    name: "Espresso Loafers",
    category: "Shoes",
    subcategory: "Loafers",
    culture: "Western",
    color: "Espresso",
    pattern: "Solid",
    material: "Leather",
    brand: "",
    size: "UK 8",
    seasons: ["All"],
    occasions: ["Office", "Everyday"],
    price: 3500,
    purchase_date: "2026-12-05",
    wears: 6,
    laundry: false,
    favourite: true,
    image_url: "",
    bg_removed: false,
    ai_tagged: false,
    notes: "",
    created_at: "2026-12-05T00:00:00Z",
  },
];

test("outfit score: clean harmonious office pairing scores Strong/Excellent", () => {
  const res = scoreOutfit(["g1", "g2", "g4"], SAMPLE, {
    occasion: "Office",
    temp: 26,
    culture: "Western",
  });
  assert.ok(res.overall >= 75, `Expected >=75, got ${res.overall}`);
  assert.equal(res.breakdown.availability, 100);
  assert.equal(res.invalidGarmentIds.length, 0);
  assert.equal(res.laundryGarmentIds.length, 0);
  assert.equal(getScoreTier(res.overall), res.overall >= 90 ? "Excellent" : "Strong");
});

test("outfit score: detects invalid garment IDs and laundry items", () => {
  const res = scoreOutfit(["g1", "g3", "fake-id"], SAMPLE, { occasion: "Festive", temp: 31 });
  assert.deepEqual(res.invalidGarmentIds, ["fake-id"]);
  assert.deepEqual(res.laundryGarmentIds, ["g3"]);
  assert.ok(res.breakdown.availability < 50);
  assert.ok(res.improvements.some((i) => i.includes("not in your wardrobe")));
  assert.ok(res.improvements.some((i) => i.includes("in laundry")));
});

test("outfit score: handles empty wardrobe safely", () => {
  const res = scoreOutfit([], [], { occasion: "Everyday" });
  assert.equal(res.breakdown.availability, 0);
  assert.ok(res.overall >= 0 && res.overall <= 100);
});

test("body profile: unit conversion cm <-> in and deletion work accurately", () => {
  assert.equal(cmToInches(177.8), 70);
  assert.equal(inchesToCm(70), 177.8);
  const converted = convertBodyProfileUnits(
    { ...DEFAULT_BODY_PROFILE, unit: "cm", height: 170, waist: 80 },
    "in"
  );
  assert.equal(converted.unit, "in");
  assert.equal(converted.height, 66.9);
  assert.equal(converted.waist, 31.5);

  const cleared = clearBodyMeasurements({ ...converted, preferred_size: "M" });
  assert.equal(cleared.height, null);
  assert.equal(cleared.waist, null);
  assert.equal(cleared.preferred_size, "");

  const guidance = buildStyleGuidance({ ...DEFAULT_BODY_PROFILE, preferred_fit: "Tailored" });
  assert.ok(guidance.indianOutfits.length > 0);
  assert.ok(guidance.westernOutfits.length > 0);
  assert.ok(guidance.disclaimer.includes("never treated as guaranteed fit accuracy"));
});

test("notifications: timezone-aware scheduling, preferred days, and deduplication", () => {
  // 2027-01-04 is a Monday (day 1). 03:30 UTC == 09:00 IST (Asia/Kolkata).
  const now = new Date("2027-01-04T03:30:00Z");
  const local = getLocalTimeParts(now, "Asia/Kolkata");
  assert.equal(local.dateKey, "2027-01-04");
  assert.equal(local.hour, 9);
  assert.equal(local.dayOfWeek, 1);

  const disabled = shouldSendDailyNotification({ ...DEFAULT_NOTIFICATION_PREFS, enabled: false }, now);
  assert.equal(disabled.due, false);

  const due = shouldSendDailyNotification(
    { ...DEFAULT_NOTIFICATION_PREFS, enabled: true, timezone: "Asia/Kolkata", reminder_time: "08:00", preferred_days: [1], last_sent_key: null },
    now
  );
  assert.equal(due.due, true);
  assert.equal(due.dedupKey, "2027-01-04@Asia/Kolkata");

  const deduped = shouldSendDailyNotification(
    { ...DEFAULT_NOTIFICATION_PREFS, enabled: true, timezone: "Asia/Kolkata", reminder_time: "08:00", preferred_days: [1], last_sent_key: due.dedupKey },
    now
  );
  assert.equal(deduped.due, false);

  const notif = buildDailyOutfitNotification({
    garments: SAMPLE,
    temp: 25,
    occasion: "Office",
    dedupKey: due.dedupKey,
  });
  assert.ok(notif && notif.title.includes("Office edit"));
  assert.ok(!notif.body.includes("fake"));
});

test("sustainability: insufficient data guard and period metrics", () => {
  const empty = computeSustainabilityMetrics([], [], "all");
  assert.equal(empty.hasSufficientData, false);
  assert.equal(empty.score, null);

  const logs = [
    { id: "l1", outfit_id: null, garment_ids: ["g1", "g2", "g4"], worn_date: "2027-01-01", occasion: "Office", rating: 5, notes: "", created_at: "2027-01-01" },
  ];
  const metrics = computeSustainabilityMetrics(SAMPLE, logs, "all", new Date("2027-01-02"));
  assert.equal(metrics.hasSufficientData, true);
  assert.ok(metrics.score !== null && metrics.score > 0 && metrics.score <= 100);
  assert.equal(metrics.unusedItemsCount, 1); // g3 has 0 wears
  assert.equal(metrics.utilizationPct, 75);
  assert.ok(metrics.methodologyNote.includes("not shown"));
});

test("password policy: blocks weak/common and accepts strong passwords", () => {
  assert.equal(evaluatePasswordStrength("password123").valid, false);
  assert.equal(evaluatePasswordStrength("Short1!").valid, false);
  assert.equal(evaluatePasswordStrength("Wareroom#2027!").valid, true);
  assert.equal(evaluatePasswordStrength("Wareroom#2027!").label, "Very strong");
});

test("cleanup temporary compiled tests", () => {
  rmSync(tmpOut, { recursive: true, force: true });
  assert.ok(true);
});
