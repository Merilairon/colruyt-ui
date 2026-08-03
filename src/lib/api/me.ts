import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { getAccessToken } from '$lib/auth/auth';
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

class UnauthenticatedError extends Error {
	constructor() {
		super('No Auth0 access token available');
		this.name = 'UnauthenticatedError';
	}
}

async function fetchWithToken(path: string, init: RequestInit, token: string): Promise<Response> {
	return fetch(`${PUBLIC_API_BASE_URL}${path}`, {
		...init,
		headers: {
			...(init.body ? { 'Content-Type': 'application/json' } : {}),
			Authorization: `Bearer ${token}`,
			...init.headers
		}
	});
}

async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
	const token = await getAccessToken();
	if (!token) {
		throw new UnauthenticatedError();
	}

	const response = await fetchWithToken(path, init, token);

	if (response.status === 401) {
		const refreshedToken = await getAccessToken({ cacheMode: 'off' });
		if (!refreshedToken) {
			throw new UnauthenticatedError();
		}
		const retryResponse = await fetchWithToken(path, init, refreshedToken);
		if (!retryResponse.ok) {
			throw new Error(`Request to ${path} failed with status ${retryResponse.status}`);
		}
		return retryResponse;
	}

	if (!response.ok) {
		throw new Error(`Request to ${path} failed with status ${response.status}`);
	}
	return response;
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
