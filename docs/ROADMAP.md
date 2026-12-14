# Roadmap — Next Improvements & New Features

**Date:** 2026-12-13
**Status:** Proposed — not yet scheduled
**Scope:** User-facing features and technical/engineering improvements; backend-dependent items are included and marked, since the backend (`colruyt-scraper`) is owned by the same project
**Predecessor:** [TECH_DEBT_PLAN.md](./TECH_DEBT_PLAN.md) — executed to completion on 2026-12-13; this roadmap picks up where it left off

Every item below was derived from a verified review of the actual code (routes, stores, API layer, components, e2e suite) — not from file names or assumptions. Effort: S ≤ half day, M ≤ 2 days, L ≤ 5 days.

---

## 1. Current state snapshot (verified 2026-12-13)

The application is a SvelteKit 3 / Svelte 5 SPA-style deployment on Cloudflare Pages with:

- **Pages:** home, products (list + detail), promotions (list + detail), interesting changes (custom price-drop filters), favourites, shopping list, account, legal pages, auth callback.
- **Data:** all product/promotion/change data is fetched client-side in `onMount` from `PUBLIC_API_BASE_URL` (colruyt-scraper); personal data (shopping list, favourites, change filters) is localStorage-backed and synced to `/me/*` endpoints via `syncedStore` when authenticated (Auth0 SPA).
- **Pricing:** a well-tested promotion/P2 pricing engine (`src/lib/pricing.ts`) powers cart-aware unit prices, mix-and-match quantities, and "buy N more to qualify" gaps.
- **Quality gates:** lint, check, 171 unit tests, Playwright e2e smoke suite, and CI are all green and enforced on PRs (outcome of the tech-debt restructuring).
- **Backend API (verified 2026-12-13):** the colruyt-scraper source (commit `fd6c798`) confirms `GET /products` already supports `size`, `page`, `isAvailable`, `search`, `favourites`, and a `sort` param that orders by basic price-change percentage. `sort` is undocumented in the route's JSDoc, so the generated swagger at `/api/docs/` omits it; deployment parity with this commit was not verified.

The plan below is what comes next.

---

## 2. Feature work

### 2.1 Shopping list & basket experience

| ID  | Priority | Feature                      | Effort | Backend?                        |
| --- | -------- | ---------------------------- | ------ | ------------------------------- |
| F1  | P1       | In-basket check-off state    | M      | yes (extend `ShoppingListItem`) |
| F2  | P2       | Share / export shopping list | S / L  | export: no; share link: yes     |
| F3  | P2       | Promotion countdown badges   | S      | no                              |

**F1 — In-basket check-off state.** The shopping list is preparation-only today: there is no way to mark a line as "picked up" while physically shopping. Add a per-line `checked` flag (persisted locally and added to the synced `ShoppingListItem` shape with a backward-compatible default), dim/annotate checked lines, and split the totals panel into "picked" vs "remaining". The localStorage shape change needs a migration path per [LOCAL_STORAGE.md](./LOCAL_STORAGE.md) and a `putShoppingList` backend update.

**F2 — Share / export shopping list.** Two tiers: (a) UI-only "copy as text" / markdown export of the list with effective prices; (b) a read-only share link (`/shopping-list/shared/<token>`) for household members — requires a backend resource outside `/me/*` (server-side list snapshot + token). Build (a) first; (b) is a separate decision (see §5).

**F3 — Promotion countdown badges.** `Promotion.activeEndDate` is already in the payload but never surfaced. Show "ends in N days" badges on promotion cards and shopping-list lines that are promotion-priced, so users know how much time is left to qualify. Pure frontend.

### 2.2 Discovery, search & browsing

| ID  | Priority | Feature                              | Effort | Backend?                                                                                                 |
| --- | -------- | ------------------------------------ | ------ | -------------------------------------------------------------------------------------------------------- |
| F4  | P1       | Sort, filter & availability controls | M      | partially (price sort & price-range filter need backend; discount sort & availability already supported) |
| F5  | P2       | Category browsing                    | M      | yes                                                                                                      |
| F6  | P2       | Favourites page enrichment           | M      | no                                                                                                       |
| F7  | P3       | Recent & saved searches              | S      | no                                                                                                       |

**F4 — Sort, filter & availability controls.** The products page currently offers an asc/desc sort dropdown plus an `includeUnavailable` state that is parsed from the URL but has **no UI toggle** — a half-finished feature. Verified against the colruyt-scraper source (`src/routes/products.ts`, 2026-12-13): the backend `sort` param already sorts by basic price-change percentage, so `sort=asc` is effectively "biggest discount first" — today's "ascending/descending" labels are misleading, and the discount sort needs a relabel rather than backend work. Likewise `isAvailable` is already sent on every fetch (`ProductsBrowser.svelte`); only the visible toggle is missing. Price asc/desc and a price-range filter are the only slices that genuinely need backend support (the products endpoint has no price-based sort or filter) — split them off as a colruyt-scraper follow-up rather than blocking sprint 1. Also shorten the hardcoded 1000 ms search debounce (~300 ms) and cancel in-flight requests so typing feels responsive. Note: `sort` is missing from the route's swagger JSDoc, so it does not appear in `/api/docs/` even though it works — document it whenever the backend is touched next. _Update 2026-12-14: that backend follow-up has landed and is live-deployed (colruyt-scraper `be1fa11`): `sort=priceAsc|priceDesc` and inclusive `minPrice`/`maxPrice` on `GET /products`, and the `sort` param is now documented in swagger. The remaining F4 slice — exposing price sort and a price-range filter in the products page UI — is unblocked and folds into sprint 3._

**F5 — Category browsing.** _Corrected 2026-12-13 (verified against colruyt-scraper `fd6c798`): the earlier claim that the changes endpoint already accepts a category was wrong — no route reads a category param at all._ _Update 2026-12-14: the backend work has landed and is live-deployed (colruyt-scraper `be1fa11`): `category` on `/products/changes` (also the proper fix for the no-op; verified live — filtered totals correct), `topCategoryId` on `/products`, `GET /categories` (18 categories with counts), plus the F4 price leftovers (see below). The interim client-side hotfix has been removed._ Remaining F5 work is UI-only: a category facet on the products page (chips or a sidebar) fed by `GET /categories`, and/or a `/categories` overview. The backend plan lives in the colruyt-scraper repo (`docs/BACKEND_CATEGORY_IMPLEMENTATION.md`).

**F6 — Favourites page enrichment.** The favourites page is a flat card grid. Add: price-change badges (the `priceChanges` data already exists on products), "add all to shopping list", and sorting by price change. This makes the favourites page the personal deals dashboard it implies it should be.

**F7 — Recent & saved searches.** Persist the last N search terms (localStorage) and offer them as quick chips under the products search bar. Pure frontend.

### 2.3 Price tracking & alerts (backend-dependent)

| ID  | Priority | Feature                             | Effort | Backend?                                   |
| --- | -------- | ----------------------------------- | ------ | ------------------------------------------ |
| F8  | P2       | Price-drop alerts for favourites    | L      | yes (scheduler + delivery)                 |
| F9  | P3       | Deeper price history on detail page | M      | possibly (depends on stored history depth) |

**F8 — Price-drop alerts for favourites.** The strongest new-capability candidate: notify the user when a favourited product's price drops below a threshold (absolute price or percentage). Needs: a favourites-with-thresholds backend model, a scheduled diff job in colruyt-scraper, and a delivery channel — web push (fits the existing PWA + service worker) and/or email (fits the existing account/email infrastructure). UI work: threshold editor on the favourite/detail page, an "alerts" section in account. The channel choice is an open decision (§5).

**F9 — Deeper price history.** `PriceHistoryChart` renders `product.prices`, but the depth of stored history is a backend property. Verify how far back the scraper retains prices; if it is shallow, extend retention before any UI work. Optionally surface history-based stats ("lowest price in 90 days") to make the "is this a good deal?" question answerable.

### 2.4 Reach & performance

| ID  | Priority | Feature                               | Effort | Backend? |
| --- | -------- | ------------------------------------- | ------ | -------- |
| F10 | P2       | SSR/load-function data fetching + SEO | M–L    | no       |
| F11 | P3       | Offline data caching (PWA)            | L      | no       |

**F10 — SSR/load-function data fetching + SEO.** Every list/detail page fetches in `onMount`, so pages render empty on first paint and are invisible to crawlers and link previews. Move the initial fetches into `+page.ts` load functions (products, promotions, product detail, promotion detail), keep client-side search/pagination as is, and add meta/Open Graph tags (title, description, product image) for detail pages. This also fixes the shared-store data-bleed problem (see T2) by giving each route its own `data` prop. Cloudflare adapter supports this; SSR for personal pages (favourites, account) stays gated as today.

**F11 — Offline data caching.** The PWA today caches the app shell and shows an online/offline banner, but all data comes from live fetches — offline the app is a skeleton with errors. Add a Cache Storage layer (or SW runtime caching) for the last products/favourites/shopping-list responses, serve stale data offline with a "last updated" notice, and queue shopping-list/favourite mutations for later sync (the `syncedStore` already abstracts local-first writes — extend it with a pending-changes queue). Largest offline win: the shopping list itself works in a store with poor connectivity, which is exactly where shopping happens.

---

## 3. Technical & quality work

| ID  | Priority | Item                                                                                       | Effort |
| --- | -------- | ------------------------------------------------------------------------------------------ | ------ |
| T1  | P1       | User-facing error states (stop silent `console.log` failures)                              | M      |
| T2  | P1       | Route-scoped data — retire the global `products`/`promotions` stores as page-data carriers | M      |
| T3  | P1       | i18n coverage — eliminate hardcoded English strings                                        | S–M    |
| T4  | P2       | Accessibility contrast remediation (logged audit findings)                                 | S      |
| T5  | P2       | E2E Auth0 strategy — cover authenticated flows in Playwright                               | M      |
| T6  | P3       | Analytics decision — wire the consent toggle or remove it                                  | S / M  |
| T7  | P3       | Activate Renovate (leftover from TECH_DEBT_PLAN 4.3)                                       | S      |

**T1 — User-facing error states.** Every data fetch (`products/+page.svelte`, `ProductsOverview.svelte`, `promotions/+page.svelte`, both detail pages, `shopping-list/+page.svelte`) currently swallows failures into `console.log` and leaves the user on a spinner or empty state. Introduce an explicit error state with a retry button (extend the existing `StateDisplay` component), applied consistently across all fetch sites. This is the single highest-value UX reliability fix.

**T2 — Route-scoped data.** `stores/products.ts` and `stores/promotions.ts` are single global writables used as page data. Consequences: (a) on the changes page, **every accordion's `ProductsOverview` fetches into the same store** — multiple open accordions all display the last-fetched set, and navigating changes → products bleeds stale data; (b) the products page and changes page silently share state. Fix: pass fetched data down as component/route state (props or `data` from load functions, which pairs naturally with F10). Keep stores only for genuinely global, persisted state (shopping list, favourites, filters).

**T3 — i18n coverage.** The app is trilingual but several user-visible strings are hardcoded English: the changes page ("Manage filters", "Add new change filter"), `ProductsOverview` ("No products found"), the products page ("No results found"), the product detail page ("Back", "Product not found", "incl. VAT", "incl. VAT from"), and `FilterPopup` ("Category" option and placeholder). Add keys to `en`/`fr`/`nl` and add a lint-time guard (e.g. grep in CI) to prevent regressions.

**T4 — Accessibility contrast remediation.** The WCAG audit logged in [UI_DESIGN.md](./UI_DESIGN.md) (2026-12-13) records failing pairs that were deferred as design tasks: accent/success small-text pairs and dark-mode muted/danger text. Resolve them at the token level in `app.css` (adjust the scales, not the call sites) and re-run the audit.

**T5 — E2E Auth0 strategy.** The Playwright suite explicitly stubs/skips auth-gated flows ("guest account notice" is the only auth-adjacent test). Add an Auth0 mock/stub strategy (token-fixture + mocked `authorizedFetch`, or a Auth0 test tenant) so account management, favourites sync, and shopping-list sync are covered end to end. The `syncedStore` conflict/local-first behavior deserves this coverage most.

**T6 — Analytics decision.** The cookie banner advertises an "Analytics" consent category that is explicitly "not currently active", and the cookie policy reserves a placeholder entry. Decide: wire a privacy-friendly, consent-gated analytics provider, or remove the toggle and placeholder to keep the consent UI honest. Do nothing is not an option — the current state over-promises.

**T7 — Activate Renovate.** The Renovate config landed in the CI work, but the noted follow-up — installing the Renovate GitHub App on the repository — is a manual step that produced no PRs yet. Complete it so dependency drift arrives as small PRs (the original prettier breakage class of failure).

---

## 4. Suggested sequencing

| Sprint | Contents                                                                  | Rationale                                                                                                                                                                                                                 |
| ------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | T3, T4, F3, T7, F4 (availability toggle, discount-sort relabel, debounce) | Quick wins: polish, honesty of the UI, zero backend risk — verified: the availability filter and discount sort are already supported by the API; F4's price sort & price-range filter move to a colruyt-scraper follow-up |
| 2      | T1, T2, F6                                                                | Reliability core: errors surfaced, data model fixed before it spreads further                                                                                                                                             |
| 3      | F10, F5                                                                   | Reach: SSR/SEO makes the app shareable/indexable; categories add the missing browse dimension                                                                                                                             |
| 4      | F1, F2a (export), F7                                                      | Basket experience: the shopping-list feature earns its keep in a real store                                                                                                                                               |
| 5      | F8, F2b (share links), F11, T5                                            | Bigger bets: alerts and offline need backend work and the e2e auth strategy                                                                                                                                               |

Guiding order: **T2 before F10** (the load-function migration and the store retirement should land as one coherent change, not two competing data flows); **T5 before F1/F8** (sync behaviour changes deserve e2e coverage first).

---

## 5. Open decisions

1. **Alert delivery channel (F8):** web push (fits the existing PWA; needs VAPID keys + subscription storage) vs. email (fits the existing account infrastructure; needs a mail sender). Affects backend scope significantly.
2. **Share links (F2b):** does the backend host anonymous read-only list snapshots, or is export-only acceptable? Privacy policy needs an update either way.
3. **Analytics (T6):** wire a provider or remove the toggle — changes the consent UI and the cookie policy.
4. **Category taxonomy (F5):** _Resolved de facto 2026-12-14 (colruyt-scraper `be1fa11`):_ free-text `category` (case-insensitive substring on `topCategoryName`) on `/products/changes` — backward-compatible with what the frontend already sends — and exact-match `topCategoryId` on `/products`, with `GET /categories` exposing the id taxonomy.
5. **Price history retention (F9):** how far back does colruyt-scraper keep prices today? Determines whether the detail-page chart is already sufficient.

---

## 6. Maintenance

This document is the plan of record for the next cycle. When an item starts, reference its ID in the PR; when it lands, move it to a "Done" section here (or archive it) so the roadmap reflects reality. New proposals are appended, never silently dropped.

## 7. Done

| ID           | What landed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | When       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| T3           | All hardcoded English UI strings translated to en/fr/nl (filter popups, list/detail pages, cards, pagination sr-only labels); `scripts/check-i18n.mjs` CI guard added against regressions and locale drift                                                                                                                                                                                                                                                                                        | 2026-12-13 |
| F3           | Countdown badges on promotion cards and promotion-priced shopping-list lines via `daysRemaining()` (+5 unit tests); labels localized                                                                                                                                                                                                                                                                                                                                                              | 2026-12-13 |
| F4 (part)    | Availability toggle wired to the existing URL param, sort options relabeled to the API's actual behaviour (biggest discount/increase), 300 ms debounce + request cancellation                                                                                                                                                                                                                                                                                                                     | 2026-12-13 |
| T4           | Contrast re-audit: primary/accent 600–900 darkened at the token level so every text-bearing pair passes WCAG AA (see [UI_DESIGN.md](./UI_DESIGN.md)); re-measured ratios recorded                                                                                                                                                                                                                                                                                                                 | 2026-12-13 |
| T2           | Products/promotions pages and changes accordions own route-scoped `$state`; the global `products`/`promotions` stores and their tests deleted, fixing the changes-page accordion data bleed                                                                                                                                                                                                                                                                                                       | 2026-12-13 |
| T1           | `StateDisplay` gained error/retry (+5 unit tests, loading > error > empty); every fetch surface shows an explicit error with retry instead of a silent `console.log`; abort errors stay silent                                                                                                                                                                                                                                                                                                    | 2026-12-13 |
| F6           | Favourites page: explicit sort (defaults to biggest discount first — the backend default was the opposite), "add all to shopping list", price-change badges verified against the live payload with e2e coverage                                                                                                                                                                                                                                                                                   | 2026-12-13 |
| (hotfix)     | Changes-page category filters were a silent no-op (the frontend sends `&category=` to `/products/changes`, which ignores it); interim client-side substring match against `topCategoryName` per fetched page, with unit tests — proper fix is item 1 of the backend category plan                                                                                                                                                                                                                 | 2026-12-13 |
| F5 (backend) | colruyt-scraper `be1fa11` (live-deployed): `category` on `/products/changes` (fixes the no-op; interim client-side hotfix removed), `topCategoryId` on `/products`, `GET /categories` with counts, price sort (`priceAsc`/`priceDesc`) and inclusive `minPrice`/`maxPrice` on `/products`, and the `sort` swagger doc — 86 backend tests green. Remaining F5/F4 slices are UI-only                                                                                                                | 2026-12-14 |
| F10          | Products, promotions and both detail pages fetch in `+page.ts` load functions (graceful error → retry refetches client-side); components seed route-scoped state and skip the `onMount` refetch; detail pages carry title/description/OG tags; products head block localized; JS-disabled e2e proves real server HTML. E2e suite waits for hydration before interacting (SSR content is visible before Svelte attaches delegated handlers) — see [plan/SPRINT_3_PLAN.md](./plan/SPRINT_3_PLAN.md) | 2026-12-14 |
| F5           | Category facet chips (All + one chip per `/categories` entry with counts) on the products page; `topCategoryId` filters server-side, persists via the URL, composes with search/availability/sort/price, and renders server-side for shared URLs; selected chip exposes `aria-pressed`. A `/categories` overview page remains an open follow-up                                                                                                                                                   | 2026-12-14 |
| F4 (part)    | `priceAsc`/`priceDesc` sort options and inclusive min/max price inputs on the products page; both persist via the URL (sort persistence added) and render server-side; empty state now shows for any active filter, not only search. Closes the F4 follow-up from sprints 1–2                                                                                                                                                                                                                     | 2026-12-14 |

T7 remains open: it needs a manual Renovate GitHub App install (or GitHub-hosted Renovate enablement) — not automatable from this repository. Sprint 3 (F10, F5, F4) is complete; the `/categories` overview page and server-side locale negotiation are open follow-ups (SPRINT_3_PLAN §5).
