import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'path';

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
