<div align="center">

<img src="docs/media/logo.png" alt="Tabriz Shoes Store logo" width="100" />

# Tabriz Shoes Store

An omnichannel Persian (RTL) footwear and leather-goods storefront and showroom companion for کیف و کفش تبریز in Isfahan.

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-5E6E46)](LICENSE)

[Overview](#overview) · [Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Setup](#setup) · [Roadmap](#roadmap)

</div>

---

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/media/screen-desktop.png" alt="Tabriz Shoes Store homepage on desktop with Persian RTL hero, product card, and category navigation" width="100%" />
      <br />
      <sub><b>Homepage — Desktop</b> · 1440×900</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/media/screen-product.png" alt="Product detail page for TB-101 with colorway swatches, EU size grid, and studio illustration" width="100%" />
      <br />
      <sub><b>Product Detail View</b> · 1440×900</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/media/screen-mobile.png" alt="Tabriz Shoes Store homepage on a 390 pixel mobile viewport with RTL layout and hero call to action" width="280" />
      <br />
      <sub><b>Homepage — Mobile</b> · 390×844</sub>
    </td>
  </tr>
</table>

## Overview

Tabriz Shoes Store is a Next.js App Router application built for a Persian-speaking audience (`dir="rtl"`, `lang="fa"`, Vazirmatn typography). It pairs an editorial storefront with in-store try-on reservations and an operations dashboard for a physical showroom in Isfahan.

## Features

- **Persian RTL storefront** — right-to-left layouts, Vazirmatn typography, Persian digits, and Toman currency formatting.
- **Product catalog** — homepage, faceted `/shop` catalog, and `/product/[slug]` detail pages with colorways, EU size grids, and deterministic inline studio illustrations.
- **Cart and checkout** — persisted cart with a drawer, plus a two-column checkout supporting postal shipping, Isfahan courier, or in-store pickup.
- **In-store try-on reservations** — 24-hour hold requests with selectable visit days, backed by atomic stock validation in the database.
- **Showroom discovery** — `/stores` page with showroom details, Asia/Tehran split-shift opening status, policies, and an interactive Leaflet map with map-provider deep links.
- **Search with Persian synonyms** — Meilisearch-first product search with a Prisma/SQLite fallback and bidirectional Persian synonym expansion.
- **Operations dashboard** — password-protected `/admin` panel for reservations, orders, and inline variant stock editing.
- **SEO and design foundations** — Schema.org JSON-LD, `sitemap.ts`, `robots.ts`, and an isolated `/styleguide` token workbench.

## Architecture

```mermaid
flowchart LR
  Client["Browser (fa-IR, RTL)"] --> App["Next.js App Router"]
  App --> UI["Pages, Components & Zustand Cart"]
  App --> API["Route Handlers (/api/*)"]
  API --> Search["Meilisearch (optional)"]
  API -. fallback .-> Prisma["Prisma Client"]
  Search -. fallback .-> Prisma
  Prisma --> Local["SQLite (local dev)"]
  Prisma --> Turso["Turso / libSQL (production)"]
```

| Area | Implementation |
| --- | --- |
| Framework | Next.js `16.4.6` App Router (Turbopack), React `19.3`, strict TypeScript |
| Styling | Tailwind CSS `4.3` with `@theme` tokens and `motion/react` transitions |
| Data | Prisma `6.19` with SQLite locally and `@prisma/adapter-libsql` for Turso in production |
| Search | Meilisearch client with Prisma fallback and Persian synonym normalization |
| Auth | HMAC cookie-based admin sessions via server-side environment variables |

### Project Structure

```text
.
├── app/                 # App Router pages, layouts, Route Handlers, sitemap/robots
├── components/          # Storefront, cart, map, and admin UI components
├── data/                # Seed catalog (catalog.json)
├── docs/                # Design rules and README media assets
├── lib/                 # Prisma, search, cart store, admin auth, store config
├── prisma/              # Schema, migrations, and seed script
├── scripts/             # Turso push, search sync, and demo recorder helpers
├── .env.example         # Environment variable template
├── next.config.ts       # Next.js configuration
└── package.json         # Scripts and dependencies
```

## Setup

### Prerequisites

- Node.js 20 or newer
- npm (bundled with Node.js)
- Optional: a Meilisearch instance and/or a Turso database for production-like behavior

### Local Setup

1. Install dependencies (runs `prisma generate` via `postinstall`):

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in local placeholder values. Never commit `.env` or `.env.local`.

3. Initialize the SQLite schema and seed the catalog:

   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` for the storefront.

### Environment Variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Local SQLite connection string |
| `NEXT_PUBLIC_SITE_URL` | Public site origin used for metadata and links |
| `ADMIN_PASSWORD` | Admin dashboard login credential |
| `ADMIN_SESSION_SECRET` | Signing secret for admin session cookies |
| `TURSO_DATABASE_URL` | Remote libSQL database URL (production) |
| `TURSO_AUTH_TOKEN` | Remote libSQL auth token (production) |
| `MEILISEARCH_HOST` | Meilisearch base URL (optional) |
| `MEILISEARCH_API_KEY` | Meilisearch access key (optional) |

### Verification

```bash
npm run lint
npm run build
```

Optional production/database helpers from `package.json`:

```bash
npm run db:generate
npm run search:sync
npm run turso:push
npm run start
```

## Roadmap

See [CHANGELOG.md](CHANGELOG.md) for released and upcoming changes.

- [ ] Replace placeholder studio illustrations with real product photography via `data/catalog.json`
- [ ] Populate verified production store metadata and inventory
- [ ] Add automated test coverage and CI checks
- [ ] Document production rollout and rollback checklist

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request.

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Never commit environment files, payment keys, or customer data.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE).

## Author

**Amirreza Hakam** — [@AmirrezaHakam](https://github.com/AmirrezaHakam)
