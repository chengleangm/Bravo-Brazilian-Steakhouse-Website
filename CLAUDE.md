# CLAUDE.md

Read AGENTS.md, docs/MIGRATION_MASTER_PROMPT.md, docs/MIGRATION_STATUS.md and docs/HANDOVER.md before work. Resume the migration checkpoint; current target is App Platform + Spaces, without a paid database. Update handover after significant work.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # ESLint flat configuration
npm run start    # Serve production build
```

Run npm test for focused automated tests; tests/ also contains isolated migration, HTTP and browser checks. See the handover for previous results.

## Architecture

Next.js 16.4.6 App Router site (upgraded from 14 during local migration preparation) (TypeScript). All routes live under `app/`.

**Pages:** `app/page.tsx` (home), `app/menu/`, `app/about/`, `app/events/`, `app/gallery/`, `app/contact/` — each is a standalone page that imports `<Header />` and `<Footer />` directly.

**Home page composition** (`app/page.tsx`): assembles server components in order — `Header → Hero → About → ImageStrip → Dishes → Experience → Testimonials → ReservationCTA → Footer`.

**Shared components** (`app/components/`): `Header.tsx` and `Footer.tsx` are used by every page. All other components in this folder are home-page-only sections.

**Styling approach — two parallel systems exist:**
1. **Tailwind v4** — used heavily in components, especially Hero, Header, Footer. Configured in `tailwind.config.js` with custom color aliases (`orange`, `cream`, `dark`, `brown`, `yellow`, `gold`). Globals imported via `@import "tailwindcss"` in `app/styles/globals.css`.
2. **Legacy CSS classes** — `globals.css` also defines `.container`, `.section`, `.btn`, `.hero`, `.card-grid`, etc. used by secondary pages. Per-page CSS Modules (e.g. `app/contact/page.module.css`) are used alongside Tailwind on inner pages.

**Fonts:** Anton (display/headings, CSS var `--font-display`) and Montserrat (body, `--font-body`) loaded via `next/font/google` in `app/layout.tsx`. Headings use `font-serif` in Tailwind (mapped to Anton).

**Icons:** Font Awesome 6 loaded from jsDelivr CDN in `app/layout.tsx` `<head>`. Use `fa-solid fa-*` / `fa-brands fa-*` class strings.

**Images:** External images only from `images.unsplash.com` (allowed in `next.config.js`). Logo and favicon are local in `public/`.

**Animations:** Framer Motion used in Hero and some home-page components. Components with animations are marked `'use client'`.

**Contact/reservation flow:** Reservation, contact, and catering requests are sent server-side to Telegram through `/api/telegram`. After Telegram accepts a reservation, the customer can continue on WhatsApp (`wa.me/85510231121`) with the reservation details prefilled. Telegram credentials remain server-side.

**Admin settings:** `/admin/settings` manages the existing Footer content through `/api/admin/footer-settings`, stored as `config/footer-settings.json` in R2. The footer loads saved values at runtime; other site sections and reservation destinations are independent.

## Key data to keep in sync

Footer content is managed through Admin Settings → Footer Management. The public Header, Contact page, and Catering page retain their independent phone references.

- **Footer settings:** `app/lib/footerSettings.ts` defines the safe defaults matching the existing footer and validates stored values. The R2 object key is `config/footer-settings.json`; missing content is not written until an administrator saves.
- **Footer phone numbers, address, and footer messaging links:** Admin Settings → Footer Management. The footer WhatsApp destination is separate from the reservation WhatsApp destination.
- **Reservation WhatsApp destination:** `85510231121`, configured in `app/contact/page.tsx` and not controlled by Footer Management.
- **Contact page opening hours:** remain independently defined in `app/contact/page.tsx`.
