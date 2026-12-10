// +layout.ts
import { browser } from '$app/env';
import '#lib/i18n.ts'; // Import to initialize. Important :)
import { locale, waitLocale } from 'svelte-i18n';
import { initAuth } from '#lib/auth/auth.ts';

export const load = async () => {
	if (browser) {
		locale.set(window.navigator.language);
		await initAuth();
	}
	await waitLocale();
};
