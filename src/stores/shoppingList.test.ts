import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';

// $app/environment is aliased to a mock in vitest.config.ts (browser = false)
import shoppingList, {
	addToShoppingList,
	removeFromShoppingList,
	setShoppingListQuantity
} from './shoppingList';

describe('shoppingList store (non-browser)', () => {
	beforeEach(() => {
		shoppingList.set([]);
	});

	it('initialises with an empty array', () => {
		expect(get(shoppingList)).toEqual([]);
	});

	it('adds a new product with the given quantity', () => {
		addToShoppingList('product-1', 2);
		expect(get(shoppingList)).toEqual([{ productId: 'product-1', quantity: 2 }]);
	});

	it('defaults to a quantity of 1 when not specified', () => {
		addToShoppingList('product-1');
		expect(get(shoppingList)).toEqual([{ productId: 'product-1', quantity: 1 }]);
	});

	it('accumulates quantity when adding an existing product again', () => {
		addToShoppingList('product-1', 1);
		addToShoppingList('product-1', 3);
		expect(get(shoppingList)).toEqual([{ productId: 'product-1', quantity: 4 }]);
	});

	it('ignores additions with a non-positive quantity', () => {
		addToShoppingList('product-1', 0);
		addToShoppingList('product-1', -1);
		expect(get(shoppingList)).toEqual([]);
	});

	it('removes a product entirely', () => {
		addToShoppingList('product-1', 1);
		addToShoppingList('product-2', 1);
		removeFromShoppingList('product-1');
		expect(get(shoppingList)).toEqual([{ productId: 'product-2', quantity: 1 }]);
	});

	it('sets the quantity for an existing product', () => {
		addToShoppingList('product-1', 1);
		setShoppingListQuantity('product-1', 5);
		expect(get(shoppingList)).toEqual([{ productId: 'product-1', quantity: 5 }]);
	});

	it('adds a product when setting a quantity for a product not yet in the list', () => {
		setShoppingListQuantity('product-1', 5);
		expect(get(shoppingList)).toEqual([{ productId: 'product-1', quantity: 5 }]);
	});

	it('removes a product when its quantity is set to zero or below', () => {
		addToShoppingList('product-1', 2);
		setShoppingListQuantity('product-1', 0);
		expect(get(shoppingList)).toEqual([]);
	});
});

describe('shoppingList store (browser)', () => {
	beforeEach(() => {
		vi.resetModules();
		localStorage.clear();
	});

	afterEach(() => {
		vi.doUnmock('$app/environment');
	});

	async function importBrowserStore() {
		vi.doMock('$app/environment', () => ({ browser: true }));
		return await import('./shoppingList');
	}

	it('initialises from localStorage when previously stored data is present', async () => {
		localStorage.setItem('shoppingList', JSON.stringify([{ productId: 'stored-1', quantity: 2 }]));
		const { default: store } = await importBrowserStore();
		expect(get(store)).toEqual([{ productId: 'stored-1', quantity: 2 }]);
	});

	it('persists updates to localStorage', async () => {
		const { addToShoppingList: add } = await importBrowserStore();
		add('product-1', 2);
		expect(localStorage.getItem('shoppingList')).toBe(
			JSON.stringify([{ productId: 'product-1', quantity: 2 }])
		);
	});
});
