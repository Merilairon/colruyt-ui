// +layout.ts
import { browser } from '$app/env';
import '#lib/i18n'; // Import to initialize. Important :)
import { locale, waitLocale } from 'svelte-i18n';
import { initAuth } from '#lib/auth/auth';
import { normalizeLocale } from '#lib/normalizeLocale';

export const load = async () => {
	if (browser) {
		// Normalize to a supported 2-letter code (en/fr/nl): the navbar language
		// select binds $locale against those option values, so a raw
		// navigator.language like "en-US" would match nothing and render blank.
		locale.set(normalizeLocale(window.navigator.language));
		await initAuth();
	}
	await waitLocale();
};
