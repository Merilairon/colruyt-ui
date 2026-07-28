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
favourites.update(favs => 
  favs.includes(id) 
    ? favs.filter(f => f !== id) 
    : [...favs, id]
);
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

## Local Component State

Routes use Svelte 5 **runes** for local state:

| Rune | Purpose |
|------|---------|
| `$state` | Reactive local variables |
| `$derived` | Computed values |
| `$effect` | Side effects (fetch, subscriptions) |
| `$bindable` | Two-way props |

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

| Store | Persisted | Storage | Survives Refresh |
|-------|-----------|---------|------------------|
| filters | ✅ | localStorage | Yes |
| favourites | ✅ | localStorage | Yes |
| products | ❌ | memory | No |
| promotions | ❌ | memory | No |

## Best Practices

1. **Use persisted stores** for user preferences (filters, favourites)
2. **Use in-memory stores** for transient server data (product lists)
3. **Use local `$state`** for UI-only state (modals, form inputs, pagination)
4. **Use `$derived`** for computed pagination data
5. **Avoid cross-store dependencies** - keep stores independent