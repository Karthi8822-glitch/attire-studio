"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  Upload,
  Camera,
  Heart,
  Sparkles,
  Trash2,
  Edit3,
  Eraser,
  CopyCheck,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import {
  COLOR_NAMES,
  CULTURES,
  GARMENT_CATEGORIES,
  GARMENT_COLORS,
  INDIAN_SUBCATEGORIES,
  MATERIALS,
  OCCASIONS,
  PATTERNS,
  SEASONS,
  WESTERN_SUBCATEGORIES,
} from "@/lib/constants";
import type { CultureStyle, Garment, GarmentCategory } from "@/lib/types";
import {
  compressImageFile,
  cropImageDataUrl,
  detectDominantColorName,
  removeSimpleBackground,
  type BackdropMode,
  type ExportImageFormat,
} from "@/lib/image-tools";
import { BeforeAfterSlider } from "@/components/before-after-slider";
import { detectDuplicates } from "@/lib/engine";
import { dateKey, formatMoney } from "@/lib/utils";

interface DraftForm {
  id?: string;
  name: string;
  category: GarmentCategory;
  subcategory: string;
  culture: CultureStyle;
  color: string;
  pattern: string;
  material: string;
  brand: string;
  size: string;
  seasons: string[];
  occasions: string[];
  price: string;
  purchase_date: string;
  laundry: boolean;
  favourite: boolean;
  image_url: string;
  bg_removed: boolean;
  ai_tagged: boolean;
  notes: string;
}

const emptyDraft = (): DraftForm => ({
  name: "",
  category: "Top",
  subcategory: "Shirt",
  culture: "Western",
  color: "Ivory",
  pattern: "Solid",
  material: "Cotton",
  brand: "",
  size: "",
  seasons: ["All"],
  occasions: ["Everyday"],
  price: "0",
  purchase_date: dateKey(),
  laundry: false,
  favourite: false,
  image_url: "",
  bg_removed: false,
  ai_tagged: false,
  notes: "",
});

export default function WardrobePage() {
  const { state, addGarment, updateGarment, deleteGarment, bulkAddGarments, toast } = useStudio();

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("All");
  const [cultureFilter, setCultureFilter] = useState<string>("All");
  const [colorFilter, setColorFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<DraftForm>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [tagging, setTagging] = useState(false);
  const [bgBusy, setBgBusy] = useState(false);
  const [bgProgress, setBgProgress] = useState<{ pct: number; stage: string } | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string>("");
  const [autoCleanBg, setAutoCleanBg] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(42);
  const [bgBackdrop, setBgBackdrop] = useState<BackdropMode>("transparent");
  const [bgFormat, setBgFormat] = useState<ExportImageFormat>("png");
  const [compareBg, setCompareBg] = useState(false);
  const [batchStatus, setBatchStatus] = useState<{ total: number; done: number; failed: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Garment | null>(null);

  // Camera capture modal
  const [camOpen, setCamOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const bulkRef = useRef<HTMLInputElement | null>(null);

  const duplicates = useMemo(() => detectDuplicates(state.garments), [state.garments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.garments.filter((g) => {
      if (catFilter !== "All" && g.category !== catFilter) return false;
      if (cultureFilter !== "All" && g.culture !== cultureFilter) return false;
      if (colorFilter !== "All" && g.color !== colorFilter) return false;
      if (statusFilter === "Available" && g.laundry) return false;
      if (statusFilter === "Laundry" && !g.laundry) return false;
      if (statusFilter === "Favourites" && !g.favourite) return false;
      if (q) {
        const hay = `${g.name} ${g.category} ${g.subcategory} ${g.color} ${g.brand} ${g.material} ${g.pattern} ${g.occasions.join(" ")} ${g.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.garments, query, catFilter, cultureFilter, colorFilter, statusFilter]);

  function openAdd() {
    setDraft(emptyDraft());
    setOriginalImageUrl("");
    setCompareBg(false);
    setBgProgress(null);
    setModalOpen(true);
  }

  function openEdit(g: Garment) {
    setOriginalImageUrl(g.image_url);
    setCompareBg(false);
    setBgProgress(null);
    setDraft({
      id: g.id,
      name: g.name,
      category: g.category,
      subcategory: g.subcategory,
      culture: g.culture,
      color: g.color,
      pattern: g.pattern,
      material: g.material,
      brand: g.brand,
      size: g.size,
      seasons: g.seasons.length ? g.seasons : ["All"],
      occasions: g.occasions.length ? g.occasions : ["Everyday"],
      price: String(g.price || 0),
      purchase_date: g.purchase_date || dateKey(),
      laundry: g.laundry,
      favourite: g.favourite,
      image_url: g.image_url,
      bg_removed: g.bg_removed,
      ai_tagged: g.ai_tagged,
      notes: g.notes,
    });
    setModalOpen(true);
  }

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 900, 0.85, bgFormat);
      const dominant = await detectDominantColorName(compressed);
      setOriginalImageUrl(compressed);
      setCompareBg(false);
      setDraft((d) => ({ ...d, image_url: compressed, color: dominant, bg_removed: false }));
      if (autoCleanBg) {
        try {
          setBgBusy(true);
          const cutout = await removeSimpleBackground(compressed, bgTolerance, {
            backdrop: bgBackdrop,
            format: bgBackdrop === "transparent" ? "png" : bgFormat,
            onProgress: (pct, stage) => setBgProgress({ pct, stage }),
          });
          setDraft((d) => ({ ...d, image_url: cutout, bg_removed: bgBackdrop !== "original" }));
          setCompareBg(true);
        } catch {
          toast("Auto background cleanup skipped — keeping original photo.", "info");
        } finally {
          setBgBusy(false);
          setBgProgress(null);
        }
      }
      await runAutoTag(compressed, file.name, dominant);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not process image.", "error");
    }
  }

  async function runAutoTag(imageDataUrl?: string, filename = "", dominantColor = draft.color) {
    setTagging(true);
    try {
      const res = await fetch("/api/tag-garment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: imageDataUrl || draft.image_url || undefined,
          filename: filename || draft.name,
          dominantColor,
        }),
      });
      if (!res.ok) throw new Error("Tagging request failed.");
      const data = await res.json();
      if (data.attributes) {
        const a = data.attributes;
        setDraft((d) => ({
          ...d,
          name: d.name || a.name || "",
          category: GARMENT_CATEGORIES.includes(a.category) ? a.category : d.category,
          subcategory: a.subcategory || d.subcategory,
          culture: CULTURES.includes(a.culture) ? a.culture : d.culture,
          color: COLOR_NAMES.includes(a.color) ? a.color : d.color,
          pattern: a.pattern || d.pattern,
          material: a.material || d.material,
          occasions: Array.isArray(a.occasions) && a.occasions.length ? a.occasions : d.occasions,
          seasons: Array.isArray(a.seasons) && a.seasons.length ? a.seasons : d.seasons,
          ai_tagged: data.mode === "gemini" || data.mode === "openai",
        }));
      }
      toast(
        data.mode === "gemini" || data.mode === "openai"
          ? `${data.mode === "gemini" ? "Gemini AI" : "AI"} recognized garment attributes. Review before saving.`
          : data.notice || "Tagged locally using color & filename heuristics.",
        data.mode === "gemini" || data.mode === "openai" ? "success" : "info"
      );
    } catch {
      toast("Auto-tagging unavailable. Fill details manually.", "error");
    } finally {
      setTagging(false);
    }
  }

  async function handleRemoveBackground() {
    const source = originalImageUrl || draft.image_url;
    if (!source) return;
    if (bgBackdrop === "original") {
      setDraft((d) => ({ ...d, image_url: source, bg_removed: false }));
      setCompareBg(false);
      toast("Restored original image.", "info");
      return;
    }
    setBgBusy(true);
    try {
      const cutout = await removeSimpleBackground(source, bgTolerance, {
        backdrop: bgBackdrop,
        format: bgBackdrop === "transparent" ? "png" : bgFormat,
        onProgress: (pct, stage) => setBgProgress({ pct, stage }),
      });
      setDraft((d) => ({ ...d, image_url: cutout, bg_removed: true }));
      setCompareBg(true);
      toast(
        bgBackdrop === "cream"
          ? "Background replaced with WAREROOM cream locally."
          : "Background removed locally.",
        "success"
      );
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Background removal works best on solid light backgrounds.",
        "error"
      );
    } finally {
      setBgBusy(false);
      setBgProgress(null);
    }
  }

  async function handleCropTrim() {
    if (!draft.image_url) return;
    try {
      const cropped = await cropImageDataUrl(
        draft.image_url,
        { top: 0.08, right: 0.08, bottom: 0.08, left: 0.08 },
        draft.bg_removed ? "png" : bgFormat,
        0.88
      );
      setDraft((d) => ({ ...d, image_url: cropped }));
      toast("Trimmed 8% border margin.", "success");
    } catch {
      toast("Could not crop image.", "error");
    }
  }

  async function handleBulkUpload(files: FileList | null) {
    if (!files || !files.length) return;
    const list = Array.from(files).slice(0, 12);
    setBatchStatus({ total: list.length, done: 0, failed: 0 });
    const itemsToAdd: Array<Omit<Garment, "id" | "created_at" | "wears">> = [];
    let failed = 0;
    for (let idx = 0; idx < list.length; idx++) {
      const file = list[idx];
      try {
        let compressed = await compressImageFile(file, 900, 0.84, bgFormat);
        let bgRemoved = false;
        if (autoCleanBg) {
          try {
            compressed = await removeSimpleBackground(compressed, bgTolerance, {
              backdrop: bgBackdrop,
              format: bgBackdrop === "transparent" ? "png" : bgFormat,
            });
            bgRemoved = bgBackdrop !== "original";
          } catch {
            // graceful fallback to original compressed photo
          }
        }
        const color = await detectDominantColorName(compressed);
        const res = await fetch("/api/tag-garment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, dominantColor: color }),
        });
        const data = res.ok ? await res.json() : null;
        const a = data?.attributes || {};
        itemsToAdd.push({
          name: a.name || file.name.replace(/\.[^.]+$/, ""),
          category: GARMENT_CATEGORIES.includes(a.category) ? a.category : "Top",
          subcategory: a.subcategory || "",
          culture: CULTURES.includes(a.culture) ? a.culture : "Western",
          color: COLOR_NAMES.includes(a.color) ? a.color : color,
          pattern: a.pattern || "Solid",
          material: a.material || "Cotton",
          brand: "",
          size: "",
          seasons: ["All"],
          occasions: Array.isArray(a.occasions) ? a.occasions : ["Everyday"],
          price: 0,
          purchase_date: dateKey(),
          laundry: false,
          favourite: false,
          image_url: compressed,
          bg_removed: bgRemoved,
          ai_tagged: data?.mode === "gemini" || data?.mode === "openai",
          notes: "Added via bulk upload — review price & details.",
        });
      } catch {
        failed++;
      }
      setBatchStatus({ total: list.length, done: idx + 1, failed });
    }
    if (itemsToAdd.length) {
      await bulkAddGarments(itemsToAdd);
      toast(
        `Added ${itemsToAdd.length} item${itemsToAdd.length > 1 ? "s" : ""}${failed ? ` (${failed} skipped)` : ""}.`,
        failed ? "info" : "success"
      );
    } else if (failed) {
      toast(`All ${failed} image(s) failed to process.`, "error");
    }
    setTimeout(() => setBatchStatus(null), 2500);
  }

  async function openCamera() {
    setCamOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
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

  async function captureFrame() {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth || 640;
    c.height = v.videoHeight || 640;
    c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", 0.82);
    closeCamera();
    const color = await detectDominantColorName(dataUrl);
    setDraft({ ...emptyDraft(), image_url: dataUrl, color });
    setModalOpen(true);
    await runAutoTag(dataUrl, "camera-capture.jpg", color);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) {
      toast("Please enter a garment name.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        category: draft.category,
        subcategory: draft.subcategory,
        culture: draft.culture,
        color: draft.color,
        pattern: draft.pattern,
        material: draft.material,
        brand: draft.brand.trim(),
        size: draft.size.trim(),
        seasons: draft.seasons,
        occasions: draft.occasions,
        price: Math.max(0, Number(draft.price) || 0),
        purchase_date: draft.purchase_date || null,
        laundry: draft.laundry,
        favourite: draft.favourite,
        image_url: draft.image_url,
        bg_removed: draft.bg_removed,
        ai_tagged: draft.ai_tagged,
        notes: draft.notes.trim(),
      };
      if (draft.id) {
        await updateGarment(draft.id, payload);
        toast("Garment updated.", "success");
      } else {
        await addGarment(payload);
        toast("Garment added to wardrobe.", "success");
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const subcatOptions =
    draft.culture === "Indian"
      ? INDIAN_SUBCATEGORIES
      : draft.culture === "Fusion"
      ? [...INDIAN_SUBCATEGORIES, ...(WESTERN_SUBCATEGORIES[draft.category] || [])]
      : WESTERN_SUBCATEGORIES[draft.category] || [];

  return (
    <AppShell
      title="Digital wardrobe"
      subtitle="Upload, auto-tag, organize Western & Indian pieces, and keep every garment ready to style."
      actions={
        <>
          <input
            ref={bulkRef}
            id="wardrobe-bulk-upload"
            name="wardrobe-bulk-upload"
            aria-label="Bulk upload garment photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleBulkUpload(e.target.files)}
          />
          <Button variant="outline" size="sm" onClick={() => bulkRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Bulk upload
          </Button>
          <Button variant="outline" size="sm" onClick={openCamera}>
            <Camera className="h-4 w-4" />
            Camera
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        </>
      }
    >
      {/* Batch Upload Progress */}
      {batchStatus && (
        <div className="mb-4 rounded-xl border border-[#DDD9CE] bg-[#FFFDF9] p-3 text-xs">
          <div className="mb-1.5 flex justify-between">
            <span>Processing batch upload… ({batchStatus.done}/{batchStatus.total})</span>
            {batchStatus.failed > 0 && <span className="text-[#9B3F36]">{batchStatus.failed} failed</span>}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#E6E2D8]">
            <div
              className="h-full bg-[#374B3B] transition-all"
              style={{ width: `${Math.round((batchStatus.done / Math.max(1, batchStatus.total)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Duplicate Alert */}
      {duplicates.length > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E4CEBA] bg-[#EDDBCB]/50 p-4 text-xs text-[#4C4338]">
          <CopyCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7C553E]" />
          <div>
            <p className="font-medium">
              Possible duplicate clothing detected ({duplicates.length} pair{duplicates.length > 1 ? "s" : ""})
            </p>
            <p className="mt-0.5">
              Example: &ldquo;{duplicates[0].a.name}&rdquo; &amp; &ldquo;{duplicates[0].b.name}&rdquo; — {duplicates[0].similarity}
            </p>
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D9288]" />
          <input
            id="wardrobe-search"
            name="wardrobe-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, fabric, brand, occasion…"
            className="editorial-input pl-9"
            aria-label="Search wardrobe"
          />
        </div>
        <select id="wardrobe-cat-filter" name="wardrobe-cat-filter" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="editorial-input" aria-label="Filter category">
          <option value="All">All categories</option>
          {GARMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select id="wardrobe-culture-filter" name="wardrobe-culture-filter" value={cultureFilter} onChange={(e) => setCultureFilter(e.target.value)} className="editorial-input" aria-label="Filter culture">
          <option value="All">Western & Indian</option>
          {CULTURES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select id="wardrobe-color-filter" name="wardrobe-color-filter" value={colorFilter} onChange={(e) => setColorFilter(e.target.value)} className="editorial-input" aria-label="Filter color">
          <option value="All">All colours</option>
          {COLOR_NAMES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select id="wardrobe-status-filter" name="wardrobe-status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="editorial-input" aria-label="Filter status">
          <option value="All">All status</option>
          <option value="Available">Available</option>
          <option value="Laundry">In laundry</option>
          <option value="Favourites">Favourites</option>
        </select>
      </div>

      {/* Results count */}
      <div className="mb-4 flex items-center justify-between text-xs text-[#666C61]">
        <span>Showing {filtered.length} of {state.garments.length} garments</span>
        {(query || catFilter !== "All" || cultureFilter !== "All" || colorFilter !== "All" || statusFilter !== "All") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCatFilter("All");
              setCultureFilter("All");
              setColorFilter("All");
              setStatusFilter("All");
            }}
            className="font-medium text-[#374B3B] underline cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD9CE] bg-[#FFFDF9] p-12 text-center">
          <p className="font-serif text-2xl text-[#252A24]">No matching garments</p>
          <p className="mt-1 text-sm text-[#666C61]">Try adjusting your filters or add a new clothing piece.</p>
          <Button className="mt-4" size="sm" onClick={openAdd}>Add item</Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((g) => (
            <article key={g.id} className="editorial-card flex flex-col overflow-hidden p-2.5">
              <div className="relative">
                <GarmentVisual garment={g} className="h-44 w-full" />
                <button
                  type="button"
                  aria-label={g.favourite ? "Remove favourite" : "Mark favourite"}
                  onClick={() => updateGarment(g.id, { favourite: !g.favourite })}
                  className="absolute right-2 top-2 rounded-full border border-[#DDD9CE] bg-[#FFFDF9]/90 p-1.5 text-[#51574D] hover:text-[#9B3F36] cursor-pointer"
                >
                  <Heart className={`h-3.5 w-3.5 ${g.favourite ? "fill-[#9B3F36] text-[#9B3F36]" : ""}`} />
                </button>
                {g.laundry && (
                  <Badge variant="sand" className="absolute bottom-2 left-2 text-[10px]">
                    In laundry
                  </Badge>
                )}
              </div>

              <div className="mt-2.5 flex-1 px-1">
                <p className="truncate text-sm font-medium text-[#252A24]">{g.name}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#666C61]">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-[#252A24]/20"
                    style={{ backgroundColor: GARMENT_COLORS[g.color] || "#999" }}
                  />
                  <span className="truncate">{g.color} · {g.category}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#7A8075]">
                  {g.culture} · {g.wears} wear{g.wears === 1 ? "" : "s"} · {formatMoney(g.price, state.profile.currency)}
                </p>
              </div>

              <div className="mt-3 flex items-center gap-1.5 border-t border-[#EAE6DC] pt-2.5">
                <button
                  type="button"
                  onClick={() => updateGarment(g.id, { laundry: !g.laundry })}
                  className="flex-1 rounded-md border border-[#DDD9CE] px-2 py-1 text-[11px] font-medium text-[#374B3B] hover:bg-[#F0ECE2] cursor-pointer"
                >
                  {g.laundry ? "Mark clean" : "Laundry"}
                </button>
                <button
                  type="button"
                  aria-label={`Edit ${g.name}`}
                  onClick={() => openEdit(g)}
                  className="rounded-md border border-[#DDD9CE] p-1.5 text-[#51574D] hover:bg-[#F0ECE2] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${g.name}`}
                  onClick={() => setDeleteTarget(g)}
                  className="rounded-md border border-[#E4C2BE] p-1.5 text-[#9B3F36] hover:bg-[#FBF2F1] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Garment Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={draft.id ? "Edit garment" : "Add garment"}
        description="Images are compressed automatically and stored privately."
        className="max-w-[740px]"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="w-full sm:w-56 shrink-0 space-y-2">
              {compareBg && originalImageUrl && draft.image_url ? (
                <BeforeAfterSlider
                  beforeSrc={originalImageUrl}
                  afterSrc={draft.image_url}
                  beforeLabel="Original"
                  afterLabel="Cleaned"
                  checkerboard={bgBackdrop === "transparent"}
                  className="[&>div]:h-44"
                />
              ) : (
                <GarmentVisual
                  garment={{
                    name: draft.name || "Preview",
                    category: draft.category,
                    color: draft.color,
                    image_url: draft.image_url,
                    bg_removed: draft.bg_removed,
                  }}
                  className="h-44 w-full border border-[#DDD9CE]"
                />
              )}

              {bgProgress && (
                <div className="space-y-1 text-[10px] text-[#51574D]">
                  <p>{bgProgress.stage} ({bgProgress.pct}%)</p>
                  <div className="h-1 overflow-hidden rounded-full bg-[#E6E2D8]">
                    <div className="h-full bg-[#374B3B]" style={{ width: `${bgProgress.pct}%` }} />
                  </div>
                </div>
              )}

              <label htmlFor="garment-photo-upload" className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#374B3B] hover:bg-[#F0ECE2]">
                <Upload className="h-3.5 w-3.5" />
                Upload photo
                <input
                  id="garment-photo-upload"
                  name="garment-photo-upload"
                  aria-label="Upload garment photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-w-0 px-2 text-[11px]"
                  disabled={!draft.image_url || bgBusy}
                  onClick={handleRemoveBackground}
                >
                  <Eraser className="h-3 w-3 shrink-0" />
                  <span className="truncate">{bgBusy ? "…" : "Clean BG"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-w-0 px-2 text-[11px]"
                  disabled={tagging}
                  onClick={() => runAutoTag(draft.image_url, draft.name, draft.color)}
                >
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span className="truncate">{tagging ? "…" : "Auto-tag"}</span>
                </Button>
              </div>

              {/* Background Removal Controls */}
              <div className="space-y-1.5 rounded-lg border border-[#EAE6DC] bg-[#F8F5EF] p-2 text-[10px]">
                <label htmlFor="garment-auto-bg" className="flex items-center gap-1.5 text-[#3D4339] cursor-pointer">
                  <input
                    id="garment-auto-bg"
                    name="garment-auto-bg"
                    type="checkbox"
                    checked={autoCleanBg}
                    onChange={(e) => setAutoCleanBg(e.target.checked)}
                    className="accent-[#374B3B]"
                  />
                  Auto-clean BG on upload
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(["transparent", "cream", "original"] as BackdropMode[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBgBackdrop(b)}
                      className={`rounded border px-1 py-0.5 capitalize cursor-pointer ${
                        bgBackdrop === b ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]" : "border-[#DDD9CE] bg-[#FFFDF9] text-[#51574D]"
                      }`}
                    >
                      {b === "transparent" ? "Clear" : b}
                    </button>
                  ))}
                </div>
                <label htmlFor="garment-bg-tol" className="block text-[#666C61]">
                  Edge tolerance ({bgTolerance})
                  <input
                    id="garment-bg-tol"
                    name="garment-bg-tol"
                    type="range"
                    min={18}
                    max={85}
                    value={bgTolerance}
                    onChange={(e) => setBgTolerance(Number(e.target.value))}
                    className="w-full accent-[#374B3B]"
                  />
                </label>
                <div className="flex items-center justify-between gap-1">
                  <select
                    id="garment-bg-format"
                    name="garment-bg-format"
                    value={bgFormat}
                    onChange={(e) => setBgFormat(e.target.value as ExportImageFormat)}
                    className="rounded border border-[#DDD9CE] bg-[#FFFDF9] px-1 py-0.5 text-[10px]"
                    aria-label="Output image format"
                  >
                    <option value="webp">WebP</option>
                    <option value="png">PNG</option>
                  </select>
                  <button
                    type="button"
                    disabled={!draft.image_url}
                    onClick={handleCropTrim}
                    className="rounded border border-[#DDD9CE] bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-medium text-[#374B3B] disabled:opacity-50 cursor-pointer"
                  >
                    Crop 8%
                  </button>
                  {originalImageUrl && draft.bg_removed && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, image_url: originalImageUrl, bg_removed: false }));
                        setCompareBg(false);
                      }}
                      className="rounded border border-[#DDD9CE] bg-[#FFFDF9] px-1.5 py-0.5 text-[10px] text-[#7C553E] cursor-pointer"
                    >
                      Restore
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="garment-name" className="mb-1 block text-xs font-medium">Name *</label>
                <input
                  id="garment-name"
                  name="garment-name"
                  required
                  maxLength={120}
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="Chanderi ivory kurta"
                  className="editorial-input"
                />
              </div>

              <div>
                <label htmlFor="garment-category" className="mb-1 block text-xs font-medium">Category</label>
                <select
                  id="garment-category"
                  name="garment-category"
                  value={draft.category}
                  onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as GarmentCategory }))}
                  className="editorial-input"
                >
                  {GARMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-culture" className="mb-1 block text-xs font-medium">Style tradition</label>
                <select
                  id="garment-culture"
                  name="garment-culture"
                  value={draft.culture}
                  onChange={(e) => setDraft((d) => ({ ...d, culture: e.target.value as CultureStyle }))}
                  className="editorial-input"
                >
                  {CULTURES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-subcategory" className="mb-1 block text-xs font-medium">Type / Subcategory</label>
                <select
                  id="garment-subcategory"
                  name="garment-subcategory"
                  value={draft.subcategory}
                  onChange={(e) => setDraft((d) => ({ ...d, subcategory: e.target.value }))}
                  className="editorial-input"
                >
                  <option value="">Select type</option>
                  {subcatOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-color" className="mb-1 block text-xs font-medium">Colour</label>
                <select
                  id="garment-color"
                  name="garment-color"
                  value={draft.color}
                  onChange={(e) => setDraft((d) => ({ ...d, color: e.target.value }))}
                  className="editorial-input"
                >
                  {COLOR_NAMES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-pattern" className="mb-1 block text-xs font-medium">Pattern</label>
                <select
                  id="garment-pattern"
                  name="garment-pattern"
                  value={draft.pattern}
                  onChange={(e) => setDraft((d) => ({ ...d, pattern: e.target.value }))}
                  className="editorial-input"
                >
                  {PATTERNS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-material" className="mb-1 block text-xs font-medium">Material</label>
                <select
                  id="garment-material"
                  name="garment-material"
                  value={draft.material}
                  onChange={(e) => setDraft((d) => ({ ...d, material: e.target.value }))}
                  className="editorial-input"
                >
                  {MATERIALS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="garment-brand" className="mb-1 block text-xs font-medium">Brand</label>
                <input
                  id="garment-brand"
                  name="garment-brand"
                  value={draft.brand}
                  onChange={(e) => setDraft((d) => ({ ...d, brand: e.target.value }))}
                  placeholder="Optional"
                  className="editorial-input"
                />
              </div>

              <div>
                <label htmlFor="garment-size" className="mb-1 block text-xs font-medium">Size</label>
                <input
                  id="garment-size"
                  name="garment-size"
                  value={draft.size}
                  onChange={(e) => setDraft((d) => ({ ...d, size: e.target.value }))}
                  placeholder="M, UK 8, Free"
                  className="editorial-input"
                />
              </div>

              <div>
                <label htmlFor="garment-price" className="mb-1 block text-xs font-medium">Price ({state.profile.currency})</label>
                <input
                  id="garment-price"
                  name="garment-price"
                  type="number"
                  min={0}
                  max={10000000}
                  value={draft.price}
                  onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
                  className="editorial-input"
                />
              </div>

              <div>
                <label htmlFor="garment-purchase-date" className="mb-1 block text-xs font-medium">Purchase date</label>
                <input
                  id="garment-purchase-date"
                  name="garment-purchase-date"
                  type="date"
                  value={draft.purchase_date}
                  onChange={(e) => setDraft((d) => ({ ...d, purchase_date: e.target.value }))}
                  className="editorial-input"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Occasions</label>
            <div className="flex flex-wrap gap-1.5">
              {OCCASIONS.map((o) => {
                const selected = draft.occasions.includes(o);
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        occasions: selected
                          ? d.occasions.filter((x) => x !== o)
                          : [...d.occasions, o],
                      }))
                    }
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                      selected ? "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]" : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Seasons</label>
            <div className="flex flex-wrap gap-1.5">
              {SEASONS.map((s) => {
                const selected = draft.seasons.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        seasons: selected ? d.seasons.filter((x) => x !== s) : [...d.seasons, s],
                      }))
                    }
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                      selected ? "border-[#374B3B] bg-[#DFEBC3] text-[#252A24]" : "border-[#DDD9CE] text-[#51574D]"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="garment-notes" className="mb-1 block text-xs font-medium">Care / styling notes</label>
            <textarea
              id="garment-notes"
              name="garment-notes"
              rows={2}
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              placeholder="Dry clean only, pairs great with espresso loafers…"
              className="editorial-input"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6DC] pt-4">
            <div className="flex items-center gap-4 text-xs">
              <label htmlFor="garment-laundry" className="flex items-center gap-1.5 cursor-pointer">
                <input
                  id="garment-laundry"
                  name="garment-laundry"
                  type="checkbox"
                  checked={draft.laundry}
                  onChange={(e) => setDraft((d) => ({ ...d, laundry: e.target.checked }))}
                  className="accent-[#374B3B]"
                />
                In laundry
              </label>
              <label htmlFor="garment-favourite" className="flex items-center gap-1.5 cursor-pointer">
                <input
                  id="garment-favourite"
                  name="garment-favourite"
                  type="checkbox"
                  checked={draft.favourite}
                  onChange={(e) => setDraft((d) => ({ ...d, favourite: e.target.checked }))}
                  className="accent-[#374B3B]"
                />
                Favourite
              </label>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : draft.id ? "Save changes" : "Add garment"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Camera Modal */}
      <Modal
        open={camOpen}
        onOpenChange={(v) => (!v ? closeCamera() : setCamOpen(v))}
        title="Capture garment photo"
        description="Use a flat light background for best automatic cutout results."
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-[#DDD9CE] bg-[#252A24]">
            <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeCamera}>Cancel</Button>
            <Button onClick={captureFrame}>
              <Camera className="h-4 w-4" />
              Capture
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete garment?"
        description="This removes the item from your wardrobe and strips it from saved outfits and packing lists."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (deleteTarget) {
                await deleteGarment(deleteTarget.id);
                toast(`Deleted "${deleteTarget.name}".`, "info");
                setDeleteTarget(null);
              }
            }}
          >
            Delete item
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
