import { describe, it, expect, vi, beforeEach } from 'vitest';

// $app/environment is aliased to a mock in vitest.config.ts (browser = false by default);
// override it to true for this test since connectivity only wires up listeners in the browser.
vi.mock('$app/environment', () => ({ browser: true }));

vi.mock('./notification.svelte', () => ({ notify: vi.fn() }));

import { notify } from './notification.svelte';

describe('connectivity store', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
		Object.defineProperty(window.navigator, 'onLine', { value: true, configurable: true });
	});

	it('initialises from navigator.onLine', async () => {
		Object.defineProperty(window.navigator, 'onLine', { value: false, configurable: true });
		const { isOnline } = await import('./connectivity.svelte');
		expect(isOnline.current).toBe(false);
	});

	it('updates to false on the offline event and notifies', async () => {
		const { isOnline } = await import('./connectivity.svelte');
		expect(isOnline.current).toBe(true);

		window.dispatchEvent(new Event('offline'));
		expect(isOnline.current).toBe(false);
		expect(notify).toHaveBeenCalledWith('You are offline. Changes will be saved locally.');
	});

	it('updates to true on the online event and notifies', async () => {
		Object.defineProperty(window.navigator, 'onLine', { value: false, configurable: true });
		const { isOnline } = await import('./connectivity.svelte');
		expect(isOnline.current).toBe(false);

		window.dispatchEvent(new Event('online'));
		expect(isOnline.current).toBe(true);
		expect(notify).toHaveBeenCalledWith('Back online.');
	});

	it('does not notify for the initial value', async () => {
		await import('./connectivity.svelte');
		expect(notify).not.toHaveBeenCalled();
	});
});
