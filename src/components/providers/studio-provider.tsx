"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createInitialWorkspaceState, DEFAULT_PROFILE } from "@/lib/seed";
import type {
  ColorAnalysisResult,
  CommunityGroup,
  CulturePreference,
  Garment,
  Outfit,
  PlannedOutfit,
  SharedOutfit,
  StudioNotification,
  StudioWorkspaceState,
  StyleFeedback,
  StylistMessage,
  SystemCapabilities,
  TripPlan,
  TryOnRecord,
  UserProfile,
  WearLog,
  WishlistItem,
} from "@/lib/types";
import { dateKey, uid } from "@/lib/utils";
import { fetchWeatherByCoords, fetchWeatherForCity } from "@/lib/weather";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { dataUrlToBlob } from "@/lib/image-tools";
import { ToastStack, type ToastItem, type ToastTone } from "@/components/ui/toast";

const STORAGE_KEY = "attire-studio-workspace-v2";

interface AuthUserSummary {
  id: string;
  email: string;
}

interface StudioContextValue {
  ready: boolean;
  mode: "local" | "supabase";
  authUser: AuthUserSummary | null;
  capabilities: SystemCapabilities;
  state: StudioWorkspaceState;
  weatherBusy: boolean;
  toast: (message: string, tone?: ToastTone) => void;
  refreshWeather: (cityOverride?: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  addGarment: (g: Omit<Garment, "id" | "created_at" | "wears"> & { id?: string; wears?: number }) => Promise<Garment>;
  updateGarment: (id: string, patch: Partial<Garment>) => Promise<void>;
  deleteGarment: (id: string) => Promise<void>;
  bulkAddGarments: (items: Array<Omit<Garment, "id" | "created_at" | "wears">>) => Promise<void>;
  saveOutfit: (o: Omit<Outfit, "id" | "created_at"> & { id?: string }) => Promise<Outfit>;
  updateOutfit: (id: string, patch: Partial<Outfit>) => Promise<void>;
  deleteOutfit: (id: string) => Promise<void>;
  logWear: (outfitId: string | null, garmentIds: string[], occasion?: string, dateStr?: string, rating?: number | null, notes?: string) => Promise<void>;
  addFeedback: (entry: Omit<StyleFeedback, "id" | "created_at">) => Promise<void>;
  scheduleOutfit: (planned_date: string, outfit_id: string, time_slot?: PlannedOutfit["time_slot"], occasion?: string, notes?: string) => Promise<void>;
  unscheduleOutfit: (planned_date: string, time_slot?: PlannedOutfit["time_slot"]) => Promise<void>;
  updatePlanStatus: (id: string, status: PlannedOutfit["status"]) => Promise<void>;
  appendStylistMessages: (msgs: StylistMessage[]) => Promise<void>;
  clearStylistHistory: () => Promise<void>;
  saveTrip: (trip: TripPlan) => Promise<void>;
  togglePackedItem: (tripId: string, itemId: string, packed: boolean) => Promise<void>;
  deleteTrip: (tripId: string) => Promise<void>;
  addWishlistItem: (item: Omit<WishlistItem, "id" | "created_at" | "purchased">) => Promise<void>;
  updateWishlistItem: (id: string, patch: Partial<WishlistItem>) => Promise<void>;
  deleteWishlistItem: (id: string) => Promise<void>;
  moveWishlistToWardrobe: (id: string) => Promise<void>;
  saveColorAnalysis: (analysis: ColorAnalysisResult) => Promise<void>;
  addTryOnRecord: (rec: TryOnRecord) => void;
  deleteTryOnRecord: (id: string) => void;
  createCommunityGroup: (name: string, description: string) => Promise<CommunityGroup>;
  joinCommunityGroup: (inviteCode: string) => Promise<boolean>;
  shareOutfitToCommunity: (payload: {
    outfit: Outfit;
    title: string;
    caption: string;
    visibility: "public_community" | "private_group";
    group_id: string | null;
    poll_question: string | null;
    poll_options: string[];
  }) => Promise<void>;
  toggleLikeSharedOutfit: (sharedId: string) => Promise<void>;
  voteSharedOutfit: (sharedId: string, optionIndex: number) => Promise<void>;
  commentSharedOutfit: (sharedId: string, body: string) => Promise<void>;
  reportSharedOutfit: (sharedId: string, reason: string) => Promise<void>;
  addNotification: (n: Omit<StudioNotification, "id" | "created_at" | "is_read">) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  removeSampleGarments: () => Promise<void>;
  importWorkspaceJson: (raw: unknown) => Promise<void>;
  resetLocalWorkspace: () => void;
  signOut: () => Promise<void>;
  reloadFromSupabase: () => Promise<void>;
}

const DEFAULT_CAPABILITIES: SystemCapabilities = {
  supabaseConfigured: false,
  openaiConfigured: false,
  tryonConfigured: false,
  googleCalendarConfigured: false,
  aiDailyLimit: 40,
};

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudioWorkspaceState>(() => createInitialWorkspaceState());
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"local" | "supabase">("local");
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [capabilities, setCapabilities] = useState<SystemCapabilities>(DEFAULT_CAPABILITIES);
  const [weatherBusy, setWeatherBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const mountedRef = useRef(true);

  const toast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistLocal = useCallback((next: StudioWorkspaceState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      toast("Browser storage is nearly full. Export a backup or remove large photos.", "error");
    }
  }, [toast]);

  const updateStateLocal = useCallback(
    (updater: (prev: StudioWorkspaceState) => StudioWorkspaceState) => {
      setState((prev) => {
        const next = updater(prev);
        if (mode === "local") persistLocal(next);
        return next;
      });
    },
    [mode, persistLocal]
  );

  // Load workspace from Supabase when authenticated
  const loadSupabaseWorkspace = useCallback(async (userId: string, email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const [
      profRes,
      garmentsRes,
      outfitsRes,
      outfitItemsRes,
      plansRes,
      logsRes,
      msgsRes,
      tripsRes,
      packRes,
      wishRes,
      colorRes,
      groupsRes,
      sharedRes,
      notifsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("garments").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("outfits").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("outfit_items").select("*").eq("user_id", userId),
      supabase.from("planned_outfits").select("*").eq("user_id", userId).order("planned_date", { ascending: true }),
      supabase.from("wear_logs").select("*").eq("user_id", userId).order("worn_date", { ascending: false }),
      supabase.from("stylist_messages").select("*").eq("user_id", userId).order("created_at", { ascending: true }).limit(80),
      supabase.from("trips").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("packing_items").select("*").eq("user_id", userId),
      supabase.from("wishlist_items").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("color_analyses").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(1),
      supabase.from("community_groups").select("*").order("created_at", { ascending: false }),
      supabase.from("shared_outfits").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
    ]);

    const rawGarments = (garmentsRes.data || []) as Array<Record<string, unknown>>;
    const signedUrls = new Map<string, string>();
    const paths = rawGarments.map((g) => g.image_path).filter((p): p is string => typeof p === "string" && p.length > 0);
    if (paths.length > 0) {
      const { data: signed } = await supabase.storage.from("wardrobe-images").createSignedUrls(paths, 3600);
      signed?.forEach((entry: { path: string | null; signedUrl: string | null }) => {
        if (entry.path && entry.signedUrl) signedUrls.set(entry.path, entry.signedUrl);
      });
    }

    const garments: Garment[] = rawGarments.map((g) => ({
      id: String(g.id),
      user_id: String(g.user_id),
      name: String(g.name),
      category: g.category as Garment["category"],
      subcategory: String(g.subcategory || ""),
      culture: (g.culture as Garment["culture"]) || "Western",
      color: String(g.color || "Other"),
      secondary_color: g.secondary_color ? String(g.secondary_color) : null,
      pattern: String(g.pattern || "Solid"),
      material: String(g.material || "Cotton"),
      brand: String(g.brand || ""),
      size: String(g.size || ""),
      seasons: Array.isArray(g.seasons) ? (g.seasons as string[]) : ["All"],
      occasions: Array.isArray(g.occasions) ? (g.occasions as string[]) : ["Everyday"],
      price: Number(g.price || 0),
      purchase_date: g.purchase_date ? String(g.purchase_date) : null,
      wears: Number(g.wears || 0),
      laundry: Boolean(g.laundry),
      favourite: Boolean(g.favourite),
      image_path: g.image_path ? String(g.image_path) : null,
      image_url: g.image_path ? signedUrls.get(String(g.image_path)) || "" : "",
      bg_removed: Boolean(g.bg_removed),
      ai_tagged: Boolean(g.ai_tagged),
      notes: String(g.notes || ""),
      created_at: String(g.created_at),
    }));

    const itemMap = new Map<string, string[]>();
    for (const oi of (outfitItemsRes.data || []) as Array<{ outfit_id: string; garment_id: string }>) {
      const list = itemMap.get(oi.outfit_id) || [];
      list.push(oi.garment_id);
      itemMap.set(oi.outfit_id, list);
    }

    const outfits: Outfit[] = ((outfitsRes.data || []) as Array<Record<string, unknown>>).map((o) => ({
      id: String(o.id),
      user_id: String(o.user_id),
      name: String(o.name),
      garment_ids: itemMap.get(String(o.id)) || [],
      occasion: String(o.occasion || "Everyday"),
      season: String(o.season || "All"),
      culture: (o.culture as CulturePreference) || "Balanced",
      reason: String(o.reason || ""),
      notes: String(o.notes || ""),
      rating: typeof o.rating === "number" ? o.rating : null,
      favourite: Boolean(o.favourite),
      source: (o.source as Outfit["source"]) || "manual",
      canvas_layout: Array.isArray(o.canvas_layout) ? (o.canvas_layout as Outfit["canvas_layout"]) : [],
      is_ai_generated: Boolean(o.is_ai_generated),
      created_at: String(o.created_at),
    }));

    const packMap = new Map<string, TripPlan["packing_items"]>();
    for (const p of (packRes.data || []) as Array<Record<string, unknown>>) {
      const tid = String(p.trip_id);
      const list = packMap.get(tid) || [];
      list.push({
        id: String(p.id),
        garment_id: p.garment_id ? String(p.garment_id) : null,
        custom_label: String(p.custom_label || ""),
        day_number: typeof p.day_number === "number" ? p.day_number : null,
        packed: Boolean(p.packed),
        quantity: Number(p.quantity || 1),
      });
      packMap.set(tid, list);
    }

    const trips: TripPlan[] = ((tripsRes.data || []) as Array<Record<string, unknown>>).map((t) => ({
      id: String(t.id),
      name: String(t.name),
      destination: String(t.destination),
      country: String(t.country || ""),
      start_date: String(t.start_date || dateKey()),
      days: Number(t.days || 3),
      occasion: String(t.occasion || "Travel"),
      activities: Array.isArray(t.activities) ? (t.activities as string[]) : [],
      culture_preference: (t.culture_preference as CulturePreference) || "Balanced",
      expected_temp: typeof t.expected_temp === "number" ? t.expected_temp : null,
      weather_summary: (t.weather_summary as TripPlan["weather_summary"]) || null,
      packing_items: packMap.get(String(t.id)) || [],
      day_itinerary: [],
      notes: String(t.notes || ""),
      created_at: String(t.created_at),
    }));

    const profileRow = profRes.data as Record<string, unknown> | null;
    const profile: UserProfile = profileRow
      ? {
          id: userId,
          email: String(profileRow.email || email),
          full_name: String(profileRow.full_name || ""),
          style_archetype: String(profileRow.style_archetype || "Minimal"),
          culture_preference: (profileRow.culture_preference as CulturePreference) || "Balanced",
          city: String(profileRow.city || "Coimbatore"),
          country: String(profileRow.country || "India"),
          latitude: typeof profileRow.latitude === "number" ? profileRow.latitude : null,
          longitude: typeof profileRow.longitude === "number" ? profileRow.longitude : null,
          currency: (profileRow.currency as UserProfile["currency"]) || "INR",
          budget_monthly: Number(profileRow.budget_monthly || 5000),
          color_season: profileRow.color_season ? String(profileRow.color_season) : null,
          body_fit_preference: String(profileRow.body_fit_preference || "Relaxed"),
          onboarding_completed: Boolean(profileRow.onboarding_completed),
          ai_consent: Boolean(profileRow.ai_consent),
          community_opt_in: Boolean(profileRow.community_opt_in),
          calendar_consent: Boolean(profileRow.calendar_consent),
          reduce_motion: Boolean(profileRow.reduce_motion),
        }
      : { ...DEFAULT_PROFILE, id: userId, email };

    const colorRow = colorRes.data?.[0] as Record<string, unknown> | undefined;
    const color_analysis: ColorAnalysisResult | null = colorRow
      ? {
          id: String(colorRow.id),
          undertone: colorRow.undertone as ColorAnalysisResult["undertone"],
          contrast_level: colorRow.contrast_level as ColorAnalysisResult["contrast_level"],
          value_depth: colorRow.value_depth as ColorAnalysisResult["value_depth"],
          season_palette: String(colorRow.season_palette),
          recommended_colors: (colorRow.recommended_colors as string[]) || [],
          avoid_colors: (colorRow.avoid_colors as string[]) || [],
          metal_recommendation: "Gold or silver based on your palette",
          notes: String(colorRow.notes || ""),
          created_at: String(colorRow.created_at),
        }
      : null;

    if (!mountedRef.current) return;
    setState((prev) => ({
      ...prev,
      profile,
      garments,
      outfits,
      planned_outfits: ((plansRes.data || []) as Array<Record<string, unknown>>).map((p) => ({
        id: String(p.id),
        outfit_id: String(p.outfit_id),
        planned_date: String(p.planned_date),
        time_slot: (p.time_slot as PlannedOutfit["time_slot"]) || "all_day",
        occasion: String(p.occasion || "Everyday"),
        status: (p.status as PlannedOutfit["status"]) || "planned",
        weather_snapshot: (p.weather_snapshot as PlannedOutfit["weather_snapshot"]) || null,
        notes: String(p.notes || ""),
      })),
      wear_logs: ((logsRes.data || []) as Array<Record<string, unknown>>).map((l) => ({
        id: String(l.id),
        outfit_id: l.outfit_id ? String(l.outfit_id) : null,
        garment_ids: Array.isArray(l.garment_ids) ? (l.garment_ids as string[]) : [],
        worn_date: String(l.worn_date),
        occasion: String(l.occasion || "Everyday"),
        rating: typeof l.rating === "number" ? l.rating : null,
        notes: String(l.notes || ""),
        created_at: String(l.created_at),
      })),
      stylist_messages: ((msgsRes.data || []) as Array<Record<string, unknown>>).map((m) => ({
        id: String(m.id),
        role: m.role as "user" | "assistant",
        content: String(m.content),
        mode: (m.mode as "gemini" | "openai" | "local") || "local",
        recommended_outfits: Array.isArray(m.recommended_outfits) ? (m.recommended_outfits as StylistMessage["recommended_outfits"]) : [],
        optional_purchases: Array.isArray(m.optional_purchases) ? (m.optional_purchases as StylistMessage["optional_purchases"]) : [],
        created_at: String(m.created_at),
      })),
      trips,
      wishlist: ((wishRes.data || []) as Array<Record<string, unknown>>).map((w) => ({
        id: String(w.id),
        name: String(w.name),
        category: w.category as WishlistItem["category"],
        culture: (w.culture as WishlistItem["culture"]) || "Western",
        color: String(w.color || "Other"),
        brand: String(w.brand || ""),
        target_price: Number(w.target_price || 0),
        priority: (w.priority as WishlistItem["priority"]) || "medium",
        source_url: String(w.source_url || ""),
        notes: String(w.notes || ""),
        purchased: Boolean(w.purchased),
        created_at: String(w.created_at),
      })),
      color_analysis,
      community_groups: ((groupsRes.data || []) as Array<Record<string, unknown>>).map((g) => ({
        id: String(g.id),
        name: String(g.name),
        description: String(g.description || ""),
        invite_code: String(g.invite_code || ""),
        member_count: 1,
        owner_id: String(g.owner_id),
        is_member: true,
        created_at: String(g.created_at),
      })),
      shared_outfits: ((sharedRes.data || []) as Array<Record<string, unknown>>).map((s) => ({
        id: String(s.id),
        author_label: String(s.author_label || "Member"),
        group_id: s.group_id ? String(s.group_id) : null,
        visibility: s.visibility as SharedOutfit["visibility"],
        title: String(s.title),
        caption: String(s.caption || ""),
        occasion: String(s.occasion || "Everyday"),
        culture: (s.culture as CulturePreference) || "Balanced",
        garment_summary: Array.isArray(s.garment_summary) ? (s.garment_summary as SharedOutfit["garment_summary"]) : [],
        likes: 0,
        liked_by_me: false,
        poll_question: s.poll_question ? String(s.poll_question) : null,
        poll_options: Array.isArray(s.poll_options) ? (s.poll_options as string[]) : [],
        poll_votes: Array.isArray(s.poll_options) ? new Array(s.poll_options.length).fill(0) : [],
        my_vote: null,
        comments: [],
        is_mine: String(s.user_id) === userId,
        created_at: String(s.created_at),
      })),
      notifications: ((notifsRes.data || []) as Array<Record<string, unknown>>).map((n) => ({
        id: String(n.id),
        category: (n.category as StudioNotification["category"]) || "studio",
        title: String(n.title),
        body: String(n.body),
        href: String(n.href || "/dashboard"),
        is_read: Boolean(n.is_read),
        created_at: String(n.created_at),
      })),
    }));
  }, []);

  // Bootstrap capabilities + local/supabase workspace
  useEffect(() => {
    mountedRef.current = true;
    let unsub: (() => void) | undefined;

    (async () => {
      try {
        const capRes = await fetch("/api/capabilities", { cache: "no-store" });
        if (capRes.ok) {
          const cap = (await capRes.json()) as SystemCapabilities;
          if (mountedRef.current) setCapabilities(cap);
        }
      } catch {
        // Offline / static fallback
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        try {
          const { data } = await supabase.auth.getUser();
          if (data.user) {
            if (mountedRef.current) {
              setAuthUser({ id: data.user.id, email: data.user.email || "" });
              setMode("supabase");
            }
            await loadSupabaseWorkspace(data.user.id, data.user.email || "");
            if (mountedRef.current) setReady(true);
          } else {
            loadLocal();
          }
          const sub = supabase.auth.onAuthStateChange(async (_evt: string, session: { user?: { id: string; email?: string } } | null) => {
            if (session?.user) {
              setAuthUser({ id: session.user.id, email: session.user.email || "" });
              setMode("supabase");
              await loadSupabaseWorkspace(session.user.id, session.user.email || "");
            } else {
              setAuthUser(null);
              setMode("local");
              loadLocal();
            }
          });
          unsub = () => sub.data.subscription.unsubscribe();
          return;
        } catch {
          loadLocal();
        }
      } else {
        loadLocal();
      }
    })();

    function loadLocal() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StudioWorkspaceState;
          if (parsed && Array.isArray(parsed.garments)) {
            if (mountedRef.current) setState({ ...createInitialWorkspaceState(), ...parsed });
          }
        }
      } catch {
        // keep initial sample workspace
      }
      if (mountedRef.current) setReady(true);
    }

    return () => {
      mountedRef.current = false;
      unsub?.();
    };
  }, [loadSupabaseWorkspace]);

  // Apply reduce motion preference to document root
  useEffect(() => {
    document.documentElement.classList.toggle("studio-reduce-motion", Boolean(state.profile.reduce_motion));
  }, [state.profile.reduce_motion]);

  // Register Service Worker safely
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch(() => {});
    }
  }, []);

  const refreshWeather = useCallback(async (cityOverride?: string) => {
    setWeatherBusy(true);
    try {
      const targetCity = cityOverride || state.profile.city || "Coimbatore";
      const snap =
        !cityOverride && state.profile.latitude != null && state.profile.longitude != null
          ? await fetchWeatherByCoords(
              state.profile.city,
              state.profile.country,
              state.profile.latitude,
              state.profile.longitude
            )
          : await fetchWeatherForCity(targetCity);
      updateStateLocal((prev) => ({ ...prev, weather: snap }));
      toast(`Weather updated for ${snap.city}: ${snap.temperature}°C, ${snap.label}.`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not reach Open-Meteo weather.", "error");
    } finally {
      setWeatherBusy(false);
    }
  }, [state.profile.city, state.profile.country, state.profile.latitude, state.profile.longitude, updateStateLocal, toast]);

  const updateProfile = useCallback(async (patch: Partial<UserProfile>) => {
    updateStateLocal((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("profiles").update(patch).eq("id", authUser.id);
      }
    }
  }, [mode, authUser, updateStateLocal]);

  const addGarment: StudioContextValue["addGarment"] = useCallback(async (input) => {
    const id = input.id || uid();
    let image_path: string | null = input.image_path || null;
    let displayUrl = input.image_url || "";

    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        if (displayUrl.startsWith("data:image/")) {
          const blob = await dataUrlToBlob(displayUrl);
          const ext = blob.type.includes("png") ? "png" : "jpg";
          const path = `${authUser.id}/${id}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("wardrobe-images")
            .upload(path, blob, { upsert: true, contentType: blob.type });
          if (!upErr) {
            image_path = path;
            const { data: signed } = await supabase.storage
              .from("wardrobe-images")
              .createSignedUrl(path, 3600);
            if (signed?.signedUrl) displayUrl = signed.signedUrl;
          }
        }
        const { error } = await supabase.from("garments").insert({
          id,
          user_id: authUser.id,
          name: input.name,
          category: input.category,
          subcategory: input.subcategory,
          culture: input.culture,
          color: input.color,
          secondary_color: input.secondary_color || null,
          pattern: input.pattern,
          material: input.material,
          brand: input.brand,
          size: input.size,
          seasons: input.seasons,
          occasions: input.occasions,
          price: input.price,
          purchase_date: input.purchase_date,
          wears: input.wears || 0,
          laundry: input.laundry,
          favourite: input.favourite,
          image_path,
          bg_removed: input.bg_removed,
          ai_tagged: input.ai_tagged,
          notes: input.notes,
        });
        if (error) {
          toast(`Database error: ${error.message}`, "error");
          throw error;
        }
      }
    }

    const garment: Garment = {
      ...input,
      id,
      image_path,
      image_url: displayUrl,
      wears: input.wears || 0,
      created_at: new Date().toISOString(),
    };
    updateStateLocal((prev) => ({ ...prev, garments: [garment, ...prev.garments] }));
    return garment;
  }, [mode, authUser, updateStateLocal, toast]);

  const updateGarment = useCallback(async (id: string, patch: Partial<Garment>) => {
    const nextPatch = { ...patch };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        if (patch.image_url && patch.image_url.startsWith("data:image/")) {
          const blob = await dataUrlToBlob(patch.image_url);
          const ext = blob.type.includes("png") ? "png" : "jpg";
          const path = `${authUser.id}/${id}-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("wardrobe-images")
            .upload(path, blob, { upsert: true, contentType: blob.type });
          if (!upErr) {
            nextPatch.image_path = path;
            const { data: signed } = await supabase.storage
              .from("wardrobe-images")
              .createSignedUrl(path, 3600);
            if (signed?.signedUrl) nextPatch.image_url = signed.signedUrl;
          }
        }
        const dbPatch: Record<string, unknown> = { ...nextPatch };
        delete dbPatch.image_url;
        delete dbPatch.is_sample;
        delete dbPatch.id;
        await supabase.from("garments").update(dbPatch).eq("id", id).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => (g.id === id ? { ...g, ...nextPatch } : g)),
    }));
  }, [mode, authUser, updateStateLocal]);

  const deleteGarment = useCallback(async (id: string) => {
    const target = state.garments.find((g) => g.id === id);
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        if (target?.image_path) {
          await supabase.storage.from("wardrobe-images").remove([target.image_path]);
        }
        await supabase.from("garments").delete().eq("id", id).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => {
      const remainingOutfits = prev.outfits
        .map((o) => ({ ...o, garment_ids: o.garment_ids.filter((gid) => gid !== id) }))
        .filter((o) => o.garment_ids.length >= 1);
      const validOutfitIds = new Set(remainingOutfits.map((o) => o.id));
      return {
        ...prev,
        garments: prev.garments.filter((g) => g.id !== id),
        outfits: remainingOutfits,
        planned_outfits: prev.planned_outfits.filter((p) => validOutfitIds.has(p.outfit_id)),
        trips: prev.trips.map((t) => ({
          ...t,
          packing_items: t.packing_items.filter((pi) => pi.garment_id !== id),
        })),
      };
    });
  }, [mode, authUser, state.garments, updateStateLocal]);

  const bulkAddGarments = useCallback(async (items: Array<Omit<Garment, "id" | "created_at" | "wears">>) => {
    for (const item of items) {
      await addGarment(item);
    }
  }, [addGarment]);

  const saveOutfit: StudioContextValue["saveOutfit"] = useCallback(async (input) => {
    const id = input.id || uid();
    const outfit: Outfit = {
      ...input,
      id,
      created_at: new Date().toISOString(),
    };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.from("outfits").insert({
          id,
          user_id: authUser.id,
          name: outfit.name,
          occasion: outfit.occasion,
          season: outfit.season,
          culture: outfit.culture,
          reason: outfit.reason,
          notes: outfit.notes,
          rating: outfit.rating,
          favourite: outfit.favourite,
          source: outfit.source,
          canvas_layout: outfit.canvas_layout,
          is_ai_generated: outfit.is_ai_generated,
        });
        if (!error && outfit.garment_ids.length) {
          await supabase.from("outfit_items").insert(
            outfit.garment_ids.map((gid) => ({
              user_id: authUser.id,
              outfit_id: id,
              garment_id: gid,
            }))
          );
        }
      }
    }
    updateStateLocal((prev) => ({ ...prev, outfits: [outfit, ...prev.outfits] }));
    return outfit;
  }, [mode, authUser, updateStateLocal]);

  const updateOutfit = useCallback(async (id: string, patch: Partial<Outfit>) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const dbPatch: Record<string, unknown> = { ...patch };
        delete dbPatch.garment_ids;
        delete dbPatch.id;
        await supabase.from("outfits").update(dbPatch).eq("id", id).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      outfits: prev.outfits.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
  }, [mode, authUser, updateStateLocal]);

  const deleteOutfit = useCallback(async (id: string) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("outfits").delete().eq("id", id).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      outfits: prev.outfits.filter((o) => o.id !== id),
      planned_outfits: prev.planned_outfits.filter((p) => p.outfit_id !== id),
    }));
  }, [mode, authUser, updateStateLocal]);

  const logWear = useCallback(
    async (
      outfitId: string | null,
      garmentIds: string[],
      occasion = "Everyday",
      dateStr = dateKey(),
      rating: number | null = null,
      notes = ""
    ) => {
      const log: WearLog = {
        id: uid(),
        outfit_id: outfitId,
        garment_ids: garmentIds,
        worn_date: dateStr,
        occasion,
        rating,
        notes,
        created_at: new Date().toISOString(),
      };
      if (mode === "supabase" && authUser) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          await supabase.from("wear_logs").insert({
            id: log.id,
            user_id: authUser.id,
            outfit_id: outfitId,
            garment_ids: garmentIds,
            worn_date: dateStr,
            occasion,
            rating,
            notes,
          });
          for (const gid of garmentIds) {
            const g = state.garments.find((x) => x.id === gid);
            if (g) {
              await supabase.from("garments").update({ wears: (g.wears || 0) + 1 }).eq("id", gid).eq("user_id", authUser.id);
            }
          }
        }
      }
      updateStateLocal((prev) => ({
        ...prev,
        wear_logs: [log, ...prev.wear_logs],
        garments: prev.garments.map((g) =>
          garmentIds.includes(g.id) ? { ...g, wears: (g.wears || 0) + 1 } : g
        ),
      }));
    },
    [mode, authUser, state.garments, updateStateLocal]
  );

  const addFeedback = useCallback(async (entry: Omit<StyleFeedback, "id" | "created_at">) => {
    const row: StyleFeedback = { ...entry, id: uid(), created_at: new Date().toISOString() };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("style_feedback").insert({
          id: row.id,
          user_id: authUser.id,
          outfit_id: entry.outfit_id || null,
          garment_id: entry.garment_id || null,
          signal: entry.signal,
          context: entry.context || {},
        });
      }
    }
    updateStateLocal((prev) => ({ ...prev, feedback: [row, ...prev.feedback].slice(0, 120) }));
  }, [mode, authUser, updateStateLocal]);

  const scheduleOutfit = useCallback(
    async (
      planned_date: string,
      outfit_id: string,
      time_slot: PlannedOutfit["time_slot"] = "all_day",
      occasion = "Everyday",
      notes = ""
    ) => {
      const entry: PlannedOutfit = {
        id: uid(),
        outfit_id,
        planned_date,
        time_slot,
        occasion,
        status: "planned",
        weather_snapshot: state.weather,
        notes,
      };
      if (mode === "supabase" && authUser) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          await supabase.from("planned_outfits").upsert(
            {
              user_id: authUser.id,
              outfit_id,
              planned_date,
              time_slot,
              occasion,
              status: "planned",
              weather_snapshot: state.weather,
              notes,
            },
            { onConflict: "user_id,planned_date,time_slot" }
          );
        }
      }
      updateStateLocal((prev) => {
        const filtered = prev.planned_outfits.filter(
          (p) => !(p.planned_date === planned_date && p.time_slot === time_slot)
        );
        return { ...prev, planned_outfits: [...filtered, entry] };
      });
    },
    [mode, authUser, state.weather, updateStateLocal]
  );

  const unscheduleOutfit = useCallback(async (planned_date: string, time_slot: PlannedOutfit["time_slot"] = "all_day") => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from("planned_outfits")
          .delete()
          .eq("user_id", authUser.id)
          .eq("planned_date", planned_date)
          .eq("time_slot", time_slot);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      planned_outfits: prev.planned_outfits.filter(
        (p) => !(p.planned_date === planned_date && p.time_slot === time_slot)
      ),
    }));
  }, [mode, authUser, updateStateLocal]);

  const updatePlanStatus = useCallback(async (id: string, status: PlannedOutfit["status"]) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("planned_outfits").update({ status }).eq("id", id).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      planned_outfits: prev.planned_outfits.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }, [mode, authUser, updateStateLocal]);

  const appendStylistMessages = useCallback(async (msgs: StylistMessage[]) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("stylist_messages").insert(
          msgs.map((m) => ({
            id: m.id,
            user_id: authUser.id,
            role: m.role,
            content: m.content,
            mode: m.mode,
            recommended_outfits: m.recommended_outfits,
            optional_purchases: m.optional_purchases,
          }))
        );
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      stylist_messages: [...prev.stylist_messages, ...msgs].slice(-60),
    }));
  }, [mode, authUser, updateStateLocal]);

  const clearStylistHistory = useCallback(async () => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.from("stylist_messages").delete().eq("user_id", authUser.id);
    }
    updateStateLocal((prev) => ({ ...prev, stylist_messages: [] }));
  }, [mode, authUser, updateStateLocal]);

  const saveTrip = useCallback(async (trip: TripPlan) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("trips").upsert({
          id: trip.id,
          user_id: authUser.id,
          name: trip.name,
          destination: trip.destination,
          country: trip.country,
          start_date: trip.start_date,
          days: trip.days,
          occasion: trip.occasion,
          activities: trip.activities,
          culture_preference: trip.culture_preference,
          expected_temp: trip.expected_temp,
          weather_summary: trip.weather_summary,
          notes: trip.notes,
        });
        await supabase.from("packing_items").delete().eq("trip_id", trip.id).eq("user_id", authUser.id);
        if (trip.packing_items.length) {
          await supabase.from("packing_items").insert(
            trip.packing_items.map((p) => ({
              id: p.id,
              user_id: authUser.id,
              trip_id: trip.id,
              garment_id: p.garment_id,
              custom_label: p.custom_label,
              day_number: p.day_number,
              packed: p.packed,
              quantity: p.quantity,
            }))
          );
        }
      }
    }
    updateStateLocal((prev) => {
      const exists = prev.trips.some((t) => t.id === trip.id);
      return {
        ...prev,
        trips: exists ? prev.trips.map((t) => (t.id === trip.id ? trip : t)) : [trip, ...prev.trips],
      };
    });
  }, [mode, authUser, updateStateLocal]);

  const togglePackedItem = useCallback(async (tripId: string, itemId: string, packed: boolean) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("packing_items").update({ packed }).eq("id", itemId).eq("user_id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? { ...t, packing_items: t.packing_items.map((p) => (p.id === itemId ? { ...p, packed } : p)) }
          : t
      ),
    }));
  }, [mode, authUser, updateStateLocal]);

  const deleteTrip = useCallback(async (tripId: string) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.from("trips").delete().eq("id", tripId).eq("user_id", authUser.id);
    }
    updateStateLocal((prev) => ({ ...prev, trips: prev.trips.filter((t) => t.id !== tripId) }));
  }, [mode, authUser, updateStateLocal]);

  const addWishlistItem = useCallback(async (item: Omit<WishlistItem, "id" | "created_at" | "purchased">) => {
    const entry: WishlistItem = { ...item, id: uid(), purchased: false, created_at: new Date().toISOString() };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("wishlist_items").insert({
          id: entry.id,
          user_id: authUser.id,
          name: entry.name,
          category: entry.category,
          culture: entry.culture,
          color: entry.color,
          brand: entry.brand,
          target_price: entry.target_price,
          priority: entry.priority,
          source_url: entry.source_url,
          notes: entry.notes,
          purchased: false,
        });
      }
    }
    updateStateLocal((prev) => ({ ...prev, wishlist: [entry, ...prev.wishlist] }));
  }, [mode, authUser, updateStateLocal]);

  const updateWishlistItem = useCallback(async (id: string, patch: Partial<WishlistItem>) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.from("wishlist_items").update(patch).eq("id", id).eq("user_id", authUser.id);
    }
    updateStateLocal((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, [mode, authUser, updateStateLocal]);

  const deleteWishlistItem = useCallback(async (id: string) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.from("wishlist_items").delete().eq("id", id).eq("user_id", authUser.id);
    }
    updateStateLocal((prev) => ({ ...prev, wishlist: prev.wishlist.filter((w) => w.id !== id) }));
  }, [mode, authUser, updateStateLocal]);

  const moveWishlistToWardrobe = useCallback(async (id: string) => {
    const item = state.wishlist.find((w) => w.id === id);
    if (!item) return;
    await addGarment({
      name: item.name,
      category: item.category,
      subcategory: "",
      culture: item.culture,
      color: item.color,
      pattern: "Solid",
      material: "Cotton",
      brand: item.brand,
      size: "",
      seasons: ["All"],
      occasions: ["Everyday"],
      price: item.target_price,
      purchase_date: dateKey(),
      laundry: false,
      favourite: false,
      image_url: "",
      bg_removed: false,
      ai_tagged: false,
      notes: item.notes,
    });
    await updateWishlistItem(id, { purchased: true });
    toast(`Moved "${item.name}" to your digital wardrobe.`, "success");
  }, [state.wishlist, addGarment, updateWishlistItem, toast]);

  const saveColorAnalysis = useCallback(async (analysis: ColorAnalysisResult) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("color_analyses").insert({
          id: analysis.id,
          user_id: authUser.id,
          undertone: analysis.undertone,
          contrast_level: analysis.contrast_level,
          value_depth: analysis.value_depth,
          season_palette: analysis.season_palette,
          recommended_colors: analysis.recommended_colors,
          avoid_colors: analysis.avoid_colors,
          notes: analysis.notes,
        });
        await supabase.from("profiles").update({ color_season: analysis.season_palette }).eq("id", authUser.id);
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      color_analysis: analysis,
      profile: { ...prev.profile, color_season: analysis.season_palette },
    }));
  }, [mode, authUser, updateStateLocal]);

  const addTryOnRecord = useCallback((rec: TryOnRecord) => {
    updateStateLocal((prev) => ({ ...prev, tryon_history: [rec, ...prev.tryon_history].slice(0, 8) }));
  }, [updateStateLocal]);

  const deleteTryOnRecord = useCallback((id: string) => {
    updateStateLocal((prev) => ({ ...prev, tryon_history: prev.tryon_history.filter((r) => r.id !== id) }));
  }, [updateStateLocal]);

  const createCommunityGroup = useCallback(async (name: string, description: string): Promise<CommunityGroup> => {
    const invite_code = uid().replace(/-/g, "").slice(0, 8).toUpperCase();
    const grp: CommunityGroup = {
      id: uid(),
      name,
      description,
      invite_code,
      member_count: 1,
      owner_id: authUser?.id || state.profile.id,
      is_member: true,
      created_at: new Date().toISOString(),
    };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data } = await supabase
          .from("community_groups")
          .insert({ id: grp.id, owner_id: authUser.id, name, description, invite_code })
          .select()
          .maybeSingle();
        if (data) grp.invite_code = String(data.invite_code || invite_code);
        await supabase.from("community_group_members").insert({ group_id: grp.id, user_id: authUser.id, role: "owner" });
      }
    }
    updateStateLocal((prev) => ({ ...prev, community_groups: [grp, ...prev.community_groups] }));
    return grp;
  }, [mode, authUser, state.profile.id, updateStateLocal]);

  const joinCommunityGroup = useCallback(async (inviteCode: string): Promise<boolean> => {
    const clean = inviteCode.trim().toUpperCase();
    const found = state.community_groups.find((g) => g.invite_code.toUpperCase() === clean);
    if (found) {
      updateStateLocal((prev) => ({
        ...prev,
        community_groups: prev.community_groups.map((g) =>
          g.id === found.id ? { ...g, is_member: true } : g
        ),
      }));
      return true;
    }
    toast("No group found matching that invite code in this workspace.", "error");
    return false;
  }, [state.community_groups, updateStateLocal, toast]);

  const shareOutfitToCommunity: StudioContextValue["shareOutfitToCommunity"] = useCallback(async (payload) => {
    const summary = payload.outfit.garment_ids
      .map((id) => state.garments.find((g) => g.id === id))
      .filter((g): g is Garment => Boolean(g))
      .map((g) => ({ name: g.name, category: g.category, color: g.color }));

    const shared: SharedOutfit = {
      id: uid(),
      author_label: state.profile.full_name || "Studio Member",
      group_id: payload.group_id,
      visibility: payload.visibility,
      title: payload.title,
      caption: payload.caption,
      occasion: payload.outfit.occasion,
      culture: payload.outfit.culture,
      garment_summary: summary,
      likes: 0,
      liked_by_me: false,
      poll_question: payload.poll_question,
      poll_options: payload.poll_options,
      poll_votes: payload.poll_options.map(() => 0),
      my_vote: null,
      comments: [],
      is_mine: true,
      created_at: new Date().toISOString(),
    };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("shared_outfits").insert({
          id: shared.id,
          user_id: authUser.id,
          author_label: shared.author_label,
          group_id: shared.group_id,
          visibility: shared.visibility,
          title: shared.title,
          caption: shared.caption,
          occasion: shared.occasion,
          culture: shared.culture,
          garment_summary: summary,
          poll_question: shared.poll_question,
          poll_options: shared.poll_options,
        });
      }
    }
    updateStateLocal((prev) => ({ ...prev, shared_outfits: [shared, ...prev.shared_outfits] }));
  }, [mode, authUser, state.garments, state.profile.full_name, updateStateLocal]);

  const toggleLikeSharedOutfit = useCallback(async (sharedId: string) => {
    updateStateLocal((prev) => ({
      ...prev,
      shared_outfits: prev.shared_outfits.map((s) =>
        s.id === sharedId
          ? { ...s, liked_by_me: !s.liked_by_me, likes: s.liked_by_me ? Math.max(0, s.likes - 1) : s.likes + 1 }
          : s
      ),
    }));
  }, [updateStateLocal]);

  const voteSharedOutfit = useCallback(async (sharedId: string, optionIndex: number) => {
    updateStateLocal((prev) => ({
      ...prev,
      shared_outfits: prev.shared_outfits.map((s) => {
        if (s.id !== sharedId) return s;
        const votes = [...s.poll_votes];
        if (s.my_vote !== null && votes[s.my_vote] > 0) votes[s.my_vote] -= 1;
        votes[optionIndex] = (votes[optionIndex] || 0) + 1;
        return { ...s, poll_votes: votes, my_vote: optionIndex };
      }),
    }));
  }, [updateStateLocal]);

  const commentSharedOutfit = useCallback(async (sharedId: string, body: string) => {
    const clean = body.trim();
    if (!clean) return;
    const comment = {
      id: uid(),
      author_label: state.profile.full_name || "You",
      body: clean,
      created_at: new Date().toISOString(),
    };
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("outfit_comments").insert({
          id: comment.id,
          shared_outfit_id: sharedId,
          user_id: authUser.id,
          author_label: comment.author_label,
          body: clean,
        });
      }
    }
    updateStateLocal((prev) => ({
      ...prev,
      shared_outfits: prev.shared_outfits.map((s) =>
        s.id === sharedId ? { ...s, comments: [...s.comments, comment] } : s
      ),
    }));
  }, [mode, authUser, state.profile.full_name, updateStateLocal]);

  const reportSharedOutfit = useCallback(async (sharedId: string, reason: string) => {
    if (mode === "supabase" && authUser) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("content_reports").insert({
          shared_outfit_id: sharedId,
          reporter_id: authUser.id,
          reason,
        });
      }
    }
    toast("Report recorded for moderation review.", "success");
  }, [mode, authUser, toast]);

  const addNotification = useCallback((n: Omit<StudioNotification, "id" | "created_at" | "is_read">) => {
    const row: StudioNotification = { ...n, id: uid(), is_read: false, created_at: new Date().toISOString() };
    updateStateLocal((prev) => ({ ...prev, notifications: [row, ...prev.notifications].slice(0, 50) }));
  }, [updateStateLocal]);

  const markNotificationRead = useCallback((id: string) => {
    updateStateLocal((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    }));
  }, [updateStateLocal]);

  const markAllNotificationsRead = useCallback(() => {
    updateStateLocal((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
  }, [updateStateLocal]);

  const removeSampleGarments = useCallback(async () => {
    const sampleIds = state.garments.filter((g) => g.is_sample || g.id.startsWith("sample-")).map((g) => g.id);
    for (const id of sampleIds) await deleteGarment(id);
    toast(`Removed ${sampleIds.length} sample item${sampleIds.length === 1 ? "" : "s"}.`, "success");
  }, [state.garments, deleteGarment, toast]);

  const importWorkspaceJson = useCallback(async (raw: unknown) => {
    if (!raw || typeof raw !== "object") throw new Error("Invalid backup file.");
    const parsed = raw as Partial<StudioWorkspaceState>;
    if (!Array.isArray(parsed.garments)) throw new Error("Backup is missing garments array.");
    updateStateLocal((prev) => ({ ...prev, ...parsed }));
    toast("Backup imported into workspace.", "success");
  }, [updateStateLocal, toast]);

  const resetLocalWorkspace = useCallback(() => {
    const fresh = createInitialWorkspaceState();
    setState(fresh);
    persistLocal(fresh);
    toast("Local workspace reset to initial starter state.", "info");
  }, [persistLocal, toast]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null);
    setMode("local");
    toast("Signed out.", "info");
  }, [toast]);

  const reloadFromSupabase = useCallback(async () => {
    if (authUser) await loadSupabaseWorkspace(authUser.id, authUser.email);
  }, [authUser, loadSupabaseWorkspace]);

  return (
    <StudioContext.Provider
      value={{
        ready,
        mode,
        authUser,
        capabilities,
        state,
        weatherBusy,
        toast,
        refreshWeather,
        updateProfile,
        addGarment,
        updateGarment,
        deleteGarment,
        bulkAddGarments,
        saveOutfit,
        updateOutfit,
        deleteOutfit,
        logWear,
        addFeedback,
        scheduleOutfit,
        unscheduleOutfit,
        updatePlanStatus,
        appendStylistMessages,
        clearStylistHistory,
        saveTrip,
        togglePackedItem,
        deleteTrip,
        addWishlistItem,
        updateWishlistItem,
        deleteWishlistItem,
        moveWishlistToWardrobe,
        saveColorAnalysis,
        addTryOnRecord,
        deleteTryOnRecord,
        createCommunityGroup,
        joinCommunityGroup,
        shareOutfitToCommunity,
        toggleLikeSharedOutfit,
        voteSharedOutfit,
        commentSharedOutfit,
        reportSharedOutfit,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        removeSampleGarments,
        importWorkspaceJson,
        resetLocalWorkspace,
        signOut,
        reloadFromSupabase,
      }}
    >
      {children}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
