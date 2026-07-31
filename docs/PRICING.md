# Pricing Engine

## Overview

**Location:** `src/lib/pricing.ts`

Pure, framework-agnostic functions that compute the effective unit price of a product, accounting for active promotions and "P2" (buy-in-quantity) pricing. Used by `ShoppingListControls.svelte` and the `/shopping-list` page to price cart lines consistently.

---

## Core Types

```typescript
type PriceSource = 'promotion' | 'p2' | 'basic';

interface EffectivePrice {
  unitPrice: number;
  source: PriceSource;
  promotion?: Promotion;
  benefit?: PriceBenefit;
}

interface CartLine {
  productId: string;
  product: PricedProduct;
  quantity: number;
}
```

- `PriceBenefit` — a promotion tier: either a flat `benefitAmount` (cents) or a `benefitPercentage`, gated by `minLimit`/`maxLimit` quantity.
- `Promotion` — has an active date range and a list of `benefits` (tiers).
- `ProductPrice` — `basicPrice` plus optional P2 fields (`quantityPrice`, `quantityPriceQuantity`).

> Promotions and P2 pricing never apply to the same product in practice, so `getEffectivePrice` checks promotions first and only falls back to P2.

---

## Key Functions

### `isPromotionActive(promotion, now?)` / `getActivePromotions(product, now?)` / `hasActivePromotion(product, now?)`

Filter a product's promotions to those currently within `activeStartDate`–`activeEndDate`.

### `getEffectivePrice(product, quantity, options?)`

Resolves the unit price for a given quantity:

1. For each active promotion, pick the highest qualifying tier (`selectBenefit`) for the given `promotionQuantity` (defaults to `quantity`) and apply it.
2. If no promotion applies, check P2 pricing (`getP2Quantity` / `quantityPrice`) — applies once `quantity` reaches the P2 threshold.
3. Otherwise falls back to `basicPrice`.

```typescript
const effective = getEffectivePrice(product, 3, { promotionQuantity: 5 });
// { unitPrice: 1.49, source: 'promotion', promotion, benefit }
```

### `getPromotionQuantities(lines, now?)`

Sums cart quantities **per promotion ID** across all cart lines. This supports "mix and match" promotions that span several products — the combined quantity (not a single product's quantity) determines which tier applies.

### `getP2Quantity(price)`

Parses `quantityPriceQuantity` (string) into a number, or `undefined` if not a P2 offer.

### `getP2Gap(product, quantity)`

Returns `{ needed }` — how many more units are required to reach the P2 threshold — or `undefined` if already met/not applicable. Used to render "add N more for the multi-buy price" prompts.

### `getPromotionGap(product, getPromotionQuantity, now?)`

Finds the closest not-yet-reached promotion tier across a product's active promotions and returns `{ promotion, benefit, needed }` (the fewest additional units needed to unlock a discount). `getPromotionQuantity` is typically `(id) => promotionQuantities.get(id)` from `getPromotionQuantities`.

---

## Usage in the Shopping List

`src/routes/shopping-list/+page.svelte`:

1. Builds `CartLine[]` from the `shoppingList` store + fetched product data.
2. Computes `promotionQuantities` once via `getPromotionQuantities(cartLines)`.
3. For each line: `getEffectivePrice`, `getPromotionGap`, and `getP2Gap` derive the price, savings badge, and "add N more" upsell prompts.
4. Aggregates `subtotal`, `totalSavings`, and `total` across all lines.

`src/lib/components/ShoppingListControls.svelte` uses `getP2Quantity` alone to offer a quick "add multi-pack quantity" button on product/promotion cards.

---

## Testing

Unit tests: `src/lib/pricing.test.ts` — covers promotion tier selection, mix-and-match quantity aggregation, P2 fallback, and gap calculations.
