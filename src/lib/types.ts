export type GarmentCategory =
  | "Top"
  | "Bottom"
  | "Shoes"
  | "Outerwear"
  | "Accessory"
  | "Dress"
  | "Ethnic"
  | "Activewear";

export type CultureStyle = "Western" | "Indian" | "Fusion";
export type CulturePreference = "Western" | "Indian" | "Balanced" | "Fusion";
export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";
export type TimeSlot = "morning" | "afternoon" | "evening" | "all_day";
export type PlanStatus = "planned" | "worn" | "skipped";
export type OutfitSource = "manual" | "generator" | "stylist" | "studio" | "remix";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  style_archetype: string;
  culture_preference: CulturePreference;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  currency: CurrencyCode;
  budget_monthly: number;
  color_season: string | null;
  body_fit_preference: string;
  onboarding_completed: boolean;
  ai_consent: boolean;
  community_opt_in: boolean;
  calendar_consent: boolean;
  reduce_motion: boolean;
  updated_at?: string;
}

export interface Garment {
  id: string;
  user_id?: string;
  name: string;
  category: GarmentCategory;
  subcategory: string;
  culture: CultureStyle;
  color: string;
  secondary_color?: string | null;
  pattern: string;
  material: string;
  brand: string;
  size: string;
  seasons: string[];
  occasions: string[];
  price: number;
  purchase_date: string | null;
  wears: number;
  laundry: boolean;
  favourite: boolean;
  /** Local data URL, public static path, or signed Supabase URL for display */
  image_url: string;
  /** Private Supabase Storage object path (userId/file.webp) */
  image_path?: string | null;
  bg_removed: boolean;
  ai_tagged: boolean;
  notes: string;
  is_sample?: boolean;
  created_at: string;
}

export interface CanvasItemPosition {
  garment_id: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface Outfit {
  id: string;
  user_id?: string;
  name: string;
  garment_ids: string[];
  occasion: string;
  season: string;
  culture: CulturePreference;
  reason: string;
  notes: string;
  rating: number | null;
  favourite: boolean;
  source: OutfitSource;
  canvas_layout: CanvasItemPosition[];
  is_ai_generated: boolean;
  created_at: string;
}

export interface PlannedOutfit {
  id: string;
  outfit_id: string;
  planned_date: string; // YYYY-MM-DD
  time_slot: TimeSlot;
  occasion: string;
  status: PlanStatus;
  weather_snapshot: WeatherSnapshot | null;
  notes: string;
}

export interface WearLog {
  id: string;
  outfit_id: string | null;
  garment_ids: string[];
  worn_date: string;
  occasion: string;
  rating: number | null;
  notes: string;
  created_at: string;
}

export interface StyleFeedback {
  id: string;
  outfit_id?: string | null;
  garment_id?: string | null;
  signal: "like" | "dislike" | "save" | "skip" | "remix" | "wear";
  context?: Record<string, unknown>;
  created_at: string;
}

export interface SuggestedPurchase {
  title: string;
  category: GarmentCategory;
  reason: string;
  estimated_budget_note: string;
}

export interface RecommendedOutfitDraft {
  id: string;
  name: string;
  garment_ids: string[];
  occasion: string;
  culture: CulturePreference;
  reason: string;
  harmony_score: number;
  is_ai_generated: boolean;
}

export interface StylistMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: "gemini" | "openai" | "local";
  recommended_outfits: RecommendedOutfitDraft[];
  optional_purchases: SuggestedPurchase[];
  created_at: string;
}

export interface WeatherForecastDay {
  date: string;
  temp_max: number;
  temp_min: number;
  precipitation_prob: number;
  weather_code: number;
  label: string;
}

export interface WeatherSnapshot {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  temperature: number;
  apparent_temperature?: number;
  humidity?: number;
  weather_code: number;
  label: string;
  daily?: WeatherForecastDay[];
  fetched_at: string;
}

export interface PackingItem {
  id: string;
  garment_id: string | null;
  custom_label: string;
  day_number: number | null;
  packed: boolean;
  quantity: number;
}

export interface TripPlan {
  id: string;
  name: string;
  destination: string;
  country: string;
  start_date: string;
  days: number;
  occasion: string;
  activities: string[];
  culture_preference: CulturePreference;
  expected_temp: number | null;
  weather_summary: WeatherSnapshot | null;
  packing_items: PackingItem[];
  day_itinerary: Array<{ day: number; label: string; outfit_name: string; garment_ids: string[] }>;
  notes: string;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  name: string;
  category: GarmentCategory;
  culture: CultureStyle;
  color: string;
  brand: string;
  target_price: number;
  priority: "low" | "medium" | "high";
  source_url: string;
  notes: string;
  purchased: boolean;
  created_at: string;
}

export interface ColorAnalysisResult {
  id: string;
  undertone: "Warm" | "Cool" | "Neutral" | "Olive";
  contrast_level: "Low" | "Medium" | "High";
  value_depth: "Light" | "Medium" | "Deep";
  season_palette: string;
  recommended_colors: string[];
  avoid_colors: string[];
  metal_recommendation: string;
  notes: string;
  created_at: string;
}

export interface TryOnRecord {
  id: string;
  garment_ids: string[];
  user_photo_preview: string;
  result_preview: string;
  mode: "local_composite" | "local_layered_2d" | "configured_api";
  is_simulated: true;
  label: string;
  created_at: string;
}

export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  member_count: number;
  owner_id: string;
  is_member: boolean;
  created_at: string;
}

export interface SharedOutfitComment {
  id: string;
  author_label: string;
  body: string;
  created_at: string;
}

export interface SharedOutfit {
  id: string;
  author_label: string;
  group_id: string | null;
  visibility: "public_community" | "private_group";
  title: string;
  caption: string;
  occasion: string;
  culture: CulturePreference;
  garment_summary: Array<{ name: string; category: GarmentCategory; color: string }>;
  likes: number;
  liked_by_me: boolean;
  poll_question: string | null;
  poll_options: string[];
  poll_votes: number[];
  my_vote: number | null;
  comments: SharedOutfitComment[];
  is_mine: boolean;
  created_at: string;
}

export interface StudioNotification {
  id: string;
  category: "studio" | "laundry" | "weather" | "travel" | "community" | "system";
  title: string;
  body: string;
  href: string;
  is_read: boolean;
  created_at: string;
}

export interface StudioWorkspaceState {
  profile: UserProfile;
  garments: Garment[];
  outfits: Outfit[];
  planned_outfits: PlannedOutfit[];
  wear_logs: WearLog[];
  feedback: StyleFeedback[];
  stylist_messages: StylistMessage[];
  trips: TripPlan[];
  wishlist: WishlistItem[];
  color_analysis: ColorAnalysisResult | null;
  tryon_history: TryOnRecord[];
  community_groups: CommunityGroup[];
  shared_outfits: SharedOutfit[];
  notifications: StudioNotification[];
  weather: WeatherSnapshot | null;
}

export interface SystemCapabilities {
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
  geminiConfigured?: boolean;
  aiProvider?: "gemini" | "openai" | "none";
  aiModel?: string | null;
  tryonConfigured: boolean;
  googleCalendarConfigured: boolean;
  pushConfigured?: boolean;
  cronConfigured?: boolean;
  vapidPublicKey?: string | null;
  aiDailyLimit: number;
}
