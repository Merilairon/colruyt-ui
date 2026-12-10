import { authorizedFetch } from './client';
import type { ChangeFilter } from '../../stores/filters';
import type { ShoppingListItem } from '../../stores/shoppingList';

export interface MeProfile {
	id: number;
	auth0Id: string;
	email: string;
	displayName: string | null;
	locale: string | null;
	shoppingList: ShoppingListItem[];
	favourites: string[];
	filters: ChangeFilter[];
}

export async function getMe(): Promise<MeProfile> {
	return (await authorizedFetch('/me')).json();
}

/** Deletes the Auth0 user and all local backend data. Backend returns 204 No Content on success. */
export async function deleteMe(): Promise<void> {
	await authorizedFetch('/me', {
		method: 'DELETE',
		body: JSON.stringify({ confirm: 'DELETE' })
	});
}

export async function updateMe(
	patch: Partial<Pick<MeProfile, 'displayName' | 'locale' | 'email'>> & {
		password?: string;
		oldPassword?: string;
	}
): Promise<MeProfile> {
	return (await authorizedFetch('/me', { method: 'PATCH', body: JSON.stringify(patch) })).json();
}

export async function getShoppingList(): Promise<ShoppingListItem[]> {
	return (await authorizedFetch('/me/shopping-list')).json();
}

export async function putShoppingList(items: ShoppingListItem[]): Promise<ShoppingListItem[]> {
	return (
		await authorizedFetch('/me/shopping-list', { method: 'PUT', body: JSON.stringify(items) })
	).json();
}

export async function getFavourites(): Promise<string[]> {
	return (await authorizedFetch('/me/favourites')).json();
}

export async function putFavourites(favourites: string[]): Promise<string[]> {
	return (
		await authorizedFetch('/me/favourites', { method: 'PUT', body: JSON.stringify(favourites) })
	).json();
}

export async function getFilters(): Promise<ChangeFilter[]> {
	return (await authorizedFetch('/me/filters')).json();
}

export async function putFilters(filters: ChangeFilter[]): Promise<ChangeFilter[]> {
	return (
		await authorizedFetch('/me/filters', { method: 'PUT', body: JSON.stringify(filters) })
	).json();
}
