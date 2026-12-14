# Sprint 3 Plan — Reach (SSR/SEO, category facet, price controls)

**Date:** 2026-12-14
**Status:** Executed 2026-12-14 — F10 (commit `193aded`), F5 (`da5fdd7`), F4 (`8ac17f0`); all gates green (lint, i18n guard, check 0/0, 171 unit tests, 18 e2e, Cloudflare build)
**Scope:** Roadmap items F10 (SSR/load-function data fetching + SEO) and F5 (category browsing — UI slice), plus the now-unblocked F4 UI slice (price sort & price-range controls), as sequenced in [ROADMAP.md](../ROADMAP.md) §4 (sprint 3). Zero backend work required — every API capability this plan consumes is live-deployed (colruyt-scraper `be1fa11`, verified 2026-12-14).
**Verification basis:** every file reference and route fact below was confirmed against the current code (commit `2d56802`) and the live API. Backend facts: `GET /categories` (18 categories with counts), `topCategoryId` exact-match filter, `sort=priceAsc|priceDesc`, inclusive `minPrice`/`maxPrice` — all on `GET /products`, all live.
**Predecessor:** [SPRINT_2_PLAN.md](./SPRINT_2_PLAN.md) — executed 2026-12-13 (T2, T1, F6); the backend category plan was executed in colruyt-scraper (`be1fa11`).

---

## 1. Scope summary

| #   | Roadmap ID | Item                                    | Effort | Backend? |
| --- | ---------- | --------------------------------------- | ------ | -------- |
| 1   | F10        | Load functions + SSR + meta/OG tags     | M–L    | no       |
| 2   | F5         | Category facet on the products page     | M      | no       |
| 3   | F4 (part)  | Price sort options + price-range filter | S      | no       |

F10 is scheduled first: it establishes the load-function data flow and the complete URL-param parsing for the products page. F5 and F4 then layer their controls onto that final flow instead of being rewritten by F10 afterwards. This honors the roadmap's guiding order **T2 before F10** — T2 (sprint 2) already made every component hold route-scoped `$state`, so load functions only need to seed it.

---

## 2. Work items

### 2.1 F10 — Load functions, SSR and SEO

Verified current state:

- No `+page.ts` load functions exist anywhere today. The only route options files are `src/routes/account/+page.ts` and `src/routes/auth/callback/+page.ts`, both `export const ssr = false`.
- All list/detail data is fetched client-side in `onMount` (post-sprint-2, into route-scoped `$state`): `ProductsBrowser.svelte:23` (products page), `promotions/+page.svelte:29`, `products/[slug]/+page.svelte:25` (`fetchProduct()`), `promotions/[slug]/+page.svelte` (`fetchPromotion()`).
- The Cloudflare adapter is configured inline in `vite.config.ts` (`sveltekit({ adapter: adapter() })`); SSR is on by default.
- `src/routes/+layout.ts` already awaits `waitLocale()` for both environments but gates locale detection and `initAuth()` behind `browser` — so server renders fall back to `en`, and auth stays client-only. No change needed there for SSR to work.
- `ProductsBrowser.svelte:149-152` has a hardcoded `<svelte:head>` ("Colruyt products" + an English meta description); neither detail page has any head content.

Tasks:

1. **`src/routes/products/+page.ts`** — load function parsing the full products-page param set from `url.searchParams`: `page`, `pageSize`, `searchValue`, `includeUnavailable`, `sort` (and, once §2.2/§2.3 land, `topCategoryId`, `minPrice`, `maxPrice` — define the param set once here). Fetch the first page server-side with SvelteKit's `fetch` against `PUBLIC_API_BASE_URL` and return `{ products, total, params }`. Return gracefully on fetch failure (`error: true` in the returned data) instead of throwing a 500 — the page's sprint-2 error state renders and its retry refetches client-side.
2. **Seed `ProductsBrowser`** — accept an optional `initial` prop (products, total, params) from the route's `data`; skip the `onMount` URL-parsing and fetch when it is present. All client-side behavior (search, sort, toggle, pagination via `persistFiltersInUrl`) stays exactly as it is — F10 moves only the **initial** fetch server-side.
3. **`src/routes/promotions/+page.ts`** — same pattern for the first promotions page (`sort` param only).
4. **Detail pages** — `products/[slug]/+page.ts` and `promotions/[slug]/+page.ts` fetch by `params.slug` in the load function; the page component reads `data.product` / `data.promotion` instead of fetching in `onMount` (keep the client-side fetch functions for the retry buttons; the not-found branches keep comparing against the literal `'Product not found'` / `'Promotion not found'` messages).
5. **SEO head tags**:
   - Product detail: `<title>{product.LongName} — Colruyt</title>`, meta description (localized key with `{name}`/price interpolation), Open Graph `og:title`, `og:description`, `og:image` (`safeImageUrl(product.squareImage)`), `og:type="product"`.
   - Promotion detail: same shape with `promotion.promotionTexts[0]?.text` / product thumbnail.
   - Products list: move the hardcoded head block into locale keys (`page.products.seoTitle`, `page.products.seoDescription`) in `en`/`fr`/`nl` — born compliant with the i18n CI guard.
6. **Leave the personal pages alone** — `account` and `auth/callback` stay `ssr = false` as today; `favourites` and `shopping-list` depend on localStorage, so they keep rendering their empty/loading state server-side and hydrate. No load functions for them.
7. **i18n/SSR caveat to validate, not solve:** server HTML renders in the fallback locale (`en`); the browser then applies the user's locale after hydration. That is acceptable for crawlers and link previews (consistent `en`), but it means a flash of English for `fr`/`nl` users on first paint. Server-side locale negotiation (Accept-Language or a cookie in the layout load) is an explicit follow-up, out of scope.
8. **E2e:** add a spec with `test.use({ javaScriptEnabled: false })` asserting that `/products` renders product cards and a product detail renders its name in the server HTML — the definitive SSR proof. All existing e2e must stay green after hydration (client behavior unchanged).

**Done when:** first paint shows content with JS disabled, detail pages carry title/description/OG tags, search/pagination/sort still work after hydration, and the full gate set is green.

### 2.2 F5 — Category facet on the products page

The backend is live: `GET /categories` returns `{ total, categories: [{ topCategoryId, topCategoryName, productCount }] }` (18 categories today), and `GET /products?topCategoryId=<id>` filters server-side, composing with `search`, `isAvailable`, `favourites` and `sort`.

Tasks:

1. **API helper** — `src/lib/api/categories.ts` with a `Category` interface and `getCategories()` mirroring the style of `src/lib/api/me.ts` (typed fetch against `PUBLIC_API_BASE_URL`). Categories are small and stable — fetch once per products-page mount (optionally module-level cache; no persistence).
2. **Chips row in `ProductsBrowser`** — a horizontally scrollable chip row above the grid: an "All" chip plus one chip per category (`topCategoryName`; show `productCount` as a subtle suffix). Selecting a chip sets `topCategoryId` state, resets to page 1, persists the param via `persistFiltersInUrl`, and refetches. "All" clears the param (remove it from the URL, don't send `topCategoryId=`). Highlight the selected chip.
3. **Load-function param** — forward `topCategoryId` through the §2.1 load function so a shared/bookmarked URL with a category renders correctly on the server.
4. **i18n** — `page.products.allCategories` ("All"), `page.products.categories` (visually-hidden row label) in `en`/`fr`/`nl`. Category names come from the API in a single language (the scraper stores one name per row) — render them as-is.
5. **E2e** — click a chip, assert the request URL contains `topCategoryId`, the URL param persists after reload, and the selected chip is highlighted.

A `/categories` overview page remains an explicit non-goal for this sprint (ROADMAP F5 says "and/or"); decide after the facet ships.

**Done when:** filtering by category works from the UI, survives reload via the URL, renders server-side for shared URLs, and composes with search/availability/sort.

### 2.3 F4 (part) — Price sort and price-range controls

The backend is live: `sort=priceAsc|priceDesc` orders by the newest basic price, and inclusive `minPrice`/`maxPrice` filter on the same (products without a basic price are excluded when a range is given).

Tasks:

1. **Sort options** — extend the products sort `Select` with `priceAsc` / `priceDesc` values using the backend's exact values; new locale keys `sort.priceLowToHigh` / `sort.priceHighToLow` (`en`/`fr`/`nl`). Keep the existing `asc`/`desc` options unchanged.
2. **Price range** — two small number inputs (min/max) in the controls area. Apply on Enter/blur, debounced like search; clear the param when empty. Persist via `persistFiltersInUrl` (`minPrice`/`maxPrice`), reset to page 1 on change. Consider the interaction with the availability toggle: an empty result with a narrow range must show the "no results" state, not the spinner (existing branch already handles `savedSearchValue`; extend the condition to any active filter).
3. **Forward both params** through the §2.1 load function.
4. **E2e** — select price sort, `waitForResponse` on `sort=priceAsc`, then assert the rendered `price-tag` values are non-decreasing down the grid (parse the `€` text as floats).

**Done when:** the products page can sort by price, filter by an inclusive price range, both persist in the URL and render server-side for shared URLs, and compose with category/availability/search.

---

## 3. Suggested order & rationale

```
F10 → F5 → F4
```

- **F10 first:** it defines the load function, the complete URL-param contract (including the params F5/F4 will add — declare them in the plan's §2.1 param set up front), and the seeded-component pattern. Doing it last would rewrite controls that just landed.
- **F5 second:** the category facet is the headline feature of the sprint and the main consumer of the new `GET /categories` endpoint.
- **F4 last:** smallest slice, assembles on the same chip/controls area and param plumbing.

Within F10, land list pages and detail pages as separate PRs (different risk profiles: hydration behavior vs. head tags).

---

## 4. Verification gates (run per PR and before closing the sprint)

| Gate               | Command          |
| ------------------ | ---------------- |
| Prettier + ESLint  | `pnpm lint`      |
| i18n guard         | `pnpm lint:i18n` |
| Type check         | `pnpm check`     |
| Unit tests         | `pnpm test:run`  |
| E2e smoke          | `pnpm test:e2e`  |
| Build (Cloudflare) | `pnpm build`     |

Additionally:

- JS-disabled pass: `/products`, a product detail, a promotion detail render real content from server HTML (the new e2e covers this).
- Manual pass: first paint with throttled network (content, not spinner), category chips (select, reload, compose with search), price sort/range, dark mode, all three languages for the new keys (chips row label, sort options, SEO strings render in `en` server-side by design).
- Hydration check: no console errors after hydration; client fetches only fire on user interaction, not on load (guard against double-fetching — the seeded path must skip the `onMount` fetch).

---

## 5. Out of scope (explicitly deferred)

- `/categories` overview page — decide after the facet ships (ROADMAP F5 "and/or").
- Server-side locale negotiation (Accept-Language / locale cookie) for SEO — follow-up; server HTML stays `en` this sprint.
- Sitemap.xml / robots.txt — separate SEO follow-up once detail pages are server-rendered.
- Changes page SSR (accordion products are personal filter state — stays client-side), favourites/shopping-list SSR (localStorage-bound).
- F11 offline caching, T5 e2e Auth0, T6 analytics decision — later sprints per ROADMAP §4.
