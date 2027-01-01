"use client";

import React, { useState } from "react";
import { Plus, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { COLOR_NAMES, CULTURES, GARMENT_CATEGORIES } from "@/lib/constants";
import { checkWishlistDuplicate, countPairingsForWishlistItem } from "@/lib/engine";
import type { CultureStyle, GarmentCategory } from "@/lib/types";
import { formatMoney } from "@/lib/utils";

export default function WishlistPage() {
  const { state, addWishlistItem, deleteWishlistItem, moveWishlistToWardrobe, toast } = useStudio();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<GarmentCategory>("Top");
  const [culture, setCulture] = useState<CultureStyle>("Western");
  const [color, setColor] = useState("Olive");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("2500");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [notes, setNotes] = useState("");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await addWishlistItem({
      name: name.trim(),
      category,
      culture,
      color,
      brand: brand.trim(),
      target_price: Math.max(0, Number(price) || 0),
      priority,
      source_url: "",
      notes: notes.trim(),
    });
    setName("");
    setBrand("");
    setNotes("");
    toast("Added to Wishlist.", "success");
  }

  return (
    <AppShell
      title="Wishlist"
      subtitle="Evaluate planned purchases against your existing closet for duplicates and outfit pairings before spending."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleAdd} className="editorial-card space-y-3.5 p-6 lg:col-span-4">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">Add desired item</h2>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tailored olive trench"
            className="editorial-input"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select value={category} onChange={(e) => setCategory(e.target.value as GarmentCategory)} className="editorial-input">
              {GARMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={culture} onChange={(e) => setCulture(e.target.value as CultureStyle)} className="editorial-input">
              {CULTURES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select value={color} onChange={(e) => setColor(e.target.value)} className="editorial-input">
              {COLOR_NAMES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Target budget"
              className="editorial-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand (optional)" className="editorial-input" />
            <select value={priority} onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")} className="editorial-input">
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
          </div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why it fills a real gap…" className="editorial-input" />
          <Button type="submit" className="w-full">
            <Plus className="h-4 w-4" />
            Save to wishlist
          </Button>
        </form>

        <div className="space-y-3 lg:col-span-8">
          {state.wishlist.length === 0 ? (
            <div className="editorial-card p-12 text-center text-sm text-[#666C61]">
              Your wishlist is empty. Add intentional pieces you are considering to check duplicate overlap automatically.
            </div>
          ) : (
            state.wishlist.map((w) => {
              const dupes = checkWishlistDuplicate(w, state.garments);
              const pairings = countPairingsForWishlistItem(w, state.garments);
              return (
                <article key={w.id} className={`editorial-card p-5 ${w.purchased ? "opacity-65" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-2xl font-medium text-[#252A24]">{w.name}</h3>
                        <Badge variant={w.purchased ? "sage" : w.priority === "high" ? "danger" : "sand"}>
                          {w.purchased ? "Purchased" : `${w.priority} priority`}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#666C61]">
                        {w.color} {w.category} · {w.culture} · Target {formatMoney(w.target_price, state.profile.currency)}
                      </p>
                      <p className="mt-2 text-xs text-[#374B3B]">
                        Harmonizes with <strong>{pairings}</strong> existing piece{pairings === 1 ? "" : "s"} in your closet.
                      </p>
                      {dupes.length > 0 && !w.purchased && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#EDDBCB]/65 px-2.5 py-1 text-[11px] text-[#5A4735]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Similar owned item: {dupes.map((d) => d.name).join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {!w.purchased && (
                        <Button size="sm" variant="outline" onClick={() => moveWishlistToWardrobe(w.id)}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark bought
                        </Button>
                      )}
                      <Button size="sm" variant="danger" onClick={() => deleteWishlistItem(w.id)} aria-label="Delete wishlist item">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
