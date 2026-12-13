# Routing

## Overview

File-based routing via **SvelteKit** in `src/routes/`.

---

## Route Structure

```
src/routes/
├── +layout.svelte          # Root layout (navbar, footer, theme)
├── +page.svelte            # Home (/)
├── products/
│   ├── +page.svelte        # Product list (/products)
│   └── [slug]/
│       └── +page.svelte    # Product detail (/products/[slug])
├── promotions/
│   ├── +page.svelte        # Promotions list (/promotions)
│   └── [slug]/
│       └── +page.svelte    # Promotion detail (/promotions/[slug])
├── favourites/
│   └── +page.svelte        # Favourites (/favourites)
├── changes/
│   └── +page.svelte        # Price changes (/changes)
└── shopping-list/
    └── +page.svelte        # Shopping list / cart (/shopping-list)
```

---

## Route Details

### / (Home) - `+page.svelte`

**Components:** `FilterPopup`, `FilterManagerPopup`, `ProductsOverview`

**State:**

- `activeFilter` - Index of selected filter
- `formModal` - Add filter modal
- `managerModal` - Manage filters modal

**Behavior:**

- Filter buttons from `$filters` store
- Click filter → updates `activeFilter` → `ProductsOverview` re-fetches
- "Add new filter" / "Manage filters" buttons open modals

---

### /products - `products/+page.svelte`

**Features:**

- Full product listing with search, sort, pagination
- URL-synced pagination (uses `replaceState`)
- Category filter from URL params
- Availability toggle

**State (Runes):**

```typescript
let pageSize = 60;
let helper = $state({ start: 1, end: pageSize, page: 1, total: 100 });
let includeUnavailable = false;
let savedSearchValue = $state('');
let selectedSortValue = $state('desc');
let searchValue = $state('');
let activeCategory = $state('');
```

**Derived:**

```typescript
let paginationData = $derived(() => { ... });
let paginationStatus = $derived(() => { ... });
```

**Effects:**

- `$effect` - Fetch on page/sort/search/category change
- Debounced search (500ms)

**API:**

```
GET /api/products
  ?page={page}&size={pageSize}
  &search={search}
  &sortBy={sortBy}&sortOrder={sortOrder}
  &category={category}
  &includeUnavailable={bool}
```

---

### /products/[slug] - `products/[slug]/+page.svelte`

**Features:**

- Product detail view
- Price history chart
- Share button
- Favourite toggle

**Params:**

```typescript
// params.slug from route
const slug = $derived($page.params.slug);
```

---

### /promotions - `promotions/+page.svelte`

**Features:**

- Paginated promotions list
- Search, sort, pagination
- Skeleton loaders

**State:** Similar to products page

**API:**

```
GET /api/promotions
  ?page={page}&size={pageSize}
  &search={search}
  &sortBy={sortBy}&sortOrder={sortOrder}
```

---

### /promotions/[slug] - `promotions/[slug]/+page.svelte`

**Features:**

- Promotion detail
- Valid dates
- Products in promotion
- Share button

---

### /favourites - `favourites/+page.svelte`

**Features:**

- Paginated favourite products
- Fetches via API with favourite IDs
- Empty state when no favourites

**State:**

```typescript
let pageSize = 60;
let helper = $state({ page: 1, total: 100 });
let filteredProducts = $state([]);
```

**API:**

```
GET /api/products
  ?page={page}&size={pageSize}
  &favourites={comma,separated,ids}
```

**Pagination:** Flowbite `PaginationNav` (same pattern as `/products` and `/promotions`)

---

### /changes - `changes/+page.svelte`

**Features:**

- Accordion of saved filters (from `$filters` store)
- Each accordion shows `ProductsOverview` with filter criteria
- "Add new change filter" / "Manage filters" buttons

**State:**

- `formModal` - Add filter modal
- `managerModal` - Manage filters modal

---

### /shopping-list - `shopping-list/+page.svelte`

**Features:**

- Cart-style table of items added via `ShoppingListControls`
- Per-line effective pricing (promotion / P2 / basic) via `#lib/pricing.ts`
- "Add N more" upsell prompts when a promotion or P2 tier is almost reached
- Subtotal, total savings, and total summary

**State:**

```typescript
let productsById: Record<string, Product> = $state({});
let promotionsById: Record<string, Promotion> = $state({});
let initialLoadDone = $state(false);
```

**Derived:**

- `cartLines` - `CartLine[]` built from the `shoppingList` store + fetched product data
- `promotionQuantities` - combined quantities per promotion (`getPromotionQuantities`)
- `lineItems` - per-line effective price, gap prompts, and totals
- `subtotal`, `totalSavings`, `total`

**API:**

```
GET /api/products?page=1&size={n}&favourites={comma,separated,ids}
GET /api/promotions/{id}   # fetched per-promotion to obtain full `benefits`
```

See `docs/PRICING.md` for the pricing engine used to compute line prices.

---

## Layout

### +layout.svelte

**Provides:**

- Navbar (navigation, dark mode toggle, locale selector)
- Footer (copyright, GitHub link)
- Scroll-to-top button (appears after 200px scroll)
- Service Worker registration (PWA)
- Global styles import

**Global State:**

```typescript
let activeUrl = $derived($page.url.pathname);
let hideSpeedDial = $state(true);
```

---

## Navigation

### Navbar Links

| Route            | Label (i18n)            |
| ---------------- | ----------------------- |
| `/products`      | `page.products.nav`     |
| `/changes`       | `page.changes.nav`      |
| `/promotions`    | `page.promotions.nav`   |
| `/favourites`    | `page.favourites.nav`   |
| `/shopping-list` | `page.shoppingList.nav` |

### Programmatic Navigation

```typescript
import { goto, replaceState } from '$app/navigation';

// Client-side navigation
goto('/products/abc-123');

// Replace URL without history entry (used in pagination)
replaceState(`/products?page=${page}`);
```

---

## Parameters

### params/integer.ts

**Location:** `src/params/integer.ts`

Validates route params as integers.

```typescript
export function match(param: string) {
	return /^\d+$/.test(param);
}
```

**Usage:** In route params (e.g., `page` parameter)

---

## Data Loading

### Server vs Client

| Route                | Loading           |
| -------------------- | ----------------- |
| `/` (home)           | Client-side (CSR) |
| `/products`          | Client-side (CSR) |
| `/products/[slug]`   | Client-side (CSR) |
| `/promotions`        | Client-side (CSR) |
| `/promotions/[slug]` | Client-side (CSR) |
| `/favourites`        | Client-side (CSR) |
| `/changes`           | Client-side (CSR) |
| `/shopping-list`     | Client-side (CSR) |

**Note:** All routes use client-side fetching via `$effect` in `+page.svelte`. No `+page.server.ts` files currently.

---

## Prerendering

**Config:** `vite.config.ts` uses `adapter-cloudflare`

**Current:** No explicit prerender config. All routes dynamic (CSR).

**To enable prerendering** for static routes:

```typescript
// In +page.ts or +layout.ts
export const prerender = true;
```

---

## PWA / Service Worker

**Registration:** In `+layout.svelte` `onMount`:

```typescript
if ('serviceWorker' in navigator) {
	navigator.serviceWorker.register('/service-worker.js');
}
```

**Files:**

- `static/service-worker.js` - SW logic
- `static/manifest.json` - PWA manifest
- `static/.well-known/gpc.json` - Global Privacy Control
