# Little Acres Farm Management System (LAFMS)

## Project Overview
A mobile-first web application for managing mixed livestock farm operations in Kuje, Abuja, Nigeria. Replaces paper/Excel workflows with a real-time farm management system.

**Current Phase:** Phase 1 - Poultry Operations MVP
**Target:** Replace paper poultry logbook entirely

## Current Implementation (read first)

The app currently runs **frontend-only**: the Prisma/Auth.js stack below is the target, not what exists yet.

- **Data:** `lib/store.ts` is a typed client database (`FarmDB`, `lib/data/types.ts`) persisted to
  localStorage and shared by every page (`useCollection("sales")`, `useDB(db => …)`, `updateDB(…)`).
  Seed data (`lib/data/seed.ts`) is date-shifted so "today" always has data; bump `DB_VERSION` when
  the shape changes. This module is the seam for a real API later.
- **Auth:** demo session (`signIn`/`signOut` in `lib/data/actions.ts`), role-based nav and route
  guard in `components/layout/AppShell.tsx` + `lib/nav.ts` (`canAccess`).
- **Poultry logbook:** the Daily Log is the source of truth for mortality, feed and eggs;
  `saveDay()` updates bird counts and feed stock by deltas.
- **Accounting (IFRS):** `lib/accounting/` — double-entry ledger in kobo integers, immutable
  journals (corrections by reversal), period locks, automatic posting from operations (`sync.ts`,
  run in the background by `LedgerAutoSync`), IAS 41 biological assets, IAS 16 depreciation,
  IAS 2 inventory true-up, IFRS 15 contract liabilities, IFRS 9 ECL, IAS 7 direct cash flows.
  Statements in `reports.ts`. Tests: `npm test` (Vitest) — keep them green.
- **UI kit:** `components/shared/Page.tsx` (Page, PageHeader, KpiCard, EmptyState, Field),
  `useConfirm()` for destructive actions, `toast` from sonner; semantic colour tokens in
  `app/globals.css` (no raw palette classes).

## Tech Stack

### Core Framework
- **Next.js 15+** (App Router, Server Components)
- **TypeScript** (strict mode, no plain JS)
- **React 19**

### Styling & UI
- **Tailwind CSS v4**
- **shadcn/ui** component library
- **Lucide React** icons
- **Primary color:** `#1F7A3A` (agriculture green)
- **Font:** Geist Sans (Vercel default)

### Database & ORM
- **PostgreSQL** (local: Prisma Postgres, production: Supabase/Neon)
- **Prisma ORM** (schema-first, type-safe)
- Generated client location: `app/generated/prisma`

### Authentication
- **Auth.js v5 (NextAuth)** with Credentials provider
- **bcryptjs** for password hashing
- HTTP-only cookies, role-based access control

### Forms & Validation
- **React Hook Form** + **Zod** schemas (shared client/server)
- **@hookform/resolvers** for Zod integration

### Data Fetching
- **TanStack Query (React Query)** for client-side data
- Optimistic updates for offline-first UX

### Charts & Visualization
- **Recharts** for dashboard analytics

### Utilities
- **date-fns** for date handling (Nigeria timezone: Africa/Lagos)
- **clsx** / **tailwind-merge** via shadcn utils

### Future (Phase 1.5+)
- **next-pwa** or **@serwist/next** for PWA/offline support
- **Dexie.js** for IndexedDB sync queue

## Project Structure

```
/app
  /(auth)                 # Public auth routes
    /login
    /register
  /(dashboard)            # Protected app routes
    /dashboard            # Home/overview
    /poultry
      /batches
      /batches/[id]
      /log/new
    /settings
      /users
  /api
    /auth/[...nextauth]
    /poultry/...
  generated/
    prisma/               # Prisma client

/components
  /ui                     # shadcn components
  /forms                  # Reusable form components
  /charts                 # Chart components
  /shared                 # Shared utilities

/lib
  /db.ts                  # Prisma client singleton
  /auth.ts                # Auth.js config
  /utils.ts               # General utilities
  /validators             # Zod schemas
  /metrics                # FCR, HDP% calculation helpers

/prisma
  schema.prisma           # Database schema
  /migrations             # Migration history
```

## Coding Conventions

### TypeScript
- **Strict mode enabled** — no `any` types without explicit justification
- Use `interface` for object shapes, `type` for unions/intersections
- Explicit return types for public functions
- Use Prisma-generated types wherever possible

### React
- **Server Components by default** — use `"use client"` only when needed (forms, interactivity, hooks)
- Co-locate client components near their usage
- Prefer composition over prop drilling
- Use React 19 features (actions, useFormState, etc.)

### File Naming
- Components: `PascalCase.tsx` (e.g., `BatchList.tsx`)
- Utilities: `camelCase.ts` (e.g., `calculateFCR.ts`)
- API routes: `route.ts` in Next.js App Router convention
- Page routes: `page.tsx`

### API Design
- **Server Actions** for form mutations (create/update/delete)
- **API routes** (`/api/*`) for data needed by external clients or mobile sync
- All inputs validated with Zod on both client and server
- Response format: `{ data, error, meta }` for consistency
- Pagination: `?page=1&pageSize=20`
- Filters via query params (e.g., `?status=ACTIVE&type=LAYER`)

### Database
- Use Prisma transactions for multi-step operations
- Always include `createdAt`, `updatedAt` timestamps
- Track `createdBy` / `recordedBy` for audit trail
- Soft deletes where appropriate (set `isActive: false` instead of deleting)

### Mobile-First Design
- Design for **360px viewport first**, desktop is enhancement
- Min tap target: **44×44px**
- Min spacing between interactive elements: **12px**
- Touch-friendly: no hover-dependent UI
- Avoid fixed positioning that blocks keyboards
- Test on real Android device before considering feature complete

### Localization (Nigeria)
- **Currency:** Nigerian Naira (₦), format: `₦12,500.00`
- **Units:** Metric (kg, liters, hectares)
- **Date format:** `DD-MMM-YYYY` (e.g., `09-May-2026`)
- **Timezone:** Africa/Lagos (WAT, UTC+1) — store UTC, render local
- **Phone validation:** Nigerian format (+234 or 0XXX)
- **First day of week:** Monday

### Security
- Never commit `.env` — use `.env.example`
- Validate all inputs (client + server)
- Check permissions on every protected route/action
- Hash passwords with bcrypt (cost factor 12+)
- Use HTTP-only, Secure, SameSite=Lax cookies
- Rate-limit login attempts

### Performance
- Use Server Components for read paths (automatic caching)
- Implement optimistic updates for writes
- Lazy-load heavy components
- Compress images before upload (max 5MB)
- Use `loading.tsx` for route-level loading states

## Common Commands

```bash
# Development
npm run dev              # Start dev server (localhost:3000)
npm run build            # Production build
npm run start            # Start production server

# Database
npx prisma dev           # Start local Prisma Postgres (dev only)
npx prisma migrate dev   # Create and apply migration
npx prisma generate      # Regenerate Prisma client
npx prisma studio        # Open database GUI
npx prisma db push       # Push schema without migration (dev only)
npx prisma db seed       # Run seed script

# Code Quality
npm run lint             # ESLint
npm run type-check       # TypeScript check (add this script)

# Testing (Phase 1+)
npm run test             # Run unit tests (Vitest)
npm run test:e2e         # Run e2e tests (Playwright)
```

## Domain Concepts

### Poultry
- **Batch:** A flock of birds that arrived together (e.g., 1,865 layer chicks on 2026-01-08)
- **Batch Code:** Unique ID like `L-2026-001` (L=Layer, B=Broiler, year, sequence)
- **FCR:** Feed Conversion Ratio (kg feed per kg weight gain or egg mass) — lower is better
- **HDP%:** Hen-Day Production (eggs ÷ hens present) × 100
- **POL:** Point of Lay, age when layers start producing eggs (~18 weeks)
- **Mortality:** Death count, tracked daily with cumulative %

### Key Metrics (computed)
- **Opening Stock:** Initial count − cumulative prior mortality
- **Closing Stock:** Opening − today's mortality
- **Age:** Days/weeks from arrival or hatch date
- **Feed per bird:** (bags × kgPerBag × 1000) ÷ closing stock (grams)
- **Feed per egg:** feed_kg ÷ eggs (layers only, when laying)
- **Cumulative Mortality %:** (total deaths ÷ initial count) × 100

### Roles & Permissions
- **OWNER:** Full access, user management, financials
- **MANAGER:** All operations, reports; no user management or profit margins
- **FIELD_WORKER:** Log entries for assigned batches only
- **VET:** Health records only
- **ACCOUNTANT:** Financial data only (Phase 2+)

## Phase 1 Scope (Current)

**Goal:** Replace paper poultry logbook

**Includes:**
- ✅ Auth & user management
- ✅ Poultry batch CRUD
- ✅ Daily log entry (mortality, feed, eggs, observations)
- ✅ Stock reconciliation
- ✅ Vaccination schedule & tracking
- ✅ Dashboard (active batches, KPIs, alerts)
- ✅ Settings (kgPerBag, currency, etc.)
- ✅ Mobile-first responsive UI
- ✅ PWA installable

**Excludes (Phase 1):**
- ❌ Offline sync (Phase 1.5)
- ❌ Cattle, dairy, milk collection (Phase 2)
- ❌ Inventory management (Phase 2)
- ❌ Customers & sales (Phase 2)
- ❌ Finance/P&L (Phase 3)

## Important Reminders

1. **Mobile-first is non-negotiable** — field staff use Android phones, often offline
2. **Data accuracy is critical** — a 17-bird stock shortage cost the farm real money
3. **No paper backup** — this system must be reliable enough to replace notebooks entirely
4. **Offline matters** — Kuje has intermittent connectivity (handle in Phase 1.5)
5. **Nigerian context** — Naira currency, metric units, Africa/Lagos timezone
6. **Role-based access** — field workers should never see financials or other batches

## References

- **PRD:** See root `README.md` (Product Requirements Document)
- **Prisma Schema:** `prisma/schema.prisma` (Phase 1 complete)
- **Design System:** shadcn/ui docs (https://ui.shadcn.com)
- **Next.js:** App Router docs (https://nextjs.org/docs)
- **Auth.js:** v5 docs (https://authjs.dev)

## For Future Claude Code Sessions

When working on this project:
1. Always read this file first for context
2. Check the current phase scope before adding features
3. Follow mobile-first design (test on 360px viewport)
4. Validate all inputs with Zod (client + server)
5. Use Server Components by default, client components only when needed
6. Check permissions on every protected route
7. Test computed metrics (FCR, HDP%) against PRD examples
8. Consider offline scenarios (even if not implementing yet)

**Current blockers/open questions:** See PRD §15 "Open Questions"
