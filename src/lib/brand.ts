export const BRAND = {
  name: "WAREROOM",
  titleCase: "WareRoom",
  slug: "wareroom",
  aiName: "WareRoom AI",
  tagline: "Your wardrobe. Reimagined.",
  category: "AI Personal Stylist & Digital Wardrobe",
  siteTitle: "WAREROOM — AI Personal Stylist & Digital Wardrobe",
  shortTitle: "WAREROOM — AI Personal Stylist",
  description:
    "Your wardrobe. Reimagined. Discover personalized AI-powered styling, organize your digital wardrobe and create smarter outfits with WAREROOM.",
  copyrightYear: 2027,
  repoUrl: "https://github.com/Karthi8822-glitch/wareroom",
  colors: {
    forest: "#374B3B",
    cream: "#F8F5EF",
    lime: "#DFEBC3",
    beige: "#EDDBCB",
    charcoal: "#252A24",
  },
  assets: {
    symbol: "/branding/logo.svg",
    wordmark: "/branding/wordmark.svg",
    full: "/branding/logo-full.svg",
    light: "/branding/logo-light.svg",
    dark: "/branding/logo-dark.svg",
    appIcon: "/branding/app-icon.svg",
    appIconLight: "/branding/app-icon-light.svg",
    faviconSvg: "/branding/favicon.svg",
    faviconIco: "/branding/favicon.ico",
    favicon16: "/branding/favicon-16x16.png",
    favicon32: "/branding/favicon-32x32.png",
    favicon48: "/branding/favicon-48x48.png",
    appleTouchIcon: "/branding/apple-touch-icon-180x180.png",
    icon192: "/branding/icon-192x192.png",
    icon512: "/branding/icon-512x512.png",
    icon1024: "/branding/icon-1024x1024.png",
    maskable192: "/branding/maskable-icon-192x192.png",
    maskable512: "/branding/maskable-icon-512x512.png",
    ogImage: "/branding/og-image-1200x630.png",
  },
} as const;

export function getAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return "https://wareroom.vercel.app";
}
