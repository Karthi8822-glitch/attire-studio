import type { GarmentCategory, CultureStyle, CurrencyCode } from "./types";

export const GARMENT_CATEGORIES: GarmentCategory[] = [
  "Top",
  "Bottom",
  "Shoes",
  "Outerwear",
  "Accessory",
  "Dress",
  "Ethnic",
  "Activewear",
];

export const WESTERN_SUBCATEGORIES: Record<GarmentCategory, string[]> = {
  Top: ["Shirt", "Tee", "Blouse", "Sweater", "Polo", "Tank", "Turtleneck"],
  Bottom: ["Trousers", "Denim", "Chinos", "Skirt", "Shorts", "Wide-leg pants"],
  Shoes: ["Sneakers", "Loafers", "Heels", "Boots", "Sandals", "Flats"],
  Outerwear: ["Blazer", "Trench coat", "Denim jacket", "Cardigan", "Leather jacket", "Overcoat"],
  Accessory: ["Tote bag", "Belt", "Watch", "Scarf", "Sunglasses", "Jewelry"],
  Dress: ["Slip dress", "Shirt dress", "Midi dress", "Wrap dress", "Maxi dress"],
  Ethnic: ["Indo-western cape", "Fusion tunic"],
  Activewear: ["Track pants", "Performance tee", "Sports bra", "Hoodie", "Trainers"],
};

export const INDIAN_SUBCATEGORIES = [
  "Kurta",
  "Kurti",
  "Saree",
  "Lehenga",
  "Dupatta",
  "Salwar / Churidar",
  "Palazzo",
  "Anarkali",
  "Sherwani",
  "Nehru Jacket",
  "Bandhgala",
  "Juttis / Mojaris",
  "Kolhapuri Sandals",
  "Jhumkas / Bangles",
  "Dhoti Pants",
  "Angrakha",
];

export const GARMENT_COLORS: Record<string, string> = {
  White: "#F6F3EB",
  Ivory: "#EFEADF",
  Black: "#2F3331",
  Charcoal: "#4B4F4C",
  Beige: "#D8C4A7",
  Sand: "#E6D2BE",
  Camel: "#C39B73",
  Brown: "#7C553E",
  Espresso: "#4A3427",
  Olive: "#6F7F5B",
  Green: "#4B644E",
  Sage: "#B7C9A2",
  Navy: "#2D3B4F",
  Blue: "#5D7D9A",
  Denim: "#4C6A87",
  Grey: "#9C9E9A",
  Blush: "#E3C2B8",
  Pink: "#D49EA2",
  Terracotta: "#B86E53",
  Rust: "#9C4E38",
  Red: "#A8413C",
  Maroon: "#6D292F",
  Mustard: "#C79C43",
  Gold: "#C5A25D",
  Saffron: "#D6893A",
  Lavender: "#A99AB8",
  Plum: "#5E3B52",
  Other: "#9B968A",
};

export const COLOR_NAMES = Object.keys(GARMENT_COLORS);

export const PATTERNS = [
  "Solid",
  "Striped",
  "Checked",
  "Floral",
  "Block Print",
  "Ikat",
  "Banarasi / Brocade",
  "Embroidered",
  "Polka Dot",
  "Abstract",
  "Knit Texture",
];

export const MATERIALS = [
  "Cotton",
  "Linen",
  "Silk",
  "Chanderi",
  "Organza",
  "Georgette",
  "Wool",
  "Cashmere",
  "Denim",
  "Leather",
  "Khadi",
  "Rayon / Viscose",
  "Synthetic Blend",
  "Suede",
  "Canvas",
];

export const SEASONS = ["All", "Spring", "Summer", "Monsoon", "Autumn", "Winter"];

export const OCCASIONS = [
  "Everyday",
  "Office",
  "College",
  "Date",
  "Wedding",
  "Festive",
  "Puja / Traditional",
  "Party",
  "Travel",
  "Brunch",
  "Gym",
  "Formal Event",
];

export const STYLE_ARCHETYPES = [
  "Minimal",
  "Classic",
  "Quiet Luxury",
  "Streetwear",
  "Contemporary Indian",
  "Heritage Traditional",
  "Indo-Western Fusion",
  "Casual Relaxed",
  "Editorial Tailored",
  "Bohemian",
];

export const CULTURES: CultureStyle[] = ["Western", "Indian", "Fusion"];
export const CURRENCIES: Array<{ code: CurrencyCode; label: string; symbol: string }> = [
  { code: "INR", label: "Indian Rupee (INR)", symbol: "₹" },
  { code: "USD", label: "US Dollar (USD)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£" },
];

export const COLOR_HARMONY_GROUPS: Record<string, string[]> = {
  White: ["Black", "Navy", "Beige", "Olive", "Blue", "Denim", "Brown", "Maroon", "Gold", "Terracotta", "Sage", "Green", "Charcoal", "Camel"],
  Ivory: ["Gold", "Olive", "Brown", "Sage", "Maroon", "Navy", "Sand", "Rust", "Espresso", "Green", "Mustard"],
  Black: ["White", "Grey", "Charcoal", "Camel", "Beige", "Red", "Gold", "Sage", "Ivory", "Denim", "Blush"],
  Beige: ["White", "Ivory", "Brown", "Olive", "Green", "Navy", "Espresso", "Camel", "Terracotta", "Black", "Gold"],
  Sand: ["White", "Olive", "Brown", "Green", "Navy", "Terracotta", "Rust", "Ivory", "Gold"],
  Olive: ["White", "Ivory", "Beige", "Sand", "Camel", "Brown", "Espresso", "Black", "Denim", "Gold", "Mustard"],
  Green: ["White", "Ivory", "Beige", "Gold", "Brown", "Camel", "Black", "Sand", "Saffron"],
  Sage: ["White", "Ivory", "Beige", "Camel", "Brown", "Grey", "Navy", "Gold", "Blush"],
  Blue: ["White", "Ivory", "Beige", "Camel", "Grey", "Brown", "Navy", "Black", "Sand"],
  Denim: ["White", "Ivory", "Olive", "Camel", "Brown", "Black", "Terracotta", "Blush", "Mustard", "Grey"],
  Navy: ["White", "Ivory", "Beige", "Camel", "Grey", "Gold", "Blush", "Sand", "Mustard", "Maroon"],
  Brown: ["White", "Ivory", "Beige", "Sand", "Olive", "Sage", "Denim", "Camel", "Gold", "Terracotta"],
  Espresso: ["Ivory", "Beige", "Sand", "Sage", "Camel", "White", "Gold", "Blush"],
  Maroon: ["Ivory", "Gold", "Beige", "Black", "Sand", "Sage", "White", "Mustard"],
  Terracotta: ["Ivory", "White", "Beige", "Olive", "Denim", "Brown", "Espresso", "Gold", "Sand"],
  Mustard: ["Ivory", "Navy", "Olive", "Brown", "Black", "Denim", "Maroon", "White"],
  Gold: ["Ivory", "Maroon", "Green", "Olive", "Navy", "Black", "Beige", "White", "Plum"],
  Blush: ["Ivory", "White", "Navy", "Grey", "Olive", "Beige", "Brown", "Sage"],
  Grey: ["White", "Black", "Navy", "Blush", "Burgundy", "Olive", "Sage", "Denim"],
  Charcoal: ["White", "Ivory", "Sage", "Camel", "Blush", "Grey", "Black"],
  Camel: ["White", "Ivory", "Black", "Navy", "Olive", "Espresso", "Denim", "Brown"],
  Rust: ["Ivory", "Olive", "Denim", "Beige", "Brown", "Espresso", "Navy", "Gold"],
};

export const SEASON_PALETTES = {
  "Warm Spring": {
    undertone: "Warm" as const,
    recommended: ["Ivory", "Camel", "Saffron", "Terracotta", "Sage", "Gold", "Sand", "Mustard"],
    avoid: ["Charcoal", "Black", "Plum", "Grey"],
    metal: "Brushed yellow gold & warm brass",
    description: "Clear, sunlit warmth shines beside ivory linens, saffron silks, camel tailoring, and soft botanical greens.",
  },
  "Soft Autumn": {
    undertone: "Olive" as const,
    recommended: ["Olive", "Sage", "Beige", "Sand", "Brown", "Terracotta", "Rust", "Espresso", "Ivory"],
    avoid: ["Black", "White", "Pink", "Lavender"],
    metal: "Antique gold, matte bronze, and muted rose gold",
    description: "Muted, earthy hues mirror understated luxury — olive wool, raw silk beige, terracotta cotton, and espresso leather.",
  },
  "Cool Summer": {
    undertone: "Cool" as const,
    recommended: ["White", "Grey", "Blue", "Denim", "Navy", "Lavender", "Blush", "Sage"],
    avoid: ["Saffron", "Mustard", "Rust", "Camel"],
    metal: "Silver, white gold, and oxidized sterling",
    description: "Soft cool tones bring effortless harmony — crisp white poplin, slate grey knits, washed denim, and muted blush.",
  },
  "Deep Winter": {
    undertone: "Neutral" as const,
    recommended: ["Black", "White", "Charcoal", "Navy", "Maroon", "Plum", "Green", "Gold"],
    avoid: ["Sand", "Beige", "Saffron", "Mustard"],
    metal: "Polished silver, platinum, or high-shine gold for festivewear",
    description: "High-contrast richness stands out in crisp monochrome, deep maroon silk, forest emerald, and tailored obsidian.",
  },
};

export const WMO_WEATHER_LABELS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Misty",
  48: "Foggy",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  80: "Rain showers",
  81: "Moderate showers",
  82: "Heavy showers",
  95: "Thunderstorm",
};
