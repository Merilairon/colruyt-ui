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
			'$app/environment': path.resolve('./src/__mocks__/app-environment.ts'),
			'$app/paths': path.resolve('./src/__mocks__/app-paths.ts'),
			'$env/static/public': path.resolve('./src/__mocks__/env-static-public.ts'),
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
