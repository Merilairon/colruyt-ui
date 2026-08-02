# State Management

## Store Overview

All global state uses **Svelte Stores** with **svelte-persisted-store** for localStorage persistence.

## Stores

### filters.ts

**Location:** `src/stores/filters.ts`

Persisted array of price change filter configurations.

```typescript
interface Filter {
	filterName: string;
	fromPercentage?: number;
	toPercentage?: number;
	category?: string;
}

const filters = persisted<Filter[]>('filters', [
	{ filterName: '-100% to -50%', fromPercentage: -100, toPercentage: -50 },
	{ filterName: '-50% to -25%', fromPercentage: -50, toPercentage: -25 },
	{ filterName: '-25% to 0%', fromPercentage: -25, toPercentage: 0 }
]);
```

**Usage:**

- `$filters` - Reactive access in components
- `filters.set(newArray)` - Replace all
- `filters.update(fn)` - Transform existing

**Persistence Key:** `filters` (localStorage)

---

### favourite.ts

**Location:** `src/stores/favourite.ts`

Persisted array of favourite product IDs.

```typescript
const favourites = persisted<string[]>('favourites', []);
```

**Usage:**

- `$favourites` - Reactive array of product IDs
- `favourites.update(fn)` - Add/remove IDs

**Methods:**

```typescript
// Toggle favourite
favourites.update((favs) => (favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]));
```

**Persistence Key:** `favourites` (localStorage)

---

### products.ts

**Location:** `src/stores/products.ts`

In-memory writable store for current product list.

```typescript
const products = writable<any[]>([]);
```

**Usage:**

- `$products` - Current page products
- `products.set(data.products)` - Replace on fetch

**Note:** Not persisted - only holds current page data.

---

### promotions.ts

**Location:** `src/stores/promotions.ts`

In-memory writable store for current promotions list.

```typescript
const promotions = writable<any[]>([]);
```

**Usage:**

- `$promotions` - Current page promotions
- `promotions.set(data.promotions)` - Replace on fetch

**Note:** Not persisted - only holds current page data.

---

### shoppingList.ts

**Location:** `src/stores/shoppingList.ts`

Persisted array of shopping list items (manually synced to `localStorage`, not via `svelte-persisted-store`).

```typescript
interface ShoppingListItem {
	productId: string;
	quantity: number;
}

const shoppingList = writable<ShoppingListItem[]>(initialValue);
```

**API:**

- `addToShoppingList(productId, quantity?)` - Adds or increments quantity (default 1)
- `removeFromShoppingList(productId)` - Removes an item entirely
- `setShoppingListQuantity(productId, quantity)` - Sets exact quantity; removes item if `quantity <= 0`

**Usage:** `$shoppingList` - Reactive array, consumed by `ShoppingListControls` and `/shopping-list`

**Persistence Key:** `shoppingList` (localStorage)

---

### notification.ts

**Location:** `src/stores/notification.ts`

In-memory writable store for toast notifications.

```typescript
interface Toast {
	id: number;
	message: string;
	timeoutId: ReturnType<typeof setTimeout>;
}

const toasts = writable<Toast[]>([]);
```

**API:**

- `notify(message, durationMs?)` - Pushes a toast, auto-dismissed after `durationMs` (default 4000ms)
- `dismiss(id)` - Removes a toast and clears its timeout

**Usage:** `$toasts` in `+layout.svelte` renders the toast stack; `notify(...)` called from `ShoppingListControls` on add-to-list.

**Note:** Not persisted - transient UI feedback only.

---

## Local Component State

Routes use Svelte 5 **runes** for local state:

| Rune        | Purpose                             |
| ----------- | ----------------------------------- |
| `$state`    | Reactive local variables            |
| `$derived`  | Computed values                     |
| `$effect`   | Side effects (fetch, subscriptions) |
| `$bindable` | Two-way props                       |

**Example from `/products/+page.svelte`:**

```typescript
let pageSize = 60;
let helper = $state({ start: 1, end: pageSize, page: 1, total: 100 });
let includeUnavailable = false;
let savedSearchValue = $state('');
let selectedSortValue = $state('desc');

let paginationData = $derived(() => {
	const totalPages = Math.ceil(helper.total / pageSize);
	// ...
});
```

## State Flow Diagram

```
User Action
     │
     ▼
┌─────────────┐
│  Component  │───▶ $effect / event handler
└─────────────┘
     │
     ▼
┌─────────────┐     ┌─────────────┐
│   Fetch     │────▶│   Store     │
│  (API)      │     │  .set()     │
└─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  Components │◀─── Reactive ($store)
                    │  Re-render  │
                    └─────────────┘
```

## Persistence Strategy

| Store                 | Persisted | Storage                               | Survives Refresh |
| --------------------- | --------- | ------------------------------------- | ---------------- |
| filters               | ✅        | localStorage + backend when signed in | Yes              |
| favourites            | ✅        | localStorage + backend when signed in | Yes              |
| shoppingList          | ✅        | localStorage + backend when signed in | Yes              |
| products              | ❌        | memory                                | No               |
| promotions            | ❌        | memory                                | No               |
| notification (toasts) | ❌        | memory                                | No               |

## Auth0 + Backend Sync

`filters`, `favourites`, and `shoppingList` are wrapped with `createSyncedStore` (`src/stores/syncedStore.ts`), which adds backend synchronisation on top of the existing localStorage-backed stores **without changing their public API** (`$store`, `.set`, `.update`, and the helper functions still work exactly as before).

- **Guest mode** (not signed in): behaves exactly as documented above - localStorage only.
- **Signed in** (`src/lib/auth/auth.ts`, backed by `@auth0/auth0-spa-js`): on login, the store fetches the user's backend data (`/api/me/shopping-list`, `/api/me/favourites`, `/api/me/filters` - see the `colruyt-scraper` backend's `docs/auth0.md`). If the backend has no data yet but localStorage does, the local data is pushed once (migration); otherwise the backend value replaces the local one. From then on, every local mutation is also `PUT` to the backend (optimistic - the local store updates first).
- **Sign out**: sync stops; whatever is currently in the local store/localStorage is kept as-is for guest mode.
- Login/logout UI lives in the navbar (`src/routes/+layout.svelte`); the OAuth redirect is completed in `src/routes/auth/callback/+page.svelte`.
- The backend base URL and Auth0 tenant config are read from `PUBLIC_API_BASE_URL`, `PUBLIC_AUTH0_DOMAIN`, `PUBLIC_AUTH0_CLIENT_ID`, `PUBLIC_AUTH0_AUDIENCE` (see `.env.example`).

## Best Practices

1. **Use persisted stores** for user preferences (filters, favourites)
2. **Use in-memory stores** for transient server data (product lists)
3. **Use local `$state`** for UI-only state (modals, form inputs, pagination)
4. **Use `$derived`** for computed pagination data
5. **Avoid cross-store dependencies** - keep stores independent
