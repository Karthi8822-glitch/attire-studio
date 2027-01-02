import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import { StudioProvider } from "@/components/providers/studio-provider";
import { BRAND, getAppUrl } from "@/lib/brand";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: BRAND.siteTitle,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  manifest: "/manifest.json",
  alternates: {
    canonical: appUrl,
  },
  keywords: [
    "WAREROOM",
    "WareRoom AI",
    "AI personal stylist",
    "digital wardrobe",
    "outfit planner",
    "capsule wardrobe",
    "Indian and Western wardrobe",
    "colour analysis",
  ],
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    url: appUrl,
    title: BRAND.siteTitle,
    description: BRAND.description,
    images: [
      {
        url: BRAND.assets.ogImage,
        width: 1200,
        height: 630,
        alt: `${BRAND.name} — ${BRAND.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND.siteTitle,
    description: BRAND.description,
    images: [BRAND.assets.ogImage],
  },
  icons: {
    icon: [
      { url: BRAND.assets.faviconSvg, type: "image/svg+xml" },
      { url: BRAND.assets.favicon16, sizes: "16x16", type: "image/png" },
      { url: BRAND.assets.favicon32, sizes: "32x32", type: "image/png" },
      { url: BRAND.assets.favicon48, sizes: "48x48", type: "image/png" },
      { url: BRAND.assets.faviconIco, sizes: "any" },
    ],
    shortcut: [BRAND.assets.faviconIco],
    apple: [
      { url: BRAND.assets.appleTouchIcon, sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: BRAND.name,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND.colors.forest },
    { media: "(prefers-color-scheme: dark)", color: BRAND.colors.charcoal },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: BRAND.name,
  alternateName: BRAND.titleCase,
  description: BRAND.description,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Any",
  url: appUrl,
  image: `${appUrl}${BRAND.assets.ogImage}`,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dmSans.variable}`}>
      <body className="min-h-[100dvh] bg-[#F8F5EF] text-[#252A24] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <StudioProvider>{children}</StudioProvider>
      </body>
    </html>
  );
}
