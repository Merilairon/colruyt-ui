import { register, init, getLocaleFromNavigator } from 'svelte-i18n';
import { normalizeLocale, FALLBACK_LOCALE } from './normalizeLocale';

register('en', () => import('../locales/en.json'));
register('fr', () => import('../locales/fr.json'));
register('nl', () => import('../locales/nl.json'));

init({
	fallbackLocale: FALLBACK_LOCALE,
	initialLocale: normalizeLocale(getLocaleFromNavigator())
});
