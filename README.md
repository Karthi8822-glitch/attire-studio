# Attire Studio — AI Personal Stylist & Digital Wardrobe

A production-ready Next.js App Router web application & Progressive Web App (PWA) for organizing Western and Indian wardrobes, generating weather-aware outfits, planning weekly/monthly looks, analyzing personal colour palettes, building travel packing capsules, and tracking real cost per wear.

Original interface, branding, code, and generated editorial imagery (`public/images/*.jpg`). Original starter files are preserved in `legacy-starter/`.

## Tech Stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript
- **Styling:** Tailwind CSS v4, custom Shadcn/UI primitives (Radix UI), Framer Motion, Lucide icons
- **Typography:** `Cormorant Garamond` (editorial serif) + `DM Sans` (body sans) via `next/font/google`
- **Database & Storage:** Supabase PostgreSQL with Row Level Security (RLS) + private `wardrobe-images` bucket
- **AI & Weather:** OpenAI API (server-side only, strict garment-ID validation + rate limiting) & Open-Meteo API
- **Charts:** Recharts (100% real calculated wardrobe data)
- **PWA:** Installable manifest, original SVG icon, safe public-shell-only service worker

## Required Environment Variables

Copy `.env.example` to `.env.local` and supply credentials for any connected integrations you want to enable:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — enables multi-user auth, cloud database sync, and private clothing image storage
- `SUPABASE_SERVICE_ROLE_KEY` — server-only key for verified account & storage deletion (`/api/account/delete`)
- `OPENAI_API_KEY` / `OPENAI_MODEL` / `OPENAI_VISION_MODEL` — enables live conversational AI styling, garment vision tagging, and shopping advice
- `AI_DAILY_LIMIT_PER_USER` — optional daily cap (default `40`)
- `TRYON_API_URL` / `TRYON_API_KEY` — optional external try-on model hook
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional Google Calendar OAuth credentials (`.ics` export works without this)

> **Honest Modes:** When credentials are absent, Attire Studio never pretends an integration is connected. It clearly labels **Local Mode**, **Local Rule Engine**, and **Simulated Visualization** statuses everywhere.

## Database Migrations (Supabase)

Run in order inside your Supabase project:
1. `supabase/migrations/0001_initial_schema.sql` — creates all tables, triggers, indexes, foreign keys, and strict ownership RLS policies (including cross-table checks on `outfit_items`, `planned_outfits`, and `packing_items`).
2. `supabase/migrations/0002_storage_policies.sql` — creates the **private** `wardrobe-images` bucket scoped to `{auth.uid()}/...`.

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

- Service-role keys and AI API keys are strictly server-side.
- The service worker never caches `/api/`, `/auth/`, or private Supabase signed image URLs.
- All outfit IDs returned by `/api/stylist` are re-validated server-side against the authenticated user's available (non-laundry) wardrobe.
- Virtual try-on outputs are explicitly labeled as **generated visualizations — not physical fit guarantees**.
