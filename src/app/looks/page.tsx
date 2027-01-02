"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Star, CheckCircle2, Trash2, CalendarPlus, Share2, Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { OutfitScoreCard } from "@/components/outfit-score-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { OCCASIONS } from "@/lib/constants";
import type { Outfit } from "@/lib/types";
import { dateKey } from "@/lib/utils";

export default function SavedLooksPage() {
  const {
    state,
    updateOutfit,
    deleteOutfit,
    logWear,
    scheduleOutfit,
    shareOutfitToCommunity,
    toast,
  } = useStudio();

  const [occasionFilter, setOccasionFilter] = useState("All");
  const [onlyFav, setOnlyFav] = useState(false);
  const [shareTarget, setShareTarget] = useState<Outfit | null>(null);
  const [shareTitle, setShareTitle] = useState("");
  const [shareCaption, setShareCaption] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Outfit | null>(null);

  const filtered = useMemo(() => {
    return state.outfits.filter((o) => {
      if (occasionFilter !== "All" && o.occasion !== occasionFilter) return false;
      if (onlyFav && !o.favourite) return false;
      return true;
    });
  }, [state.outfits, occasionFilter, onlyFav]);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    if (!shareTarget) return;
    await shareOutfitToCommunity({
      outfit: shareTarget,
      title: shareTitle.trim() || shareTarget.name,
      caption: shareCaption.trim(),
      visibility: "public_community",
      group_id: null,
      poll_question: null,
      poll_options: [],
    });
    setShareTarget(null);
    setShareTitle("");
    setShareCaption("");
    toast("Outfit shared to Community.", "success");
  }

  return (
    <AppShell
      title="Saved outfits"
      subtitle="Collect your favourite combinations, log wears to update cost per wear, and schedule ahead."
      actions={
        <Button size="sm" asChild>
          <Link href="/studio">
            <Plus className="h-4 w-4" />
            Create outfit
          </Link>
        </Button>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <select
          value={occasionFilter}
          onChange={(e) => setOccasionFilter(e.target.value)}
          className="editorial-input w-48"
        >
          <option value="All">All occasions</option>
          {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
        </select>
        <button
          type="button"
          onClick={() => setOnlyFav((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium cursor-pointer ${
            onlyFav ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]" : "border-[#DDD9CE] bg-[#FFFDF9] text-[#51574D]"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${onlyFav ? "fill-current" : ""}`} />
          Favourites only
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD9CE] bg-[#FFFDF9] p-12 text-center">
          <p className="font-serif text-2xl text-[#252A24]">No saved outfits yet</p>
          <p className="mt-1 text-sm text-[#666C61]">
            Save a pairing from the AI Stylist, Outfit Generator, or compose one in the Creation Studio.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button size="sm" asChild><Link href="/generator">Generate outfits</Link></Button>
            <Button size="sm" variant="outline" asChild><Link href="/studio">Open studio</Link></Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((o) => {
            const garments = o.garment_ids
              .map((id) => state.garments.find((g) => g.id === id))
              .filter((g): g is NonNullable<typeof g> => Boolean(g));
            return (
              <article key={o.id} className="editorial-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#252A24]">{o.name}</h2>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge variant="outline">{o.occasion}</Badge>
                      <Badge variant="sand">{o.culture}</Badge>
                      {o.is_ai_generated && <Badge variant="sage">AI styled</Badge>}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle favourite"
                    onClick={() => updateOutfit(o.id, { favourite: !o.favourite })}
                    className="rounded-full p-2 hover:bg-[#F0ECE2] cursor-pointer"
                  >
                    <Heart className={`h-4 w-4 ${o.favourite ? "fill-[#9B3F36] text-[#9B3F36]" : "text-[#7A8075]"}`} />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {garments.slice(0, 4).map((g) => (
                    <div key={g.id} className="rounded-xl bg-[#F8F5EF] p-1.5">
                      <GarmentVisual garment={g} className="h-24 w-full" />
                      <p className="mt-1 truncate text-[10px] font-medium text-[#252A24]">{g.name}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => updateOutfit(o.id, { rating: star })}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          (o.rating || 0) >= star ? "fill-[#C5A25D] text-[#C5A25D]" : "text-[#CCC8BC]"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-[11px] text-[#666C61]">
                    {o.rating ? `${o.rating}/5 rating` : "Rate this look"}
                  </span>
                </div>

                {o.reason && <p className="mt-2 text-xs text-[#666C61]">{o.reason}</p>}

                <div className="mt-3">
                  <OutfitScoreCard
                    garmentIds={o.garment_ids}
                    wardrobe={state.garments}
                    occasion={o.occasion}
                    temp={state.weather?.temperature ?? null}
                    culture={o.culture}
                    colorSeason={state.profile.color_season}
                    feedback={state.feedback}
                    compact
                    onSwapGarment={async (replaceId, withId) => {
                      await updateOutfit(o.id, {
                        garment_ids: o.garment_ids.map((id) => (id === replaceId ? withId : id)),
                      });
                      toast("Updated outfit with wardrobe-validated swap.", "success");
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EAE6DC] pt-3">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await logWear(o.id, o.garment_ids, o.occasion, dateKey(), o.rating);
                      toast(`Logged wear for "${o.name}".`, "success");
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Wore today
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await scheduleOutfit(dateKey(), o.id, "all_day", o.occasion);
                      toast(`Scheduled "${o.name}" for today.`, "success");
                    }}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Schedule
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShareTarget(o);
                      setShareTitle(o.name);
                    }}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="ml-auto"
                    onClick={() => setDeleteTarget(o)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(shareTarget)}
        onOpenChange={(v) => !v && setShareTarget(null)}
        title="Share outfit summary"
        description="Only garment titles, categories, and colours are shared — never private clothing photos."
      >
        <form onSubmit={handleShare} className="space-y-4">
          <input
            required
            value={shareTitle}
            onChange={(e) => setShareTitle(e.target.value)}
            placeholder="Title"
            className="editorial-input"
          />
          <textarea
            rows={3}
            value={shareCaption}
            onChange={(e) => setShareCaption(e.target.value)}
            placeholder="Add context or ask for feedback…"
            className="editorial-input"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShareTarget(null)}>Cancel</Button>
            <Button type="submit">Share to Community</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete saved outfit?"
        description="Your individual wardrobe garments will remain intact."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (deleteTarget) {
                await deleteOutfit(deleteTarget.id);
                toast("Outfit deleted.", "info");
                setDeleteTarget(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
