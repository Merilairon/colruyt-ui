const SUPPORTED_LOCALES = ['en', 'fr', 'nl'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const FALLBACK_LOCALE: SupportedLocale = 'en';

/**
 * Normalizes any locale-ish string (`fr-BE`, `en_US`, `NL`) to a supported
 * 2-letter code, falling back to `en`. Shared by the server hook and the
 * client i18n setup so both agree on the active locale.
 */
export function normalizeLocale(input: string | null | undefined): SupportedLocale {
	const code = input?.split(/[-_]/)[0]?.toLowerCase();
	return code && (SUPPORTED_LOCALES as readonly string[]).includes(code)
		? (code as SupportedLocale)
		: FALLBACK_LOCALE;
}
