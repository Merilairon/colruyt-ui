import type { Page } from '@playwright/test';

/**
 * Waits until Svelte has attached the delegated `event` handler to the
 * element matching `selector` — i.e. until hydration has claimed the
 * server-rendered DOM. Events dispatched before hydration are lost, and with
 * SSR the server-rendered content is already visible while hydration is still
 * running.
 *
 * Svelte 5 stores delegated handlers under a private Symbol property on the
 * element (an object keyed by event names), so we look for a Symbol-valued
 * property containing the `event` key. Test-only coupling to Svelte internals;
 * if this breaks after a Svelte upgrade, look for how the new version
 * attaches delegated handlers. Hydration runs as one synchronous pass over
 * the component tree, so once this element has its handler, the rest of the
 * page's components have theirs too.
 */
export async function waitForHydration(page: Page, selector: string, event: string): Promise<void> {
	await page.waitForFunction(
		({ sel, ev }) => {
			const el = document.querySelector(sel) as unknown as Record<symbol, unknown> | null;
			if (!el) return false;
			return Object.getOwnPropertySymbols(el).some((symbol) => {
				const value = el[symbol];
				return !!value && typeof value === 'object' && ev in (value as object);
			});
		},
		{ sel: selector, ev: event }
	);
}
