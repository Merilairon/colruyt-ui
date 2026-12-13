# Colruyt UI

A modern, feature-rich web application that provides an enhanced browsing experience for Colruyt products and promotions. Built with SvelteKit and Svelte 5, it offers filtering, searching, favourites, dark mode, and multilingual support — all deployable to Cloudflare Pages.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Development](#development)
- [Building](#building)
- [Testing](#testing)
- [Linting & Formatting](#linting--formatting)
- [Project Structure](#project-structure)
- [Internationalization (i18n)](#internationalization-i18n)
- [Deployment](#deployment)
- [Further Documentation](#further-documentation)
- [Contributing](#contributing)

---

## Features

- 🛒 Browse and search Colruyt **products** and **promotions**
- 🔍 Advanced **filtering** and **sorting** on product lists
- ❤️ **Favourites** — save products for quick access
- 🛍️ **Shopping list** with automatic promotion / multi-buy (P2) pricing
- 🌙 **Dark mode** toggle
- 🌐 **Multilingual** — Dutch (NL), French (FR), and English (EN)
- ⚡ **Skeleton loaders** and lazy-loaded images for fast perceived performance
- 📱 **Progressive Web App (PWA)** support for offline use
- 🔗 **Social sharing** for products and promotions
- ♿ Accessibility-first UI

---

## Tech Stack

| Layer         | Technology                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| Framework     | [SvelteKit 2](https://kit.svelte.dev) + [Svelte 5](https://svelte.dev)                                          |
| Language      | TypeScript                                                                                                      |
| Styling       | [Tailwind CSS 4](https://tailwindcss.com)                                                                       |
| UI Components | [Flowbite Svelte](https://flowbite-svelte.com)                                                                  |
| Testing       | [Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com/docs/svelte-testing-library/intro) |
| Linting       | [ESLint](https://eslint.org) + [Prettier](https://prettier.io)                                                  |
| Deployment    | [Cloudflare Pages](https://pages.cloudflare.com)                                                                |

---

## Prerequisites

Make sure you have the following installed before getting started:

- **Node.js** 20 or newer recommended
- **pnpm** 10 or newer (the repository is pnpm-only: lockfile, workspace config, and scripts all assume pnpm)

Verify your versions:

```bash
node --version
pnpm --version
```

---

## Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Merilairon/colruyt-ui.git
   cd colruyt-ui
   ```

2. **Install dependencies:**

   ```bash
   pnpm install
   ```

---

## Development

Start the local development server with hot-module replacement:

```bash
pnpm dev
```

The app will be available at `http://localhost:5173` by default.

To automatically open it in your browser:

```bash
pnpm dev -- --open
```

To run TypeScript type-checking alongside development (in a second terminal):

```bash
pnpm check:watch
```

---

## Building

Create an optimized production build:

```bash
pnpm build
```

Preview the production build locally before deploying:

```bash
pnpm preview
```

> **Note:** The build targets Cloudflare via `@sveltejs/adapter-cloudflare` (configured in `vite.config.ts`), so `vite build` is deterministic across platforms. If you need to target a different deployment environment, update the adapter there. See [SvelteKit adapters](https://kit.svelte.dev/docs/adapters) for more information.

---

## Testing

Run the test suite using Vitest:

```bash
# Run tests once
pnpm test

# Run tests with an interactive UI
pnpm test:ui
```

Tests are co-located with the source files under `src/` and follow the `*.test.ts` / `*.spec.ts` naming convention. The test environment is JSDOM with `@testing-library/svelte` for component testing.

---

## Linting & Formatting

Check for lint and formatting issues:

```bash
pnpm lint
```

Auto-fix formatting issues with Prettier:

```bash
pnpm format
```

Run TypeScript / Svelte type-checking:

```bash
pnpm check
```

---

## Project Structure

```
colruyt-ui/
├── src/
│   ├── lib/
│   │   ├── components/       # Reusable Svelte components
│   │   │   ├── EditFilterPopup.svelte
│   │   │   ├── FilterPopup.svelte
│   │   │   ├── FilterManagerPopup.svelte
│   │   │   ├── ProductCard.svelte
│   │   │   ├── ProductsOverview.svelte
│   │   │   ├── PromotionCard.svelte
│   │   │   ├── Share.svelte
│   │   │   ├── ShoppingListControls.svelte
│   │   │   ├── SkeletonCard.svelte
│   │   │   └── StateDisplay.svelte
│   │   ├── debounce.ts       # Debounce helper (used for search inputs)
│   │   ├── i18n.ts           # i18n initialisation
│   │   ├── pricing.ts        # Promotion / P2 pricing engine (see docs/PRICING.md)
│   │   ├── slugify.ts        # URL slug helpers
│   │   └── index.ts          # Library exports
│   ├── locales/              # Translation files (en, fr, nl)
│   ├── params/               # SvelteKit parameter matchers
│   ├── routes/               # File-based routing
│   │   ├── +layout.svelte    # Root layout (Navbar, Footer, theme)
│   │   ├── +page.svelte      # Home page (promotions/products overview)
│   │   ├── products/         # Product list and detail pages
│   │   ├── promotions/       # Promotion list and detail pages
│   │   ├── favourites/       # Saved favourites page
│   │   ├── changes/          # Price changes page
│   │   └── shopping-list/    # Shopping list / cart page
│   ├── stores/               # Svelte stores (filters, favourites, shoppingList, notification, …)
│   ├── app.css               # Global styles
│   └── app.html              # HTML shell
├── static/                   # Static assets (favicon, images, PWA manifest)
├── svelte.config.js          # SvelteKit configuration
├── tailwind.config.ts        # Tailwind CSS configuration
├── vite.config.ts            # Vite configuration
├── vitest.config.ts          # Vitest configuration
└── package.json
```

---

## Internationalization (i18n)

The application supports three languages out of the box:

| Code | Language          |
| ---- | ----------------- |
| `nl` | Dutch             |
| `fr` | French            |
| `en` | English (default) |

Translation files are located in `src/locales/`. The active locale can be switched from the navigation bar. Adding a new language requires:

1. Creating a new JSON file in `src/locales/` (e.g., `de.json`).
2. Registering the locale in `src/lib/i18n.ts`.

---

## Deployment

This project can be deployed to **Cloudflare Pages**. The deployment target is pinned to Cloudflare via `@sveltejs/adapter-cloudflare`, so builds are deterministic on any platform.

To deploy manually:

1. Build the project:

   ```bash
   pnpm build
   ```

2. Deploy the generated output to Cloudflare Pages using the Cloudflare dashboard or the [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/).

For automatic deployments, connect the repository to a Cloudflare Pages project and set the following build settings:

| Setting                | Value                      |
| ---------------------- | -------------------------- |
| Build command          | `pnpm build`               |
| Build output directory | `.svelte-kit/cloudflare`   |

---

## Further Documentation

In-depth technical docs live in [`docs/`](./docs/DOCUMENTATION.md):

| Doc                                       | Covers                                                            |
| ----------------------------------------- | ----------------------------------------------------------------- |
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | State management (Svelte stores), persistence, runes              |
| [AUTH0.md](./docs/AUTH0.md)               | Authentication, refresh tokens, and Auth0 dashboard configuration |
| [COMPONENTS.md](./docs/COMPONENTS.md)     | Routing, route behavior, layout, navigation                       |
| [PRICING.md](./docs/PRICING.md)           | Promotion and multi-buy (P2) pricing engine                       |
| [UI_DESIGN.md](./docs/UI_DESIGN.md)       | Design system, styling conventions, accessibility                 |
| [I18N.md](./docs/I18N.md)                 | Internationalization setup and usage                              |

---

## Contributing

Contributions are welcome! To get started:

1. Fork the repository and create a feature branch:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes, ensuring they pass all checks:

   ```bash
   pnpm lint && pnpm check && pnpm test:run
   ```

3. Commit your changes with a descriptive message and open a pull request against `main`.

Please keep PRs focused on a single concern and include a clear description of what was changed and why.
