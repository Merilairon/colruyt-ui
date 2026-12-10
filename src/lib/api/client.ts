import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { getAccessToken } from '#lib/auth/auth.ts';

export class UnauthenticatedError extends Error {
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

/**
 * Fetches an authenticated backend endpoint. On a 401 it forces a refresh-token rotation
 * (`cacheMode: 'off'`) and retries the request once with the rotated token, so a client
 * holding a stale-but-not-yet-proactively-renewed access token self-heals without the caller
 * needing to know about tokens at all. Shared by every authenticated API module.
 */
export async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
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
