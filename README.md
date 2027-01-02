# WAREROOM — AI Personal Stylist & Digital Wardrobe

**Your wardrobe. Reimagined.**

A production-ready Next.js App Router web application & Progressive Web App (PWA) for organizing Western and Indian wardrobes, generating weather-aware outfits with **WareRoom AI**, planning weekly/monthly looks, analyzing personal colour palettes, building travel packing capsules, and tracking real cost per wear.

- **Repository:** https://github.com/Karthi8822-glitch/wareroom
- **Official Brand Assets:** `public/branding/` (vector SVG logos, wordmark, app icons, favicons, maskable icons, and 1200×630 Open Graph preview)
- **Legacy Archive:** Historical starter files are preserved untouched in `legacy-starter/`.

## Official Brand Palette

| Role | Hex |
|------|-----|
| Forest Green | `#374B3B` |
| Cream | `#F8F5EF` |
| Soft Lime | `#DFEBC3` |
| Warm Beige | `#EDDBCB` |
| Dark Charcoal | `#252A24` |

## Tech Stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript
- **Styling:** Tailwind CSS v4, custom Shadcn/UI primitives (Radix UI), Framer Motion, Lucide icons
- **Typography:** `Cormorant Garamond` (editorial serif) + `DM Sans` (body sans) via `next/font/google`
- **Database & Storage:** Supabase PostgreSQL with Row Level Security (RLS) + private `wardrobe-images` bucket
- **AI & Weather:** Google Gemini AI (preferred server-side provider) / OpenAI API fallback + Open-Meteo API
- **Charts:** Recharts (real calculated wardrobe data)
- **PWA:** Installable manifest (`public/manifest.json`), full icon matrix (`public/branding/`), safe public-shell-only service worker (`public/sw.js`)

## Required Environment Variables

Copy `.env.example` to `.env.local` and supply credentials for any connected integrations you want to enable:

- `NEXT_PUBLIC_APP_URL` — verified production URL (used for canonical URLs, sitemap, robots, and Open Graph metadata)
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — enables multi-user auth, cloud database sync, and private clothing image storage
- `SUPABASE_SERVICE_ROLE_KEY` — server-only key for verified account & storage deletion (`/api/account/delete`)
- `AI_PROVIDER` / `GEMINI_API_KEY` / `GEMINI_MODEL` — enables live **WareRoom AI** styling via Google Gemini server-side
- `OPENAI_API_KEY` / `OPENAI_MODEL` — optional alternative server-side AI provider
- `AI_DAILY_LIMIT_PER_USER` — optional daily cap (default `40`)
- `TRYON_API_URL` / `TRYON_API_KEY` — optional external try-on model hook
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional Google Calendar OAuth credentials (`.ics` export works without this)

> **Honest Modes:** When credentials are absent, WAREROOM never pretends an integration is connected. It clearly labels **Local Mode**, **Local Rule Engine**, and **Simulated Visualization** statuses everywhere.

## Backward Compatibility

- Local browser storage preserves existing keys (`attire-studio-workspace-v2`) seamlessly so returning users do not lose local wardrobe data on the same origin.
- Historical Supabase database migrations (`supabase/migrations/*.sql`) and schema/storage identifiers remain intentionally unchanged to protect existing production data.
- A domain change creates a new browser origin; server-side Supabase accounts and wardrobe data are preserved, and users simply sign in again on the new domain.

## Database Migrations (Supabase)

Run in order inside your Supabase project:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_storage_policies.sql`
3. `supabase/migrations/0003_security_hardening.sql`

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Security Notes

- Service-role keys and Gemini/OpenAI API keys are strictly server-side.
- The service worker (`wareroom-shell-v1`) never caches `/api/`, `/auth/`, or private Supabase signed image URLs.
- All outfit IDs returned by `/api/stylist` are re-validated server-side against the authenticated user's available (non-laundry) wardrobe.
- Virtual try-on outputs are explicitly labeled as **generated visualizations — not physical fit guarantees**.
