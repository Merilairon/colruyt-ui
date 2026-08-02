import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import { createSyncedStore } from './syncedStore';
import { getShoppingList, putShoppingList } from '$lib/api/me';

export interface ShoppingListItem {
	productId: string;
	quantity: number;
}

const storageKey = 'shoppingList';
const defaultValue: ShoppingListItem[] = [];
const stringifiedDefaultValue: string = JSON.stringify(defaultValue);
const initialValue: ShoppingListItem[] = browser
	? ((JSON.parse(
			window.localStorage.getItem(storageKey) || stringifiedDefaultValue
		) as ShoppingListItem[]) ?? defaultValue)
	: defaultValue;

const localShoppingList = writable<ShoppingListItem[]>(initialValue);

localShoppingList.subscribe((value) => {
	if (browser) {
		window.localStorage.setItem(storageKey, JSON.stringify(value));
	}
});

const shoppingList = createSyncedStore<ShoppingListItem[]>({
	localStore: localShoppingList,
	get: getShoppingList,
	put: putShoppingList,
	isEmpty: (value) => value.length === 0,
	label: 'shopping list'
});

export function addToShoppingList(productId: string, quantity: number = 1) {
	if (quantity <= 0) return;
	shoppingList.update((items) => {
		const existing = items.find((item) => item.productId === productId);
		if (existing) {
			return items.map((item) =>
				item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
			);
		}
		return [...items, { productId, quantity }];
	});
}

export function removeFromShoppingList(productId: string) {
	shoppingList.update((items) => items.filter((item) => item.productId !== productId));
}

export function setShoppingListQuantity(productId: string, quantity: number) {
	shoppingList.update((items) => {
		if (quantity <= 0) {
			return items.filter((item) => item.productId !== productId);
		}
		const existing = items.find((item) => item.productId === productId);
		if (existing) {
			return items.map((item) => (item.productId === productId ? { ...item, quantity } : item));
		}
		return [...items, { productId, quantity }];
	});
}

export default shoppingList;
