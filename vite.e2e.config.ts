import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// Dev-server config for the Playwright e2e suite. Runs the app with plain
// Node SSR instead of the adapter-cloudflare workerd dev emulation: the
// adapter only matters for `vite build`, and this keeps e2e independent of
// local workerd availability. The app code and the Tailwind pipeline are
// identical to vite.config.ts.
export default defineConfig({
	plugins: [
		sveltekit({
			preprocess: vitePreprocess()
		}),
		tailwindcss()
	]
});
