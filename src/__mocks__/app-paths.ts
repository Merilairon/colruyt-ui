// Mock for SvelteKit's `$app/paths` module, used because vitest.config.ts
// does not run the full SvelteKit vite plugin (only @sveltejs/vite-plugin-svelte),
// so the real virtual module is never generated. `resolve` just returns the route
// as-is, which is sufficient for component tests that only check rendered output.
export const base = '';
export const assets = '';
export function resolve(route: string): string {
	return route;
}
