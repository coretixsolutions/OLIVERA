# project_state.md — OLIVÉRA

## Project Identity

- **Name:** OLIVÉRA
- **Type:** Full-stack restaurant management and digital ordering platform
- **Nature:** Portfolio demonstration application (not a real restaurant, no real payments)
- **Root:** `D:\Coretix Projects\OLIVÉRA`
- **Brand direction:** Modern & Minimal
- **Tagline:** "A Taste of Something Beautiful."
- **Current phase:** Phase 08 — Final Integration, Security, End-to-End Testing & Portfolio Readiness (COMPLETE — Execution 10)

## Brand Identity (Durable)

Official palette (exact):

- Primary: `#18181B` — primary text, typography, buttons, dark surfaces
- Secondary: `#52525B` — secondary text and supporting interface elements
- Neutral: `#D4D4D8` — borders, dividers, subtle UI backgrounds
- Background: `#FAFAFA` — primary page backgrounds and light surfaces

No olive green, terracotta, or unrelated accent colours in core identity. Food photography may retain natural food colours; interface follows monochromatic palette.

Visual principles: strong typography, deliberate whitespace, clean editorial layouts, contemporary sans-serif with optional restrained serif for editorial moments, simple line icons, minimal borders, subtle shadows, consistent spacing/alignment, carefully controlled motion, premium food photography with natural colour, no excessive gradients/decorations/animations.

## Product Scope (Durable)

Modules:

- A. Public Restaurant Website
- B. Customer Ordering
- C. Kitchen Display System (KDS)
- D. Point of Sale (POS)
- E. Restaurant Administration
- F. Operational Integration (shared order model + lifecycle)

## Shared Order Lifecycle (Durable)

States: Pending, Confirmed, Accepted, Preparing, Ready, Completed, Cancelled.

Single shared order model across customer, POS, and KDS. Order source, payment status, preparation status, and fulfillment method must remain consistent. Validated transitions defined in `docs/ORDER_LIFECYCLE.md`.

## Technical Architecture (Durable Decisions)

- Framework: Next.js 16.5.0 (App Router) with React 19.3.1
- Language: Strict TypeScript 5.9.3
- Styling: Tailwind CSS 4.3.3 (CSS-variable tokens)
- Structure: Domain-oriented modular monolith (no microservices for portfolio scope)
- Database: Prisma 6.19.3 with SQLite for local demo (Postgres-ready schema)
- Auth: Not yet implemented (Phase 02+)
- Payments: Simulated only
- Testing: Vitest 5.1.2 + React Testing Library 16.3.3 + Playwright
- Deployment: Local dev only; no production deployment in portfolio scope

## Data Strategy (Durable)

- All data fictional demonstration data.
- Seeded demo dataset covering menu, modifiers, customers, staff, tables, orders, inventory, reservations, promotions.
- No real customer information.

## Roles (Durable)

- Guest (public visitor)
- Customer
- Cashier / POS Operator
- Kitchen Staff
- Manager
- Administrator
- (Optional) Super Admin for multi-location demo

## Documentation Index

All project documentation lives in `docs/`. See `docs/PROJECT_BRIEF.md` and `docs/DEVELOPMENT_ROADMAP.md`.

## Installed Skills

67 skill directories installed into `.agents/skills/` from shared source `D:\Coretix Projects\SELVANI\.agents\skills` (read-only). Integrity verified by file count and MD5 checksums. See `docs/SKILL_INSTALLATION_REPORT.md` and `docs/COMPLETE_SKILLS_AUDIT.md`.

## Key Decisions Log (Durable)

- Phase 00 is documentation-only; no application code scaffolded.
- Monochromatic brand palette enforced; no accent colours in core UI.
- Shared order model across all order sources.
- Simulated payments only.
- Local/demo persistence preferred.
- No Git operations performed.
- Phase 03 added cart persistence via localStorage, server-side order calculation, idempotency keys, order access tokens, simulated payments, and order status history.

## Phase Status

- Phase 00: Complete (documentation foundation).
- Phase 01: Complete (skills audit, app foundation, design system, shells, DB foundation, testing foundation).
- Phase 02: Complete (public website, digital menu, item details, about/contact/reservations demo forms, SEO, seeded fictional data).
- Phase 03: Complete (customer cart, checkout, simulated payment, order confirmation/tracking/history, order domain services, idempotency, snapshots).
- Phase 04: Complete (POS workspace, KDS board, tables, role-based demo access, shared status transitions, polling).
- Phase 05: Complete (admin dashboard, order management, menu/category CRUD, reservations, tables, staff/roles, promotions, settings, audit logs, demo data).
- Phase 06: Complete (inventory, ingredients, recipes, stock movements, suppliers, purchase orders, alerts, reports, order consumption/restoration, menu availability integration).
- Phase 07: Complete (analytics dashboard, 15 reports, CSV export, date ranges, KPIs, trends, breakdowns, inventory/purchase/customer summaries, tests).
- Phase 08: Complete (integration/security/E2E/portfolio readiness; Playwright config + smoke E2E; authorization tests; timezone-configurable analytics; CSV formula-injection protection; docs suite).
- Execution 10: Complete (transaction integrity, PO/transfer history, concurrency tests, release gate PASS).
- Ruthless QA Audit & Repair (2026-12-04): Fixed runtime DB-path resolution (src/lib/prisma.ts), checkout label a11y (htmlFor/id), Playwright env override, E2E selector/flow fixes. All checks pass; Playwright 7/7.
- Interrupted Execution Recovery & Completion (2026-12-04): Recovered interrupted closeout, repaired state/doc contamination (ESTORA content in current_state.md; stale QA/E2E docs; AGENTS skill count), re-verified full suite. Final: typecheck/lint/format/test/build/e2e/DB integrity all PASS. Status: PASS WITH LIMITATIONS.
- Execution 5 Recovery & Continuation (2026-12-04, IN PROGRESS — NOT COMPLETE): Recovered interrupted Execution 5. Baseline verified: 13 files/81 tests PASS, typecheck/lint/format/build PASS, e2e 37/37 PASS, axe 10/10 PASS. Fixed login rate-limit env-awareness (10 prod/100 non-prod) and 429 retry in e2e helper. Fixed POS/KDS document-title axe violations. CSRF audit: 32/35 mutating routes have requireCsrf; 3 justified exceptions. DB integrity ok, FK clean, counts preserved (orders 15, sessions 117).
- Execution 5 Continuation (2026-12-04): Ran real Lighthouse on 7 routes (perf 75-100, a11y 98-100, BP 100, SEO 100); recorded in docs/PERFORMANCE_REPORT.md. Responsive QA at 360/390/768/1024/1440 with 35 screenshots; fixed admin horizontal overflow. Full release gate PASS (typecheck, lint, format, tests 81, build, e2e 37, axe 10). Remaining: E2E meaningful-journey depth (>=24), deeper IDOR/authz/concurrency evidence, PO/transfer UI completion, kitchen CLS, reduced-motion, docs sign-off.
- Execution 6 (2026-12-04, IN PROGRESS): Implemented reduced-motion support (globals.css + layout.tsx). Fixed Kitchen CLS 0.526 -> 0 via server-side initial queue fetch in src/app/kitchen/page.tsx + KdsBoard initialOrders prop; resolved hydration console error. Remeasured: kitchen perf 100, a11y 100, BP 100, SEO 100, CLS 0, LCP/FCP 769ms. Full release gate PASS. Remaining: E2E meaningful journeys >=24, deeper security/concurrency tests, PO/transfer UI completion, remaining docs sign-off.
- Execution 7 (2026-12-04, IN PROGRESS): Upgraded e2e/journeys.spec.ts to meaningful browser workflows; 46 E2E tests pass. Full release gate PASS (typecheck, lint, format, 81 unit tests, build, 46 e2e, 10 axe). DB intact. Remaining: deeper IDOR/authz/concurrency tests, promotion/PO/transfer boundary+concurrency tests, PO/transfer history detail UI, final docs sign-off.
- Execution 8 (2026-12-04, IN PROGRESS): Added 15 security/IDOR tests (96 unit total); enhanced PO receipt-history UI. Full release gate PASS (typecheck, lint, format, 96 unit tests, build, 46 e2e, 10 axe). DB intact. Remaining: promotion boundary/concurrency matrix, transfer history detail UI, concurrency transaction tests, final docs sign-off.
- Execution 9 (2026-12-04, IN PROGRESS): Added 21 promotion boundary tests (117 unit total); enhanced transfer history UI (search/filter/detail/timeline); hardened order idempotency race (P2002). Full release gate PASS (typecheck, lint, format, 117 unit tests, build, 46 e2e, 10 axe). DB intact. Remaining: deeper concurrency transaction tests, final docs sign-off.
- Execution 13B (2026-12-04, COMPLETE demo scope): Portion lifecycle verified and regression-tested (`src/test/execution13b-portions.test.ts`, 9 tests). Admin order detail and POS cart now display portion selections; POS validates required portions. Content-quality test extended to seed + placeholder/terminology patterns. Reduced-motion browser verification added. Full gate PASS: typecheck, lint, format, 134 unit tests (18 files), build, 49 e2e, 10 axe, DB integrity ok/FK clean.
- Execution 13C (2026-12-04, COMPLETE demo scope): Closed verification gaps. Installed/verified skills (motion-foundations/patterns/advanced, code-reviewer, content-humanizer). Added cart portion-preservation tests (3). Fixed POS role guard (CASHIER), POS submit payload, POS a11y labels, E2E waitForURL false positive. Captured POS→KDS→admin screenshots. Full gate PASS: typecheck, lint, format, 137 unit tests (19 files), build, 48 e2e, 10 a11y, reduced-motion, DB integrity ok/FK clean.
- Final Portfolio Excellence (2026-12-04, COMPLETE demo scope): Comprehensive audit/verification completed. Lighthouse representative routes measured (home perf 83/a11y 100/BP 96/SEO 92; menu perf 69/a11y 98/BP 96/SEO 92). Final gate: typecheck/lint/format/unit (137)/E2E (48)/a11y (10)/reduced-motion (1)/build/Prisma/DB integrity all PASS. Ledger: docs/FINAL_PORTFOLIO_EXCELLENCE_LEDGER.md.
- Portfolio Demo Access (2026-12-04, COMPLETE demo scope): Added discreet Demo Access control to public header (desktop dropdown + mobile menu) with Admin/Kitchen shortcuts through existing `/login?next=...` flow. Caution text included. Configurable via `NEXT_PUBLIC_DEMO_ACCESS_ENABLED` (default true). No auth bypass; server-side role protection preserved. Unit tests 137 PASS; build PASS.
- KDS Interaction & Day/Night Theme Upgrade (2026-12-04, COMPLETE demo scope): Rebuilt `src/components/kitchen/kds-board.tsx` with working Day/Night theme toggle (localStorage + system preference, no-flash inline script), operational header, summary cards, search/filter, elapsed timers, overdue highlighting, expandable order details, loading/error/empty states, sound toggle, new-order notice, recent completions, responsive layout. Preserved polling and order transitions. Full gate PASS: typecheck, lint, format, 137 tests, E2E 48, build.

- Operational interfaces (KDS, POS, admin/staff) share a reusable Day/Night theme system (`OpsThemeRoot`) persisted via the `olivera-ops-theme` cookie; public website styling is unaffected. Hydration-safe server/client agreement; system-preference fallback persists after first visit. Kitchen and POS uncached data reads are wrapped in Suspense with meaningful fallbacks.
