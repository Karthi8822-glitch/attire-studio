"use client";

import React, { useState } from "react";
import { Upload, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { composeLocalTryOnPreview, compressImageFile } from "@/lib/image-tools";
import { uid } from "@/lib/utils";

export default function TryOnPage() {
  const { state, capabilities, addTryOnRecord, deleteTryOnRecord, toast } = useStudio();
  const [userPhoto, setUserPhoto] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function onPickPhoto(file: File | undefined) {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.85);
      setUserPhoto(compressed);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Invalid photo.", "error");
    }
  }

  function toggleGarment(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  }

  async function generatePreview() {
    if (!userPhoto || !selectedIds.length) {
      toast("Upload a reference photo and select 1–4 garments first.", "error");
      return;
    }
    setBusy(true);
    try {
      const garments = selectedIds
        .map((id) => state.garments.find((g) => g.id === id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g));
      const garmentUrls = garments.map((g) => g.image_url).filter(Boolean);
      const preview = await composeLocalTryOnPreview(userPhoto, garmentUrls);

      addTryOnRecord({
        id: uid(),
        garment_ids: selectedIds,
        user_photo_preview: userPhoto,
        result_preview: preview,
        mode: "local_composite",
        is_simulated: true,
        label: `Visualization: ${garments.map((g) => g.name).join(" + ")}`,
        created_at: new Date().toISOString(),
      });
      toast("Generated simulated style visualization locally.", "success");
    } catch {
      toast("Could not generate preview.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Virtual try-on"
      subtitle="Preview outfit colour & silhouette combinations alongside your reference photo."
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E4CEBA] bg-[#EDDBCB]/55 p-4 text-xs leading-relaxed text-[#4C4338]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#7C553E]" />
        <div>
          <p className="font-semibold text-[#252A24]">
            Generated visualization — not a physical fit guarantee
          </p>
          <p className="mt-1">
            {capabilities.tryonConfigured
              ? "External try-on model keys are detected. Previews remain simulated visualizations."
              : "No external AI try-on model is configured yet. Your photo stays strictly inside this browser to create a local styling board preview — never uploaded externally."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="editorial-card space-y-4 p-5 lg:col-span-5">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">1. Reference photo</h2>
          <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#DDD9CE] bg-[#F8F5EF]">
            {userPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={userPhoto} alt="Your reference" className="h-full w-full object-contain" />
            ) : (
              <p className="px-6 text-center text-xs text-[#7A8075]">
                Optional local-only photo. Processed on-device and never published.
              </p>
            )}
          </div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#374B3B] hover:bg-[#F0ECE2]">
            <Upload className="h-4 w-4" />
            Choose reference photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => onPickPhoto(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="editorial-card space-y-4 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-medium text-[#252A24]">2. Select up to 4 garments</h2>
            <Badge variant="outline">{selectedIds.length}/4 chosen</Badge>
          </div>
          <div className="grid max-h-72 grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-4">
            {state.garments.map((g) => {
              const active = selectedIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGarment(g.id)}
                  className={`rounded-xl border p-1.5 text-left cursor-pointer ${
                    active ? "border-[#374B3B] bg-[#E7ECE0]" : "border-[#EAE6DC] bg-[#F8F5EF]"
                  }`}
                >
                  <GarmentVisual garment={g} className="h-24 w-full" />
                  <p className="mt-1 truncate text-[10px] font-medium">{g.name}</p>
                </button>
              );
            })}
          </div>
          <Button onClick={generatePreview} disabled={busy || !userPhoto || !selectedIds.length}>
            <Sparkles className="h-4 w-4" />
            {busy ? "Generating visualization…" : "Create simulated preview"}
          </Button>
        </div>
      </div>

      {state.tryon_history.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 font-serif text-3xl font-medium text-[#252A24]">Recent visualizations</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.tryon_history.map((rec) => (
              <div key={rec.id} className="editorial-card overflow-hidden p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rec.result_preview}
                  alt={rec.label}
                  className="w-full rounded-lg border border-[#EAE6DC]"
                />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Badge variant="sand" className="text-[10px]">Simulated Visualization</Badge>
                    <p className="mt-1 truncate text-xs text-[#666C61]">{rec.label}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteTryOnRecord(rec.id)}
                    aria-label="Delete preview"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
