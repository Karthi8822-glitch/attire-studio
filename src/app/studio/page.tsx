"use client";

import React, { useRef, useState } from "react";
import { Save, RotateCw, Trash2, Plus, ZoomIn, ZoomOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { OCCASIONS } from "@/lib/constants";
import type { CanvasItemPosition } from "@/lib/types";

const BACKDROPS = [
  { key: "paper", label: "Warm Linen", bg: "#F8F5EF" },
  { key: "sand", label: "Sand Silk", bg: "#EFE3D5" },
  { key: "sage", label: "Soft Sage", bg: "#E7EDDC" },
  { key: "white", label: "Atelier White", bg: "#FFFDF9" },
];

export default function StudioCanvasPage() {
  const { state, saveOutfit, toast } = useStudio();
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("Everyday");
  const [notes, setNotes] = useState("");
  const [backdrop, setBackdrop] = useState("paper");
  const [items, setItems] = useState<CanvasItemPosition[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  function addGarmentToBoard(garmentId: string) {
    if (items.some((i) => i.garment_id === garmentId)) return;
    const idx = items.length;
    setItems((prev) => [
      ...prev,
      {
        garment_id: garmentId,
        x: 60 + (idx % 3) * 145,
        y: 50 + Math.floor(idx / 3) * 150,
        scale: 1,
        rotation: idx % 2 === 0 ? -3 : 3,
        zIndex: prev.length + 1,
      },
    ]);
    setSelectedId(garmentId);
  }

  function handlePointerDown(e: React.PointerEvent, id: string) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const item = items.find((i) => i.garment_id === id);
    if (!item) return;
    setSelectedId(id);
    dragRef.current = { id, startX: e.clientX, startY: e.clientY, origX: item.x, origY: item.y };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const targetId = dragRef.current.id;
    const ox = dragRef.current.origX;
    const oy = dragRef.current.origY;
    setItems((prev) =>
      prev.map((i) =>
        i.garment_id === targetId
          ? { ...i, x: Math.max(0, Math.min(540, ox + dx)), y: Math.max(0, Math.min(420, oy + dy)) }
          : i
      )
    );
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function mutateSelected(fn: (i: CanvasItemPosition) => CanvasItemPosition) {
    if (!selectedId) return;
    setItems((prev) => prev.map((i) => (i.garment_id === selectedId ? fn(i) : i)));
  }

  async function handleSave() {
    if (items.length < 2) {
      toast("Place at least two garments on the canvas to save an outfit.", "error");
      return;
    }
    const outfitName = name.trim() || `${occasion} Studio Look`;
    await saveOutfit({
      name: outfitName,
      garment_ids: items.map((i) => i.garment_id),
      occasion,
      season: "All",
      culture: state.profile.culture_preference,
      reason: "Composed manually in the Outfit Creation Studio.",
      notes: notes.trim(),
      rating: null,
      favourite: false,
      source: "studio",
      canvas_layout: items,
      is_ai_generated: false,
    });
    toast(`Saved "${outfitName}" to your looks.`, "success");
    setName("");
    setNotes("");
  }

  const bgHex = BACKDROPS.find((b) => b.key === backdrop)?.bg || "#F8F5EF";

  return (
    <AppShell
      title="Outfit creation studio"
      subtitle="Drag, layer, scale, and rotate pieces from your closet on an editorial flat-lay canvas."
      actions={
        <Button onClick={handleSave}>
          <Save className="h-4 w-4" />
          Save outfit
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Garment Picker */}
        <div className="editorial-card p-4 lg:col-span-4">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">Your pieces</h2>
          <p className="mt-0.5 text-xs text-[#666C61]">Tap a garment to place it onto the board.</p>
          <div className="mt-4 grid max-h-[520px] grid-cols-2 gap-2.5 overflow-y-auto pr-1">
            {state.garments.map((g) => {
              const placed = items.some((i) => i.garment_id === g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => addGarmentToBoard(g.id)}
                  className={`rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                    placed ? "border-[#374B3B] bg-[#E7ECE0]" : "border-[#EAE6DC] bg-[#F8F5EF] hover:border-[#374B3B]/40"
                  }`}
                >
                  <GarmentVisual garment={g} className="h-24 w-full" />
                  <p className="mt-1.5 flex items-center justify-between gap-1 truncate text-[11px] font-medium text-[#252A24]">
                    <span className="truncate">{g.name}</span>
                    {!placed && <Plus className="h-3 w-3 shrink-0 text-[#374B3B]" />}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Board */}
        <div className="space-y-4 lg:col-span-8">
          <div className="editorial-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {BACKDROPS.map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setBackdrop(b.key)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                      backdrop === b.key
                        ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                        : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selectedId}
                  onClick={() => mutateSelected((i) => ({ ...i, scale: Math.min(1.6, i.scale + 0.12) }))}
                  aria-label="Scale up"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selectedId}
                  onClick={() => mutateSelected((i) => ({ ...i, scale: Math.max(0.6, i.scale - 0.12) }))}
                  aria-label="Scale down"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selectedId}
                  onClick={() => mutateSelected((i) => ({ ...i, rotation: (i.rotation + 10) % 360 }))}
                  aria-label="Rotate"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={!selectedId}
                  onClick={() => {
                    setItems((prev) => prev.filter((i) => i.garment_id !== selectedId));
                    setSelectedId(null);
                  }}
                  aria-label="Remove piece"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div
              ref={canvasRef}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{ backgroundColor: bgHex }}
              className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[#DDD9CE] touch-none"
            >
              {items.length === 0 && (
                <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#7A8075]">
                  Select garments on the left to arrange your editorial flat-lay.
                </div>
              )}
              {items.map((pos) => {
                const g = state.garments.find((x) => x.id === pos.garment_id);
                if (!g) return null;
                const selected = selectedId === pos.garment_id;
                return (
                  <div
                    key={pos.garment_id}
                    onPointerDown={(e) => handlePointerDown(e, pos.garment_id)}
                    style={{
                      left: pos.x,
                      top: pos.y,
                      zIndex: pos.zIndex,
                      transform: `scale(${pos.scale}) rotate(${pos.rotation}deg)`,
                    }}
                    className={`absolute w-36 cursor-grab select-none rounded-xl bg-[#FFFDF9]/95 p-2 shadow-sm active:cursor-grabbing ${
                      selected ? "ring-2 ring-[#374B3B]" : "border border-[#DDD9CE]"
                    }`}
                  >
                    <GarmentVisual garment={g} className="h-28 w-full" />
                    <p className="mt-1 truncate text-center text-[10px] font-medium text-[#252A24]">{g.name}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="editorial-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Outfit title (e.g. Sunday Gallery Walk)"
              className="editorial-input"
            />
            <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="editorial-input">
              {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Styling note (optional)"
              className="editorial-input"
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
