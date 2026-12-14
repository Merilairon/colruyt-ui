# Sprint 1 Plan — Quick Wins (i18n, contrast, countdown badges, Renovate, sort/availability)

**Date:** 2026-12-13
**Status:** Executed 2026-12-13 — T3 (`5af65ac`), F3 (`cf81f4e`), F4 (`175a8eb`), T4 (`12cadee`); T7 remains open (manual Renovate GitHub App install); all gates green at close
**Scope:** Roadmap items T3, T4, F3, T7 and the frontend slice of F4, as sequenced in [ROADMAP.md](../ROADMAP.md) §4 (sprint 1). Zero backend work required — every item runs against what the deployed API already supports.
**Verification basis:** every file reference, string site, and API param below was confirmed against the actual code on 2026-12-13 (backend findings against colruyt-scraper source, commit `fd6c798`).

**Suggested PR breakdown:** one PR per roadmap item, referencing its ID in the message (per ROADMAP §6). T3 and F3 both add locale keys and can share a feature branch if that is preferred.

---

## 1. Scope summary

| #   | Roadmap ID | Item                                         | Effort | Backend? |
| --- | ---------- | -------------------------------------------- | ------ | -------- |
| 1   | T7         | Activate Renovate                            | S      | no       |
| 2   | T3         | i18n coverage — eliminate hardcoded strings  | S–M    | no       |
| 3   | F3         | Promotion countdown badges                   | S      | no       |
| 4   | F4 (part)  | Availability toggle, sort relabel, search UX | M      | no       |
| 5   | T4         | Contrast remediation — verify & close        | S      | no       |

T4 is scheduled last on purpose: F3 and F4 introduce new UI elements (badges, toggle), and the WCAG re-audit should measure the finished surface, not an intermediate one.

---

## 2. Work items

### 2.1 T7 — Activate Renovate

`renovate.json` is present and complete (recommended config, weekly schedule, grouped dev-tooling/Svelte-ecosystem/Playwright rules, majors isolated). `.github/workflows/ci.yml` is green. The only missing step is manual and outside the codebase:

1. Install the Renovate GitHub App on the repository (or enable it in the GitHub-hosted Renovate settings) and grant it access to `colruyt-ui`.
2. Confirm the dependency dashboard issue appears after the first run.
3. Let the first Monday schedule (`before 6am on Monday`) pass and confirm at least one PR arrives; adjust `renovate.json` grouping only if the PR sizes are unreviewable.

**Done when:** the dependency dashboard issue exists and the first scheduled PRs have arrived. No code changes expected.

### 2.2 T3 — i18n coverage

Verified hardcoded-English sites (all confirmed in source, none are false positives from file names):

| File                                           | Line(s)            | String(s)                                                                             |
| ---------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------- |
| `src/routes/changes/+page.svelte`              | 24, 40             | "Manage filters", "Add new change filter"                                             |
| `src/lib/components/FilterManagerPopup.svelte` | 71, 82             | "Manage filters", "Category" (table head)                                             |
| `src/lib/components/EditFilterPopup.svelte`    | 72, 100            | "Category" (select option, label)                                                     |
| `src/lib/components/FilterPopup.svelte`        | 60, 76             | "Category" (select option, label)                                                     |
| `src/lib/components/ProductsOverview.svelte`   | 73                 | "No products found"                                                                   |
| `src/lib/components/ProductsBrowser.svelte`    | 142                | "No results found"                                                                    |
| `src/routes/promotions/+page.svelte`           | 77                 | "No promotions found" (found during this review — not in the roadmap's original list) |
| `src/routes/products/[slug]/+page.svelte`      | 44–46, 68, 77, 103 | "Go back" aria-label + "Back", "incl. VAT", "incl. VAT from", "Product not found"     |

Note: `products/[slug]/+page.svelte:50,101` compares `product.message === 'Product not found'` against the backend response — that comparison must stay hardcoded; only the `<h1>` display string on line 103 is translatable.

Tasks:

1. Add keys to `src/locales/en.json`, `fr.json`, `nl.json` following the conventions in [I18N.md](../I18N.md) (suggested namespaces: `changes.manageFilters`, `changes.addFilter`, `filter.category`, `products.noneFound`, `products.noResults`, `promotions.noneFound`, `productDetail.back`, `productDetail.notFound`, `productDetail.inclVat`, `productDetail.inclVatFrom`).
2. Replace each site above with `$_('key')`.
3. Add a CI guard against regressions — a script (or lint step) that greps user-visible templates for bare English strings in the known hotspots (`.svelte` text nodes outside `{$_(...)}`), added to the existing `ci.yml`. Keep it pragmatic: a targeted grep for the specific strings above is acceptable as a first iteration, but prefer a generic pattern check if cheap.

**Done when:** all listed sites render translated strings in all three languages, and the CI guard fails if a listed string reappears hardcoded.

### 2.3 F3 — Promotion countdown badges

`Promotion.activeEndDate` (typed in `src/lib/pricing.ts:15`) is already consumed by the pricing engine and rendered as a raw date on the promotion detail page (`src/routes/promotions/[slug]/+page.svelte:56`). No backend change needed.

Touchpoints for the badges:

- `src/lib/components/PromotionCard.svelte` — promotion cards on the promotions page.
- `src/lib/components/shopping-list/ShoppingListLines.svelte` — lines whose effective price is promotion-priced.
- Optionally `src/routes/promotions/[slug]/+page.svelte` — the raw date display can gain the badge treatment too, but keep the change minimal.

Tasks:

1. Add a small pure helper (e.g. `daysRemaining(activeEndDate: string): number | null`) — place it next to the existing date logic or in `src/lib/` with a unit test, mirroring the existing `debounce.test.ts`/`pricing.test.ts` style. Return `null` for expired/invalid dates so callers can hide the badge.
2. Render "ends in N days" badges on promotion cards and promotion-priced shopping-list lines; hide the badge when `daysRemaining` is `null` or the promotion is open-ended. Follow the existing badge pattern (e.g. the "New" label's badge classes).
3. Add the locale keys for the badge text (`en`/`fr`/`nl`, pluralization handled per svelte-i18n conventions).

**Done when:** an active promotion shows "ends in N days" in the user's language on promotion cards and promotion-priced list lines, and no badge renders for promotions without a (future) end date. Unit tests cover the date helper.

### 2.4 F4 (frontend slice) — Sort, availability & search UX

All in `src/lib/components/ProductsBrowser.svelte` unless noted. Verified current state: the fetch already sends `isAvailable=${!includeUnavailable}` on every request (line 80); `includeUnavailable` is read from the URL (lines 21–22) but has no UI and is never written back to the URL; the sort select (lines 128–133) offers `sort.descending`/`sort.ascending` with values `desc`/`asc`.

Tasks:

1. **Availability toggle.** Add a visible toggle (Flowbite `Toggle`/`Checkbox` to match existing component usage) bound to `includeUnavailable`. On change: refetch, and write the existing `includeUnavailable` URL param alongside the others in `handlePageChange`'s URL update (currently only `searchValue`/`page`/`pageSize` are persisted). Default stays `false` (available only).
2. **Sort relabel.** The backend `sort` param orders by basic price-change percentage (colruyt-scraper `src/routes/products.ts:163–170`): `asc` = biggest drops first, `desc` = biggest increases first. Relabel the two options accordingly — e.g. `sort.biggestDiscount` / `sort.biggestIncrease` — in all three locales, and keep the values `asc`/`desc` unchanged. No request-shape change.
3. **Search responsiveness.** Change `debounce(searchProducts, 1000)` (line 44) to ~300 ms — the `debounce` util (`src/lib/debounce.ts`) already defaults to 300.
4. **Cancel in-flight requests.** `fetchProducts` (lines 73–96) has no abort handling. Add an `AbortController` per request: abort the previous controller at the start of each `fetchProducts` call and ignore `AbortError` in the catch block. This supersedes the existing `console.log` catch for aborted requests; the full error-state work stays in T1 (sprint 2).

Explicitly out of scope (moved to a colruyt-scraper follow-up, per ROADMAP F4): price asc/desc sort and price-range filter — the products endpoint has no price-based sort or filter.

**Done when:** the toggle is visible, survives a page reload via the URL param, and filters results; the sort dropdown labels match what the API actually does; typing in search refetches within ~300 ms and stale responses no longer overwrite newer ones.

### 2.5 T4 — Contrast remediation (verify & close)

The logged remediations in [UI_DESIGN.md](../UI_DESIGN.md) are marked **Applied (2026-12-13)**, and no `text-accent-500`/`text-success-500` call sites remain in `.svelte` files. What is left is verification and closure, not new fixes:

1. Re-run the contrast audit from UI_DESIGN.md against the live UI (including the new F3 badges and F4 toggle) and confirm every previously failing pair now passes AA: accent prices (`price-tag` utility), dark-mode muted/danger/success text, primary button labels.
2. If any pair still fails (or a new element introduced by F3/F4 fails), fix it at the token level in `src/app.css` — adjust the scales, not the call sites.
3. Update the audit table in UI_DESIGN.md with the re-measured ratios and mark T4 done in ROADMAP.md §6.

**Done when:** the re-run audit records AA passes for all pairs and both ROADMAP.md and UI_DESIGN.md reflect the closure.

---

## 3. Suggested order & rationale

```
T7 (parallel, no code) → T3 → F3 → F4 → T4
```

- **T7 first:** zero code, starts the weekly Renovate cadence immediately; the rest of the sprint lands as reviewable PRs afterwards.
- **T3 before F3/F4:** establishes the locale keys and CI guard first, so the new badge and toggle strings (which are also translatable) are born compliant instead of retrofitted.
- **T4 last:** audit the finished surface including the new UI elements.

T3 and F4 touch `ProductsBrowser.svelte` (the "No results found" string lives at line 142, next to the sort select) — land T3 before F4 to avoid rebase noise, or coordinate if parallel.

---

## 4. Verification gates (run per PR and before closing the sprint)

| Gate              | Command         |
| ----------------- | --------------- |
| Prettier + ESLint | `pnpm lint`     |
| Type check        | `pnpm check`    |
| Unit tests        | `pnpm test:run` |
| E2e smoke         | `pnpm test:e2e` |

Additionally:

- Manual pass in all three languages (`en`/`fr`/`nl`) over: products page (search, sort labels, availability toggle), promotions page (badges), changes page (filter popups), shopping list (promotion-priced lines), product detail (back button, VAT labels, not-found state).
- Dark-mode pass for the audited pairs and the new badges.
- CI green on every PR (lint, check, unit tests, e2e are enforced on PRs).

---

## 5. Out of scope (explicitly deferred)

- F4 price asc/desc sort and price-range filter — colruyt-scraper follow-up (`GET /products` needs a price-based sort/filter).
- Swagger documentation of the existing `sort` param in colruyt-scraper's route JSDoc — fold into the first backend PR.
- T1 error states, T2 route-scoped data — sprint 2.
