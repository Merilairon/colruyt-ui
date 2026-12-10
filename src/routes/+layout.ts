// +layout.ts
import { browser } from '$app/environment';
import '$lib/i18n'; // Import to initialize. Important :)
import { locale, waitLocale } from 'svelte-i18n';
import { initAuth } from '$lib/auth/auth';

export const load = async () => {
	if (browser) {
		locale.set(window.navigator.language);
		await initAuth();
	}
	await waitLocale();
};
