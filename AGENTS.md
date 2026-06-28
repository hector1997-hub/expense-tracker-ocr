# AGENTS.md

## Commands

```bash
pnpm install        # install deps
pnpm dev            # start dev server (localhost:3000)
pnpm build          # production build
pnpm start          # start production server
pnpm lint           # eslint (flat config)
npx prisma db push  # sync schema to DB
npx prisma db seed  # seed 8 default categories (Spanish)
```

## Prerequisites

- PostgreSQL running locally
- `.env` required (no `.env.example` committed). Must include:
  - `DATABASE_URL` (postgresql://...)
  - `OPENAI_API_KEY`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `JWT_SECRET` (optional; falls back to demo key — **never commit a real key as fallback**)
  - `OCR_API_URL` (for the generic OCR provider)

## Architecture

- **Next.js 16** app router, single package (pnpm workspace only configures `onlyBuiltDependencies`)
- **Route groups**: `(auth)` for login/register, `(dashboard)` for all protected pages
- **Auth**: JWT stored in HTTP cookie (`token`), verified server-side via `src/lib/auth.ts`. Dashboard layout redirects to `/login` if unauthenticated.
- **DB**: PostgreSQL + Prisma. Singleton client in `src/lib/prisma.ts`. Models: `User`, `Category`, `Expense`, `Budget`.
- **Provider pattern**: LLM (`src/lib/llmProvider.ts`) and OCR (`src/lib/ocrProvider.ts`) use env-driven factory functions (`LLM_PROVIDER`, `OCR_PROVIDER`). Only `openai` and `generic` implemented.
- **Image upload**: Cloudinary via `src/lib/cloudinary.ts`
- **Path alias**: `@/*` → `./src/*`
- **Tailwind CSS v4** with PostCSS plugin

## Key Directories

```
src/app/(auth)/          → /login, /register (public)
src/app/(dashboard)/     → /dashboard/* (protected via layout)
src/app/api/             → /auth, /expenses, /categories, /budgets, /ocr, /categorize, /archive
src/lib/                 → prisma, auth, cloudinary, llm/ocr providers, theme, archiveExtractor
prisma/                  → schema.prisma, seed.ts (8 Spanish categories)
```

## Testing

- No test framework configured. If adding tests, pick one and configure it in `package.json`.

## Notes

- README and UI labels are in Spanish; keep new user-facing text in Spanish for consistency
- `pnpm-workspace.yaml` only exists for `onlyBuiltDependencies` — this is not a monorepo
- Strict TypeScript (`strict: true`), no typecheck script in package.json — run `tsc --noEmit` manually
