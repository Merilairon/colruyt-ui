# Backend Implementation Plan — Category Support (ROADMAP F5) + Swagger Leftovers

**Date:** 2026-12-13
**Status:** Proposed — ready to execute (this file was written in the colruyt-ui repo and is intended to be moved to / live in the colruyt-scraper repo)
**Scope:** The colruyt-scraper work needed to unblock and complete category browsing ([ROADMAP.md F5](https://github.com/Merilairon/colruyt-ui/blob/main/docs/ROADMAP.md)) in the colruyt-ui frontend, plus two small leftovers folded in because they touch the same routes.
**Verification basis:** every claim below was verified against colruyt-scraper commit `fd6c798` and the live frontend behavior (colruyt-ui commit `a2af1fd`).

---

## 1. Current state (verified 2026-12-13)

- **The data model already carries categories.** Every `Product` row has non-optional `topCategoryId` and `topCategoryName` columns (`src/models/Product.ts`). There is **no** `Category` table or association — the taxonomy is denormalized onto products, so a category list must be derived (distinct over products), not selected from a table. **No schema migration is needed for anything in this plan.**
- **No route reads a category.** `GET /products/changes` (`src/routes/products.ts:24-94`) destructures only `{ size, page, fromPerc, toPerc }`; `GET /products` (`src/routes/products.ts:95-176`) filters on `isAvailable`/`search`/`favourites` only.
- **This is a live bug, not just missing groundwork:** the frontend already sends `&category=<free text>` to `/products/changes` for category-type "interesting changes" filters (colruyt-ui `src/lib/components/ProductsOverview.svelte`), and the backend silently ignores it — those filters show all price drops in the default percentage range instead of the chosen category. The frontend carries an interim client-side filter (case-insensitive substring match against `topCategoryName`, per fetched page) until **item 1** below ships; it is removed once the backend param exists.
- **Both list routes filter in memory** over the cached full product list (`getAllProducts()` → `get("products")`), so category filtering is a cheap array filter in the same style as the existing `isAvailable` filter — no query-layer changes.
- **Swagger** is generated from the route files' JSDoc (`swagger-jsdoc`, `apis: routes/*.js`), so every new param needs a matching `@param` or it will not appear in `/api/docs/`.
- **Tests:** Jest + supertest route tests exist (`src/__tests__/products.route.test.ts`) with the cache, node-cron, sequelize and database modules mocked and a `makeProduct()` factory — extend that style.

---

## 2. Work items (in priority order)

### Item 1 — `category` param on `GET /products/changes` (fixes the live no-op)

The frontend contract already exists: it sends free text (e.g. `Fruits`). Match it — do not introduce an id-based param here.

- Destructure `category` from `req.query`.
- When present, filter `productsWithDecreases` by **case-insensitive substring match on `topCategoryName`** (same semantics as the frontend's interim `matchesCategory`, so behavior is identical when the client-side filter is removed):

  ```ts
  const categoryQuery = (category as string | undefined)?.toLowerCase().trim();
  const productsWithDecreases = allProducts
  	.filter(/* existing percentage filter */)
  	// add, chained:
  	.filter((p: Product) =>
  		!categoryQuery ? true : (p.topCategoryName ?? '').toLowerCase().includes(categoryQuery)
  	)
  	.sort(/* existing sort */);
  ```

- `total` must reflect the filtered set (it already does if the filter runs before pagination).
- JSDoc: add `@param {string} [category] - Optional free-text category filter, matched case-insensitively against the product's top category name.` to the `/changes` block.

**Done when:** `/api/products/changes?category=<x>&size=...` returns only products whose `topCategoryName` contains `<x>` (any case), and the param shows in `/api/docs/`.

### Item 2 — category filter on `GET /products`

For the sprint-3 products-page facet, prefer the stable id over free text:

- Add `topCategoryId` to the destructure; when present, filter `productsToFilter` by exact match on `p.topCategoryId` **before** the search/isAvailable logic (or compose with them — the filter must apply in both the favourites branch and the normal branch; simplest is to apply it to `allProducts` before the branch, since it is orthogonal to favourites/search/availability).
- Optionally also accept free-text `category` with the same substring semantics as item 1 for symmetry — nice to have, not required by the UI plan.
- JSDoc: `@param {string} [topCategoryId] - Optional category filter (exact topCategoryId match).`

**Done when:** `/api/products?topCategoryId=<id>` composes with `search`, `isAvailable`, `favourites` and `sort`, and the total reflects the filtered set.

### Item 3 — `GET /categories` list endpoint

- New `src/routes/categories.ts` returning the distinct taxonomy from the cached products:

  ```ts
  router.get('/', async (_req, res) => {
  	const allProducts = await getAllProducts();
  	const byId = new Map<
  		string,
  		{ topCategoryId: string; topCategoryName: string; productCount: number }
  	>();
  	for (const p of allProducts) {
  		if (!p.topCategoryId) continue;
  		const entry = byId.get(p.topCategoryId);
  		if (entry) entry.productCount += 1;
  		else
  			byId.set(p.topCategoryId, {
  				topCategoryId: p.topCategoryId,
  				topCategoryName: p.topCategoryName,
  				productCount: 1
  			});
  	}
  	res.json({
  		total: byId.size,
  		categories: [...byId.values()].sort((a, b) =>
  			a.topCategoryName.localeCompare(b.topCategoryName)
  		)
  	});
  });
  ```

  (If `getAllProducts` stays private to `products.ts`, either export it or move it to a shared util — pick whichever matches the codebase's taste; it is currently module-private.)

- Mount in `src/server.ts`: `app.use("/api/categories", categoryRoute);` next to the other routes.
- JSDoc block for swagger (`@name GET /categories`, no params).
- Response shape (what the frontend facet will consume): `{ total: number, categories: Array<{ topCategoryId: string, topCategoryName: string, productCount: number }> }`.

**Done when:** `GET /api/categories` returns every distinct `topCategoryId`/`topCategoryName` with counts, sorted by name, and appears in `/api/docs/`.

### Item 4 — document the existing `sort` param (sprint-1 leftover)

`GET /products`'s `sort` param works but is missing from the route's JSDoc, so `/api/docs/` omits it. Add to both list-route JSDoc blocks where applicable:

```
@param {string} [sort=desc] - Sort by basic price-change percentage: "asc" = biggest drops first, "desc" = biggest increases first.
```

(For `/changes` no `sort` param exists — nothing to document there.)

### Item 5 (optional, defer if sprint 3 stays small) — price sort and price-range filter on `GET /products`

The deferred slice of colruyt-ui's F4: `sort=priceAsc|priceDesc` (by `prices[0].basicPrice`) and `minPrice`/`maxPrice` params (inclusive range on the same). Only if it fits naturally in the same PR; otherwise a separate follow-up. Same JSDoc and test obligations.

---

## 3. Tests

Extend `src/__tests__/products.route.test.ts` (and add `categories.route.test.ts` for item 3), following the existing mocked-cache + supertest style:

1. **changes + category:** a seeded cache with products in two `topCategoryName` groups and BASIC price changes; `GET /products/changes?category=fruits` returns only the matching group, and `total` equals the filtered count (not the unfiltered one).
2. **changes + category case-insensitivity:** `category=FRUITS` matches `topCategoryName: "Fruits en groenten"`.
3. **changes without category:** unchanged behavior (regression guard).
4. **products + topCategoryId:** exact-match filter composes with `search` and `isAvailable` (seed accordingly); `total` reflects the filter.
5. **products + topCategoryId + favourites:** the filter applies inside the favourites branch too.
6. **categories endpoint:** distinct ids, correct counts, sorted by name, `total` matches.

---

## 4. Acceptance & verification

- `npm test` green (existing route tests untouched in behavior).
- `/api/docs/` shows `category` on `/changes`, `topCategoryId` on `/products`, the new `/categories` route, and `sort` on `/products`.
- Spot-check against the live data once deployed: `curl "$API/api/products/changes?category=<known-topCategoryName-fragment>&size=5"` returns only matching products.
- **Frontend follow-up (colruyt-ui, after deployment):** remove the interim `matchesCategory` client-side filter and `src/lib/category.ts` (its test too), and point `ProductsOverview` at the server-side behavior — this is tracked on the UI side; nothing to do in this repo beyond shipping items 1-3.

## 5. Out of scope

- Any schema/model change — none is needed; `topCategoryId`/`topCategoryName` already exist on every product.
- Localizing category names (the scraper stores a single language per product row).
- The UI facet/chips themselves — that is colruyt-ui sprint 3 (F5) work, blocked on items 2-3 here.
