import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './e2e',
	timeout: 30_000,
	expect: { timeout: 10_000 },
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'retain-on-failure'
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	],
	webServer: {
		// A dedicated dev config (vite.e2e.config.ts) without the Cloudflare
		// adapter: adapter-cloudflare emulates workerd in dev, which the e2e
		// suite does not need, and `vite preview` cannot serve a Cloudflare
		// build (the adapter's postbuild clears .svelte-kit/output/server).
		command: 'pnpm exec vite dev --config vite.e2e.config.ts --port 4173 --strictPort',
		url: 'http://localhost:4173',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
