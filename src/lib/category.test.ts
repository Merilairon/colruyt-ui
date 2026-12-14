import { describe, it, expect } from 'vitest';
import { matchesCategory } from './category';

describe('matchesCategory', () => {
	it('matches when the top category name contains the query, case-insensitive', () => {
		expect(matchesCategory({ topCategoryName: 'Fruits en groenten' }, 'fruits')).toBe(true);
		expect(matchesCategory({ topCategoryName: 'fruits en groenten' }, 'Fruits')).toBe(true);
	});

	it('does not match a different category', () => {
		expect(matchesCategory({ topCategoryName: 'Zuivel en eieren' }, 'fruits')).toBe(false);
	});

	it('returns false when the product has no top category name', () => {
		expect(matchesCategory({}, 'fruits')).toBe(false);
		expect(matchesCategory({ topCategoryName: undefined }, 'fruits')).toBe(false);
	});

	it('returns false for an empty or whitespace-only query', () => {
		expect(matchesCategory({ topCategoryName: 'Fruits en groenten' }, '')).toBe(false);
		expect(matchesCategory({ topCategoryName: 'Fruits en groenten' }, '   ')).toBe(false);
	});
});
