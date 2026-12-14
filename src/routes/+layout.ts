// +layout.ts
import { browser } from '$app/env';
import '#lib/i18n'; // Import to initialize. Important :)
import { locale, waitLocale } from 'svelte-i18n';
import { initAuth } from '#lib/auth/auth';
import { normalizeLocale } from '#lib/normalizeLocale';

export const load = async () => {
	if (browser) {
		// Prefer the persisted language (captured by the inline app.html script,
		// including pre-hydration changes) over the browser locale.
		const stored = localStorage.getItem('locale');
		locale.set(normalizeLocale(stored ?? window.navigator.language));
		await initAuth();
	}
	await waitLocale();
};
