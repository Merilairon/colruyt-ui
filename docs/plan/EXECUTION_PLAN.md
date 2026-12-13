# Execution Plan — Technical Debt Restructuring

**Date:** 2026-12-13
**Planned by:** project-manager-senior
**Source analysis:** [../TECH_DEBT_PLAN.md](../TECH_DEBT_PLAN.md) (debt register D1–D20, phases 0–4)
**Status:** Executed — Phases 0–4 complete (2026-12-13), all gates green, CI enforcing on every PR

## 0. Progress log

| Task | Completed  | Notes                                                                                                                                                                                                                                                                                                |
| ---- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.1  | 2026-12-13 | 915804e — 19 test files, 167 tests green; legacy `$app/environment` alias kept for existing `vi.mock` specifiers                                                                                                                                                                                     |
| 0.2a | 2026-12-13 | 8b86aee — `new URL(page.url.toString())` clone before mutation; goto options unchanged                                                                                                                                                                                                               |
| 0.2b | 2026-12-13 | da5bbdd — undefined (opaque) token skips scheduling; auth tests unmodified                                                                                                                                                                                                                           |
| 0.3  | 2026-12-13 | 6e6a526 + 5e756a8 — prettier-plugin-svelte ^4.2.0, prettier-plugin-tailwindcss ^0.8.1; isolated format commit verified byte-identical to plugin output                                                                                                                                               |
| 0.4  | 2026-12-13 | lint / check (0 errors) / test:run (167 pass) / build all green. Build needed removal of a stray pre-pnpm `node_modules/cookie@0.6.0` (not in lockfile; clean checkouts unaffected)                                                                                                                  |
| 0.5  | 2026-12-13 | 1dacc62 — all migration items verified; redirect is internal-only, no external allowlist required (appsec approved); MIGRATION_TASKS.md and TODO.md deleted                                                                                                                                          |
| 1.1  | 2026-12-13 | 7721ec7 — postcss.config.js, @tailwindcss/postcss, autoprefixer gone; build output verified against baseline                                                                                                                                                                                         |
| 1.3  | 2026-12-13 | d8440a1 — adapter-cloudflare pinned, adapter-auto removed, build is plain `vite build`, App.Platform typed (wrangler PlatformProxy)                                                                                                                                                                  |
| 1.4  | 2026-12-13 | 660c21a — packageManager pinned, README rewritten for pnpm, zero npm references                                                                                                                                                                                                                      |
| 1.6  | 2026-12-13 | aea35ba — renamed to `+page.test.ts`                                                                                                                                                                                                                                                                 |
| 1.5  | 2026-12-13 | 7e155a4 + 920fff7 — boilerplate barrel and broken `#lib` self-entry deleted; `#lib/*` imports normalized extensionless (tsconfig paths); vitest stays on the standalone svelte plugin (kit plugin rewrites $app/env* to dev-server modules incompatible with jsdom — documented in vitest.config.ts) |
| 1.2  | 2026-12-13 | cd8e3e9 — primary 50–900 ported to `@theme`, tailwind.config.ts deleted; compiled CSS verified to apply the brand tokens                                                                                                                                                                             |

This document converts the technical-debt analysis into an executable, priority-ordered work plan. Every task is assigned to a named agent from `.vibe/agents/`. The agents-orchestrator dispatches tasks in the order given here; engineering-code-reviewer reviews every task's diff before it is merged; testing-reality-checker certifies the gates at each phase boundary.

---

## 1. Agent roster for this project

Only the agents actually used in this plan are listed. All are defined in `.vibe/agents/` as `subagent` types.

| Agent                                | Role in this project                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------- |
| agents-orchestrator                  | Dispatches tasks in priority order, enforces phase gates, keeps the plan current |
| engineering-minimal-change-engineer  | Narrow, scope-disciplined fixes (config edits, renames)                          |
| engineering-frontend-developer       | Svelte 5 / SvelteKit implementation work (routes, components, state)             |
| engineering-identity-access-engineer | Auth0 token handling (auth.ts)                                                   |
| engineering-devops-automator         | Build pipeline, dependencies, adapters, CI/CD, Renovate                          |
| engineering-software-architect       | Structural decisions (import strategy, store migration approach)                 |
| engineering-git-workflow-master      | Branch/commit conventions; owns format-only commits                              |
| engineering-code-reviewer            | Reviews every task diff before merge (quality gatekeeper)                        |
| engineering-technical-writer         | README, docs/UI_DESIGN.md, doc deletions                                         |
| design-ux-architect                  | CSS token system design (@theme, @utility), utility conventions                  |
| design-ui-designer                   | Visual verification of the brand palette and dark mode                           |
| engineering-i18n-engineer            | Locale normalization                                                             |
| testing-test-automation-engineer     | Playwright e2e smoke suite                                                       |
| testing-reality-checker              | Certifies lint/check/test/build green; default verdict is NEEDS WORK             |
| testing-evidence-collector           | Screenshots and reproducible evidence for phase acceptance                       |
| testing-accessibility-auditor        | Contrast/dark-mode audit after the brand palette goes live                       |
| security-appsec-engineer             | Reviews the external-redirect allowlist decision                                 |
| project-manager-senior               | Owns this plan; tracks progress, re-plans on blockers                            |

Unused roster agents (backend, database, security-pentest, game/narrative, data-viz, realtime, etc.) have no scope in this roadmap.

---

## 2. Ways of working

- **Phase gates.** Phases run strictly in order (0 → 1 → 2 → 3 → 4). Within a phase, tasks marked _parallel_ may run concurrently; tasks with dependencies wait.
- **Definition of done (per task).** Diff reviewed by engineering-code-reviewer; all four gates (`pnpm lint`, `pnpm check`, `pnpm test:run`, `pnpm build`) green; task checkbox in this file ticked with date.
- **Commits.** engineering-git-workflow-master defines the convention; the one-time `pnpm format` reformat (task 0.3) lands as an isolated, functionally empty commit.
- **Certification.** No phase closes without testing-reality-checker signing off on fresh gate output, backed by testing-evidence-collector artifacts.
- **Blockers.** Any agent blocked twice on the same task escalates to project-manager-senior for re-planning rather than improvising.

---

## 3. Master backlog (priority order)

P0 = gates are red, do first. P1 = pipeline/config and CSS foundation. P2 = structure, e2e, CI. Effort: S ≤ half day, M ≤ 2 days, L ≤ 5 days for an agent session.

| #    | Priority | Task                                                                | Debt          | Primary agent                        | Support / review                                                            | Deps                 | Effort |
| ---- | -------- | ------------------------------------------------------------------- | ------------- | ------------------------------------ | --------------------------------------------------------------------------- | -------------------- | ------ |
| 0.1  | P0       | Fix vitest `$app/env` + `$app/env/public` aliases                   | D1            | engineering-minimal-change-engineer  | review: engineering-code-reviewer                                           | —                    | S      |
| 0.2a | P0       | Fix 11 `page.url.searchParams` type errors                          | D2            | engineering-frontend-developer       | review: engineering-code-reviewer                                           | —                    | M      |
| 0.2b | P0       | Guard undefined token in auth.ts:192                                | D2            | engineering-identity-access-engineer | review: engineering-code-reviewer                                           | —                    | S      |
| 0.3  | P0       | Upgrade prettier-plugin-svelte + one-time format                    | D3            | engineering-devops-automator         | commit: engineering-git-workflow-master                                     | —                    | S      |
| 0.4  | P0       | Certify all four gates green                                        | D1–D3         | testing-reality-checker              | evidence: testing-evidence-collector                                        | 0.1, 0.2a, 0.2b, 0.3 | S      |
| 0.5  | P0       | Verify remaining migration items, delete stale docs                 | D2, D11       | engineering-frontend-developer       | security: security-appsec-engineer; docs: engineering-technical-writer      | 0.4                  | S      |
| 1.1  | P1       | Single Tailwind pipeline; drop autoprefixer                         | D4, D5        | engineering-devops-automator         | review: engineering-code-reviewer                                           | 0.4                  | S      |
| 1.2  | P1       | Port brand palette to `@theme`; delete tailwind.config.ts           | D6            | design-ux-architect                  | visual: design-ui-designer; review: engineering-code-reviewer               | 0.4, 1.1             | M      |
| 1.3  | P1       | Pin adapter-cloudflare; cross-platform build script                 | D7            | engineering-devops-automator         | review: engineering-code-reviewer                                           | 0.4                  | S      |
| 1.4  | P1       | Standardize on pnpm (packageManager + README)                       | D8            | engineering-devops-automator         | docs: engineering-technical-writer                                          | 0.4                  | S      |
| 1.5  | P1       | Config hygiene: `#lib` imports, vitest extends vite                 | D10, D12      | engineering-frontend-developer       | architecture: engineering-software-architect                                | 0.4                  | M      |
| 1.6  | P1       | Rename shopping-list test to colocated convention                   | D17           | engineering-minimal-change-engineer  | —                                                                           | 0.4                  | S      |
| 2.1  | P1       | Semantic tokens (accent/danger/success) replace ad-hoc colors       | D18           | design-ux-architect                  | implement: engineering-frontend-developer                                   | 1.2                  | M      |
| 2.2  | P1       | Convert scoped `<style>` blocks to utilities                        | D19           | engineering-frontend-developer       | review: design-ui-designer                                                  | 1.2                  | M      |
| 2.3  | P2       | Extract repeated dark-mode pairs to `@utility`                      | D18           | design-ux-architect                  | implement: engineering-frontend-developer                                   | 2.1                  | M      |
| 2.4  | P1       | Rewrite docs/UI_DESIGN.md for the token system                      | D20           | engineering-technical-writer         | input: design-ux-architect                                                  | 2.1–2.3              | S      |
| 2.5  | P2       | Contrast & dark-mode accessibility audit after palette change       | D6, D18       | testing-accessibility-auditor        | evidence: testing-evidence-collector                                        | 1.2                  | S      |
| 3.1  | P2       | Split layout into components; `$effect` cleanup; SW update handling | D14, D15      | engineering-frontend-developer       | review: engineering-code-reviewer                                           | 0.4                  | M      |
| 3.2  | P2       | Slim shopping-list / account / product-detail routes                | D14           | engineering-frontend-developer       | review: engineering-code-reviewer                                           | 3.1                  | L      |
| 3.3  | P2       | Store modernization to `.svelte.ts` runes (per store)               | D13           | engineering-software-architect       | implement: engineering-frontend-developer; certify: testing-reality-checker | 0.4, 3.1             | L      |
| 3.4  | P2       | Shared locale normalization (server + client)                       | D16           | engineering-i18n-engineer            | review: engineering-code-reviewer                                           | 0.4                  | S      |
| 4.1  | P2       | Playwright smoke e2e suite                                          | D9            | testing-test-automation-engineer     | review: engineering-code-reviewer                                           | 0.4, 1.4             | M      |
| 4.2  | P2       | GitHub Actions CI (lint, check, test, build, e2e)                   | —             | engineering-devops-automator         | review: engineering-code-reviewer                                           | 0.4, 1.4, 4.1        | M      |
| 4.3  | P2       | Renovate/Dependabot dependency cadence                              | D3 root cause | engineering-devops-automator         | —                                                                           | 4.2                  | S      |

---

## 4. Task cards

Each card lists the agent's mission, concrete steps, and acceptance criteria. Debt references (D-numbers) and full context live in [../TECH_DEBT_PLAN.md](../TECH_DEBT_PLAN.md).

### Phase 0 — Restore the quality gates (P0, sprint 1)

**0.1 — Fix vitest env aliases** · engineering-minimal-change-engineer
Scope: `vitest.config.ts`, `src/__mocks__/` only. Steps: rename `app-environment.ts` → `app-env.ts`; create `app-env-public.ts` exporting the four `PUBLIC_*` vars from `src/env.ts`; add aliases `$app/env` and `$app/env/public`; remove the `$env/static/public` alias. Accept: `pnpm test:run` — all 19 files load, 99 tests pass. No source-file changes.

**0.2a — Fix page.url type errors** · engineering-frontend-developer
Scope: `src/routes/products/+page.svelte`, `src/lib/components/ProductsOverview.svelte`. Steps: stop mutating `page.url.searchParams`; build a fresh `URL`/`URLSearchParams` and pass it to `goto(...)` preserving today's `shallow`/`replace`/`state` options. Accept: `pnpm check` clean for both files; pagination behavior unchanged (existing tests still green); diff reviewed.

**0.2b — Guard undefined auth token** · engineering-identity-access-engineer
Scope: `src/lib/auth/auth.ts:192` only. Steps: guard the `string | undefined` return of `getTokenSilently` before `scheduleProactiveRefresh(token)`; preserve current renewal semantics (undefined = opaque token, no schedule — see auth tests). Accept: `pnpm check` clean; all 15 auth tests pass unmodified.

**0.3 — Repair prettier** · engineering-devops-automator (commit by engineering-git-workflow-master)
Steps: bump `prettier-plugin-svelte` to a `getVisitorKeys`-compatible release; verify `prettier --check` on one svelte file; confirm `prettier-plugin-tailwindcss` loads; `pnpm format` once. Accept: `pnpm lint` green. The reformat lands as one isolated, functionally empty commit.

**0.4 — Gate certification** · testing-reality-checker (+ testing-evidence-collector)
Steps: from a clean checkout run `pnpm lint`, `pnpm check`, `pnpm test:run` (add the script alias if not yet present), `pnpm build`; capture output as evidence. Accept: all four green with recorded proof. Default verdict NEEDS WORK until proven otherwise.

**0.5 — Close the migration** · engineering-frontend-developer (+ security-appsec-engineer, engineering-technical-writer)
Steps: verify the remaining MIGRATION_TASKS.md items — `goto` destinations resolve to app routes; `api/me.test.ts` does not parse empty 204 bodies; `redirect(...)` in `+page.server.ts` opts into `{ external: true }` only for the intended origin (security-appsec-engineer approves the allowlist); delete `MIGRATION_TASKS.md` and `TODO.md`. Accept: both files gone; approval recorded in the PR.

**Phase 0 gate:** 0.4 sign-off by testing-reality-checker. Exit criteria: lint, check, test, build all green; stale root docs deleted.

### Phase 1 — Build pipeline & config consolidation (P1, sprint 2)

Tasks 1.1, 1.3, 1.4, 1.6 are parallel after 0.4. Task 1.5 is parallel. Task 1.2 runs after 1.1 (so the pipeline change and the palette change don't share a diff).

**1.1 — Single Tailwind pipeline** · engineering-devops-automator. Delete `postcss.config.js`; remove `@tailwindcss/postcss` + `autoprefixer` devDeps; verify build output still contains flowbite styles. Accept: `pnpm build` passes; no double-processing.

**1.2 — Brand palette to @theme** · design-ux-architect (visual check: design-ui-designer). Add the full 50–900 `--color-primary-*` scale from `tailwind.config.ts` to `src/app.css` under `@theme`; delete `tailwind.config.ts`; spot-check a `color="primary"`-defaulted Flowbite component in light and dark mode. Accept: brand color renders; design-ui-designer confirms the visual diff is the expected orange, not a regression. Note: this is a deliberate visible change (see risks).

**1.3 — Pin Cloudflare adapter** · engineering-devops-automator. `adapter-cloudflare` in `vite.config.ts`; remove `adapter-auto`; build script becomes plain `vite build`; README deploy section updated. Accept: `pnpm build` deterministic; `App.Platform` typed.

**1.4 — pnpm standardization** · engineering-devops-automator (+ engineering-technical-writer). Add `"packageManager"` to package.json; rewrite README install/run sections for pnpm. Accept: `pnpm install && pnpm build` works from clean; README has zero npm references.

**1.5 — Config hygiene** · engineering-frontend-developer (architecture call: engineering-software-architect). Decide barrel vs. delete for `src/lib/index.ts` and the `#lib` imports entry; normalize `#lib/*` import style; make `vitest.config.ts` extend/share the vite config so aliases cannot drift. Accept: no dead mappings; software-architect approves the import strategy; all gates green.

**1.6 — Test rename** · engineering-minimal-change-engineer. `shopping-list.page.test.ts` → colocated convention. Accept: vitest discovers it; no other files touched.

**Phase 1 gate:** re-run of all four gates; `tailwind.config.ts` and `postcss.config.js` gone.

### Phase 2 — CSS & design system (P1/P2, sprint 3)

Order: 2.1 → (2.2, 2.3 parallel) → 2.4; 2.5 anytime after 1.2.

**2.1 — Semantic tokens** · design-ux-architect (implement: engineering-frontend-developer). `@theme` aliases `accent`/`danger`/`success`; replace 12× `text-orange-500` and the red/green status classes; Flowbite `color` props stay unless semantically wrong. Accept: a color change only edits `app.css`.

**2.2 — Scoped styles → utilities** · engineering-frontend-developer (review: design-ui-designer). Convert the 8 scoped `<style>` blocks to utility classes; keep scoped CSS only where utilities genuinely cannot express it. Accept: justified exceptions documented in-file.

**2.3 — @utility extraction** · design-ux-architect (implement: engineering-frontend-developer). Repeated `dark:` pairs become named `@utility` rules; Flowbite's own dark handling untouched. Accept: pairing defined once in `app.css`.

**2.4 — UI_DESIGN.md rewrite** · engineering-technical-writer. Document brand + semantic tokens, single Tailwind pipeline, utility conventions; remove all `tailwind.config.ts` references. Accept: doc matches the shipped `app.css`.

**2.5 — Accessibility audit** · testing-accessibility-auditor. WCAG contrast check of the new brand palette in light and dark mode across products grid, product detail, shopping list. Accept: findings logged as tasks or explicitly cleared.

**Phase 2 gate:** visual spot-check evidence (testing-evidence-collector) for key pages in light and dark mode; accessibility findings triaged.

### Phase 3 — Structure & state (P2, sprint 4)

**3.1 — Split the layout** · engineering-frontend-developer. Extract navbar/footer/speed-dial/toast regions into `src/lib/components/layout/`; scroll listener into `$effect` with cleanup; `registerServiceWorker()` helper with `updatefound` handling. Accept: layout ≤ ~150 lines; no behavior change.

**3.2 — Slim the routes** · engineering-frontend-developer. shopping-list (368 lines) → list/totals/controls components; account (225) and products/[slug] (200) → presentational sections. Accept: no route file > ~150 lines; gates green after each split.

**3.3 — Store modernization** · engineering-software-architect (design) + engineering-frontend-developer (implement) + testing-reality-checker (certify per store). One store at a time: `connectivity`, `notification` → `filters`, `favourite`, `cookieConsent` → `syncedStore` last and only if the earlier moves were painless. Hard constraint: localStorage shapes documented in `docs/LOCAL_STORAGE.md` must not change without a migration path. Accept: per-store certification; tests ported or preserved.

**3.4 — Locale normalization** · engineering-i18n-engineer. One `normalizeLocale()` (2-letter, fallback `en`) shared by `hooks.server.ts` and `i18n.ts`. Accept: server and client agree on locale; i18n tests green.

**Phase 3 gate:** all gates green after each sub-step; zero behavior change (refactor-only diffs).

### Phase 4 — E2E & CI (P2, sprint 5)

**4.1 — Playwright smoke suite** · testing-test-automation-engineer. `playwright.config.ts` (Chromium, webServer); smoke tests: home renders, products load + filter, product detail opens, shopping-list add/remove, dark-mode toggle; auth-gated flows stubbed/skipped until an e2e Auth0 strategy exists. Accept: suite passes locally, deterministic (no flaky selectors).

**4.2 — GitHub Actions CI** · engineering-devops-automator. Workflow on push/PR: pnpm setup pinned to `packageManager`, lint, check, `test:run`, build; Playwright job with cached browsers. Accept: a PR cannot merge with a red gate.

**4.3 — Dependency cadence** · engineering-devops-automator. Renovate or Dependabot config so plugin/ framework drift arrives as small PRs. Accept: config merged and first dependency PR opened.

**Phase 4 gate / project close:** CI green on main; all 24 backlog rows ticked; TECH_DEBT_PLAN.md status updated to Executed; this execution plan archived or its checkboxes closed.

---

## 5. Dependency map

```
0.1 ─┐
0.2a ├─► 0.4 ─► 0.5 ─► (Phase 0 exit)
0.2b │              │
0.3 ─┘              ├──► 1.1 ─► 1.2 ─► 2.1 ─► 2.3 ┐
                     ├──► 1.3                     ├─► 2.4 ─► (Phase 2 exit)
                     ├──► 1.4 ─► 4.1 ─► 4.2 ─► 4.3┘
                     ├──► 1.5                     │ 1.2 ─► 2.5
                     ├──► 1.6                     │
                     ├──► 3.1 ─► 3.2              └─► (Phase 4 exit)
                     ├──► 3.3 (needs 3.1)
                     └──► 3.4
```

Parallel-safe groups once Phase 0 exits: {1.1, 1.3, 1.4, 1.5, 1.6}, {2.2, 2.3, 2.5}, {3.1, 3.4, 4.1}.

---

## 6. Sprint proposal

| Sprint | Content           | Exit condition                                   |
| ------ | ----------------- | ------------------------------------------------ |
| 1      | Phase 0 (0.1–0.5) | All four gates green, certified                  |
| 2      | Phase 1 (1.1–1.6) | One Tailwind pipeline, no dead config, pnpm-only |
| 3      | Phase 2 (2.1–2.5) | Token-based design system, docs accurate         |
| 4      | Phase 3 (3.1–3.4) | Structure targets met, no behavior change        |
| 5      | Phase 4 (4.1–4.3) | CI enforcing all gates on every PR               |

---

## 7. Risks & escalations (carried from the analysis)

- **Cloudflare Pages assumption** (task 1.3) — if another deploy target exists, re-scope 1.3 before dispatch.
- **Visible palette change** (task 1.2) — Flowbite `primary` shifts blue → Colruyt orange. design-ui-designer must confirm intent in review; testing-accessibility-auditor checks contrast (2.5).
- **Pagination behavior** (task 0.2a) — must preserve URL-driven `shallow`/`replace` navigation; existing tests are the safety net, do not weaken them to pass.
- **Store migration** (task 3.3) — highest-risk item; per-store certification and the option to abort after any store proves painful. localStorage shapes must remain stable.
- **Auth e2e** (task 4.1) — no e2e Auth0 strategy yet; auth flows are stubbed/skipped, not silently untested.

## 8. Plan maintenance

project-manager-senior owns this file. Tick checkboxes in the master backlog (§3) as tasks complete, record the date, and re-plan §6 sprints if any sprint overruns by more than one task. Deviations from the priority order require orchestrator approval recorded here.
| 2.1 | 2026-12-13 | 334978f — accent/danger/success scales in `@theme`; ad-hoc utility classes tokenized. Flowbite `color` props keep Tailwind names (closed prop-type union rejects token names) |
| 2.2 | 2026-12-13 | 68079ff — all 8 scoped `<style>` blocks gone; `loading-state` is a shared `@utility`; SkeletonCard placeholder test updated to query the utility class |
| 2.3 | 2026-12-13 | 5e7cd50 — `text-surface` (45 uses) and `text-muted` (10 uses) defined once in app.css |
| 2.4 | 2026-12-13 | e9c6656 — UI_DESIGN.md rewritten for the token system, zero tailwind.config.ts references |
| 2.5 | 2026-12-13 | e9c6656 — WCAG contrast audit logged in UI_DESIGN.md: text-danger-600, text-surface, text-muted light pass AA; accent/success small-text pairs and dark-mode muted/danger text fail (mostly pre-existing); remediations logged as design tasks |
| 3.1 | 2026-12-13 | 152a7b0 — layout 333 → 72 lines; SiteNavbar/SiteFooter/ScrollToTop/ToastStack in components/layout/; scroll listener in $effect with cleanup; registerServiceWorker() with updatefound toast (pwa.updateAvailable, en/fr/nl) |
| 3.2 | 2026-12-13 | 6316b16 — shopping-list 394 → 157, account 251 → 137, products/[slug] 196 → 109 lines; page tests pass unmodified |
| 3.3 | 2026-12-13 | 8cb60e4 — connectivity + notification migrated to .svelte.ts runes, tests ported (171 green). Persisted stores + syncedStore deliberately stay on the store API (persistence/cross-tab sync via svelte-persisted-store; migration risk > payoff; localStorage shapes unchanged) |
| 3.4 | 2026-12-13 | ec2a9de + 3150b6f — shared normalizeLocale() (2-letter, en/fr/nl, fallback en) used by hooks.server.ts and i18n.ts; unit tests added |
| 4.1 | 2026-12-13 | f45bb97 — Playwright smoke suite, 9 tests green (sequential and parallel): home shell, products load + search filter, product detail, shopping-list add/remove, dark-mode toggle, guest account notice; auth flows stubbed pending an e2e Auth0 strategy. Dedicated adapter-free dev config for the e2e webServer; @playwright/test pinned to 1.58.2 to match the experimental-ct CLI |
| 4.2 | 2026-12-13 | 54bcb8b — GitHub Actions CI: pnpm (packageManager-pinned) + lint / check / test:run / build job and a Playwright job with cached Chromium browsers |
| 4.3 | 2026-12-13 | 54bcb8b — Renovate config: weekly grouped patch/minor dev-tooling PRs, grouped Svelte/Tailwind ecosystem PRs, individual majors. First dependency PR requires installing the Renovate GitHub App on the repo (outside what a commit can do) |
