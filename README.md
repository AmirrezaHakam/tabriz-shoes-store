# کیف و کفش تبریز — Tabriz Bags & Shoes Storefront

An omnichannel Persian (RTL) bags and footwear storefront and physical showroom companion for **کیف و کفش تبریز**, a leather goods and footwear shop in Isfahan, Iran. Built with an editorial Sage design system, atomic inventory management, Persian synonym search, interactive physical store discovery, and an integrated operations dashboard.

---

## Overview

- **Omnichannel Experience:** Online ordering with nationwide postal shipping or Isfahan in-city courier (`بر اساس تعرفه پست`) alongside free 24-hour in-store try-on holds (`رزرو برای پرو حضوری`) at the Isfahan showroom.
- **Editorial RTL Craft:** `dir="rtl"`, `lang="fa"`, `Vazirmatn` typography, CSS logical properties (`ps-*`/`pe-*`/`ms-*`/`me-*`), Persian digit and Toman currency formatting (`tabular-nums`), and tactile SVG paper grain (`feTurbulence`) over flat Sage tonal bands (`#FAFBF8` / `#E9F5DB` / `#5E6E46`).
- **Offline-Resilient Stack:** Ships with 24 seeded products, 57 colorways, 410 size/colorway variants, and deterministic inline SVG studio illustrations (`StudioShoe`) that automatically switch to `next/image` once real product photography is supplied.

---

## Architecture & Key Decisions

| Area | Implementation |
| --- | --- |
| **Framework & UI** | Next.js `16.4.6` (App Router, Turbopack), React `19.3`, strict TypeScript, Tailwind CSS `4.3` (`@theme` tokens in `app/globals.css`), `motion/react` damped springs (`stiffness: 380, damping: 32`). |
| **Database & Atomic Locking** | Prisma `6.19` with a dual-mode singleton: local SQLite (`prisma/dev.db`) when `TURSO_DATABASE_URL` is unset, and the `@prisma/adapter-libsql` driver against Turso in production. `POST /api/orders` and `POST /api/reservations` execute inside `prisma.$transaction` to validate and decrement `Variant.stockQty` / `Variant.storeStockQty` atomically and keep `Product.inStock` synchronized. |
| **Search & Persian Synonyms** | Meilisearch-first (`lib/meilisearch.ts`) with seamless Prisma SQLite fallback (`lib/product-search.ts`). Both paths normalize Persian/Arabic characters and expand bidirectional synonyms (`صندل ↔ سندل`, `کتونی ↔ کتانی / اسنیکرز`, `اسپورت ↔ اسپرت / ورزشی`, `بوت ↔ نیم‌بوت / چکمه`, `بچگانه ↔ بچه‌گانه / کودک`). |
| **Interactive Isfahan Map** | SSR-safe Leaflet integration (`components/StoreMapLoader.tsx` using `next/dynamic(..., { ssr: false })` + imperative `components/StoreMap.tsx`) with scoped `.leaflet-tile-pane` muted-sage CSS filtering and an unfiltered `#5E6E46` pin, plus deep links for نشان، بلد، and Google Maps (`lib/store-config.ts`). |
| **Hydration-Safe Cart** | Persisted Zustand store (`lib/cart-store.ts`) using `skipHydration: true` with `useSyncExternalStore` + `useEffect` rehydration in `useCartHydration()` to prevent SSR/client mismatches on the header badge and `CartDrawer`. |
| **SEO & Operations** | Schema.org `JSON-LD` (`Product` / `Offer` on `/product/[slug]`, `ShoeStore` on `/stores`), dynamic `app/sitemap.ts` and `app/robots.ts`, and HMAC cookie-authenticated `/admin` panel (`lib/admin-auth.ts`, `/api/admin/*`). |

---

## Routes

- `/` — Editorial homepage (60/40 hero with interactive colorway selector, asymmetric category bento, curated `layoutId` audience strip, Isfahan showroom band)
- `/shop` — URL-synced faceted catalog with audience-aware EU size grids (`40–45`, `36–41`, `26–35`), live facet counts, and mobile filter drawer
- `/product/[slug]` — 35/65 gallery & buy-box split, dual-angle crossfade, `SizeGuideModal`, `ReserveModal`, and related products
- `/checkout` — Two-column editorial checkout with delivery/pickup toggle and tracking-code receipt
- `/stores` — Isfahan showroom details, live `Asia/Tehran` split-shift open/closed status, weekly hours, shipping/exchange policies, and Leaflet map
- `/admin` — Password-protected operations dashboard (reservations, orders, inline warehouse & in-store variant stock editor)
- `/styleguide` — Isolated Phase 1 design-token and component verification workbench

---

## Local Setup

1. **Install dependencies** (also runs `prisma generate` via `postinstall`):

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and adjust credentials if needed:

   ```bash
   DATABASE_URL="file:./dev.db"
   MEILISEARCH_HOST="http://127.0.0.1:7700"
   MEILISEARCH_API_KEY=""
   NEXT_PUBLIC_SITE_URL="http://localhost:3000"
   ADMIN_PASSWORD="tabriz-admin-dev"
   ADMIN_SESSION_SECRET="tabriz-admin-dev-session-secret-change-me"
   ```

3. **Initialize SQLite schema & seed catalog:**

   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```

4. **(Optional) Start & sync Meilisearch:**

   ```bash
   docker run --rm -p 7700:7700 getmeili/meilisearch:latest
   npm run search:sync
   ```

   *(If Meilisearch is not running, search and `/api/products` seamlessly fall back to Prisma SQLite with identical Persian synonym expansion.)*

5. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the admin dashboard (default password in `.env.example`: `tabriz-admin-dev`).

---

## Deployment (Vercel + Turso)

The same Prisma schema runs in two modes:

- **Local / offline:** leave `TURSO_DATABASE_URL` empty. Prisma uses `DATABASE_URL="file:./dev.db"` exactly as before.
- **Production:** set `TURSO_DATABASE_URL` (and `TURSO_AUTH_TOKEN`). `lib/prisma.ts` switches to `@prisma/adapter-libsql` automatically.

1. **Create the Turso database and token:**

   ```bash
   turso db create tabriz-shoes
   turso db show tabriz-shoes --url
   turso db tokens create tabriz-shoes
   ```

2. **Apply Prisma migrations to Turso** (tracked in `_turso_migrations`, safe to re-run):

   ```bash
   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run turso:push
   ```

3. **Optionally seed the remote catalog:**

   ```bash
   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:seed
   ```

4. **Set Vercel environment variables:**

   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET`
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://tabriz-shoes.vercel.app`)
   - Optional: `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`

5. **Deploy.** The build runs `prisma generate && next build`.

> In production, if `MEILISEARCH_HOST` is unset, Meilisearch calls are skipped entirely and search falls back to Prisma with Persian synonym expansion. Admin authentication refuses to create or verify sessions when `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET` are missing.

---

## Swapping Placeholder Data for Real Inventory

1. **Replace Catalog & Product Photography:**
   Drop real `.webp` or `.jpg` product photos into `public/images/products/` (e.g. `tb-101-black-side.webp`, `tb-101-black-top.webp`), then update `data/catalog.json` with your real SKUs, Toman prices (`priceIrt`), sizes, and image URLs (`/images/products/...` instead of `placeholder://<shape>/<side|top>`). `ProductImage` automatically renders `next/image` for non-placeholder paths.
2. **Update Storefront & Map Metadata:**
   Store identity, contact channels, split-shift `workingHours`, exact `coordinates` (`lat`, `lng`), map links, and shipping/exchange policies all live in `lib/store-config.ts`.
3. **Reseed & Re-index:**
   Run the database seed and search sync scripts so SQLite and Meilisearch reflect your real inventory:

   ```bash
   npm run db:seed
   npm run search:sync
   ```

---

## Quality Checks

```bash
npm run lint
npm run build
```
