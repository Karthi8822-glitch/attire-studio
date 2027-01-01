"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Sparkles, Heart, Info } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { detectWardrobeGaps } from "@/lib/engine";
import { formatMoney } from "@/lib/utils";

export default function ShoppingAssistantPage() {
  const { state, addWishlistItem, toast } = useStudio();
  const [budget, setBudget] = useState(state.profile.budget_monthly || 5000);
  const [goal, setGoal] = useState("Fill versatile gaps for work & festive occasions");
  const [advice, setAdvice] = useState("");
  const [adviceMode, setAdviceMode] = useState<"local" | "gemini" | "openai" | null>(null);
  const [busy, setBusy] = useState(false);

  const gaps = useMemo(
    () => detectWardrobeGaps(state.garments, state.profile.culture_preference),
    [state.garments, state.profile.culture_preference]
  );

  async function askAdvisor() {
    setBusy(true);
    try {
      const res = await fetch("/api/shopping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget,
          currency: state.profile.currency,
          goal,
          culture: state.profile.culture_preference,
          items: state.garments.map((g) => ({
            id: g.id,
            category: g.category,
            culture: g.culture,
            laundry: g.laundry,
          })),
        }),
      });
      const data = await res.json();
      setAdvice(data.advice || "");
      setAdviceMode(data.mode === "gemini" ? "gemini" : data.mode === "openai" ? "openai" : "local");
    } catch {
      toast("Shopping advisor unavailable.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Shopping assistant"
      subtitle="Prioritize what you already own and plan missing essentials thoughtfully within your budget."
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/wishlist">
            <Heart className="h-4 w-4" />
            View wishlist ({state.wishlist.filter((w) => !w.purchased).length})
          </Link>
        </Button>
      }
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9] p-4 text-xs text-[#5D6358]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
        <p>
          Attire Studio never fabricates live store prices, stock counts, or affiliate product links.
          No external retailer feed is currently connected — save verified candidates to your Wishlist
          to check duplicate overlap against your closet first.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="editorial-card space-y-5 p-6 lg:col-span-5">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">Budget & goal</h2>
          <div>
            <div className="flex justify-between text-xs font-medium">
              <span>Monthly cap</span>
              <span>{formatMoney(budget, state.profile.currency)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={50000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-2 w-full accent-[#374B3B]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Shopping intention</label>
            <textarea
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="editorial-input"
            />
          </div>
          <Button className="w-full" onClick={askAdvisor} disabled={busy}>
            <Sparkles className="h-4 w-4" />
            {busy ? "Analyzing wardrobe…" : "Evaluate before buying"}
          </Button>

          {advice && (
            <div className="rounded-xl border border-[#DDD9CE] bg-[#F8F5EF] p-4 text-xs leading-relaxed text-[#252A24]">
              <Badge variant={adviceMode === "gemini" || adviceMode === "openai" ? "sage" : "outline"} className="mb-2 text-[10px]">
                {adviceMode === "gemini" ? "Gemini AI Advisor" : adviceMode === "openai" ? "AI Advisor" : "Local Gap Analysis"}
              </Badge>
              <p>{advice}</p>
            </div>
          )}
        </div>

        <div className="editorial-card p-6 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">Detected wardrobe gaps</h2>
          <p className="mt-1 text-xs text-[#666C61]">
            Based purely on clean garments currently in your digital closet.
          </p>

          {gaps.length === 0 ? (
            <div className="mt-6 rounded-xl bg-[#DFEBC3]/45 p-6 text-sm text-[#252A24]">
              Your wardrobe covers every core category across {state.profile.culture_preference} dressing.
              Explore the Outfit Generator before making a new purchase.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {gaps.map((g, idx) => (
                <div key={idx} className="flex flex-col justify-between gap-3 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-[#374B3B]" />
                      <p className="font-medium text-[#252A24]">{g.category}</p>
                      <Badge variant={g.priority === "high" ? "danger" : "sand"} className="text-[10px]">
                        {g.priority} priority
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#666C61]">{g.reason}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await addWishlistItem({
                        name: `Essential ${g.category}`,
                        category: g.category,
                        culture: g.culture === "Indian" ? "Indian" : "Western",
                        color: "Ivory",
                        brand: "",
                        target_price: Math.round(budget / Math.max(1, gaps.length)),
                        priority: g.priority,
                        source_url: "",
                        notes: g.reason,
                      });
                      toast(`Added ${g.category} to Wishlist.`, "success");
                    }}
                  >
                    Save to wishlist
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
