// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
import type { PlatformProxy } from 'wrangler';

declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		/** Cloudflare Workers runtime bindings, provided by @sveltejs/adapter-cloudflare. */
		interface Platform extends PlatformProxy {}
	}
}

export {};
