# UI Design

## Overview

The UI is built with **Tailwind CSS v4** and the **Flowbite** / **flowbite-svelte** component library, styled to match the Colruyt/Colruit brand (orange/red accent) with full **dark mode** support.

---

## Design System

### Styling Stack

| Tool                             | Purpose                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `tailwindcss` (v4)               | Utility-first CSS, imported via `@import 'tailwindcss'` in `src/app.css`                         |
| `flowbite` / `flowbite-svelte`   | Prebuilt UI components (Card, Modal, Button, Badge, Navbar, PaginationNav, Toast, Spinner, etc.) |
| `flowbite-svelte-icons`          | Icon set (outline/solid) used throughout                                                         |
| `@tailwindcss/typography`        | Prose styling plugin                                                                             |
| `@flowbite-svelte-plugins/chart` | Price history charts                                                                             |

**Config:** `tailwind.config.ts` registers the `flowbite/plugin` and scans `flowbite-svelte` for class usage. `src/app.css` wires up the Tailwind v4 `@source` directives and dark mode variant:

```css
@import 'tailwindcss';
@plugin '@tailwindcss/typography';
@plugin 'flowbite/plugin';

@source "../node_modules/flowbite-svelte/dist";
@source "../node_modules/flowbite-svelte-icons/dist";
@source "../node_modules/@flowbite-svelte-plugins/chart/dist";

@custom-variant dark (&:where(.dark, .dark *));
```

### Color Palette

Custom `primary` scale (orange/coral, overrides flowbite-svelte default) defined in `tailwind.config.ts`:

| Shade | Hex       |
| ----- | --------- |
| 50    | `#FFF5F2` |
| 100   | `#FFF1EE` |
| 200   | `#FFE4DE` |
| 300   | `#FFD5CC` |
| 400   | `#FFBCAD` |
| 500   | `#FE795D` |
| 600   | `#EF562F` |
| 700   | `#EB4F27` |
| 800   | `#CC4522` |
| 900   | `#A5371B` |

**Semantic colors used ad-hoc (via Flowbite `color` props):**

- `red` — discount badges, remove/destructive actions
- `orange` — promotions, "TOP promo", secondary CTAs
- `green` — add-to-list actions, "New" / bio badges
- `light` / `gray` — neutral surfaces, quantity steppers

**Dark mode:** Enabled via `darkMode: 'selector'` (class-based, toggled with the Flowbite `DarkMode` component in the navbar). Nearly every text/background utility has a `dark:` variant (e.g. `text-gray-900 dark:text-white`, `bg-gray-100 dark:bg-gray-700`).

---

## Layout

### Shell (`src/routes/+layout.svelte`)

```
┌───────────────────────────────────────────┐
│ Navbar (fixed, z-20)                       │
│  logo | nav links | DarkMode toggle | lang │
├───────────────────────────────────────────┤
│                                             │
│  <main> page content (mt-20, p-8)          │
│                                             │
├───────────────────────────────────────────┤
│ Footer (sitemap type)                      │
│  copyright | GitHub icon                   │
└───────────────────────────────────────────┘
  [Scroll-to-top pill button, bottom-right, appears after 200px scroll]
  [Toast stack, fixed top-right, animated with flip/fly]
```

- **Navbar:** `flowbite-svelte` `Navbar`/`NavBrand`/`NavUl`/`NavLi`, `fixed` positioned, white/`slate-600` background, shadow.
- **Footer:** `Footer` with `footerType="sitemap"`, gray background, GitHub `FooterIcon`.
- **Notifications:** Toasts rendered from the `notification` store, stacked with `svelte/animate` `flip` + `svelte/transition` `fly`.

---

## Component Patterns

### Cards (`ProductCard`, `PromotionCard`, `SkeletonCard`)

All three share the same visual shape for grid consistency:

- Flowbite `Card`, `p-8`, `relative` positioning for absolutely-placed badges.
- Fixed-size centered image container (`120px × 120px`).
- Hover lift: `transition-transform duration-200 ease-in-out hover:scale-105` (product cards).
- Absolutely positioned corner badges: `.new` / `.bio` (top-left, dark slate background), `.top-promo` (top-left), favourite button (top-right), promo info (bottom-left/right).
- Price/discount shown via Flowbite `Badge` (`color="red"` for markdown %, `color="orange"` for promo labels).
- `SkeletonCard` mirrors the same layout with `animate-pulse` gray blocks as a loading placeholder — used while data fetches.

### Grid Layout (`ProductsOverview`)

Responsive card grid:

```html
<div
	class="grid grid-flow-row auto-rows-max gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
></div>
```

Breakpoints scale from 2 columns (mobile) up to 6 columns (2xl desktop).

### Pagination

- Flowbite `PaginationNav` with custom `prevContent`/`nextContent` snippets (arrow icons + `sr-only` labels).
- "Showing X to Y of Z entries" summary text (i18n via `pagination.*` keys), shown above and below the grid.
- `/products/+page.svelte` and `/favourites/+page.svelte` additionally sync page state to the URL via `replaceState` (no history entry, shareable/bookmarkable pagination).

### Loading / Empty States (`StateDisplay`)

Shared component for consistent loading/empty UX:

- **Loading:** centered `Spinner` + optional text, `animate-pulse`, `min-height: 200px` via `.loading-state` grid.
- **Empty:** centered message, same min-height container, no spinner.
- Used by `ProductsOverview`, `/promotions`, `/favourites` instead of duplicating markup per page.

### Modals (`FilterPopup`, `FilterManagerPopup`, `EditFilterPopup`)

- Flowbite `Modal` with `form` mode and `onaction({ action, data })` callback pattern (native `FormData`, no manual `bind:value` per field where avoidable).
- `size="xs"`, vertical `Label`/`Input`/`Select` stack with `space-y-6` / `space-y-2`.
- Inline validation errors surfaced via a red `Label` above the fields.
- Conditional fields based on a `filterType` toggle (`percentage` vs `category`).

### Shopping List Controls (`ShoppingListControls`)

- Stateless "add" CTA (`color="green"`, cart icon) when quantity is 0.
- Once added, swaps to a pill stepper: minus (`color="light"`) — count — plus (`color="light"`) — trash (`color="red"`), all `size="xs"` circular (`pill`) buttons.
- Secondary orange "add multi-pack" button appears when a P2 (multi-buy) quantity applies.
- Triggers toast notifications (`notify(...)`) on add for user feedback.

### Buttons

Convention across the app:

- `pill` for icon-only / stepper buttons.
- `color="red"` — destructive or discount-related.
- `color="orange"` — promotions.
- `color="green"` — positive/add actions.
- `color="light"` — neutral secondary actions.
- `cursor-pointer` explicitly added (Flowbite defaults don't always set it).

---

## Iconography

`flowbite-svelte-icons`, outline variant for default state, solid variant for "active/filled" state (e.g. `HeartOutline` ↔ `HeartSolid` for favourites). Icons sized via Tailwind (`h-4 w-4`, `h-6 w-6`, etc.) to match surrounding text/button size.

---

## Accessibility Notes

- Icon-only buttons include `aria-label` (favourite toggle, shopping list stepper, share button, pagination arrows).
- Pagination prev/next include visually-hidden `sr-only` text alongside icons.
- Images use descriptive `alt` text (product/promotion name).

---

## Internationalization

All user-facing copy goes through `svelte-i18n` (`$_('key')`), with translations in `src/locales/{en,fr,nl}.json`. UI components should never hardcode display strings (see `docs/I18N.md` for translation key conventions).

---

## Extending the Design

When adding new UI:

1. Reuse existing Flowbite components before writing custom CSS.
2. Match the established card/grid/badge/button conventions above for visual consistency.
3. Always add a `dark:` variant alongside light-mode Tailwind classes.
4. Add a `SkeletonCard`-style placeholder for any new async data view.
5. Route all copy through `svelte-i18n` translation keys.
