import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'path';
import { defineConfig } from 'vitest/config';

// This config deliberately does NOT run the SvelteKit plugin from
// vite.config.ts: the kit plugin rewrites `$app/env*` imports to
// `.svelte-kit/generated/dev/...` modules that require dev-server globals
// (`globalThis.__sveltekit_dev`) which do not exist under jsdom. Instead the
// virtual env modules are aliased to the static mocks in src/__mocks__, which
// also lets test files toggle `browser` by mocking `$app/environment` (mapped
// to the same file as `$app/env`, so those mocks intercept what the source
// imports too). If these module names ever drift from what the app imports,
// the test suite fails loudly at resolution time.
export default defineConfig({
	plugins: [
		svelte({
			hot: !process.env.VITEST
		})
	],
	resolve: {
		conditions: ['browser'],
		alias: {
			// `$app/env/public` must come before `$app/env`: string aliases also
			// match as prefixes, and the wrong order resolves the public module
			// to `app-env.ts/public`.
			'$app/env/public': path.resolve('./src/__mocks__/app-env-public.ts'),
			'$app/env': path.resolve('./src/__mocks__/app-env.ts'),
			// SvelteKit 3 removed `$app/environment`, but several test files still
			// use it as their `vi.mock` specifier; aliasing it to the same mock file
			// keeps those mocks effective without touching the tests.
			'$app/environment': path.resolve('./src/__mocks__/app-env.ts'),
			'$app/paths': path.resolve('./src/__mocks__/app-paths.ts'),
			$lib: path.resolve('./src/lib')
		}
	},
	test: {
		globals: true,
		environment: 'jsdom',
		include: ['src/**/*.{test,spec}.{js,ts}'],
		setupFiles: './setupTests.ts'
	}
});
