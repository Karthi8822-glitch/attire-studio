import type { CulturePreference } from "./types";

export type MeasurementUnit = "cm" | "in";

export interface BodyStyleProfile {
  unit: MeasurementUnit;
  height: number | null;
  shoulder: number | null;
  chest: number | null;
  waist: number | null;
  hip: number | null;
  inseam: number | null;
  preferred_size: string;
  preferred_fit: string;
  favourite_colors: string[];
  preferred_cuts: string[];
  culture_style_notes: CulturePreference;
  comfort_preferences: string[];
  styling_goals: string[];
  updated_at?: string;
}

export const DEFAULT_BODY_PROFILE: BodyStyleProfile = {
  unit: "cm",
  height: null,
  shoulder: null,
  chest: null,
  waist: null,
  hip: null,
  inseam: null,
  preferred_size: "",
  preferred_fit: "Relaxed",
  favourite_colors: [],
  preferred_cuts: [],
  culture_style_notes: "Balanced",
  comfort_preferences: [],
  styling_goals: [],
};

export const CM_PER_INCH = 2.54;

export function cmToInches(cm: number | null): number | null {
  if (cm === null || !Number.isFinite(cm) || cm <= 0) return null;
  return Math.round((cm / CM_PER_INCH) * 10) / 10;
}

export function inchesToCm(inches: number | null): number | null {
  if (inches === null || !Number.isFinite(inches) || inches <= 0) return null;
  return Math.round(inches * CM_PER_INCH * 10) / 10;
}

export function convertMeasurement(
  value: number | null,
  from: MeasurementUnit,
  to: MeasurementUnit
): number | null {
  if (value === null || !Number.isFinite(value) || value <= 0) return null;
  if (from === to) return Math.round(value * 10) / 10;
  return from === "cm" ? cmToInches(value) : inchesToCm(value);
}

export function convertBodyProfileUnits(
  profile: BodyStyleProfile,
  targetUnit: MeasurementUnit
): BodyStyleProfile {
  if (profile.unit === targetUnit) return profile;
  return {
    ...profile,
    unit: targetUnit,
    height: convertMeasurement(profile.height, profile.unit, targetUnit),
    shoulder: convertMeasurement(profile.shoulder, profile.unit, targetUnit),
    chest: convertMeasurement(profile.chest, profile.unit, targetUnit),
    waist: convertMeasurement(profile.waist, profile.unit, targetUnit),
    hip: convertMeasurement(profile.hip, profile.unit, targetUnit),
    inseam: convertMeasurement(profile.inseam, profile.unit, targetUnit),
  };
}

export interface StyleGuidanceResult {
  silhouettes: string[];
  shirtCuts: string[];
  trouserFits: string[];
  layering: string[];
  proportions: string[];
  indianOutfits: string[];
  westernOutfits: string[];
  colorCombinations: string[];
  disclaimer: string;
}

/**
 * Generates positive, body-neutral styling suggestions purely from user-entered
 * preferences and optional measurements. Never infers measurements from photos,
 * never rates attractiveness, and never guarantees clothing brand sizing.
 */
export function buildStyleGuidance(profile: BodyStyleProfile): StyleGuidanceResult {
  const fit = profile.preferred_fit || "Relaxed";
  const comfort = new Set(profile.comfort_preferences);
  const cuts = new Set(profile.preferred_cuts);

  const heightCm =
    profile.height !== null ? convertMeasurement(profile.height, profile.unit, "cm") : null;
  const inseamCm =
    profile.inseam !== null ? convertMeasurement(profile.inseam, profile.unit, "cm") : null;

  const silhouettes: string[] = [];
  if (fit === "Tailored") {
    silhouettes.push("Clean shoulder lines with gently tapered torsos keep outfits crisp without restricting movement.");
  } else if (fit === "Oversized") {
    silhouettes.push("Pair one intentionally roomy piece with a structured or cropped anchor to keep lines deliberate.");
  } else if (fit === "Draped") {
    silhouettes.push("Fluid fabrics (Chanderi, silk, linen blends, viscose) create effortless movement and vertical flow.");
  } else {
    silhouettes.push("Relaxed straight silhouettes offer all-day ease while layering smoothly across climates.");
  }

  if (heightCm !== null && heightCm < 165) {
    silhouettes.push("Monochrome or tonal top-to-bottom edits visually lengthen the silhouette cleanly.");
  } else if (heightCm !== null && heightCm > 180) {
    silhouettes.push("Longline layers, mid-thigh kurtas, and wide-leg trousers balance taller proportions naturally.");
  }

  const shirtCuts: string[] = [
    fit === "Fitted"
      ? "Darted or slim-cut poplin shirts and neat crew necks."
      : fit === "Oversized"
      ? "Drop-shoulder boxy shirts and relaxed camp-collar tees."
      : "Straight-cut breathable shirts with softly structured collars.",
  ];
  if (cuts.has("V-neck")) shirtCuts.push("V-necks and open collars frame jewellery and keep layering airy.");
  if (cuts.has("Mandarin collar")) shirtCuts.push("Mandarin/band collars bridge Western tailoring and Indian minimalism.");

  const trouserFits: string[] = [
    fit === "Tailored"
      ? "Pleated or flat-front tapered trousers finishing cleanly at the ankle."
      : "Mid- to high-rise straight or relaxed wide-leg trousers for easy stride.",
  ];
  if (inseamCm !== null) {
    trouserFits.push(
      `With an entered inseam of ${profile.inseam} ${profile.unit}, check garment-specific flat measurements rather than tag sizes alone.`
    );
  }
  if (comfort.has("High-rise waistbands")) {
    trouserFits.push("High-rise cuts anchor tucked shirts, crop blouses, and belted kurtas securely.");
  }

  const layering: string[] = [
    comfort.has("Breathable fabrics")
      ? "Choose open-weave linen shirts, unlined cotton blazers, or Chanderi jackets for airflow."
      : "Structured overshirts, soft wool blazers, or sleeveless Nehru jackets add dimension without bulk.",
  ];

  const proportions: string[] = [
    "Rule of thirds: aim for roughly 1/3 upper piece and 2/3 lower piece (or vice versa with longline kurtas) for balanced visual rhythm.",
    "Repeat a colour from footwear or accessories near the neckline to pull the outfit together.",
  ];

  const indianOutfits: string[] = [
    fit === "Tailored"
      ? "Straight embroidered kurtas paired with slim churidar or cigarette pants and a structured Nehru jacket."
      : "Relaxed Chanderi or khadi kurtas with wide palazzos, straight trousers, or fluid saree drapes.",
    "Bandhgala vests and handloom dupattas elevate minimal base outfits for weddings and festive events.",
  ];

  const westernOutfits: string[] = [
    fit === "Oversized"
      ? "Boxy linen shirt layered over a fitted tee with relaxed straight denim and minimal sneakers."
      : "Crisp ivory shirt with neutral pleated trousers, leather belt, and clean loafers.",
    "Tonal knitwear paired with an unstructured blazer works seamlessly from office to dinner.",
  ];

  const colorCombinations =
    profile.favourite_colors.length >= 2
      ? [
          `Build effortless pairings around your saved favourites: ${profile.favourite_colors.slice(0, 4).join(", ")}.`,
          "Anchor any bright or festive shade with Ivory, Sand, Navy, or Espresso for instant polish.",
        ]
      : [
          "Ivory + Olive + Espresso (timeless understated palette)",
          "Navy + Sand + Tan leather (sharp everyday versatility)",
          "Sage + Ivory + Antique Gold (modern festive harmony)",
        ];

  return {
    silhouettes,
    shirtCuts,
    trouserFits,
    layering,
    proportions,
    indianOutfits,
    westernOutfits,
    colorCombinations,
    disclaimer:
      "Guidance is subjective and comfort-focused. Brand sizing varies widely — measurements are never treated as guaranteed fit accuracy or used to judge appearance.",
  };
}

export function clearBodyMeasurements(profile: BodyStyleProfile): BodyStyleProfile {
  return {
    ...profile,
    height: null,
    shoulder: null,
    chest: null,
    waist: null,
    hip: null,
    inseam: null,
    preferred_size: "",
    updated_at: new Date().toISOString(),
  };
}
