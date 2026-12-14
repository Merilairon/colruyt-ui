# Documentation Index

Technical documentation for **Colruyt UI**, a SvelteKit application for browsing Colruyt products, promotions, and price changes, with favourites and a promotion-aware shopping list.

For setup, scripts, and deployment, see the top-level [README.md](../README.md).

## Sections

| Doc                                                                        | Covers                                                                                                                                            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ARCHITECTURE.md](./ARCHITECTURE.md)                                       | Svelte stores (state management), persistence strategy, local component state (runes)                                                             |
| [COMPONENTS.md](./COMPONENTS.md)                                           | File-based routing, route-by-route behavior, layout, navigation, PWA/service worker                                                               |
| [LOCAL_STORAGE.md](./LOCAL_STORAGE.md)                                     | Raw `localStorage` data shapes (shopping list, favourites, filters) for backend ingestion                                                         |
| [PRICING.md](./PRICING.md)                                                 | Promotion and P2 (multi-buy) pricing engine (`src/lib/pricing.ts`) used by the shopping list                                                      |
| [UI_DESIGN.md](./UI_DESIGN.md)                                             | Design system, Tailwind/Flowbite conventions, component visual patterns, accessibility                                                            |
| [I18N.md](./I18N.md)                                                       | `svelte-i18n` setup, usage, and adding new languages                                                                                              |
| [TECH_DEBT_PLAN.md](./TECH_DEBT_PLAN.md)                                   | Technical-debt audit (2026-12-13) and phased restructuring/CSS roadmap                                                                            |
| [ROADMAP.md](./ROADMAP.md)                                                 | Next improvements and new features (post tech-debt cycle), with priorities and open decisions                                                     |
| [plan/SPRINT_1_PLAN.md](./plan/SPRINT_1_PLAN.md)                           | Sprint 1 execution plan (T3, T4, F3, T7, F4 frontend) with verified file references                                                               |
| [plan/SPRINT_2_PLAN.md](./plan/SPRINT_2_PLAN.md)                           | Sprint 2 execution plan (T2, T1, F6) with verified file references                                                                                |
| [BACKEND_CATEGORY_IMPLEMENTATION.md](./BACKEND_CATEGORY_IMPLEMENTATION.md) | colruyt-scraper work for category support (F5): category params, categories endpoint, swagger leftovers — written to be moved to the backend repo |

## Best Practices

- Keep each doc scoped to its concern — cross-reference instead of duplicating content.
- Update the relevant doc in the same change that adds a route, store, or component.
- Prefer accurate, minimal updates over rewriting whole sections.
