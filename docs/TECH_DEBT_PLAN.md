# Technical Debt Analysis & Restructuring Plan

**Date:** 2026-12-13
**Status:** Proposed — not yet executed
**Scope:** Tooling and build pipeline, CSS/design system, project structure, state management, testing and CI

This document records the findings of a technical-debt audit and lays out a phased, prioritized plan to bring the project back in line with SvelteKit 3 / Svelte 5 / Tailwind 4 best practices. Every finding below was verified against the actual repository state, not inferred from file names.

Decisions already taken with the project owner:

- Standardize on **pnpm** (matches the existing lockfile and `.npmrc`).
- Port the custom brand palette to Tailwind 4 `@theme` tokens (do not discard it).
- Keep Playwright and add an e2e smoke suite.
- Plan covers the full roadmap, not just quick wins.

---

## 1. Health snapshot (verified 2026-12-13)

| Gate                 | Command                                   | Status                                             |
| -------------------- | ----------------------------------------- | -------------------------------------------------- |
| Production build     | `vite build` (+ adapter-cloudflare)       | Passing                                            |
| ESLint               | `npx eslint .`                            | Clean                                              |
| Prettier             | `npm run lint` (`prettier --check .`)     | **Broken** — crashes on all 25 `.svelte` files     |
| Type check           | `npm run check` (svelte-check)            | **Broken** — 12 errors in 3 files                  |
| Unit tests           | `npx vitest run`                          | **Broken** — 10 of 19 files fail (19 tests red)    |
| CI                   | —                                         | **Missing** — no `.github/` directory              |

The project builds and deploys, but three of its four quality gates are red, which means regressions currently go undetected.

---

## 2. Debt register

### 2.1 Broken quality gates (severity: critical)

**D1. Vitest suite fails to load SvelteKit 3 env modules.**
10 of 19 test files fail (`auth`, `api/client`, `api/me`, `syncedStore`, `cookieConsent`, `favourite`, `shoppingList`, `CookieNotice`, `shopping-list.page`, `connectivity`), 19 tests red. Root cause: the SvelteKit 3 migration moved `$app/environment` → `$app/env` and `$env/static/public` → `$app/env/public`, but `vitest.config.ts` only aliases the **old** paths:

- `src/stores/connectivity.ts` imports `browser` from `$app/env` — unresolvable in tests.
- `src/lib/auth/auth.ts` imports `PUBLIC_AUTH0_*` from `$app/env/public` — unresolvable in tests, cascading into every module that imports auth (the api layer, `syncedStore`).

Fix: add aliases in `vitest.config.ts` for `$app/env` (reuse/extend `src/__mocks__/app-environment.ts`) and `$app/env/public` (new mock or extend `src/__mocks__/env-static-public.ts`), then delete the stale `$env/static/public` alias. The `__mocks__` file names should be renamed to match the new module paths.

**D2. svelte-check: 12 errors, the open MIGRATION_TASKS.md items.**
- `src/routes/products/+page.svelte` (9 errors) and `src/lib/components/ProductsOverview.svelte` (2 errors): the code mutates `page.url.searchParams` (`set(...)`), which SvelteKit 3 exposes as a readonly `ReadonlyURLSearchParams`.
- `src/lib/auth/auth.ts:192` (1 error): `getTokenSilently` may return `string | undefined`; the value is passed to `scheduleProactiveRefresh(token)` which expects `string`.

`MIGRATION_TASKS.md` at the repo root says "Delete this file when all migration work is complete" — it is still tracked and unchecked.

**D3. Prettier crashes on every `.svelte` file.**
`prettier --check .` fails with `TypeError: getVisitorKeys is not a function...` on all 25 `.svelte` files. Cause: installed prettier is 3.10.x while `prettier-plugin-svelte` is pinned to `^3.4.0`, which predates the `getVisitorKeys` plugin API. The lint gate is therefore unusable for Svelte files. Fix: upgrade `prettier-plugin-svelte` (and verify `prettier-plugin-tailwindcss` compatibility), then run `prettier --write .` once to normalize formatting.

### 2.2 Build & styling pipeline (severity: high)

**D4. Tailwind is compiled twice.**
`@tailwindcss/vite` is registered as a Vite plugin in `vite.config.ts` **and** `@tailwindcss/postcss` runs via `postcss.config.js`. Every stylesheet is processed by both pipelines. The Tailwind 4 docs explicitly warn against this. Fix: delete `postcss.config.js` and keep the Vite plugin.

**D5. `autoprefixer` is obsolete.**
Tailwind 4 handles vendor prefixing itself; `autoprefixer` in `postcss.config.js` and the devDependency can be removed together with D4.

**D6. `tailwind.config.ts` is dead config — the documented brand palette is silently not applied.**
Tailwind 4 is CSS-first: a JS config is only loaded through an explicit `@config` directive, and `src/app.css` has none. Consequences:

- The custom `primary` palette (50–900, orange/coral) documented in `docs/UI_DESIGN.md` as "overrides flowbite-svelte default" is **not active**. The app renders with Flowbite/Tailwind defaults today.
- `darkMode: 'selector'` in the JS config is equally inert (the live dark variant comes from the `@custom-variant dark` line in `app.css`).

Fix: port the palette into `app.css` as `@theme` tokens, delete `tailwind.config.ts`, and update `docs/UI_DESIGN.md` to describe the real setup.

**D7. Adapters and a Windows-only build script.**
- `build` is `set CF_PAGES=1& vite build` — Windows cmd syntax. The env var appears to exist only to satisfy the Cloudflare Pages detection; adapter-auto detected the environment anyway during the verified build.
- Both `@sveltejs/adapter-auto` and `@sveltejs/adapter-cloudflare` are installed; the Vite config uses `adapter-auto`.

Fix: pin `adapter-cloudflare` explicitly in `vite.config.ts` (deterministic deploys, correct `App.Platform` typing), drop `adapter-auto`, and make the build script plain `vite build`.

**D8. Package manager ambiguity.**
`pnpm-lock.yaml`, `pnpm-workspace.yaml`, and a pnpm-specific `.npmrc` (`allowBuilds`) exist, but the README instructs `npm install`, and `package.json` has no `packageManager` field. Fix per the owner's decision: declare pnpm everywhere (add `"packageManager"` to `package.json`, rewrite README install/CI instructions, switch `npm run` examples to `pnpm`).

### 2.3 Dependencies & config hygiene (severity: medium)

**D9. Playwright installed but unused.**
`@playwright/test` and `@playwright/experimental-ct-svelte` are devDependencies; there are zero e2e or component tests. Owner decision: keep them and add a smoke suite (Phase 4). Until then they bloat installs; the plan sequences the e2e work before any dependency cleanup would be considered.

**D10. Broken `imports` field and boilerplate barrel.**
`package.json` maps `"#lib": "./src/lib/index.js"` — the file is `index.ts`, so the subpath import points at nothing. `src/lib/index.ts` is untouched SvelteKit boilerplate. The wildcard `"#lib/*"` is used (e.g. `import ... from '#lib/auth/auth.ts'`) but with an explicit `.ts` extension, inconsistently with the rest of the codebase (which uses extensionless relative imports). Fix: delete the stale `#lib` mapping and the boilerplate barrel, or make the barrel real and use it consistently; normalize import style either way.

**D11. Stale root docs.**
`TODO.md` is fully checked off (all 17 items done) and `MIGRATION_TASKS.md` is the leftover migration checklist (see D2). Both should be deleted once the plan's Phase 0 lands.

**D12. `vitest.config.ts` duplicates rather than extends the Vite config.**
It re-declares aliases and plugins that partly drift from `vite.config.ts` (the alias drift is exactly what caused D1). Best practice: extend the SvelteKit vite config (`defineConfig` from `vitest/config` merging `sveltekit()` output) or at minimum keep the alias list in one shared module.

### 2.4 Code structure (severity: low/medium — quality of life)

**D13. Mixed state paradigms.**
All global state uses classic Svelte stores (`writable` + `svelte-persisted-store`: `filters`, `favourite`, `shoppingList`, `notification`, `cookieConsent`, `connectivity`, plus the custom `syncedStore`), while all components use Svelte 5 runes. Stores remain supported, but the idiomatic Svelte 5 pattern is `.svelte.ts` modules with `$state`/`$derived` and snapshot persistence. This is the largest structural refactor and is intentionally phased (Phase 3, optional per-store) because the risk/benefit ratio varies (the store API is public across many components and `syncedStore` has good test coverage that must be ported or preserved).

**D14. Oversized files.**
`src/routes/shopping-list/+page.svelte` (368 lines), `src/routes/+layout.svelte` (333), `src/routes/account/+page.svelte` (225), `src/routes/products/+page.svelte` (199), `src/routes/products/[slug]/+page.svelte` (200). The layout in particular mixes navbar, footer, speed dial, toasts, cookie-notice loading, and service-worker registration.

**D15. Event listener hygiene.**
`+layout.svelte` adds a `window` scroll listener in `onMount` and never removes it. The layout is long-lived so it does not leak in practice, but the idiomatic Svelte 5 form (`$effect` with cleanup) is both safer and more consistent with the rest of the codebase. Similarly, the service worker is registered with no update handling (`reg.update()` / `updatefound`), so PWA users stay on stale caches until they manually refresh.

**D16. i18n locale normalization inconsistency.**
`src/hooks.server.ts` sets the locale from the raw first `accept-language` entry (e.g. `fr-BE`), while `src/lib/i18n.ts` uses `getLocaleFromNavigator()?.slice(0, 2)`. Server and client can briefly disagree on the active locale. Normalize both to the 2-letter code with the same fallback chain (`nl`/`fr`/`en` supported).

**D17. Test naming/placement outlier.**
All tests are colocated `*.test.ts` except `src/routes/shopping-list/shopping-list.page.test.ts`. Rename to colocated convention.

### 2.5 CSS / design system (severity: medium — the "CSS updates" scope)

**D18. No design tokens.**
`src/app.css` is 9 lines (imports + plugins + `@source` + dark variant). All colors are ad-hoc Tailwind palette classes: `text-orange-500` ×12 (brand accent, hard-coded), assorted `text-red-*`/`text-green-*` for danger/success, and Flowbite `color` props (`red` ×19, `light` ×15, `orange` ×5, `yellow` ×4, `green` ×1). Dark mode is hand-paired on nearly every element (`text-gray-900 dark:text-white`, `bg-gray-100 dark:bg-gray-700`).

**D19. Scoped `<style>` blocks duplicating utilities.**
8 components carry small scoped style blocks that restate what Tailwind utilities already express (e.g. `SkeletonCard.svelte`: `.card { position: relative }`, `.card-image` flex centering, `.name-container { min-height: 90px }`; `StateDisplay.svelte` `.loading-state` grid centering). Mixing paradigms for the same visual primitives makes the design system harder to reason about.

**D20. Docs describe an inactive design system.**
`docs/UI_DESIGN.md` presents the dead `tailwind.config.ts` palette as the live brand palette (see D6). After the CSS work, this doc must describe `app.css` `@theme` tokens as the single source of truth.

---

## 3. Phased plan

### Phase 0 — Restore the quality gates (P0, do first)

Everything else depends on being able to trust check/test/lint.

- [ ] **0.1 Fix vitest env aliases (D1).** In `vitest.config.ts`: add `$app/env` → `src/__mocks__/app-environment.ts` (rename file to `app-env.ts`), add `$app/env/public` → new/renamed `src/__mocks__/app-env-public.ts` exporting the four `PUBLIC_*` vars from `src/env.ts`; remove the `$env/static/public` alias.
- [ ] **0.2 Fix the 12 svelte-check errors (D2).** In `products/+page.svelte` and `ProductsOverview.svelte`, stop mutating `page.url.searchParams`: build a fresh `URL`/`URLSearchParams` (e.g. `new URL(page.url)`), mutate that, pass to `goto(..., { shallow/replace as today })`. In `auth.ts:192`, guard the `undefined` token before `scheduleProactiveRefresh`.
- [ ] **0.3 Repair prettier (D3).** Upgrade `prettier-plugin-svelte` to a `getVisitorKeys`-compatible release (verify `prettier --check` on one svelte file), confirm `prettier-plugin-tailwindcss` still loads, then `pnpm format` once and commit the reformat separately from functional changes.
- [ ] **0.4 Re-run all gates.** `pnpm lint`, `pnpm check`, `pnpm test` (add a `test:run` script alias for CI: `vitest run`), `pnpm build`. All green.
- [ ] **0.5 Close the migration.** Re-verify the remaining MIGRATION_TASKS.md checklist items (`goto` destinations, 204 handling in `api/me.test.ts`, external `redirect` in `+page.server.ts`) are satisfied, then delete `MIGRATION_TASKS.md` and `TODO.md`.

**Acceptance:** all four gates green on a clean checkout; the two stale root docs are gone.

### Phase 1 — Build pipeline & dependency consolidation (P1)

- [ ] **1.1 Single Tailwind pipeline (D4, D5).** Delete `postcss.config.js`; remove `@tailwindcss/postcss` and `autoprefixer` from devDependencies. Verify `vite build` output still contains the flowbite styles (`@source` directives in `app.css` already cover scanning).
- [ ] **1.2 Port the brand palette to `@theme` (D6).** In `src/app.css` add:

  ```css
  @theme {
      --color-primary-50: #fff5f2;
      /* ... full 50–900 scale from tailwind.config.ts ... */
      --color-primary-900: #a5371b;
  }
  ```

  Delete `tailwind.config.ts`. Spot-check a Flowbite component that defaults to `color="primary"` (Button/Navbar) in light and dark mode to confirm the brand color now actually renders. Update `docs/UI_DESIGN.md` (D20).
- [ ] **1.3 Pin the Cloudflare adapter (D7).** Use `adapter-cloudflare` directly in `vite.config.ts`; remove `adapter-auto` and the `set CF_PAGES=1&` prefix from the build script; update the Cloudflare Pages build command to `pnpm build`.
- [ ] **1.4 Standardize on pnpm (D8).** Add `"packageManager"` to `package.json`; rewrite README install/run sections for pnpm; keep `.npmrc`/`pnpm-workspace.yaml`.
- [ ] **1.5 Config hygiene (D10, D12).** Remove the broken `#lib` self-entry; either delete the boilerplate `src/lib/index.ts` or turn it into a real barrel and import through it consistently (pick one style for `#lib/*` usage — extensionless). Make `vitest.config.ts` extend or share config with `vite.config.ts` so aliases cannot drift again.
- [ ] **1.6 Test naming (D17).** Rename `shopping-list.page.test.ts` to colocated convention.

**Acceptance:** build passes with one Tailwind pipeline; no dead config files remain (`tailwind.config.ts`, `postcss.config.js` gone); README matches reality; `pnpm install && pnpm build` works from clean.

### Phase 2 — CSS & design system updates (P1/P2)

- [ ] **2.1 Semantic tokens (D18).** Extend `@theme` with semantic aliases on top of the brand palette: `--color-accent-*` (brand orange), `--color-danger-*` (map from `red`), `--color-success-*` (map from `green`). Replace the ad-hoc classes: 12× `text-orange-500` → `text-accent-500` (or `text-primary-500`), red/green status text → `text-danger-*`/`text-success-*`. Keep Flowbite `color="..."` props where they are, but switch the handful of semantic cases (`red` badges/buttons for discounts/destructive, `green` add-to-list) to the token names once Flowbite picks them up.
- [ ] **2.2 Convert trivial scoped styles to utilities (D19).** `SkeletonCard.svelte`, `StateDisplay.svelte`, `ProductsOverview.svelte`, `PromotionCard.svelte`, `ProductCard.svelte`, and the three route pages: replace scoped CSS with utility classes (e.g. `.card-image` → `mx-auto mb-5 flex h-30 w-30 max-w-full items-center justify-center`). Keep a scoped block only where a utility genuinely cannot express it (e.g. keyframes — consider `@utility` or Tailwind's built-in `animate-*`).
- [ ] **2.3 Extract repeated patterns to `@utility` (D18).** The `text-gray-900 dark:text-white` / `bg-gray-100 dark:bg-gray-700` pairs repeated across pages become named utilities (e.g. `@utility text-surface { ... }`) so dark-mode pairing lives in one place. Keep Flowbite components' own dark handling untouched.
- [ ] **2.4 Update `docs/UI_DESIGN.md` (D20).** Document the token system (brand + semantic), the single Tailwind pipeline, and the utility conventions; remove all references to `tailwind.config.ts`.

**Acceptance:** no scoped `<style>` blocks remain except justified exceptions; a brand/semantic color change requires editing only `app.css`; visual regression spot-check of key pages (products grid, product detail, shopping list) in light and dark mode.

### Phase 3 — Structure & state modernization (P2, independent per item)

- [ ] **3.1 Split the layout (D14).** Extract `Navbar`+footer+speed-dial+toast regions from `+layout.svelte` into `src/lib/components/layout/` components; move the scroll listener into a `$effect` with cleanup and the service-worker registration into a small `registerServiceWorker()` helper with update handling (D15).
- [ ] **3.2 Slim the big routes (D14).** `shopping-list/+page.svelte` (368) → extract list section + totals + controls components; `account/+page.svelte` (225) and `products/[slug]/+page.svelte` (200) → extract presentational sections. Target: no route file > ~150 lines.
- [ ] **3.3 Store modernization (D13) — per store, only where it pays.** Migrate one store at a time to `.svelte.ts` `$state`-based modules, starting with the simplest (`connectivity`, `notification`), then `filters`/`favourite`/`cookieConsent` (persisted → keep `svelte-persisted-store` or replicate with `$effect` + `localStorage`). Keep `syncedStore` (server-sync logic, well tested) last and only if the migration of the others proved painless. Port/keep tests as the safety net for each move.
- [ ] **3.4 Locale normalization (D16).** Share one `normalizeLocale()` (2-letter, fallback `en`) used by both `hooks.server.ts` and `i18n.ts`.

**Acceptance:** gates still green after each sub-step; no behavior change (this phase is refactoring, not feature work).

### Phase 4 — E2E tests & CI (P2)

- [ ] **4.1 Playwright smoke suite (D9).** Add `playwright.config.ts` (Chromium, webServer: `pnpm build && pnpm preview` or `pnpm dev`) and smoke tests: home renders, products page loads and filters, product detail opens, shopping-list add/remove round-trip, dark-mode toggle. Auth-gated flows (account, favourites sync) stubbed or skipped until an e2e Auth0 strategy exists.
- [ ] **4.2 GitHub Actions CI.** Workflow on push/PR: pnpm setup (`packageManager`-pinned), `pnpm lint`, `pnpm check`, `pnpm test:run`, `pnpm build`; Playwright job with cached browsers. This is what makes Phase 0's fixes permanent.
- [ ] **4.3 Dependency hygiene cadence.** Add Renovate or Dependabot config so the prettier-plugin-style breakage (D3) and the SvelteKit migration drift (D1/D2) surface as small PRs instead of silent rot.

**Acceptance:** CI runs all gates on every PR; e2e smoke suite passes locally and in CI.

---

## 4. Risks & assumptions

- **Cloudflare Pages is the deployment target.** Assumed from `adapter-cloudflare` detection and README. If any other target exists, Phase 1.3 changes.
- **The `tailwind.config.ts` palette hexes are the intended brand colors**, even though they never rendered. Phase 1.2 makes them live, which is a visible change (Flowbite `primary`-defaulted components will shift from Flowbite's blue to the Colruyt orange). This is considered the *fix*, but reviewers should expect a visual diff.
- **`page.url` mutation fix (0.2)** must preserve the current URL-driven pagination behavior (`shallow`/`replace` navigation); the products page tests cover it.
- **Store migration (3.3) is the riskiest item** and deliberately optional per store; the persisted-store shapes in `docs/LOCAL_STORAGE.md` must not change without a migration path for existing users.
- No code has been changed yet — this document is the plan of record. Execute phases in order; each phase is independently shippable.
