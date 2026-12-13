# Documentation Index

Technical documentation for **Colruyt UI**, a SvelteKit application for browsing Colruyt products, promotions, and price changes, with favourites and a promotion-aware shopping list.

For setup, scripts, and deployment, see the top-level [README.md](../README.md).

## Sections

| Doc                                                | Covers                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [ARCHITECTURE.md](./ARCHITECTURE.md)               | Svelte stores (state management), persistence strategy, local component state (runes)          |
| [COMPONENTS.md](./COMPONENTS.md)                   | File-based routing, route-by-route behavior, layout, navigation, PWA/service worker            |
| [LOCAL_STORAGE.md](./LOCAL_STORAGE.md)             | Raw `localStorage` data shapes (shopping list, favourites, filters) for backend ingestion      |
| [PRICING.md](./PRICING.md)                         | Promotion and P2 (multi-buy) pricing engine (`src/lib/pricing.ts`) used by the shopping list   |
| [UI_DESIGN.md](./UI_DESIGN.md)                     | Design system, Tailwind/Flowbite conventions, component visual patterns, accessibility         |
| [I18N.md](./I18N.md)                               | `svelte-i18n` setup, usage, and adding new languages                                           |
| [TECH_DEBT_PLAN.md](./TECH_DEBT_PLAN.md)           | Technical-debt audit (2026-12-13) and phased restructuring/CSS roadmap                         |
| [plan/EXECUTION_PLAN.md](./plan/EXECUTION_PLAN.md) | Prioritized execution plan with agent assignments (sprints, dependencies, acceptance criteria) |

## Best Practices

- Keep each doc scoped to its concern — cross-reference instead of duplicating content.
- Update the relevant doc in the same change that adds a route, store, or component.
- Prefer accurate, minimal updates over rewriting whole sections.
