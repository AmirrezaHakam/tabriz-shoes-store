# کیف و کفش تبریز — Editorial Design & Interaction Rules

This document governs every UI component and page in the storefront. Follow these rules strictly to avoid generic AI/SaaS dashboard aesthetics.

## 1. Visual Identity & Color Discipline
- **Canvas:** `#FAFBF8` (primary page background — warm off-white, never harsh `#FFFFFF` everywhere).
- **Tonal Bands:** `#E9F5DB` (alternating editorial sections, subtle image frames, soft hover tints).
- **Hairlines & Dividers:** `#CFE1B9` (1px borders, table/spec separators, inactive size tiles).
- **Muted Accents:** `#B5C99A`, `#97A97C`, `#87986A` (secondary icons, hover borders, subtle indicators).
- **Primary CTA & Active States:** `#718355` with `#FAFBF8` text (`font-semibold`, minimum `15px` for crisp WCAG legibility; darken to `#5E6E46` on hover).
- **Typography Ink:** `#1F2617` for headings/body, `#525C46` for secondary labels.
- **Hard Bans:**
  - NO CSS gradients on buttons, cards, or hero backgrounds.
  - NO heavy drop shadows (`shadow-lg` / `shadow-xl`) on cards. Elevation comes from tonal contrast (`#FAFBF8` vs `#E9F5DB`) and `1px` hairlines.
  - NO raw `#000000` text or neon accent colors.

## 2. Anti-Template Layout Rules
- **Kill Pill Spam:** Maximum **1–2 rounded pills per viewport**, reserved strictly for primary CTAs and active removable filter chips. Never wrap product counts, store status, city names, specs, or categories in pill badges—render metadata as clean editorial typography separated by `1px` hairlines (`border-sage-100`).
- **No Box-in-Box SaaS Cards:** Do not stack bordered white cards inside gray containers. Product cards use borderless studio frames (`rounded-[10px]`, `bg-sage-50/40`) with open whitespace underneath.
- **Asymmetric Section Rhythm:** Never repeat the same grid layout in consecutive sections.
  - Hero: Asymmetric 60/40 RTL split (display typography + CTA on the right; large studio shoe visual on the left).
  - Categories: Unequal editorial bento grid (e.g., tall leather feature tile + stacked audience tiles + wide strip), never 4 identical square boxes.
- **Tactile Paper/Leather Grain:** Apply a subtle inline SVG `feTurbulence` noise overlay (`opacity: 0.035`, `pointer-events-none`) to `#E9F5DB` editorial panels so flat sage surfaces feel physical.

## 3. Persian RTL Typography & Numbers
- Font: `Vazirmatn` (`dir="rtl"`, `lang="fa"`).
- Use strong scale contrast: editorial display headings (`text-4xl lg:text-6xl font-extrabold leading-[1.15] tracking-tight`) paired with calm `14px–15px` body copy.
- Always format prices with `lib/format.ts` (`تومان`) and apply `tabular-nums` so numbers align cleanly in grids and drawers.
- Use CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) exclusively—never hardcoded `ml-`/`mr-`/`left-`/`right-` for directional spacing.
- Directional icons (arrows/chevrons for "next" or "view all") must point **left** in RTL.

## 4. Purposeful Motion (`motion/react`)
- Use crisp, damped springs (`type: "spring", stiffness: 380, damping: 32`)—no bouncy overshoot, no scroll-jacking, no animating every paragraph on page load.
- Required micro-interactions:
  1. `layoutId` sliding indicator on audience tabs (`مردانه` / `زنانه` / `بچگانه`) and active filter/nav states.
  2. Smooth crossfade + subtle `scale(1.03)` on `ProductCard` hover angle swap (`side` → `top`).
  3. Spring slide-over drawers (mobile menu, filter drawer, `Ctrl+K` search modal) with light backdrop blur.
- Respect `prefers-reduced-motion`.

## 5. Mandatory Visual Critique (via `chrome-devtools-mcp`)
Before marking any UI phase complete, inspect the live app at **`1440x900` (desktop)** and **`390x844` (mobile)**:
- Count pill badges per viewport (if > 2 outside active filters, refactor to plain hairline typography).
- Verify zero horizontal overflow in RTL on `390px` mobile.
- Verify no console errors, no React hydration warnings, and readable contrast on all `#718355` interactive elements.