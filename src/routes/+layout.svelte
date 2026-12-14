<script lang="ts">
	import '../app.css';

	import { browser } from '$app/env';
	import { onMount } from 'svelte';
	import type { Component } from 'svelte';

	import SiteNavbar from '#lib/components/layout/SiteNavbar.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import ScrollToTop from '#lib/components/layout/ScrollToTop.svelte';
	import ToastStack from '#lib/components/layout/ToastStack.svelte';
	import { registerServiceWorker } from '#lib/components/layout/registerServiceWorker';
	import { locale } from 'svelte-i18n';
	import { normalizeLocale } from '#lib/normalizeLocale';

	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	// Loaded lazily (rather than statically imported) so that a browser extension blocking
	// this specific module (e.g. an ad blocker's cookie-notice filter list) can only ever
	// fail this one dynamic import in isolation, instead of failing SvelteKit's own node
	// loading/hydration for the whole layout.
	let CookieNotice = $state<Component | null>(null);

	onMount(() => {
		if (browser) {
			registerServiceWorker();

			// Re-apply the persisted language: a change made while the app was
			// still hydrating was captured natively (app.html) but may have
			// landed after the layout load already ran with the old value.
			const stored = localStorage.getItem('locale');
			if (stored) locale.set(normalizeLocale(stored));

			import('#lib/components/CookieNotice.svelte')
				.then((module) => {
					CookieNotice = module.default;
				})
				.catch((error) => {
					console.error(
						'Could not load the cookie notice (likely blocked by a browser extension such as an ad blocker); continuing without it.',
						error
					);
				});
		}
	});
</script>

<svelte:head>
	<link rel="manifest" href="/manifest.json" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<SiteNavbar />
	<main class="mt-20 flex-1 p-4 sm:p-6 md:p-8">
		{@render children?.()}
	</main>
	<SiteFooter />
</div>

{#if CookieNotice}
	<svelte:boundary
		onerror={(error) =>
			console.error(
				'CookieNotice failed to render (likely removed by a browser extension such as an ad blocker); continuing without it.',
				error
			)}
	>
		<CookieNotice />
		{#snippet failed()}
			<!-- Silently degrade: the cookie notice is non-essential, so hide it rather than crash the app. -->
		{/snippet}
	</svelte:boundary>
{/if}

<ScrollToTop />
<ToastStack />
