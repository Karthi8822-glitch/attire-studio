import { COLOR_HARMONY_GROUPS, SEASON_PALETTES } from "./constants";
import type { CulturePreference, Garment, StyleFeedback } from "./types";

export interface OutfitScoreBreakdown {
  colorHarmony: number; // 0-100, weight 30%
  occasionSuitability: number; // 0-100, weight 25%
  weatherSuitability: number; // 0-100, weight 20%
  stylePreferences: number; // 0-100, weight 15%
  availability: number; // 0-100, weight 10%
}

export type OutfitScoreTier =
  | "Excellent"
  | "Strong"
  | "Good"
  | "Needs improvement"
  | "Consider alternatives";

export interface OutfitAlternativeSuggestion {
  replaceGarmentId: string;
  replaceGarmentName: string;
  withGarmentId: string;
  withGarmentName: string;
  scoreDelta: number;
  reason: string;
}

export interface OutfitScoreResult {
  overall: number; // 0-100
  tier: OutfitScoreTier;
  weights: {
    colorHarmony: 0.3;
    occasionSuitability: 0.25;
    weatherSuitability: 0.2;
    stylePreferences: 0.15;
    availability: 0.1;
  };
  breakdown: OutfitScoreBreakdown;
  reasons: string[];
  improvements: string[];
  alternatives: OutfitAlternativeSuggestion[];
  colorSummary: string;
  weatherNote: string;
  occasionNote: string;
  validGarmentIds: string[];
  invalidGarmentIds: string[];
  laundryGarmentIds: string[];
  disclaimer: string;
}

export interface OutfitScoreContext {
  occasion?: string;
  temp?: number | null;
  culture?: CulturePreference;
  colorSeason?: string | null;
  favouriteColors?: string[];
  styleArchetype?: string;
  fitPreference?: string;
  feedback?: StyleFeedback[];
  wardrobe?: Garment[];
}

export const OUTFIT_SCORE_WEIGHTS = {
  colorHarmony: 0.3,
  occasionSuitability: 0.25,
  weatherSuitability: 0.2,
  stylePreferences: 0.15,
  availability: 0.1,
} as const;

const NEUTRALS = new Set([
  "White",
  "Ivory",
  "Black",
  "Beige",
  "Sand",
  "Grey",
  "Charcoal",
  "Camel",
  "Brown",
  "Espresso",
  "Navy",
]);

const BREATHABLE_FABRICS = new Set(["Linen", "Cotton", "Khadi", "Chanderi", "Organza", "Georgette"]);
const WARM_FABRICS = new Set(["Wool", "Cashmere", "Leather", "Suede", "Denim", "Silk"]);
const INDIAN_OCCASIONS = new Set(["Wedding", "Festive", "Puja / Traditional"]);

export function getScoreTier(score: number): OutfitScoreTier {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Strong";
  if (score >= 60) return "Good";
  if (score >= 40) return "Needs improvement";
  return "Consider alternatives";
}

function pairColorScore(a: string, b: string): number {
  if (!a || !b) return 50;
  if (a === b) return 76; // tonal monochrome
  const aList = COLOR_HARMONY_GROUPS[a] || [];
  const bList = COLOR_HARMONY_GROUPS[b] || [];
  if (aList.includes(b) || bList.includes(a)) return 96;
  if (NEUTRALS.has(a) || NEUTRALS.has(b)) return 82;
  return 44;
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * Deterministic, testable, body-neutral outfit scoring engine (0–100).
 * Never scores body, attractiveness, or personal worth.
 */
export function scoreOutfit(
  garmentIds: string[],
  wardrobe: Garment[],
  context: OutfitScoreContext = {}
): OutfitScoreResult {
  const {
    occasion = "Everyday",
    temp = null,
    culture = "Balanced",
    colorSeason = null,
    favouriteColors = [],
    feedback = [],
  } = context;

  const uniqueIds = Array.from(new Set(garmentIds.filter(Boolean)));
  const byId = new Map(wardrobe.map((g) => [g.id, g]));

  const resolved: Garment[] = [];
  const invalidGarmentIds: string[] = [];
  const laundryGarmentIds: string[] = [];

  for (const id of uniqueIds) {
    const g = byId.get(id);
    if (!g) {
      invalidGarmentIds.push(id);
    } else {
      resolved.push(g);
      if (g.laundry) laundryGarmentIds.push(id);
    }
  }

  const reasons: string[] = [];
  const improvements: string[] = [];

  // 1. Colour Harmony (30%)
  let colorHarmony = 50;
  let colorSummary = "Add at least two garments to evaluate colour pairing.";
  if (resolved.length >= 2) {
    let total = 0;
    let pairs = 0;
    const clashes: string[] = [];
    for (let i = 0; i < resolved.length; i++) {
      for (let j = i + 1; j < resolved.length; j++) {
        const s = pairColorScore(resolved[i].color, resolved[j].color);
        total += s;
        pairs++;
        if (s < 55) {
          clashes.push(`${resolved[i].color} & ${resolved[j].color}`);
        }
      }
    }
    colorHarmony = clamp(total / Math.max(1, pairs));
    const uniqueColors = Array.from(new Set(resolved.map((g) => g.color)));
    const hasNeutralAnchor = uniqueColors.some((c) => NEUTRALS.has(c));
    if (uniqueColors.length > 4) {
      colorHarmony = clamp(colorHarmony - 8);
      improvements.push("More than 4 distinct colours present — grounding with a neutral piece improves cohesion.");
    }
    if (clashes.length === 0) {
      colorSummary = `Cohesive palette (${uniqueColors.join(", ")})${hasNeutralAnchor ? " anchored by a neutral tone" : ""}.`;
      reasons.push(`Strong colour balance across ${uniqueColors.join(", ")}.`);
    } else {
      const uniqueClashes = Array.from(new Set(clashes));
      colorSummary = `Bold contrast between ${uniqueClashes.slice(0, 2).join("; ")}.`;
      improvements.push(`Swap one piece to a neutral (Ivory, Sand, Navy, or Espresso) to soften ${uniqueClashes[0]}.`);
    }
  } else if (resolved.length === 1) {
    colorHarmony = 65;
    colorSummary = `Single piece (${resolved[0].color}) — add a companion item for full harmony scoring.`;
    improvements.push("Add at least a second garment (e.g., bottom, outerwear, or footwear) to evaluate balance.");
  }

  // 2. Occasion Suitability (25%)
  let occasionSuitability = 50;
  let occasionNote = `Evaluated for ${occasion}.`;
  if (resolved.length > 0) {
    let occHits = 0;
    const mismatches: string[] = [];
    for (const g of resolved) {
      if (g.occasions.includes(occasion)) {
        occHits += 1;
      } else if (g.occasions.includes("Everyday") && ["Everyday", "College", "Travel", "Brunch"].includes(occasion)) {
        occHits += 0.8;
      } else if (INDIAN_OCCASIONS.has(occasion) && (g.category === "Ethnic" || g.culture === "Indian")) {
        occHits += 0.9;
      } else {
        occHits += 0.35;
        mismatches.push(g.name);
      }
    }
    occasionSuitability = clamp((occHits / resolved.length) * 100);
    if (mismatches.length === 0) {
      occasionNote = `All ${resolved.length} pieces align with ${occasion}.`;
      reasons.push(`Every garment suits ${occasion.toLowerCase()} styling.`);
    } else {
      occasionNote = `${mismatches.slice(0, 2).join(", ")} ${mismatches.length === 1 ? "is" : "are"} tagged for different occasions.`;
      improvements.push(`Consider swapping ${mismatches[0]} for a piece tagged "${occasion}".`);
    }
  }

  // 3. Weather Suitability (20%)
  let weatherSuitability = 72; // neutral baseline when temperature unavailable
  let weatherNote = "No live temperature provided — scored with neutral weather baseline.";
  if (resolved.length > 0 && temp !== null && Number.isFinite(temp)) {
    const hasOuterwear = resolved.some((g) => g.category === "Outerwear");
    let scoreSum = 0;
    for (const g of resolved) {
      if (temp >= 29) {
        if (BREATHABLE_FABRICS.has(g.material)) scoreSum += 98;
        else if (g.category === "Outerwear") scoreSum += 38;
        else if (WARM_FABRICS.has(g.material) && g.category !== "Shoes" && g.category !== "Accessory") scoreSum += 48;
        else scoreSum += 78;
      } else if (temp <= 18) {
        if (g.category === "Outerwear" || WARM_FABRICS.has(g.material) || g.seasons.includes("Winter")) scoreSum += 96;
        else if (BREATHABLE_FABRICS.has(g.material) && !hasOuterwear) scoreSum += 55;
        else scoreSum += 76;
      } else {
        scoreSum += 88;
      }
    }
    weatherSuitability = clamp(scoreSum / resolved.length);
    if (temp >= 29) {
      weatherNote = `Warm (${Math.round(temp)}°C): breathable cotton, linen, khadi, and Chanderi score highest.`;
      if (hasOuterwear) {
        improvements.push(`At ${Math.round(temp)}°C, you can drop heavy outerwear for cooler comfort.`);
      } else if (weatherSuitability >= 80) {
        reasons.push(`Breathable fabric selection suits warm ${Math.round(temp)}°C weather.`);
      }
    } else if (temp <= 18) {
      weatherNote = `Cool (${Math.round(temp)}°C): layering and structured fabrics improve comfort.`;
      if (!hasOuterwear) {
        improvements.push(`At ${Math.round(temp)}°C, add a blazer, knit, or Nehru jacket for warmth.`);
      } else {
        reasons.push(`Layered cleanly for cooler ${Math.round(temp)}°C conditions.`);
      }
    } else {
      weatherNote = `Mild (${Math.round(temp)}°C): balanced for most fabrics and light layering.`;
      reasons.push(`Comfortable fabric weight for ${Math.round(temp)}°C weather.`);
    }
  }

  // 4. Personal Style Preferences (15%)
  let stylePreferences = 70;
  if (resolved.length > 0) {
    const seasonPalette =
      colorSeason && colorSeason in SEASON_PALETTES
        ? new Set(SEASON_PALETTES[colorSeason as keyof typeof SEASON_PALETTES].recommended)
        : null;
    const favColorsSet = new Set(favouriteColors.map((c) => c.toLowerCase()));
    const likedIds = new Set(
      feedback
        .filter((f) => f.signal === "like" || f.signal === "save" || f.signal === "wear")
        .map((f) => f.garment_id)
        .filter(Boolean)
    );
    const dislikedIds = new Set(
      feedback.filter((f) => f.signal === "dislike").map((f) => f.garment_id).filter(Boolean)
    );

    let prefTotal = 0;
    for (const g of resolved) {
      let s = 68;
      if (culture === "Balanced") s += 10;
      else if (culture === "Indian" && (g.culture === "Indian" || g.culture === "Fusion")) s += 16;
      else if (culture === "Western" && (g.culture === "Western" || g.culture === "Fusion")) s += 14;
      else if (culture === "Fusion" && g.culture === "Fusion") s += 18;
      else if (culture === "Fusion") s += 8;

      if (g.favourite) s += 8;
      if (likedIds.has(g.id)) s += 8;
      if (dislikedIds.has(g.id)) s -= 26;
      if (seasonPalette && seasonPalette.has(g.color)) s += 10;
      if (favColorsSet.has(g.color.toLowerCase())) s += 10;
      prefTotal += s;
    }
    stylePreferences = clamp(prefTotal / resolved.length);
    if (stylePreferences >= 80) {
      reasons.push(`Reflects your ${culture.toLowerCase()} styling preferences${colorSeason ? ` and ${colorSeason} palette` : ""}.`);
    }
  }

  // 5. Garment Availability (10%)
  let availability = 100;
  if (uniqueIds.length === 0) {
    availability = 0;
    improvements.push("Select at least two garments from your wardrobe.");
  } else {
    if (invalidGarmentIds.length > 0) {
      availability -= invalidGarmentIds.length * 40;
      improvements.push(`${invalidGarmentIds.length} referenced garment ID(s) are not in your wardrobe.`);
    }
    if (laundryGarmentIds.length > 0) {
      availability -= laundryGarmentIds.length * 35;
      const names = laundryGarmentIds
        .map((id) => byId.get(id)?.name)
        .filter(Boolean)
        .join(", ");
      improvements.push(`Unavailable (in laundry): ${names}. Swap for a clean alternative before wearing.`);
    }
    if (resolved.length < 2) {
      availability -= 25;
    }
    availability = clamp(availability);
    if (availability === 100) {
      reasons.push("All pieces are clean and ready to wear in your wardrobe.");
    }
  }

  const overall = clamp(
    colorHarmony * OUTFIT_SCORE_WEIGHTS.colorHarmony +
      occasionSuitability * OUTFIT_SCORE_WEIGHTS.occasionSuitability +
      weatherSuitability * OUTFIT_SCORE_WEIGHTS.weatherSuitability +
      stylePreferences * OUTFIT_SCORE_WEIGHTS.stylePreferences +
      availability * OUTFIT_SCORE_WEIGHTS.availability
  );

  // Build validated alternative garment swaps (strictly clean, owned items)
  const alternatives: OutfitAlternativeSuggestion[] = [];
  if (wardrobe.length > resolved.length && resolved.length >= 2) {
    const usedIds = new Set(resolved.map((g) => g.id));
    for (const current of resolved) {
      const candidates = wardrobe.filter(
        (g) => !g.laundry && !usedIds.has(g.id) && g.category === current.category
      );
      if (!candidates.length) continue;

      let bestAlt: Garment | null = null;
      let bestDelta = 0;

      for (const cand of candidates.slice(0, 12)) {
        const trialIds = resolved.map((g) => (g.id === current.id ? cand.id : g.id));
        const trialScore = computeQuickOverall(trialIds, byId, context);
        const delta = trialScore - overall;
        if (delta > bestDelta && delta >= 3) {
          bestDelta = delta;
          bestAlt = cand;
        }
      }

      if (bestAlt) {
        alternatives.push({
          replaceGarmentId: current.id,
          replaceGarmentName: current.name,
          withGarmentId: bestAlt.id,
          withGarmentName: bestAlt.name,
          scoreDelta: bestDelta,
          reason: current.laundry
            ? `Replaces laundry item with clean ${bestAlt.color} ${bestAlt.category.toLowerCase()}.`
            : `Improves overall balance (+${bestDelta} pts) with ${bestAlt.color} ${bestAlt.material.toLowerCase()}.`,
        });
      }
      if (alternatives.length >= 2) break;
    }
  }

  return {
    overall,
    tier: getScoreTier(overall),
    weights: { ...OUTFIT_SCORE_WEIGHTS },
    breakdown: {
      colorHarmony,
      occasionSuitability,
      weatherSuitability,
      stylePreferences,
      availability,
    },
    reasons: reasons.slice(0, 4),
    improvements: improvements.slice(0, 4),
    alternatives,
    colorSummary,
    weatherNote,
    occasionNote,
    validGarmentIds: resolved.filter((g) => !g.laundry).map((g) => g.id),
    invalidGarmentIds,
    laundryGarmentIds,
    disclaimer:
      "Subjective styling guidance based strictly on garment attributes and preferences — never evaluates your body or personal worth.",
  };
}

function computeQuickOverall(
  garmentIds: string[],
  byId: Map<string, Garment>,
  context: OutfitScoreContext
): number {
  const subset: Garment[] = [];
  for (const id of garmentIds) {
    const g = byId.get(id);
    if (g) subset.push(g);
  }
  if (subset.length < 2) return 0;

  let cSum = 0;
  let pairs = 0;
  for (let i = 0; i < subset.length; i++) {
    for (let j = i + 1; j < subset.length; j++) {
      cSum += pairColorScore(subset[i].color, subset[j].color);
      pairs++;
    }
  }
  const colorHarmony = clamp(cSum / Math.max(1, pairs));

  const occ = context.occasion || "Everyday";
  let occSum = 0;
  for (const g of subset) {
    occSum += g.occasions.includes(occ) ? 100 : g.occasions.includes("Everyday") ? 72 : 40;
  }
  const occasionSuitability = clamp(occSum / subset.length);

  let weatherSuitability = 72;
  if (context.temp !== null && context.temp !== undefined && Number.isFinite(context.temp)) {
    let wSum = 0;
    for (const g of subset) {
      if (context.temp >= 29) wSum += BREATHABLE_FABRICS.has(g.material) ? 98 : g.category === "Outerwear" ? 38 : 74;
      else if (context.temp <= 18) wSum += g.category === "Outerwear" || WARM_FABRICS.has(g.material) ? 96 : 62;
      else wSum += 88;
    }
    weatherSuitability = clamp(wSum / subset.length);
  }

  const laundryCount = subset.filter((g) => g.laundry).length;
  const availability = clamp(100 - laundryCount * 35);

  return clamp(
    colorHarmony * OUTFIT_SCORE_WEIGHTS.colorHarmony +
      occasionSuitability * OUTFIT_SCORE_WEIGHTS.occasionSuitability +
      weatherSuitability * OUTFIT_SCORE_WEIGHTS.weatherSuitability +
      72 * OUTFIT_SCORE_WEIGHTS.stylePreferences +
      availability * OUTFIT_SCORE_WEIGHTS.availability
  );
}
