"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GARMENT_COLORS } from "@/lib/constants";
import { formatMoney } from "@/lib/utils";

const PIE_PALETTE = ["#374B3B", "#6F7F5B", "#A3B489", "#C5A25D", "#B86E53", "#7C553E", "#5D7D9A", "#9C9E9A"];

export default function AnalyticsPage() {
  const { state } = useStudio();

  const metrics = useMemo(() => {
    const items = state.garments;
    const totalValue = items.reduce((s, g) => s + (Number(g.price) || 0), 0);
    const totalWears = items.reduce((s, g) => s + (g.wears || 0), 0);
    const unused = items.filter((g) => (g.wears || 0) === 0);
    const mostWorn = [...items].sort((a, b) => (b.wears || 0) - (a.wears || 0)).slice(0, 5);
    const leastWorn = [...items].sort((a, b) => (a.wears || 0) - (b.wears || 0)).slice(0, 5);

    const byCategoryMap = new Map<string, number>();
    const byColorMap = new Map<string, number>();
    const byMonthMap = new Map<string, number>();

    for (const g of items) {
      byCategoryMap.set(g.category, (byCategoryMap.get(g.category) || 0) + 1);
      byColorMap.set(g.color, (byColorMap.get(g.color) || 0) + 1);
      if (g.purchase_date) {
        const ym = g.purchase_date.slice(0, 7);
        byMonthMap.set(ym, (byMonthMap.get(ym) || 0) + (Number(g.price) || 0));
      }
    }

    const categoryData = Array.from(byCategoryMap.entries()).map(([name, value]) => ({ name, value }));
    const colorData = Array.from(byColorMap.entries())
      .map(([name, value]) => ({ name, value, fill: GARMENT_COLORS[name] || "#999" }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const monthlySpend = Array.from(byMonthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, spend]) => ({ month, spend }));

    return {
      totalItems: items.length,
      totalValue,
      totalWears,
      unused,
      mostWorn,
      leastWorn,
      categoryData,
      colorData,
      monthlySpend,
    };
  }, [state.garments]);

  return (
    <AppShell
      title="Wardrobe analytics"
      subtitle="Every metric is calculated directly from your real wardrobe records and logged wears — never fabricated."
    >
      <section className="mb-7 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="editorial-card p-5">
          <p className="text-xs text-[#666C61]">Total items</p>
          <p className="mt-1 font-serif text-4xl font-medium">{metrics.totalItems}</p>
        </div>
        <div className="editorial-card p-5">
          <p className="text-xs text-[#666C61]">Wardrobe value</p>
          <p className="mt-1 font-serif text-4xl font-medium">
            {formatMoney(metrics.totalValue, state.profile.currency)}
          </p>
        </div>
        <div className="editorial-card p-5">
          <p className="text-xs text-[#666C61]">Total logged wears</p>
          <p className="mt-1 font-serif text-4xl font-medium">{metrics.totalWears}</p>
        </div>
        <div className="editorial-card p-5">
          <p className="text-xs text-[#666C61]">Unused pieces</p>
          <p className="mt-1 font-serif text-4xl font-medium">{metrics.unused.length}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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

        <div className="editorial-card p-6 lg:col-span-2">
          <h2 className="mb-4 font-serif text-2xl font-medium">Monthly clothing expenditure</h2>
          {metrics.monthlySpend.length === 0 ? (
            <p className="text-sm text-[#666C61]">Add purchase dates and prices to garments to track monthly spend.</p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlySpend}>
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
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="editorial-card p-6">
          <h2 className="mb-3 font-serif text-2xl font-medium">Most-worn items</h2>
          <div className="divide-y divide-[#EAE6DC] text-sm">
            {metrics.mostWorn.map((g) => (
              <div key={g.id} className="flex items-center justify-between py-2.5">
                <span>{g.name}</span>
                <span className="text-xs text-[#666C61]">{g.wears} wear{g.wears === 1 ? "" : "s"}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="editorial-card p-6">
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
        </div>
      </section>
    </AppShell>
  );
}
