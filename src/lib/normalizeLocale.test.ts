import { describe, it, expect } from 'vitest';
import { normalizeLocale } from './normalizeLocale';

describe('normalizeLocale', () => {
	it('passes through supported 2-letter codes', () => {
		expect(normalizeLocale('en')).toBe('en');
		expect(normalizeLocale('fr')).toBe('fr');
		expect(normalizeLocale('nl')).toBe('nl');
	});

	it('strips region suffixes', () => {
		expect(normalizeLocale('fr-BE')).toBe('fr');
		expect(normalizeLocale('nl_BE')).toBe('nl');
		expect(normalizeLocale('en-US')).toBe('en');
	});

	it('is case-insensitive', () => {
		expect(normalizeLocale('NL')).toBe('nl');
		expect(normalizeLocale('Fr-be')).toBe('fr');
	});

	it('falls back to en for unsupported or missing locales', () => {
		expect(normalizeLocale('de-DE')).toBe('en');
		expect(normalizeLocale('')).toBe('en');
		expect(normalizeLocale(undefined)).toBe('en');
	});
});
