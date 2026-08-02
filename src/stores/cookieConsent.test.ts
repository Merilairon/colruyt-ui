import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';

// $app/environment is aliased to a mock in vitest.config.ts (browser = false)
import cookieConsent, { acceptAll, rejectOptional, setAnalytics, save } from './cookieConsent';

describe('cookieConsent store (non-browser)', () => {
	beforeEach(() => {
		cookieConsent.set({ necessary: true, analytics: false, decided: false });
	});

	it('defaults to undecided with analytics off and necessary always on', () => {
		expect(get(cookieConsent)).toEqual({ necessary: true, analytics: false, decided: false });
	});

	it('acceptAll() marks decided and enables analytics', () => {
		acceptAll();
		expect(get(cookieConsent)).toEqual({ necessary: true, analytics: true, decided: true });
	});

	it('rejectOptional() marks decided and keeps analytics off', () => {
		setAnalytics(true);
		rejectOptional();
		expect(get(cookieConsent)).toEqual({ necessary: true, analytics: false, decided: true });
	});

	it('setAnalytics() toggles analytics without affecting decided', () => {
		setAnalytics(true);
		expect(get(cookieConsent)).toEqual({ necessary: true, analytics: true, decided: false });
	});

	it('save() marks decided without changing analytics', () => {
		setAnalytics(true);
		save();
		expect(get(cookieConsent)).toEqual({ necessary: true, analytics: true, decided: true });
	});

	it('necessary is always true regardless of other operations', () => {
		acceptAll();
		expect(get(cookieConsent).necessary).toBe(true);
		rejectOptional();
		expect(get(cookieConsent).necessary).toBe(true);
	});
});

describe('cookieConsent store (browser)', () => {
	beforeEach(() => {
		vi.resetModules();
		localStorage.clear();
	});

	afterEach(() => {
		vi.doUnmock('$app/environment');
	});

	async function importBrowserStore() {
		vi.doMock('$app/environment', () => ({ browser: true }));
		return await import('./cookieConsent');
	}

	it('initialises undecided when localStorage has no entry', async () => {
		const { default: store } = await importBrowserStore();
		expect(get(store)).toEqual({ necessary: true, analytics: false, decided: false });
	});

	it('initialises from a previously stored consent decision', async () => {
		localStorage.setItem(
			'cookieConsent',
			JSON.stringify({ necessary: true, analytics: true, decided: true })
		);
		const { default: store } = await importBrowserStore();
		expect(get(store)).toEqual({ necessary: true, analytics: true, decided: true });
	});

	it('falls back to the default value when localStorage contains invalid JSON', async () => {
		localStorage.setItem('cookieConsent', 'not-json');
		const { default: store } = await importBrowserStore();
		expect(get(store)).toEqual({ necessary: true, analytics: false, decided: false });
	});

	it('persists acceptAll() to localStorage', async () => {
		const { acceptAll: accept } = await importBrowserStore();
		accept();
		expect(localStorage.getItem('cookieConsent')).toBe(
			JSON.stringify({ necessary: true, analytics: true, decided: true })
		);
	});

	it('persists rejectOptional() to localStorage', async () => {
		const { rejectOptional: reject } = await importBrowserStore();
		reject();
		expect(localStorage.getItem('cookieConsent')).toBe(
			JSON.stringify({ necessary: true, analytics: false, decided: true })
		);
	});
});
