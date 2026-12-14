# Sprint 2 Plan — Reliability Core (error states, route-scoped data, favourites dashboard)

**Date:** 2026-12-13
**Status:** Executed 2026-12-13 — T2 (`0d159cd`), T1 (`b27c4ac`), F6 (`8118e0d`); all gates green at close (171 unit tests, 12 e2e)
**Scope:** Roadmap items T1, T2 and F6, as sequenced in [ROADMAP.md](../ROADMAP.md) §4 (sprint 2). Zero backend work required — verified against the colruyt-scraper source (commit `fd6c798`) and the current frontend (post-sprint-1, commit `12cadee`).
**Predecessor:** [SPRINT_1_PLAN.md](./SPRINT_1_PLAN.md) — executed on 2026-12-13 (T3, T4, F3, F4-part landed; T7 awaiting the manual Renovate GitHub App install)

**Suggested PR breakdown:** one PR per roadmap item, referencing its ID in the message (per ROADMAP §6). T2 and T1 both rewrite the fetch/data plumbing of the same three files — land them in sequence, not in parallel.

---

## 1. Scope summary

| #   | Roadmap ID | Item                                         | Effort | Backend? |
| --- | ---------- | -------------------------------------------- | ------ | -------- |
| 1   | T2         | Route-scoped data — retire the global stores | M      | no       |
| 2   | T1         | User-facing error states with retry          | M      | no       |
| 3   | F6         | Favourites page enrichment (sort, add-all)   | S–M    | no       |

T2 is scheduled before T1 on purpose: T1 adds error handling at the exact fetch sites T2 rewrites (same three files). Landing T2 first means the error states are written once against the final data flow, not retrofitted twice.

---

## 2. Work items

### 2.1 T2 — Route-scoped data (retire the global `products`/`promotions` stores)

Verified current state:

- `src/stores/products.ts` and `src/stores/promotions.ts` are bare global writables used as page-data carriers.
- Consumers (complete list, verified by grep — `ProductCard` and all detail pages receive data as props and are unaffected):
  - `src/lib/components/ProductsBrowser.svelte:6` — products page; `products.set(...)` at line 99.
  - `src/lib/components/ProductsOverview.svelte:5` — changes page accordions; `products.set(...)` at line 41. **This is the data-bleed bug:** every open accordion fetches into the same store, so all accordions display the last-fetched set, and stale data bleeds into the products page on navigation.
  - `src/routes/promotions/+page.svelte:4` — `promotions.set(...)` at line 40, mirrored into local `filteredPromotions` at line 16 (double state for the same data).

Tasks:

1. **`ProductsOverview.svelte`** — replace the store with a local `let products = $state<Product[]>([])`. Each accordion instance then owns its data, fixing the multi-accordion bleed. This is the acceptance core of T2.
2. **`ProductsBrowser.svelte`** — same: local `$state` array, set it in `fetchProducts` instead of the store.
3. **`src/routes/promotions/+page.svelte`** — drop the store and the `filteredPromotions` mirror; keep one local `$state` array.
4. **Delete** `src/stores/products.ts`, `src/stores/promotions.ts` and their tests (`src/stores/products.test.ts`, `src/stores/promotions.test.ts`) once no imports remain. Stores stay reserved for genuinely global, persisted state (shopping list, favourites, filters, connectivity) — that boundary is what T2 protects.
5. Keep the props-based `data` seam load-function-ready: components already receive `product`/`promotion` as props; when F10 (sprint 3) introduces `+page.ts` load functions, the local arrays can be seeded from `data` without another rewrite.

**Done when:** the three pages render identically, two stores and two test files are gone, and opening multiple change-filter accordions shows each accordion's own product set (manual check on the changes page).

### 2.2 T1 — User-facing error states

Verified current state: `StateDisplay` (`src/lib/components/StateDisplay.svelte`) supports only `loading`/`loadingText`/`empty`/`emptyText` and renders nothing when all flags are false. Every fetch site swallows failures into `console.log` and leaves the user on a spinner or stale/empty view:

| File                                         | Catch site   | Notes                                                                     |
| -------------------------------------------- | ------------ | ------------------------------------------------------------------------- |
| `src/lib/components/ProductsBrowser.svelte`  | line 104     | Already ignores `AbortError` (sprint 1 F4); only real errors need a state |
| `src/lib/components/ProductsOverview.svelte` | line 43      | pairs with T2 rewrite                                                     |
| `src/routes/promotions/+page.svelte`         | line 42      | pairs with T2 rewrite                                                     |
| `src/routes/favourites/+page.svelte`         | line 40      | F6 builds on this page                                                    |
| `src/routes/products/[slug]/+page.svelte`    | line 34      | has a not-found branch already; error is a third state                    |
| `src/routes/promotions/[slug]/+page.svelte`  | line 27      | same                                                                      |
| `src/routes/shopping-list/+page.svelte`      | lines 53, 75 | line 75 is a per-promotion fetch inside `Promise.all` (partial failure)   |

Tasks:

1. **Extend `StateDisplay`** with an `error` flag, `errorText` and a retry button (`onRetry` callback prop), mirroring the existing test style in `src/lib/components/StateDisplay.test.ts` (loading → empty → error precedence: loading first, then error, then empty). Use a Flowbite `Button` for the retry action.
2. **Wire each fetch site**: a `fetchError = $state(false)` flag set in the catch block (cleared before each fetch), rendered via `StateDisplay` or an inline equivalent for pages not using it. Retry re-invokes the existing fetch function. `AbortError` in `ProductsBrowser` must keep returning silently, not surfacing as an error.
3. **Shopping-list partial-failure policy:** the main products fetch failing sets the error state; a single promotion-detail fetch failing (line 75) degrades gracefully (the stub without `benefits` is already handled downstream) — keep it logged, not fatal.
4. **i18n:** add `common.errorTitle` ("Something went wrong") and `common.retry` ("Try again") to `en`/`fr`/`nl`. Born compliant with the sprint-1 CI guard (`pnpm lint:i18n`).
5. Keep `console.log`/`console.error` for diagnostics in the catch blocks — T1 stops _hiding_ failures from the user, it does not remove logging (no logger infrastructure exists yet).

**Done when:** killing the API (e.g. devtools offline) shows an explicit error message with a working retry on every fetch surface, and the sprint-1 abort behavior still never shows a false error.

### 2.3 F6 — Favourites page enrichment

Verified current state of `src/routes/favourites/+page.svelte`:

- Fetch (line 34): `GET /products?page=&size=&favourites=...` — **no `sort` param is sent**, so the backend default applies: `sort=desc`, i.e. biggest price _increases_ first (colruyt-scraper `src/routes/products.ts:99-170`). For a personal deals dashboard that default is backwards.
- The backend sort composes with the `favourites` filter — the sort block (lines 138-170) runs on `filteredProducts` after the favourites branch, so passing `sort=asc` yields the favourited set ordered by biggest drop first. **No backend change needed.**
- `priceChanges` are included in the list payload (eager-loaded in the scraper's product cache, `src/utils/cache.ts:86`), and `ProductCard` already renders P1/P2 price-change badges when that data exists — so the roadmap's "price-change badges" item is largely satisfied by the card component already; the first task below is a verification, not new UI.
- "Add all to shopping list": `addToShoppingList(productId, quantity)` (`src/stores/shoppingList.ts:35`) already merges quantities for existing items, so calling it once per favourite is idempotent-safe.

Tasks:

1. **Verify badges** (S): confirm the favourites grid renders P1 price-change badges via `ProductCard` (it should, given the payload above). If they don't appear, investigate the payload before adding any UI.
2. **Sort control** (S): add a `Select` next to the pagination area offering `sort.biggestDiscount` (`asc`, default) / `sort.biggestIncrease` (`desc`) — the sprint-1 locale keys exist — and pass `sort` on the fetch, resetting to page 1 on change (mirrors `ProductsBrowser`'s sprint-1 behavior).
3. **Add all to shopping list** (S): a `Button` in the page header that calls `addToShoppingList(product.productId)` for every favourite in `filteredProducts`; label via a new `page.favourites.addAll` key (en/fr/nl). Disable while `filteredProducts` is empty.
4. The T1 error state from §2.2 covers this page's fetch.

**Done when:** the favourites page defaults to biggest-discount-first, the sort select refetches on change, "add all" populates the list (merging with existing quantities), and the price-change badges are confirmed present.

---

## 3. Suggested order & rationale

```
T2 → T1 → F6
```

- **T2 first:** it rewrites the fetch/data plumbing of `ProductsBrowser`, `ProductsOverview` and the promotions page — the same code T1 instruments with error states. Doing T1 first means writing error handling against code that is about to be replaced.
- **T1 second:** the reliability fix lands once, on the final structure, and its `favourites/+page.svelte` work directly prepares F6's page.
- **F6 last:** smallest item, builds on the page T1 just made honest, and reuses sprint-1 patterns (sort select, locale keys) so it is mostly assembly.

Dependency from the roadmap still honored: **T2 before F10** (sprint 3) — the load-function migration must find components already holding route-scoped data, not global stores.

---

## 4. Verification gates (run per PR and before closing the sprint)

| Gate              | Command          |
| ----------------- | ---------------- |
| Prettier + ESLint | `pnpm lint`      |
| i18n guard        | `pnpm lint:i18n` |
| Type check        | `pnpm check`     |
| Unit tests        | `pnpm test:run`  |
| E2e smoke         | `pnpm test:e2e`  |

Additionally:

- Manual pass: changes page with 2+ open accordions (each shows its own set; no bleed into the products page on navigation), API-offline error + retry on every fetch surface, favourites page (sort select, add-all, badges).
- Dark-mode pass for the new error state and favourites controls (T4's token work removed the known contrast debt; new UI must not reintroduce it — see [UI_DESIGN.md](../UI_DESIGN.md)).

---

## 5. Out of scope (explicitly deferred)

- F10 SSR/load functions — sprint 3; consumes T2's result but needs Cloudflare-adapter SSR validation of its own.
- T5 e2e Auth0 strategy — sprint 5, per roadmap guiding order (before F1/F8).
- colruyt-scraper follow-ups from sprint 1: price-based sort/filter on `GET /products`, and documenting the existing `sort` param in the route's swagger JSDoc.
