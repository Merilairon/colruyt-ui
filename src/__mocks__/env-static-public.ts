// Mock for SvelteKit's `$env/static/public` module, used because vitest.config.ts
// does not run the full SvelteKit vite plugin (only @sveltejs/vite-plugin-svelte),
// so the real virtual module is never generated. Mirrors `.env.test`.
export const PUBLIC_API_BASE_URL = 'https://colruyt.merilairon.com/api';
export const PUBLIC_AUTH0_DOMAIN = 'test.eu.auth0.com';
export const PUBLIC_AUTH0_CLIENT_ID = 'test-client-id';
export const PUBLIC_AUTH0_AUDIENCE = 'https://colruyt.merilairon.com/api';
