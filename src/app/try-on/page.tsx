"use client";

import React, { useRef, useState } from "react";
import {
  Upload,
  Camera,
  ShieldAlert,
  Sparkles,
  Trash2,
  Download,
  Lock,
  Layers,
  LayoutGrid,
  CheckCircle2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { BeforeAfterSlider } from "@/components/before-after-slider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { composeLocalTryOnPreview, compressImageFile, downloadDataUrl } from "@/lib/image-tools";
import { uid } from "@/lib/utils";

export default function TryOnPage() {
  const { state, capabilities, addTryOnRecord, deleteTryOnRecord, toast } = useStudio();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [userPhoto, setUserPhoto] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [layoutMode, setLayoutMode] = useState<"board" | "layered">("board");
  const [overlayScale, setOverlayScale] = useState(0.58);
  const [overlayOffsetY, setOverlayOffsetY] = useState(0);
  const [busy, setBusy] = useState(false);
  const [activePreview, setActivePreview] = useState<string>("");

  // Camera capture
  const [camOpen, setCamOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  async function onPickPhoto(file: File | undefined) {
    if (!file) return;
    if (!consentAccepted) {
      toast("Please accept the privacy consent notice before processing a photo.", "info");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 960, 0.86, "jpeg");
      setUserPhoto(compressed);
      setActivePreview("");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Invalid photo.", "error");
    }
  }

  async function openCamera() {
    if (!consentAccepted) {
      toast("Please accept the privacy consent notice before opening your camera.", "info");
      return;
    }
    setCamOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      toast("Camera permission denied or unavailable on this device.", "error");
      setCamOpen(false);
    }
  }

  function closeCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOpen(false);
  }

  function capturePhoto() {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth || 720;
    c.height = v.videoHeight || 960;
    c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    setUserPhoto(c.toDataURL("image/jpeg", 0.86));
    setActivePreview("");
    closeCamera();
    toast("Captured reference photo locally.", "success");
  }

  function toggleGarment(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  }

  function applySavedOutfit(garmentIds: string[]) {
    setSelectedIds(garmentIds.slice(0, 4));
    toast("Loaded saved outfit pieces.", "info");
  }

  async function generatePreview() {
    if (!consentAccepted) {
      toast("Accept privacy consent before generating a preview.", "error");
      return;
    }
    if (!userPhoto || !selectedIds.length) {
      toast("Upload/capture a photo and select 1–4 garments first.", "error");
      return;
    }
    setBusy(true);
    try {
      const garments = selectedIds
        .map((id) => state.garments.find((g) => g.id === id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g));
      const garmentUrls = garments.map((g) => g.image_url).filter(Boolean);
      const preview = await composeLocalTryOnPreview(userPhoto, garmentUrls, {
        layout: layoutMode,
        overlayScale,
        overlayOffsetY,
        garmentLabels: garments.map((g) => g.name),
      });
      setActivePreview(preview);

      addTryOnRecord({
        id: uid(),
        garment_ids: selectedIds,
        user_photo_preview: userPhoto,
        result_preview: preview,
        mode: layoutMode === "layered" ? "local_layered_2d" : "local_composite",
        is_simulated: true,
        label: `2D Preview (${layoutMode === "layered" ? "Layered" : "Board"}): ${garments.map((g) => g.name).join(" + ")}`,
        created_at: new Date().toISOString(),
      });
      toast("Created 2D styling preview locally inside your browser.", "success");
    } catch {
      toast("Could not generate preview.", "error");
    } finally {
      setBusy(false);
    }
  }

  const filteredGarments = state.garments.filter((g) => {
    if (categoryFilter === "All") return true;
    if (categoryFilter === "Full Outfits") return g.category === "Dress" || g.category === "Ethnic";
    return g.category === categoryFilter;
  });

  return (
    <AppShell
      title="Virtual Try-On Studio (2D Preview)"
      subtitle="Preview clothing colours, pairings, and 2D layering locally with your reference photo — private and never uploaded to free third-party AI servers."
    >
      {/* Honest Model & Fit Disclaimer */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E4CEBA] bg-[#EDDBCB]/55 p-4 text-xs leading-relaxed text-[#4C4338]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#7C553E]" />
        <div className="space-y-1">
          <p className="font-semibold text-[#252A24]">
            2D Outfit Preview — Not genuine AI virtual try-on or a physical fit guarantee
          </p>
          <p>
            {capabilities.tryonConfigured
              ? "An external try-on endpoint is configured in environment settings, though previews here remain labelled as non-guaranteed visualizations."
              : "CatVTON (CC BY-NC-SA 4.0, 6–8 GB VRAM) and IDM-VTON (CC BY-NC-SA 4.0, 16–18 GB VRAM) carry non-commercial licences and require dedicated GPU hardware unavailable on free Vercel serverless functions. Rather than sending private photos to unverified third-party servers, this studio runs a private, zero-cost 2D preview strictly inside your browser."}
          </p>
          <p className="text-[11px] text-[#6A5A49]">
            Previews are purely visual styling aids and do not guarantee physical fit, size, drape, or appearance.
          </p>
        </div>
      </div>

      {/* Explicit Privacy Consent Gate */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9] p-4">
        <label className="flex items-start gap-3 text-xs text-[#3D4339] cursor-pointer">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#374B3B]"
          />
          <span>
            <strong className="inline-flex items-center gap-1 text-[#252A24]">
              <Lock className="h-3 w-3 text-[#374B3B]" /> Explicit photo consent:
            </strong>{" "}
            I consent to processing my selected photograph locally in this browser session to generate a 2D outfit preview. My photo is not uploaded to third-party AI services and can be cleared or deleted anytime.
          </span>
        </label>
        {(userPhoto || activePreview) && (
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              setUserPhoto("");
              setActivePreview("");
              toast("Reference photo cleared from memory.", "info");
            }}
          >
            <X className="h-3.5 w-3.5" /> Remove photo
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Step 1: Photo + Camera */}
        <div className="editorial-card space-y-4 p-5 lg:col-span-5">
          <h2 className="font-serif text-2xl font-medium text-[#252A24]">1. Reference photo</h2>

          {activePreview && userPhoto ? (
            <BeforeAfterSlider
              beforeSrc={userPhoto}
              afterSrc={activePreview}
              beforeLabel="Original"
              afterLabel="2D Preview"
            />
          ) : (
            <div className="flex h-72 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#DDD9CE] bg-[#F8F5EF]">
              {userPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userPhoto} alt="Your reference" className="h-full w-full object-contain" />
              ) : (
                <p className="px-6 text-center text-xs text-[#7A8075]">
                  Upload a photo or use your device camera after accepting consent above. Processed on-device only.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex items-center justify-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] px-3 py-2 text-xs font-medium text-[#374B3B] hover:bg-[#F0ECE2] ${
                consentAccepted ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload photo
              <input
                type="file"
                disabled={!consentAccepted}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => onPickPhoto(e.target.files?.[0])}
              />
            </label>
            <Button variant="outline" size="sm" onClick={openCamera} disabled={!consentAccepted}>
              <Camera className="h-3.5 w-3.5" /> Use camera
            </Button>
          </div>

          {activePreview && (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => downloadDataUrl("wareroom-2d-preview.png", activePreview)}
            >
              <Download className="h-3.5 w-3.5" /> Download preview PNG
            </Button>
          )}
        </div>

        {/* Step 2: Wardrobe & Controls */}
        <div className="editorial-card space-y-4 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-medium text-[#252A24]">2. Choose clothing</h2>
            <Badge variant="outline">{selectedIds.length}/4 chosen</Badge>
          </div>

          {state.outfits.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {state.outfits.slice(0, 6).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => applySavedOutfit(o.garment_ids)}
                  className="shrink-0 rounded-full border border-[#DDD9CE] bg-[#F8F5EF] px-3 py-1 text-[11px] font-medium text-[#374B3B] hover:bg-[#E7ECE0] cursor-pointer"
                >
                  Outfit: {o.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {["All", "Top", "Bottom", "Outerwear", "Full Outfits", "Shoes", "Accessory"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  categoryFilter === cat
                    ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                    : "border-[#DDD9CE] text-[#51574D]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid max-h-64 grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-4">
            {filteredGarments.map((g) => {
              const active = selectedIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGarment(g.id)}
                  className={`relative rounded-xl border p-1.5 text-left cursor-pointer ${
                    active ? "border-[#374B3B] bg-[#E7ECE0]" : "border-[#EAE6DC] bg-[#F8F5EF]"
                  }`}
                >
                  {active && (
                    <CheckCircle2 className="absolute right-2 top-2 z-10 h-4 w-4 text-[#374B3B]" />
                  )}
                  <GarmentVisual garment={g} className="h-24 w-full" />
                  <p className="mt-1 truncate text-[10px] font-medium">{g.name}</p>
                </button>
              );
            })}
          </div>

          {/* Preview Style Controls */}
          <div className="rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#252A24]">Preview layout</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLayoutMode("board")}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    layoutMode === "board"
                      ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                      : "border-[#DDD9CE] bg-[#FFFDF9] text-[#51574D]"
                  }`}
                >
                  <LayoutGrid className="h-3 w-3" /> Styling board
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode("layered")}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    layoutMode === "layered"
                      ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]"
                      : "border-[#DDD9CE] bg-[#FFFDF9] text-[#51574D]"
                  }`}
                >
                  <Layers className="h-3 w-3" /> 2D Layered overlay
                </button>
              </div>
            </div>

            {layoutMode === "layered" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-[11px] text-[#51574D]">
                  Garment scale ({Math.round(overlayScale * 100)}%)
                  <input
                    type="range"
                    min={0.35}
                    max={0.9}
                    step={0.02}
                    value={overlayScale}
                    onChange={(e) => setOverlayScale(Number(e.target.value))}
                    className="mt-1 w-full accent-[#374B3B]"
                  />
                </label>
                <label className="text-[11px] text-[#51574D]">
                  Vertical offset ({overlayOffsetY}px)
                  <input
                    type="range"
                    min={-120}
                    max={140}
                    step={4}
                    value={overlayOffsetY}
                    onChange={(e) => setOverlayOffsetY(Number(e.target.value))}
                    className="mt-1 w-full accent-[#374B3B]"
                  />
                </label>
              </div>
            )}
          </div>

          <Button
            onClick={generatePreview}
            disabled={busy || !consentAccepted || !userPhoto || !selectedIds.length}
          >
            <Sparkles className="h-4 w-4" />
            {busy ? "Generating 2D preview…" : "Generate 2D outfit preview"}
          </Button>
        </div>
      </div>

      {state.tryon_history.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 font-serif text-3xl font-medium text-[#252A24]">Saved previews</h2>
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
                    <Badge variant="sand" className="text-[10px]">
                      2D Preview (Not AI Fit)
                    </Badge>
                    <p className="mt-1 truncate text-xs text-[#666C61]">{rec.label}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadDataUrl(`wareroom-preview-${rec.id.slice(0, 6)}.png`, rec.result_preview)}
                      aria-label="Download preview"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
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
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal
        open={camOpen}
        onOpenChange={(open) => !open && closeCamera()}
        title="Capture reference photo"
        description="Processed strictly on this device. Nothing is uploaded externally."
      >
        <div className="space-y-4">
          <video ref={videoRef} playsInline muted className="w-full rounded-xl bg-[#252A24]" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeCamera}>Cancel</Button>
            <Button onClick={capturePhoto}>
              <Camera className="h-4 w-4" /> Capture photo
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
