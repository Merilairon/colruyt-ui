# Local Storage Data Reference

This document describes the raw shape of data the frontend persists in the browser's
`localStorage`. It is intended for the **backend project**, which needs to accept/import
this data (e.g. via a sync or migration endpoint) to reconstruct a user's shopping list,
favourites list, and "interesting changes" (price/category) filters.

**Update:** the frontend now also syncs this data with the `colruyt-scraper` backend's
`/api/me/*` endpoints for signed-in users (see `docs/ARCHITECTURE.md#auth0--backend-sync`).
Guest (signed-out) users still use `localStorage` exactly as described below; the shapes
below are unchanged and are also what's sent to/received from `/api/me/shopping-list`,
`/api/me/favourites`, and `/api/me/filters`.

## Overview

| localStorage key | Feature                       | Source file                   | Default when unset                      |
| ---------------- | ----------------------------- | ----------------------------- | --------------------------------------- |
| `shoppingList`   | Shopping list                 | `src/stores/shoppingList.ts`  | `[]`                                    |
| `favourites`     | Favourites list               | `src/stores/favourite.ts`     | `[]`                                    |
| `filters`        | "Interesting changes" filters | `src/stores/filters.ts`       | see [Default filters](#default-filters) |
| `cookieConsent`  | Cookie/storage consent choice | `src/stores/cookieConsent.ts` | see [`cookieConsent`](#cookieconsent)   |

All four keys store a **raw `JSON.stringify`'d value** directly (no wrapper object, no
versioning, no timestamps). Reading them back is a plain `JSON.parse`.

---

## `shoppingList`

Array of items a user has added to their shopping list, keyed by product ID.

```typescript
interface ShoppingListItem {
	productId: string; // matches a product's `productId` in the product catalog
	quantity: number; // integer >= 1; items are removed from the array when quantity would be <= 0
}

type ShoppingListStorage = ShoppingListItem[];
```

**Example:**

```json
[
	{ "productId": "1234567", "quantity": 2 },
	{ "productId": "7654321", "quantity": 1 }
]
```

**Invariants (enforced client-side, useful for backend validation):**

- **Unique `productId`** — at most one entry per `productId`; adding an existing product
  increments its `quantity` instead of duplicating the entry.
- **`quantity` is always a positive integer** — an item with `quantity <= 0` is removed
  from the array rather than stored with a zero/negative value.
- Empty list is represented as `[]`, not `null` or a missing key.

---

## `favourites`

Array of favourited product IDs.

```typescript
type FavouritesStorage = string[]; // each entry is a `productId`
```

**Example:**

```json
["1234567", "7654321"]
```

**Invariants:**

- Plain array of strings, no duplicates expected (toggled via add/remove, not append-only).
- Empty list is represented as `[]`, not `null` or a missing key.

---

## `filters`

Array of "interesting changes" filter definitions used on the price-changes view. A
filter is **either** a percentage-range filter **or** a category filter — never both.

```typescript
interface ChangeFilter {
	filterName: string; // user-defined display label, unique per filter
	fromPercentage?: number; // present for percentage-range filters (e.g. -100 to 0)
	toPercentage?: number; // present for percentage-range filters (e.g. -100 to 0)
	category?: string; // present for category filters instead of the percentage fields
}

type FiltersStorage = ChangeFilter[];
```

**Example:**

```json
[
	{ "filterName": "-100% to -50%", "fromPercentage": -100, "toPercentage": -50 },
	{ "filterName": "Fruits", "category": "Fruits" }
]
```

**Invariants:**

- `fromPercentage <= toPercentage` when both are present (enforced by the UI on create/edit).
- Array order is meaningful — it reflects display/accordion order, and is directly
  reorderable by the user (swap adjacent entries).
- Filter type is inferred by field presence: if `category` is set, it's a category filter;
  otherwise it's treated as a percentage-range filter.

### Default filters

If the `filters` key is absent, the frontend initializes it with:

```json
[
	{ "filterName": "-100% to -50%", "fromPercentage": -100, "toPercentage": -50 },
	{ "filterName": "-50% to -25%", "fromPercentage": -50, "toPercentage": -25 },
	{ "filterName": "-25% to 0%", "fromPercentage": -25, "toPercentage": 0 }
]
```

---

## `cookieConsent`

Records the user's cookie/storage consent decision from the `CookieBanner` component. This
key is itself considered "necessary" storage (recording consent), so it is written before
the banner is dismissed regardless of the user's choice.

```typescript
interface CookieConsent {
	necessary: true; // always true; necessary storage cannot be declined
	analytics: boolean; // opt-in flag for a future analytics category (currently unused)
	decided: boolean; // false until the user has made an explicit choice
}
```

**Example:**

```json
{ "necessary": true, "analytics": false, "decided": true }
```

**Invariants:**

- `necessary` is always `true`.
- The banner (`src/lib/components/CookieBanner.svelte`) is shown whenever `decided` is
  `false`, including on first visit before any key exists in `localStorage`.
- Not synced to the backend — this is a local-only, per-browser preference.

---

## Notes for backend ingestion

- **No user/session identifier is embedded** in any of these payloads — `localStorage` is
  scoped per-browser-origin, so the backend must associate an external user/session ID
  when accepting a sync payload.
- **No schema versioning** is currently stored alongside the data. If the frontend shape
  changes, older stored payloads may lack newer optional fields (e.g. a `filters` entry
  without `category` predates category filters).
- `productId` is always a `string` on the frontend, even though catalog IDs are numeric —
  do not assume/convert to a numeric type without confirming with the product catalog API.
- See `@/home/baetensjan/Projects/colruyt-ui/docs/ARCHITECTURE.md` for how these values are
  read/written on the frontend (Svelte stores), and `@/home/baetensjan/Projects/colruyt-ui/docs/PRICING.md`
  for how `fromPercentage`/`toPercentage` filters relate to promotion pricing.
