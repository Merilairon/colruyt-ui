import type { Handle } from '@sveltejs/kit/hooks';
import { locale } from 'svelte-i18n';
import { normalizeLocale } from './lib/normalizeLocale';

export const handle: Handle = async ({ event, resolve }) => {
	const lang = event.request.headers.get('accept-language')?.split(',')[0];
	if (lang) {
		locale.set(normalizeLocale(lang));
	}
	return resolve(event);
};
