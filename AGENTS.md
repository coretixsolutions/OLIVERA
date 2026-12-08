# AGENTS.md — OLIVÉRA

## Project Identity

- **Project:** OLIVÉRA
- **Type:** Full-stack restaurant management and digital ordering platform (portfolio demonstration)
- **Root:** `D:\Coretix Projects\OLIVÉRA`
- **Current phase:** Phase 08 — Final Integration, Security, End-to-End Testing & Portfolio Readiness (in progress).
- **Isolation:** OLIVÉRA is completely isolated. Never modify SÉLVANI, VELMORA, ESTORA, or any shared resource. The shared skills source `D:\Coretix Projects\SELVANI\.agents\skills` is read-only reference only.

## Hard Rules

1. Do not initialize Git, commit, push, or modify Git history.
2. Do not deploy or connect production services.
3. Do not purchase services or create external accounts.
4. Do not use real customer information. All restaurant, staff, customer, menu, and transaction data must be fictional demonstration data.
5. Keep payment processing simulated. No real payment gateways.
6. Prefer local/demo persistence. Do not require production database credentials or production infrastructure.
7. Do not claim a feature or installation is complete without verification.
8. Phase 03 implementation is authorized by the current task.

## State Management

- `project_state.md` holds durable project context and decisions. Never clear or replace it with only the latest report.
- `current_state.md` holds the complete execution report for the most recent execution. Clear and reinitialize at the start of each execution.
- `docs/DEVELOPMENT_LOG.md` is append-only. Append a permanent entry per execution.
- At the end of every execution, reopen and verify `project_state.md`, `current_state.md`, and `docs/DEVELOPMENT_LOG.md`.

## Installed Skills

Skills live under `.agents/skills/`. Each skill is a complete directory containing `SKILL.md` plus supporting resources (scripts, references, assets).

Total installed: **78** (27 from Phase 00 + 40 from Phase 01 + 4 from Phase 03 + 2 from Phase 05 + 5 from Phase 07). See `docs/COMPLETE_SKILLS_AUDIT.md`.

### Discovery Protocol

1. List directories under `.agents/skills/`.
2. Read the `SKILL.md` frontmatter (name, description) and the "When to Use / When to Activate" section before applying a skill.
3. Apply a skill only when its documented trigger conditions match the task.
4. Do not load every skill; select by real applicability.
5. When a skill references supporting files (scripts, references), read them as needed rather than assuming their contents.
6. Record any skill applied in the execution report and development log.

### Skill Catalog (Phase 00 installed set)

Product & requirements: product-manager-toolkit
Architecture: senior-architect, architecture-decision-records
Full-stack: senior-fullstack
Next.js & React: nextjs-turbopack, react-patterns, react-performance, react-testing, frontend-patterns, frontend-ui-engineering
TypeScript: typescript-patterns
Design systems & UI/UX: design-system, ui-design-system, frontend-design-direction, frontend-ui-engineering
Accessibility: accessibility, frontend-a11y, a11y-audit
Database: database-designer, database-schema-designer, database-migrations, postgres-patterns, prisma-patterns
Inventory/operations: inventory-demand-planning
Testing & QA: senior-qa, tdd, e2e-testing, react-testing
SEO & performance: seo, performance-optimization

Note: No dedicated restaurant/POS workflow skill exists in the shared source. Inventory demand planning is the closest operational skill and is adapted for restaurant inventory contexts. General workflow patterns are derived from the installed engineering skills.

## Conventions

- Documentation is Markdown in `docs/`.
- Brand colours are fixed: Primary `#18181B`, Secondary `#52525B`, Neutral `#D4D4D8`, Background `#FAFAFA`. Do not introduce other accent colours into core identity.
- All data is fictional demonstration data.
- Prefer editing existing files over creating new ones.
- Keep changes minimal and scoped to the requested phase.

## Architecture (Phase 01 Actual)

- Framework: Next.js 16.5.0 (App Router, Turbopack)
- React 19.3.1, strict TypeScript 5.9.3
- Tailwind CSS 4.3.3 with CSS-variable design tokens in `src/app/globals.css`
- Prisma 6.19.3 with SQLite (`prisma/schema.prisma`, `prisma/migrations/`)
- Reusable UI in `src/components/ui/`; shells in `src/components/layout/`
- Route groups: `(public)`, `(customer)`, `admin`, `pos`, `kitchen`
- Environment validation in `src/lib/env.ts` (Zod)
- Prisma client singleton in `src/lib/prisma.ts` (generated client at `src/generated/prisma`)

## Commands

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript
- `npm run format` / `npm run format:check` — Prettier
- `npm run test` / `npm run test:run` — Vitest
- `npm run e2e` — Playwright (not yet configured)
- `npx prisma migrate dev` — apply schema changes
- `npx prisma generate` — regenerate client

## Testing Requirements

- Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:run`, and `npm run build` before reporting completion.
- Do not report PASS without actual command output.

## Database Isolation (Permanent Requirement)

- OLIVÉRA uses a project-local SQLite database at `prisma/dev.db` (resolved from `DATABASE_URL=file:./dev.db` relative to `prisma/`).
- Migrations live in `prisma/migrations/`; seed in `prisma/seed.ts`.
- No global database server is required. Do not share DB files or data with other projects (SÉLVANI, VELMORA, ESTORA).
- `.env` is gitignored; never commit secrets or DB files.
- Backup/restore: copy `prisma/dev.db` (and `-wal`/`-shm` if present). Reset only with explicit authorization.

## Future Execution Notes

- Phase 01 scope: skill verification, application scaffold, architecture, design tokens, reusable components, core application shells. Do not implement product features before Phase 01.
- Verify all changes with appropriate checks before reporting completion.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
