/**
 * Returns a safe URL for an image element.
 *
 * Allows http/https URLs and relative paths. Rejects non-HTTP schemes such as
 * `file://`, `javascript:`, etc., which browsers refuse to load from an HTTPS page.
 */
export function safeImageUrl(url: string | undefined | null): string | undefined {
	if (!url) return undefined;

	const trimmed = url.trim();
	if (!trimmed) return undefined;

	const schemeMatch = trimmed.match(/^([a-z][a-z0-9+.-]*):/i);
	if (schemeMatch) {
		const scheme = schemeMatch[1].toLowerCase();
		if (scheme !== 'http' && scheme !== 'https') {
			return undefined;
		}
	}

	return trimmed;
}
