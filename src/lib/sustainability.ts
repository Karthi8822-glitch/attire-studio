import type { Garment, WearLog } from "./types";

export type SustainabilityPeriod = "week" | "month" | "year" | "all";

export interface SustainabilityBreakdown {
  utilization: number; // 0-100, weight 35%
  rewearFrequency: number; // 0-100, weight 30%
  unusedReduction: number; // 0-100, weight 20%
  purchasingEfficiency: number; // 0-100, weight 15%
}

export interface SustainabilityMetrics {
  hasSufficientData: boolean;
  insufficientReason: string | null;
  period: SustainabilityPeriod;
  score: number | null; // null if insufficient data
  tier: string;
  weights: {
    utilization: 0.35;
    rewearFrequency: 0.3;
    unusedReduction: 0.2;
    purchasingEfficiency: 0.15;
  };
  breakdown: SustainabilityBreakdown | null;
  totalItems: number;
  usedItemsCount: number;
  unusedItemsCount: number;
  utilizationPct: number;
  averageWearCount: number;
  averageCostPerWear: number | null;
  totalValue: number;
  totalLoggedWears: number;
  frequentlyWorn: Garment[];
  rarelyWorn: Garment[];
  unusedGarments: Garment[];
  rewearTrend: Array<{ label: string; wears: number }>;
  monthlySpend: Array<{ month: string; spend: number; items: number }>;
  duplicateCategories: Array<{ category: string; count: number }>;
  suggestions: string[];
  methodologyNote: string;
}

export const SUSTAINABILITY_WEIGHTS = {
  utilization: 0.35,
  rewearFrequency: 0.3,
  unusedReduction: 0.2,
  purchasingEfficiency: 0.15,
} as const;

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function getCutoffDate(period: SustainabilityPeriod, now: Date): Date | null {
  if (period === "all") return null;
  const d = new Date(now);
  if (period === "week") d.setDate(d.getDate() - 7);
  else if (period === "month") d.setDate(d.getDate() - 30);
  else if (period === "year") d.setDate(d.getDate() - 365);
  return d;
}

export function getSustainabilityTier(score: number): string {
  if (score >= 85) return "Thriving Rotation";
  if (score >= 70) return "Mindful Closet";
  if (score >= 50) return "Growing Balance";
  return "Early Stage";
}

/**
 * Computes an explainable Wardrobe Sustainability Score strictly from actual
 * logged wardrobe records — zero fabricated carbon or water savings.
 */
export function computeSustainabilityMetrics(
  garments: Garment[],
  wearLogs: WearLog[],
  period: SustainabilityPeriod = "all",
  now: Date = new Date()
): SustainabilityMetrics {
  const cutoff = getCutoffDate(period, now);
  const filteredLogs = cutoff
    ? wearLogs.filter((l) => {
        const d = new Date(l.worn_date);
        return !Number.isNaN(d.getTime()) && d >= cutoff;
      })
    : wearLogs;

  const filteredPurchases = cutoff
    ? garments.filter((g) => {
        if (!g.purchase_date) return false;
        const d = new Date(g.purchase_date);
        return !Number.isNaN(d.getTime()) && d >= cutoff;
      })
    : garments;

  // Build wear counts: for "all" use garment.wears; for period use logs + fallback if no logs exist
  const periodWearsById = new Map<string, number>();
  for (const l of filteredLogs) {
    for (const id of l.garment_ids || []) {
      periodWearsById.set(id, (periodWearsById.get(id) || 0) + 1);
    }
  }

  const getWearCount = (g: Garment): number => {
    if (period === "all") return Math.max(g.wears || 0, periodWearsById.get(g.id) || 0);
    return periodWearsById.get(g.id) || 0;
  };

  const totalItems = garments.length;
  const totalValue = garments.reduce((s, g) => s + (Number(g.price) || 0), 0);

  const wearsList = garments.map((g) => ({ garment: g, count: getWearCount(g) }));
  const totalLoggedWears = wearsList.reduce((s, x) => s + x.count, 0);
  const usedItems = wearsList.filter((x) => x.count > 0);
  const unusedItems = wearsList.filter((x) => x.count === 0);
  const utilizationPct = totalItems > 0 ? Math.round((usedItems.length / totalItems) * 100) : 0;
  const averageWearCount = totalItems > 0 ? Math.round((totalLoggedWears / totalItems) * 10) / 10 : 0;

  const pricedWithWears = wearsList.filter((x) => x.garment.price > 0 && x.count > 0);
  const averageCostPerWear =
    pricedWithWears.length > 0
      ? Math.round(
          pricedWithWears.reduce((s, x) => s + x.garment.price / x.count, 0) / pricedWithWears.length
        )
      : null;

  const sortedDesc = [...wearsList].sort((a, b) => b.count - a.count);
  const frequentlyWorn = sortedDesc.filter((x) => x.count >= 3).slice(0, 6).map((x) => x.garment);
  const rarelyWorn = sortedDesc.filter((x) => x.count > 0 && x.count <= 2).slice(0, 6).map((x) => x.garment);
  const unusedGarments = unusedItems.map((x) => x.garment);

  // Rewear trend chart data
  const trendMap = new Map<string, number>();
  for (const l of filteredLogs) {
    const key = period === "year" || period === "all" ? l.worn_date.slice(0, 7) : l.worn_date.slice(0, 10);
    trendMap.set(key, (trendMap.get(key) || 0) + (l.garment_ids?.length || 1));
  }
  const rewearTrend = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([label, wears]) => ({ label, wears }));

  // Monthly expenditure chart data
  const spendMap = new Map<string, { spend: number; items: number }>();
  for (const g of filteredPurchases) {
    if (!g.purchase_date) continue;
    const ym = g.purchase_date.slice(0, 7);
    const prev = spendMap.get(ym) || { spend: 0, items: 0 };
    spendMap.set(ym, { spend: prev.spend + (Number(g.price) || 0), items: prev.items + 1 });
  }
  const monthlySpend = Array.from(spendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({ month, spend: data.spend, items: data.items }));

  // Duplicate category concentration
  const catCounts = new Map<string, number>();
  for (const g of garments) catCounts.set(g.category, (catCounts.get(g.category) || 0) + 1);
  const duplicateCategories = Array.from(catCounts.entries())
    .filter(([, count]) => count >= 4)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const hasSufficientData = totalItems >= 3 && totalLoggedWears >= 1;
  let score: number | null = null;
  let breakdown: SustainabilityBreakdown | null = null;
  let insufficientReason: string | null = null;

  if (!hasSufficientData) {
    insufficientReason =
      totalItems < 3
        ? "Add at least 3 wardrobe items to unlock your sustainability score."
        : "Log at least 1 wear in this period so your score reflects real usage rather than estimates.";
  } else {
    // 1. Utilization (35%): percentage of wardrobe worn
    const utilization = clamp(utilizationPct);

    // 2. Rewear Frequency (30%): benchmark target of 5 wears/item in all/year, scaled down for shorter periods
    const targetAvg = period === "week" ? 1 : period === "month" ? 2.5 : 5;
    const rewearFrequency = clamp((averageWearCount / targetAvg) * 100);

    // 3. Reduction of Unused Garments (20%)
    const unusedReduction = clamp(100 - (unusedGarments.length / totalItems) * 100);

    // 4. Purchasing Efficiency (15%): ratio of wears to garments added in period
    const addedCount = filteredPurchases.length;
    const purchasingEfficiency =
      addedCount === 0
        ? 95
        : clamp(Math.min(100, (totalLoggedWears / Math.max(1, addedCount)) * 28));

    breakdown = {
      utilization,
      rewearFrequency,
      unusedReduction,
      purchasingEfficiency,
    };

    score = clamp(
      utilization * SUSTAINABILITY_WEIGHTS.utilization +
        rewearFrequency * SUSTAINABILITY_WEIGHTS.rewearFrequency +
        unusedReduction * SUSTAINABILITY_WEIGHTS.unusedReduction +
        purchasingEfficiency * SUSTAINABILITY_WEIGHTS.purchasingEfficiency
    );
  }

  // Actionable, data-grounded suggestions
  const suggestions: string[] = [];
  if (unusedGarments.length > 0) {
    const sampleNames = unusedGarments.slice(0, 2).map((g) => g.name).join(", ");
    suggestions.push(
      `Style ${unusedGarments.length} unworn piece${unusedGarments.length === 1 ? "" : "s"} (${sampleNames}${unusedGarments.length > 2 ? "…" : ""}) in the Outfit Generator before buying new items.`
    );
  }
  if (duplicateCategories.length > 0) {
    const top = duplicateCategories[0];
    suggestions.push(
      `You already own ${top.count} ${top.category.toLowerCase()} pieces — consider pausing purchases in this category to build a balanced capsule.`
    );
  }
  if (averageCostPerWear !== null && averageCostPerWear > 0) {
    suggestions.push(
      `Each additional wear of your highest-cost garments directly lowers your average cost per wear (${averageCostPerWear} per wear currently).`
    );
  }
  if (rarelyWorn.length > 0) {
    suggestions.push(
      `Create a 3-day mini capsule using rarely worn garments like "${rarelyWorn[0].name}" to lift rewear consistency.`
    );
  }
  if (!suggestions.length) {
    suggestions.push("Log wears after each outfit to unlock deeper cost-per-wear and rewear recommendations.");
  }

  return {
    hasSufficientData,
    insufficientReason,
    period,
    score,
    tier: score !== null ? getSustainabilityTier(score) : "Awaiting data",
    weights: { ...SUSTAINABILITY_WEIGHTS },
    breakdown,
    totalItems,
    usedItemsCount: usedItems.length,
    unusedItemsCount: unusedGarments.length,
    utilizationPct,
    averageWearCount,
    averageCostPerWear,
    totalValue,
    totalLoggedWears,
    frequentlyWorn,
    rarelyWorn,
    unusedGarments,
    rewearTrend,
    monthlySpend,
    duplicateCategories,
    suggestions,
    methodologyNote:
      "Measured wardrobe behaviour only (logged wears, utilization, unused ratio, purchase records). Environmental carbon/water savings are intentionally not shown because verified textile lifecycle data is not attached to these items.",
  };
}
