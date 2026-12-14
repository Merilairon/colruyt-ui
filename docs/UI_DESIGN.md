# UI Design

## Overview

The UI is built with **Tailwind CSS v4** and the **Flowbite** / **flowbite-svelte** component library, styled to match the Colruyt/Colruit brand (orange/coral accent) with full **dark mode** support.

---

## Design System

### Styling Stack

| Tool                             | Purpose                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `tailwindcss` (v4)               | Utility-first CSS, imported via `@import 'tailwindcss'` in `src/app.css`                          |
| `@tailwindcss/vite`              | The single Tailwind compile pipeline (Vite plugin in `vite.config.ts`; there is no PostCSS setup) |
| `flowbite` / `flowbite-svelte`   | Prebuilt UI components (Card, Modal, Button, Badge, Navbar, PaginationNav, Toast, Spinner, etc.)  |
| `flowbite-svelte-icons`          | Icon set (outline/solid) used throughout                                                          |
| `@tailwindcss/typography`        | Prose styling plugin                                                                              |
| `@flowbite-svelte-plugins/chart` | Price history charts                                                                              |

`src/app.css` is the **single source of truth** for the design system. It imports Tailwind, registers the plugins, points the class scanner at the Flowbite component packages, defines the dark-mode variant, and declares every color token:

```css
@import 'tailwindcss';
@plugin '@tailwindcss/typography';
@plugin 'flowbite/plugin';

@source '../node_modules/flowbite-svelte/dist';
@source '../node_modules/flowbite-svelte-icons/dist';
@source '../node_modules/@flowbite-svelte-plugins/chart/dist';

@custom-variant dark (&:where(.dark, .dark *));

@theme {
	/* brand + semantic color tokens, see below */
}
```

There is no `tailwind.config.ts`: Tailwind 4 is CSS-first and a JS config is only loaded through an explicit `@config` directive, which this project does not use. Build-time styling runs through `@tailwindcss/vite` only — there is no PostCSS config and no `autoprefixer`.

### Brand Palette

The custom `primary` scale (orange/coral, overriding flowbite-svelte's default blue) lives in the `@theme` block of `src/app.css`:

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

### Semantic Tokens

On top of the brand scale, `@theme` defines semantic aliases. **Components reference the semantic names, never raw palette colors**, so a rebrand only edits `app.css`:

| Token family | Maps to     | Used for                                             |
| ------------ | ----------- | ---------------------------------------------------- |
| `accent-*`   | `primary-*` | Brand highlights: prices, promo accents, "TOP" label |
| `danger-*`   | `red-*`     | Errors, destructive actions, offline state           |
| `success-*`  | `green-*`   | Add-to-list, "New" / bio indicators, online state    |

Example utilities in markup: `text-accent-500` (brand-highlighted prices), `text-danger-600 dark:text-danger-400` (error text), `bg-success-500` (online dot).

**Flowbite `color` props** (`color="red"`, `color="orange"`, `color="green"`, `color="light"`, …) keep Tailwind's color names: the prop type is a closed union that cannot take token names. Treat `red` as danger, `orange` as accent, and `green` as success in those props.

### Dark Mode

Class-based dark mode, defined once in `app.css` via `@custom-variant dark` and toggled with the Flowbite `DarkMode` component in the navbar. Repeated light/dark pairings are extracted into named utilities in `app.css` instead of being hand-paired on each element:

| Utility         | Replaces                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `text-surface`  | `text-gray-900 dark:text-white`                                                                                          |
| `text-muted`    | `text-gray-700 dark:text-gray-300`                                                                                       |
| `price-tag`     | Yellow in-store shelf price label: `bg-yellow-200 text-gray-900` light, `bg-yellow-300 text-gray-900` dark               |
| `loading-state` | the shared grid-centered loading/empty box (used by `StateDisplay`, `ProductsOverview`, and the product/promotion pages) |

The page canvas sits on the `<body>` (`src/app.html`): `bg-gray-50 dark:bg-gray-900`. Cards are white (`gray-800` in dark) so they read as shelf tiles against it.

### Utility Conventions

- No component carries a scoped `<style>` block; all styling is Tailwind utilities, `@theme` tokens, or the named utilities in `app.css`.
- Prefer a named `@utility` in `app.css` when the same light/dark pairing or pattern repeats across components; add `dark:` variants inline only for one-off cases.
- Flowbite components' own internal dark handling is untouched by the utilities above.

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

- **Navbar:** `flowbite-svelte` `Navbar`/`NavBrand`/`NavUl`/`NavLi`, `fixed` positioned, white background (gray-900 in dark) with a `border-b` and `shadow-sm`.
- **Footer:** `Footer` with `footerType="sitemap"`, gray background with `border-t`, GitHub `FooterIcon`.
- **Notifications:** Toasts rendered from the `notification` store, stacked with `svelte/animate` `flip` + `svelte/transition` `fly`.

---

## Component Patterns

### Cards (`ProductCard`, `PromotionCard`, `SkeletonCard`)

All three share the same visual shape for grid consistency:

- Flowbite `Card`, `p-4`, `relative` positioning for absolutely-placed chips; hover lifts the card (`hover:-translate-y-1 hover:shadow-lg`) instead of scaling it.
- Product image sits on a light tile: `mx-auto mb-4 flex h-32 w-32 items-center justify-center rounded-xl bg-gray-100 p-2` (`dark:bg-gray-700/50`), with a gentle `group-hover:scale-105` zoom on the tile.
- Names are left-aligned and clamped (`line-clamp-3 min-h-15 text-sm font-semibold`) so prices align across the grid via `mt-auto`.
- **Prices are the primary signal** and sit on the yellow `price-tag` utility (shelf-label metaphor): `<span class="price-tag rounded-md px-2 py-1 text-base font-bold tabular-nums">€…</span>`. Unit/quantity prices use `text-accent-700 dark:text-accent-300`.
- Price-change badges encode direction: rises use Flowbite `color="red"` (danger), drops use `color="green"` (success); zero/absent changes render no badge. Discount amounts on promotion cards use `color="red"`.
- Absolutely positioned chips stack top-left (`New` accent chip, bio icon chip on success green, promotion chip on accent); the favourite toggle is a top-right light pill with a `text-danger-500` solid heart when active.
- `SkeletonCard` mirrors the same layout with `animate-pulse` gray blocks plus a yellow price-tag-shaped block as a loading placeholder — used while data fetches.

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
- `/products/+page.svelte` builds a fresh `URL` from `page.url` (SvelteKit 3 exposes it readonly) and passes it to `goto(..., { shallow, replace, state })`, keeping pagination URL-driven without history churn.

### Loading / Empty States (`StateDisplay`)

Shared component for consistent loading/empty UX:

- **Loading:** centered `Spinner` + optional text, `animate-pulse`, in the shared `loading-state` utility box (grid-centered, `min-height: 200px`).
- **Empty:** centered message, same container, no spinner.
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
- `color="primary"` — brand CTAs (accept cookies, add filter, active filter chips). Primary button labels carry `font-semibold` while on `primary-700`.
- `color="red"` — destructive or discount-related (semantic: danger).
- `color="orange"` — promotions (semantic: accent).
- `color="green"` — positive/add actions, and price-drop badges (semantic: success).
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

### Contrast Audit (re-run 2026-12-13, sprint 1 / T4 closure)

WCAG AA requires 4.5:1 for normal text, 3:1 for large text (≥18.66px bold / 24px). Ratios re-measured after the sprint-1 changes (countdown badges, availability toggle, token darkening), computed from the theme values resolved in the built CSS (Tailwind v4 oklch tokens, `app.css` hex tokens):

| Pairing                                                     | Ratio         | Verdict            |
| ----------------------------------------------------------- | ------------- | ------------------ |
| `price-tag` gray-900 on yellow-200 / yellow-300 (dark)      | 15.25 / 13.42 | Pass AA            |
| `text-surface` / `text-muted` on white (light)              | 17.75 / 10.31 | Pass AA            |
| White on gray-900 (`text-surface`, dark)                    | 17.75         | Pass AA            |
| `text-muted` (gray-300) on gray-900 (dark)                  | 12.06         | Pass AA            |
| `text-accent-300` on gray-900 (accent text, dark)           | 13.22         | Pass AA            |
| `text-success-300` / `text-danger-400` on gray-900 (dark)   | 12.69 / 6.14  | Pass AA            |
| `text-success-700` on white (savings, light)                | 4.94          | Pass AA            |
| `text-danger-600` on white (errors, light)                  | 4.76          | Pass AA            |
| `text-accent-700` on white (accent text, light)             | 4.93          | Pass AA (was 3.70) |
| White on `primary-700` (primary buttons, light)             | 4.93          | Pass AA (was 3.70) |
| White on `primary-600` (buttons dark / accent badges)       | 4.66          | Pass AA (was 3.48) |
| Countdown badge yellow-800 on yellow-100 (light, new in F3) | 6.40          | Pass AA            |
| Countdown badge yellow-300 on yellow-900 (dark, new in F3)  | 6.57          | Pass AA            |

Closure notes (T4, 2026-12-13):

1. ~~Use `accent-700`/`accent-800` for small accent text; keep `accent-500` for large/decorative prices.~~ **Closed:** the price moved to the `price-tag` utility (15.25 / 13.42), and the primary/accent scale was darkened at the token level so `accent-700` text on white passes at normal size (4.93) without call-site changes.
2. ~~For dark mode, shift muted/danger/success text or darken the surface.~~ **Closed:** the dark canvas is gray-900; `text-muted` resolves to gray-300 (12.06), dark success/danger pairs pass (12.69 / 6.14).
3. ~~Primary button labels: darker backgrounds or bold/large labels.~~ **Closed:** white on `primary-700` is 4.93 (light) and 4.66 on `primary-600` (dark), so button labels pass AA at normal size; `font-semibold` labels remain a style choice, no longer a workaround.

The `primary-600`–`900` tokens are deliberately darker than the raw brand orange; `500` keeps the bright tone for decorative use (rings, accents without text). The comment block in `app.css` records this tradeoff. Any future rebrand must keep white-on-600/700 ≥ 4.5:1.

---

## Internationalization

All user-facing copy goes through `svelte-i18n` (`$_('key')`), with translations in `src/locales/{en,fr,nl}.json`. UI components should never hardcode display strings (see `docs/I18N.md` for translation key conventions).

---

## Extending the Design

When adding new UI:

1. Reuse existing Flowbite components before writing custom CSS.
2. Use semantic tokens (`accent-*`, `danger-*`, `success-*`) in utilities instead of raw palette colors; a rebrand must only touch `app.css`.
3. Use the named pairings (`text-surface`, `text-muted`, `loading-state`) instead of re-adding `dark:` pairs inline; add a new `@utility` in `app.css` if a pairing repeats.
4. Do not add scoped `<style>` blocks; express styling with utilities and justify any exception in a code comment.
5. Add a `SkeletonCard`-style placeholder for any new async data view.
6. Route all copy through `svelte-i18n` translation keys.
