"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { Leaf, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Badge } from "@/components/ui/badge";
import { GARMENT_COLORS } from "@/lib/constants";
import {
  computeSustainabilityMetrics,
  type SustainabilityPeriod,
} from "@/lib/sustainability";
import { formatMoney } from "@/lib/utils";

const PIE_PALETTE = ["#374B3B", "#6F7F5B", "#A3B489", "#C5A25D", "#B86E53", "#7C553E", "#5D7D9A", "#9C9E9A"];

const PERIODS: Array<{ value: SustainabilityPeriod; label: string }> = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
  { value: "all", label: "All time" },
];

export default function AnalyticsPage() {
  const { state } = useStudio();
  const [period, setPeriod] = useState<SustainabilityPeriod>("all");

  const sustainability = useMemo(
    () => computeSustainabilityMetrics(state.garments, state.wear_logs, period),
    [state.garments, state.wear_logs, period]
  );

  const metrics = useMemo(() => {
    const items = state.garments;
    const byCategoryMap = new Map<string, number>();
    const byColorMap = new Map<string, number>();
    for (const g of items) {
      byCategoryMap.set(g.category, (byCategoryMap.get(g.category) || 0) + 1);
      byColorMap.set(g.color, (byColorMap.get(g.color) || 0) + 1);
    }
    const categoryData = Array.from(byCategoryMap.entries()).map(([name, value]) => ({ name, value }));
    const colorData = Array.from(byColorMap.entries())
      .map(([name, value]) => ({ name, value, fill: GARMENT_COLORS[name] || "#999" }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    return { categoryData, colorData };
  }, [state.garments]);

  return (
    <AppShell
      title="Wardrobe analytics & sustainability"
      subtitle="Every score and chart is derived strictly from your real wardrobe records and logged wears — zero fabricated impact numbers."
      actions={
        <div className="flex flex-wrap gap-1.5 rounded-full border border-[#DDD9CE] bg-[#FFFDF9] p-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                period === p.value
                  ? "bg-[#374B3B] text-[#FFFDF9]"
                  : "text-[#51574D] hover:bg-[#F0ECE2]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      }
    >
      {/* Sustainability Score Card */}
      <section className="editorial-card mb-7 bg-[#E9ECE2]/65 p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-[#374B3B]" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#374B3B]">
                Wardrobe Sustainability Score ({PERIODS.find((p) => p.value === period)?.label})
              </span>
            </div>
            {sustainability.hasSufficientData && sustainability.score !== null ? (
              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-serif text-6xl font-medium text-[#252A24]">
                  {sustainability.score}
                </span>
                <div>
                  <span className="text-sm text-[#666C61]">/ 100</span>
                  <div className="mt-1">
                    <Badge variant="forest">{sustainability.tier}</Badge>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-1.5">
                <p className="font-serif text-2xl font-medium text-[#252A24]">Awaiting logged data</p>
                <p className="text-xs text-[#5E6659]">{sustainability.insufficientReason}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            {[
              { label: "Utilization", weight: "35%", val: sustainability.breakdown?.utilization ?? null },
              { label: "Rewear freq.", weight: "30%", val: sustainability.breakdown?.rewearFrequency ?? null },
              { label: "Unused reduction", weight: "20%", val: sustainability.breakdown?.unusedReduction ?? null },
              { label: "Purchase efficiency", weight: "15%", val: sustainability.breakdown?.purchasingEfficiency ?? null },
            ].map((p) => (
              <div key={p.label} className="rounded-xl border border-[#DDD9CE] bg-[#FFFDF9] p-3.5">
                <p className="text-[11px] text-[#666C61]">{p.label}</p>
                <p className="mt-1 font-serif text-3xl font-medium text-[#252A24]">
                  {p.val !== null ? `${p.val}` : "—"}
                </p>
                <p className="text-[10px] text-[#8D9288]">Weight {p.weight}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#D4DACB] bg-[#FFFDF9]/80 p-3 text-[11px] text-[#51574D]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#374B3B]" />
          <p>{sustainability.methodologyNote}</p>
        </div>
      </section>

      {/* KPI Row */}
      <section className="mb-7 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <div className="editorial-card p-4">
          <p className="text-xs text-[#666C61]">Total items</p>
          <p className="mt-1 font-serif text-3xl font-medium">{sustainability.totalItems}</p>
        </div>
        <div className="editorial-card p-4">
          <p className="text-xs text-[#666C61]">Utilization</p>
          <p className="mt-1 font-serif text-3xl font-medium">{sustainability.utilizationPct}%</p>
        </div>
        <div className="editorial-card p-4">
          <p className="text-xs text-[#666C61]">Avg. wears / item</p>
          <p className="mt-1 font-serif text-3xl font-medium">{sustainability.averageWearCount}</p>
        </div>
        <div className="editorial-card p-4">
          <p className="text-xs text-[#666C61]">Avg. cost / wear</p>
          <p className="mt-1 font-serif text-3xl font-medium">
            {sustainability.averageCostPerWear !== null
              ? formatMoney(sustainability.averageCostPerWear, state.profile.currency)
              : "—"}
          </p>
        </div>
        <div className="editorial-card p-4">
          <p className="text-xs text-[#666C61]">Unused garments</p>
          <p className="mt-1 font-serif text-3xl font-medium">{sustainability.unusedItemsCount}</p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="editorial-card p-6">
          <h2 className="mb-4 font-serif text-2xl font-medium">Rewear trend</h2>
          {sustainability.rewearTrend.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#666C61]">
              Log wears on your outfits to visualize rewear trends over time.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sustainability.rewearTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#666C61" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#666C61" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="wears" stroke="#374B3B" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="editorial-card p-6">
          <h2 className="mb-4 font-serif text-2xl font-medium">Monthly clothing expenditure</h2>
          {sustainability.monthlySpend.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#666C61]">
              Add purchase dates and prices in this period to track expenditure.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sustainability.monthlySpend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#666C61" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#666C61" }} />
                  <Tooltip />
                  <Bar dataKey="spend" fill="#7C553E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="editorial-card p-6">
          <h2 className="mb-4 font-serif text-2xl font-medium">Category distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#666C61" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#666C61" }} />
                <Tooltip />
                <Bar dataKey="value" fill="#374B3B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="editorial-card p-6">
          <h2 className="mb-4 font-serif text-2xl font-medium">Colour distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.colorData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  innerRadius={45}
                  paddingAngle={2}
                >
                  {metrics.colorData.map((entry, idx) => (
                    <Cell key={entry.name} fill={entry.fill || PIE_PALETTE[idx % PIE_PALETTE.length]} stroke="#252A2422" />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-[#666C61]">
            {metrics.colorData.map((c) => (
              <span key={c.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-[#252A24]/20" style={{ backgroundColor: c.fill }} />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Actionable Improvements */}
      <section className="editorial-card mt-6 p-6">
        <h2 className="mb-3 font-serif text-2xl font-medium">Actionable wardrobe improvements</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sustainability.suggestions.map((tip, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-3.5 text-xs text-[#444A40]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
              <p>{tip}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Usage Buckets + Cost per Wear Ledger */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="editorial-card p-5">
          <h3 className="mb-3 font-serif text-xl font-medium">Frequently worn (3+ wears)</h3>
          {sustainability.frequentlyWorn.length === 0 ? (
            <p className="text-xs text-[#666C61]">No garments worn 3+ times in this period yet.</p>
          ) : (
            <div className="divide-y divide-[#EAE6DC] text-xs">
              {sustainability.frequentlyWorn.map((g) => (
                <div key={g.id} className="flex items-center justify-between py-2">
                  <span className="truncate pr-2">{g.name}</span>
                  <Badge variant="sage">{g.wears} wears</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="editorial-card p-5">
          <h3 className="mb-3 font-serif text-xl font-medium">Rarely worn (1–2 wears)</h3>
          {sustainability.rarelyWorn.length === 0 ? (
            <p className="text-xs text-[#666C61]">No rarely worn items recorded in this period.</p>
          ) : (
            <div className="divide-y divide-[#EAE6DC] text-xs">
              {sustainability.rarelyWorn.map((g) => (
                <div key={g.id} className="flex items-center justify-between py-2">
                  <span className="truncate pr-2">{g.name}</span>
                  <Badge variant="sand">{g.wears} wear{g.wears === 1 ? "" : "s"}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="editorial-card p-5">
          <h3 className="mb-3 flex items-center gap-1.5 font-serif text-xl font-medium">
            <AlertCircle className="h-4 w-4 text-[#7C553E]" /> Unused garments ({sustainability.unusedGarments.length})
          </h3>
          {sustainability.unusedGarments.length === 0 ? (
            <p className="text-xs text-[#374B3B]">Every garment has been worn at least once!</p>
          ) : (
            <div className="max-h-52 divide-y divide-[#EAE6DC] overflow-y-auto text-xs">
              {sustainability.unusedGarments.slice(0, 12).map((g) => (
                <div key={g.id} className="flex items-center justify-between py-2">
                  <span className="truncate pr-2">{g.name}</span>
                  <span className="text-[#7A8075]">{formatMoney(g.price, state.profile.currency)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="editorial-card mt-6 p-6">
        <h2 className="mb-3 font-serif text-2xl font-medium">Cost per wear ledger</h2>
        <div className="max-h-72 divide-y divide-[#EAE6DC] overflow-y-auto text-sm">
          {state.garments.map((g) => (
            <div key={g.id} className="flex items-center justify-between py-2.5">
              <div className="min-w-0 pr-3">
                <p className="truncate">{g.name}</p>
                <p className="text-[11px] text-[#7A8075]">
                  {g.wears} wear{g.wears === 1 ? "" : "s"} · {formatMoney(g.price, state.profile.currency)}
                </p>
              </div>
              <span className="font-medium text-[#374B3B]">
                {g.wears > 0 && g.price > 0
                  ? formatMoney(g.price / g.wears, state.profile.currency)
                  : "Unworn"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
