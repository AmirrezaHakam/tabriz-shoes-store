# کفش تبریز — Tabriz Shoes Storefront

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

An omnichannel Persian (RTL) footwear storefront and physical showroom companion for **کفش تبریز** (Isfahan, Iran), built with Next.js App Router, Prisma + dual-mode SQLite/Turso, Persian synonym search, Leaflet store maps, and an HMAC-authenticated operations dashboard.

---

## Key Features

- **Omnichannel Experience:** Online ordering with nationwide shipping (`ارسال پستی`) alongside free 24-hour in-store try-on holds (`رزرو برای پرو حضوری`) at the Isfahan showroom.
- **Editorial RTL Craft:** `dir="rtl"`, `lang="fa"`, `Vazirmatn` typography, CSS logical properties (`ps-*`/`pe-*`/`ms-*`/`me-*`), Persian digit and Toman currency formatting (`tabular-nums`), and tactile SVG paper grain (`feTurbulence`) over flat Sage tonal bands (`#FAFBF8` / `#E9F5DB` / `#5E6E46`).
- **Offline-Resilient Seeded Catalog:** Ships with 24 seeded products, 57 colorways, 410 size/colorway variants, and deterministic inline SVG studio illustrations (`StudioShoe`) that automatically switch to `next/image` once real product photography is supplied.
- **Atomic Inventory Locking:** Transactional stock validation and decrement for both online orders and in-store reservations.
- **Persian Synonym Search:** Meilisearch-first search with automatic Prisma SQLite/Turso fallback and bidirectional Persian/Arabic normalization.
- **Operations Dashboard:** Cookie-authenticated `/admin` panel for reservations, orders, and inline warehouse/store variant stock editing.

---

## Tech Stack & Architecture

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
- `/stores` — Isfahan showroom details, live `Asia/Tehran` open/closed status, weekly hours, and Leaflet map
- `/admin` — Password-protected operations dashboard (reservations, orders, inline warehouse & in-store variant stock editor)
- `/styleguide` — Isolated Phase 1 design-token and component verification workbench

---

## Prerequisites

- **Node.js 20+** and **npm**
- *(Optional)* **Docker** if running Meilisearch locally
- *(Optional)* **Turso CLI** for remote libSQL production deployment

---

## Installation & Quick Start

1. **Clone & install dependencies** (also runs `prisma generate` via `postinstall`):

   ```bash
   git clone https://github.com/AmirrezaHakam/tabriz-shoes-store.git
   cd tabriz-shoes-store
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and adjust values if needed:

   ```bash
   cp .env.example .env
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

   Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the admin dashboard (default local password in `.env.example`: `tabriz-admin-dev`).

---

## Configuration & Environment Variables

| Variable | Required | Description | Default / Example |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Local | SQLite connection URL for local development | `file:./dev.db` |
| `TURSO_DATABASE_URL` | Prod | Turso libSQL database URL (leave empty for local SQLite) | `libsql://...` |
| `TURSO_AUTH_TOKEN` | Prod | Turso authentication token | — |
| `MEILISEARCH_HOST` | Optional | Meilisearch endpoint (falls back to Prisma if unset) | `http://127.0.0.1:7700` |
| `MEILISEARCH_API_KEY` | Optional | Meilisearch API key | — |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical site origin for metadata and sitemap | `http://localhost:3000` |
| `ADMIN_PASSWORD` | Yes | Admin panel login password | `tabriz-admin-dev` |
| `ADMIN_SESSION_SECRET` | Yes | Secret used to sign HMAC admin session cookies | Change in production |

See [.env.example](.env.example) for the full template.

---

## Deployment (Vercel + Turso)

The same Prisma schema runs in two modes:

- **Local / offline:** leave `TURSO_DATABASE_URL` empty. Prisma uses `DATABASE_URL="file:./dev.db"`.
- **Production:** set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. `lib/prisma.ts` switches to `@prisma/adapter-libsql` automatically.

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

4. **Configure Vercel environment variables** (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, and optional `MEILISEARCH_*`) and deploy (`npm run build` runs `prisma generate && next build`).

> In production, if `MEILISEARCH_HOST` is unset, Meilisearch calls are skipped entirely and search falls back to Prisma with Persian synonym expansion. Admin authentication refuses to create or verify sessions when `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET` are missing.

---

## Swapping Placeholder Data for Real Inventory

1. **Replace Catalog & Product Photography:**
   Drop real `.webp` or `.jpg` product photos into `public/images/products/` (e.g. `tb-101-black-side.webp`, `tb-101-black-top.webp`), then update `data/catalog.json` with your real SKUs, Toman prices (`priceIrt`), sizes, and image URLs (`/images/products/...` instead of `placeholder://<shape>/<side|top>`). `ProductImage` automatically renders `next/image` for non-placeholder paths.
2. **Update Storefront & Map Metadata:**
   Edit `lib/store-config.ts` to replace the placeholder Isfahan street address, phone number, email, `coordinates` (`lat`, `lng`), and `workingHours`.
3. **Reseed & Re-index:**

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

---

## Project Structure

```text
.
├── app/                # Next.js App Router pages, layouts & API routes
├── components/         # UI components, modals, cart drawer & Leaflet map
├── data/               # Seed catalog dataset
├── docs/               # Design rules and documentation
├── lib/                # Prisma client, search, Zustand cart store & admin auth
├── prisma/             # Prisma schema, migrations & seed script
├── scripts/            # Turso migration push & Meilisearch sync scripts
├── .env.example        # Environment variable template
├── next.config.ts      # Next.js configuration
└── package.json        # Dependencies and npm scripts
```

---

## Contributing & Security

- Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- To report a security vulnerability, see [SECURITY.md](SECURITY.md).
- Notable changes are tracked in [CHANGELOG.md](CHANGELOG.md).

## License

No license file is currently present in this repository. All rights reserved by the repository owner unless otherwise specified.
