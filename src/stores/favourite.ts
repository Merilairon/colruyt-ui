import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import { createSyncedStore } from './syncedStore';
import { getFavourites, putFavourites } from '$lib/api/me';

const defaultValue: string[] = [];
const stringifiedDefaultValue: string = JSON.stringify(defaultValue);
const initialValue: string[] = browser
	? ((JSON.parse(
			window.localStorage.getItem('favourites') || stringifiedDefaultValue
		) as string[]) ?? defaultValue)
	: defaultValue;

const localFavourites = writable<string[]>(initialValue);

localFavourites.subscribe((value) => {
	if (browser) {
		window.localStorage.setItem('favourites', JSON.stringify(value));
	}
});

const favourites = createSyncedStore<string[]>({
	localStore: localFavourites,
	get: getFavourites,
	put: putFavourites,
	isEmpty: (value) => value.length === 0,
	label: 'favourites'
});

export default favourites;
