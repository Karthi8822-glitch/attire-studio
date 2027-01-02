import { COLOR_HARMONY_GROUPS, OCCASIONS, SEASON_PALETTES } from "./constants";
import type {
  ColorAnalysisResult,
  CulturePreference,
  Garment,
  GarmentCategory,
  RecommendedOutfitDraft,
  StyleFeedback,
  SuggestedPurchase,
  TripPlan,
  WishlistItem,
} from "./types";
import { uid } from "./utils";

/** Score harmony between two colors (0..10). */
export function colorHarmonyScore(colorA: string, colorB: string): number {
  if (!colorA || !colorB) return 5;
  if (colorA === colorB) return 7; // tonal monochrome
  const aList = COLOR_HARMONY_GROUPS[colorA] || [];
  const bList = COLOR_HARMONY_GROUPS[colorB] || [];
  if (aList.includes(colorB) || bList.includes(colorA)) return 10;
  const neutrals = new Set(["White", "Ivory", "Black", "Beige", "Sand", "Grey", "Charcoal", "Camel", "Brown", "Espresso", "Navy"]);
  if (neutrals.has(colorA) || neutrals.has(colorB)) return 8;
  return 4;
}

export function outfitColorHarmony(garments: Garment[]): number {
  if (garments.length < 2) return 70;
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < garments.length; i++) {
    for (let j = i + 1; j < garments.length; j++) {
      sum += colorHarmonyScore(garments[i].color, garments[j].color);
      pairs++;
    }
  }
  return Math.round((sum / Math.max(1, pairs)) * 10);
}

export interface SuggestOptions {
  occasion?: string;
  temp?: number | null;
  keyword?: string;
  culture?: CulturePreference;
  excludeIds?: string[];
  lockedIds?: string[];
  count?: number;
  feedback?: StyleFeedback[];
  colorSeason?: string | null;
}

export function suggestOutfits(items: Garment[], options: SuggestOptions = {}): RecommendedOutfitDraft[] {
  const {
    occasion = "Everyday",
    temp = null,
    keyword = "",
    culture = "Balanced",
    excludeIds = [],
    lockedIds = [],
    count = 4,
    feedback = [],
    colorSeason = null,
  } = options;

  const excluded = new Set(excludeIds);
  const available = items.filter((g) => !g.laundry && !excluded.has(g.id));
  if (!available.length) return [];

  const likedGarmentIds = new Set(
    feedback.filter((f) => f.signal === "like" || f.signal === "save" || f.signal === "wear").map((f) => f.garment_id).filter(Boolean)
  );
  const dislikedGarmentIds = new Set(
    feedback.filter((f) => f.signal === "dislike").map((f) => f.garment_id).filter(Boolean)
  );

  const seasonPalette = colorSeason && colorSeason in SEASON_PALETTES
    ? SEASON_PALETTES[colorSeason as keyof typeof SEASON_PALETTES].recommended
    : [];

  const kw = keyword.trim().toLowerCase();
  const isIndianOccasion = ["Wedding", "Festive", "Puja / Traditional"].includes(occasion);

  const scoreItem = (g: Garment, anchorColor?: string): number => {
    let s = 0;
    if (g.occasions.includes(occasion)) s += 6;
    else if (g.occasions.includes("Everyday")) s += 3;

    if (culture === "Indian") {
      if (g.culture === "Indian") s += 5;
      else if (g.culture === "Fusion") s += 3;
    } else if (culture === "Western") {
      if (g.culture === "Western") s += 4;
      else if (g.culture === "Fusion") s += 2;
    } else if (culture === "Fusion") {
      if (g.culture === "Fusion") s += 5;
      else s += 2;
    }

    if (isIndianOccasion && (g.culture === "Indian" || g.category === "Ethnic")) s += 6;

    if (temp !== null) {
      if (temp >= 28 && ["Linen", "Cotton", "Khadi", "Chanderi", "Organza"].includes(g.material)) s += 3;
      if (temp < 20 && (g.category === "Outerwear" || ["Wool", "Cashmere", "Silk"].includes(g.material))) s += 4;
      if (temp < 20 && g.seasons.includes("Winter")) s += 2;
    }

    if (kw && `${g.name} ${g.subcategory} ${g.material} ${g.color} ${g.brand} ${g.notes}`.toLowerCase().includes(kw)) {
      s += 4;
    }

    // Encourage wearing neglected pieces while rewarding favourites
    s += Math.max(0, 4 - Math.min(4, g.wears || 0)) * 0.7;
    if (g.favourite) s += 1.5;
    if (likedGarmentIds.has(g.id)) s += 2;
    if (dislikedGarmentIds.has(g.id)) s -= 4;
    if (seasonPalette.includes(g.color)) s += 2;
    if (anchorColor) s += colorHarmonyScore(anchorColor, g.color) * 0.6;
    return s;
  };

  const locked = available.filter((g) => lockedIds.includes(g.id));
  const groups: Record<GarmentCategory, Garment[]> = {
    Top: [], Bottom: [], Shoes: [], Outerwear: [], Accessory: [], Dress: [], Ethnic: [], Activewear: [],
  };
  for (const g of available) groups[g.category].push(g);
  for (const c of Object.keys(groups) as GarmentCategory[]) {
    groups[c].sort((a, b) => scoreItem(b) - scoreItem(a));
  }

  const results: RecommendedOutfitDraft[] = [];
  const seenKeys = new Set<string>();
  const labels = ["Signature Edit", "Refined Pairing", "Effortless Remix", "Atelier Pick", "Capsule Balance", "Quiet Contrast"];

  for (let i = 0; i < count * 2 && results.length < count; i++) {
    const picked: Garment[] = [...locked];
    const hasCat = (c: GarmentCategory) => picked.some((p) => p.category === c);

    const pickFrom = (c: GarmentCategory, anchor?: string): Garment | undefined => {
      const list = groups[c];
      if (!list.length) return undefined;
      const ranked = anchor ? [...list].sort((a, b) => scoreItem(b, anchor) - scoreItem(a, anchor)) : list;
      return ranked[i % ranked.length];
    };

    const preferSingle =
      (isIndianOccasion && culture !== "Western" && groups.Ethnic.length > 0 && !hasCat("Top")) ||
      (occasion === "Party" && groups.Dress.length > 0 && i % 2 === 1 && !hasCat("Top")) ||
      ((!groups.Top.length || !groups.Bottom.length) && (groups.Dress.length > 0 || groups.Ethnic.length > 0));

    if (preferSingle && !hasCat("Ethnic") && !hasCat("Dress")) {
      const single =
        isIndianOccasion && groups.Ethnic.length
          ? pickFrom("Ethnic")
          : pickFrom("Dress") || pickFrom("Ethnic");
      if (single) picked.push(single);
    } else if (!hasCat("Ethnic") && !hasCat("Dress")) {
      if (!hasCat("Top")) {
        const top = pickFrom("Top");
        if (top) picked.push(top);
      }
      if (!hasCat("Bottom")) {
        const anchor = picked[0]?.color;
        const bottom = pickFrom("Bottom", anchor);
        if (bottom) picked.push(bottom);
      }
    }

    if (picked.length === 0) continue;

    if (!hasCat("Shoes") && groups.Shoes.length) {
      const shoes = pickFrom("Shoes", picked[0]?.color);
      if (shoes) picked.push(shoes);
    }

    if (!hasCat("Outerwear") && groups.Outerwear.length && (temp === null ? i === 1 : temp < 23)) {
      const outer = pickFrom("Outerwear", picked[0]?.color);
      if (outer) picked.push(outer);
    }

    if (!hasCat("Accessory") && groups.Accessory.length) {
      const acc = pickFrom("Accessory", picked[0]?.color);
      if (acc) picked.push(acc);
    }

    // Deduplicate garment IDs
    const uniquePicked = Array.from(new Map(picked.map((g) => [g.id, g])).values());
    if (uniquePicked.length < 2) continue;

    const sig = uniquePicked.map((g) => g.id).sort().join("|");
    if (seenKeys.has(sig)) continue;
    seenKeys.add(sig);

    const harmony = outfitColorHarmony(uniquePicked);
    const hasIndian = uniquePicked.some((g) => g.culture === "Indian");
    const hasWestern = uniquePicked.some((g) => g.culture === "Western");
    const detectedCulture: CulturePreference =
      hasIndian && hasWestern ? "Fusion" : hasIndian ? "Indian" : "Western";

    const weatherNote =
      temp === null
        ? "No weather temperature provided."
        : temp < 20
        ? `Layered for cooler ${Math.round(temp)}°C weather.`
        : temp >= 29
        ? `Breathable balance suited for warm ${Math.round(temp)}°C weather.`
        : `Comfortable pairing for mild ${Math.round(temp)}°C weather.`;

    results.push({
      id: uid(),
      name: `${occasion} ${labels[results.length % labels.length]}`,
      garment_ids: uniquePicked.map((g) => g.id),
      occasion,
      culture: detectedCulture,
      reason: `${uniquePicked.map((g) => g.name).join(" + ")}. ${weatherNote} Prioritizes ${occasion.toLowerCase()} suitability, color harmony (${harmony}%), and under-worn pieces.`,
      harmony_score: harmony,
      is_ai_generated: false,
    });
  }

  return results;
}

export interface WardrobeGap {
  category: GarmentCategory;
  culture: "Western" | "Indian" | "Any";
  priority: "high" | "medium" | "low";
  reason: string;
}

export function detectWardrobeGaps(items: Garment[], culturePref: CulturePreference = "Balanced"): WardrobeGap[] {
  const active = items.filter((i) => !i.laundry);
  const gaps: WardrobeGap[] = [];
  const core: Array<{ category: GarmentCategory; min: number; reason: string }> = [
    { category: "Top", min: 2, reason: "Versatile tops anchor daily rotation and reduce repeat fatigue." },
    { category: "Bottom", min: 2, reason: "Neutral bottoms unlock 3x more combinations per top." },
    { category: "Shoes", min: 2, reason: "A casual pair and a dressier pair cover work through weekend." },
    { category: "Outerwear", min: 1, reason: "One structured layer elevates simple outfits and handles AC or cool evenings." },
    { category: "Accessory", min: 1, reason: "A bag, belt, or minimal jewelry finishes an outfit cohesively." },
  ];

  for (const c of core) {
    const count = active.filter((i) => i.category === c.category).length;
    if (count === 0) {
      gaps.push({ category: c.category, culture: "Any", priority: "high", reason: `No available ${c.category.toLowerCase()} found. ${c.reason}` });
    } else if (count < c.min) {
      gaps.push({ category: c.category, culture: "Any", priority: "medium", reason: `Only ${count} available ${c.category.toLowerCase()}. ${c.reason}` });
    }
  }

  if (culturePref === "Indian" || culturePref === "Balanced" || culturePref === "Fusion") {
    const ethnicCount = active.filter((i) => i.category === "Ethnic" || i.culture === "Indian").length;
    if (ethnicCount === 0) {
      gaps.push({
        category: "Ethnic",
        culture: "Indian",
        priority: culturePref === "Indian" ? "high" : "low",
        reason: "Add one versatile kurta, saree, or Nehru jacket for festive and wedding occasions.",
      });
    }
  }

  return gaps;
}

export interface DuplicatePair {
  a: Garment;
  b: Garment;
  similarity: string;
}

export function detectDuplicates(items: Garment[]): DuplicatePair[] {
  const pairs: DuplicatePair[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (a.category !== b.category) continue;
      if (a.color === b.color && (a.subcategory && a.subcategory === b.subcategory)) {
        pairs.push({ a, b, similarity: `Same category (${a.category}), color (${a.color}), and type (${a.subcategory}).` });
      } else if (
        a.color === b.color &&
        a.culture === b.culture &&
        a.material === b.material &&
        a.pattern === b.pattern
      ) {
        pairs.push({ a, b, similarity: `Matching ${a.color} ${a.material} ${a.pattern} ${a.category.toLowerCase()}.` });
      }
    }
  }
  return pairs.slice(0, 12);
}

export function checkWishlistDuplicate(candidate: Pick<WishlistItem, "category" | "color" | "name">, items: Garment[]): Garment[] {
  const nameTokens = candidate.name.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  return items.filter((g) => {
    if (g.category !== candidate.category) return false;
    const sameColor = g.color.toLowerCase() === candidate.color.toLowerCase();
    const tokenMatch = nameTokens.some((t) => g.name.toLowerCase().includes(t) || g.subcategory.toLowerCase().includes(t));
    return sameColor && (tokenMatch || g.category === candidate.category);
  });
}

export function countPairingsForWishlistItem(candidate: Pick<WishlistItem, "category" | "color">, items: Garment[]): number {
  return items.filter((g) => g.category !== candidate.category && colorHarmonyScore(candidate.color, g.color) >= 8).length;
}

export function buildTravelCapsule(
  items: Garment[],
  params: {
    destination: string;
    days: number;
    occasion: string;
    temp: number | null;
    culture: CulturePreference;
    activities: string[];
  }
): Pick<TripPlan, "packing_items" | "day_itinerary"> {
  const looks = suggestOutfits(items, {
    occasion: params.occasion,
    temp: params.temp,
    culture: params.culture,
    count: Math.min(params.days, 5),
  });

  const usedIds = new Set<string>();
  const itinerary: TripPlan["day_itinerary"] = [];
  for (let d = 1; d <= params.days; d++) {
    const look = looks.length ? looks[(d - 1) % looks.length] : null;
    if (look) {
      look.garment_ids.forEach((id) => usedIds.add(id));
      itinerary.push({
        day: d,
        label: params.activities[(d - 1) % Math.max(1, params.activities.length)] || params.occasion,
        outfit_name: look.name,
        garment_ids: look.garment_ids,
      });
    } else {
      itinerary.push({
        day: d,
        label: params.occasion,
        outfit_name: "Add more items to generate",
        garment_ids: [],
      });
    }
  }

  const packing_items: TripPlan["packing_items"] = Array.from(usedIds).map((id) => {
    const g = items.find((x) => x.id === id);
    return {
      id: uid(),
      garment_id: id,
      custom_label: g?.name || "Wardrobe item",
      day_number: null,
      packed: false,
      quantity: 1,
    };
  });

  // Add non-wardrobe travel essentials clearly marked separately
  const essentials = ["Undergarments & socks", "Sleepwear", "Toiletries & skincare", "Chargers & adapters"];
  if (params.temp !== null && params.temp < 18) essentials.push("Thermal layer / scarf");
  if (params.activities.some((a) => /swim|beach|pool/i.test(a))) essentials.push("Swimwear & sunglasses");

  for (const label of essentials) {
    packing_items.push({
      id: uid(),
      garment_id: null,
      custom_label: label,
      day_number: null,
      packed: false,
      quantity: 1,
    });
  }

  return { packing_items, day_itinerary: itinerary };
}

export function computeColorAnalysis(params: {
  undertone: "Warm" | "Cool" | "Neutral" | "Olive";
  contrast_level: "Low" | "Medium" | "High";
  value_depth: "Light" | "Medium" | "Deep";
}): ColorAnalysisResult {
  let seasonKey: keyof typeof SEASON_PALETTES = "Soft Autumn";
  if (params.undertone === "Cool") {
    seasonKey = params.contrast_level === "High" || params.value_depth === "Deep" ? "Deep Winter" : "Cool Summer";
  } else if (params.undertone === "Warm") {
    seasonKey = params.contrast_level === "Low" || params.value_depth === "Light" ? "Warm Spring" : "Soft Autumn";
  } else if (params.undertone === "Olive") {
    seasonKey = params.contrast_level === "High" ? "Deep Winter" : "Soft Autumn";
  } else {
    seasonKey = params.value_depth === "Deep" ? "Deep Winter" : "Warm Spring";
  }

  const p = SEASON_PALETTES[seasonKey];
  return {
    id: uid(),
    undertone: params.undertone,
    contrast_level: params.contrast_level,
    value_depth: params.value_depth,
    season_palette: seasonKey,
    recommended_colors: p.recommended,
    avoid_colors: p.avoid,
    metal_recommendation: p.metal,
    notes: p.description,
    created_at: new Date().toISOString(),
  };
}

export function buildLocalStylistReply(
  question: string,
  items: Garment[],
  options: { temp: number | null; culture: CulturePreference; colorSeason: string | null }
): { text: string; outfits: RecommendedOutfitDraft[]; purchases: SuggestedPurchase[] } {
  const lower = question.toLowerCase();
  const matchedOccasion =
    OCCASIONS.find((o) => lower.includes(o.toLowerCase().split(" ")[0])) ||
    (lower.includes("diwali") || lower.includes("pongal") || lower.includes("eid") || lower.includes("navratri")
      ? "Festive"
      : lower.includes("work") || lower.includes("meeting") || lower.includes("interview")
      ? "Office"
      : lower.includes("dinner")
      ? "Date"
      : "Everyday");

  const inferredCulture: CulturePreference =
    lower.includes("kurta") || lower.includes("saree") || lower.includes("ethnic") || lower.includes("indian") || matchedOccasion === "Festive" || matchedOccasion === "Wedding"
      ? "Indian"
      : lower.includes("fusion") || lower.includes("indo-western")
      ? "Fusion"
      : options.culture;

  const outfits = suggestOutfits(items, {
    occasion: matchedOccasion,
    temp: options.temp,
    culture: inferredCulture,
    count: 2,
    colorSeason: options.colorSeason,
  });

  const gaps = detectWardrobeGaps(items, inferredCulture);
  const purchases: SuggestedPurchase[] = gaps.slice(0, 2).map((g) => ({
    title: `Essential ${g.category} (${g.culture === "Indian" ? "Indian wear" : "Versatile neutral"})`,
    category: g.category,
    reason: g.reason,
    estimated_budget_note: "Optional purchase — set your own budget target in Wishlist.",
  }));

  if (!outfits.length) {
    return {
      text: "Your available wardrobe doesn't have enough clean items to assemble a complete look yet. Mark laundry items available or add a top, bottom, and footwear (or an ethnic/dress piece and footwear).",
      outfits: [],
      purchases,
    };
  }

  const first = outfits[0];
  const names = first.garment_ids
    .map((id) => items.find((g) => g.id === id)?.name)
    .filter(Boolean)
    .join(", ");

  const text = `Using your available wardrobe for ${matchedOccasion.toLowerCase()} (${inferredCulture} edit), start with ${names}. It scores ${first.harmony_score}% on color harmony${options.temp !== null ? ` and adapts to ${Math.round(options.temp)}°C weather` : ""}. I kept recommendations strictly to pieces you own — any optional gap ideas are separated below.`;

  return { text, outfits, purchases };
}

export function validateOutfitIds(ids: string[], wardrobe: Garment[]): string[] {
  const validSet = new Set(wardrobe.filter((g) => !g.laundry).map((g) => g.id));
  return Array.from(new Set(ids.filter((id) => validSet.has(id))));
}
