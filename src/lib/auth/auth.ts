import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import { createAuth0Client, type Auth0Client, type User } from '@auth0/auth0-spa-js';
import {
	PUBLIC_AUTH0_AUDIENCE,
	PUBLIC_AUTH0_CLIENT_ID,
	PUBLIC_AUTH0_DOMAIN
} from '$env/static/public';

export interface AuthState {
	isLoading: boolean;
	isAuthenticated: boolean;
	user: User | undefined;
}

const initialState: AuthState = {
	isLoading: true,
	isAuthenticated: false,
	user: undefined
};

const authState = writable<AuthState>(initialState);

let client: Auth0Client | undefined;
let clientPromise: Promise<Auth0Client> | undefined;

function redirectUri(): string {
	return `${window.location.origin}/auth/callback`;
}

async function getClient(): Promise<Auth0Client> {
	if (!browser) {
		throw new Error('Auth0 client can only be created in the browser');
	}
	if (!clientPromise) {
		clientPromise = createAuth0Client({
			domain: PUBLIC_AUTH0_DOMAIN,
			clientId: PUBLIC_AUTH0_CLIENT_ID,
			authorizationParams: {
				audience: PUBLIC_AUTH0_AUDIENCE,
				redirect_uri: redirectUri()
			},
			cacheLocation: 'localstorage',
			useRefreshTokens: true,
			useRefreshTokensFallback: true
		}).then((created) => {
			client = created;
			return created;
		});
	}
	return clientPromise;
}

async function refreshAuthState(): Promise<void> {
	const auth0 = await getClient();
	const [isAuthenticated, user] = await Promise.all([auth0.isAuthenticated(), auth0.getUser()]);
	authState.set({ isLoading: false, isAuthenticated, user });
}

/** Initialises the Auth0 client and resolves any pending silent session. Safe to call multiple times. */
export async function initAuth(): Promise<void> {
	if (!browser) return;
	await getClient();
	await refreshAuthState();
}

export async function login(): Promise<void> {
	if (!browser) return;
	const auth0 = await getClient();
	await auth0.loginWithRedirect({
		authorizationParams: { redirect_uri: redirectUri() }
	});
}

export async function logout(): Promise<void> {
	if (!browser) return;
	const auth0 = await getClient();
	await auth0.logout({ logoutParams: { returnTo: window.location.origin } });
}

/** Completes the Auth0 redirect callback flow. Call from /auth/callback. */
export async function handleRedirectCallback(): Promise<string | undefined> {
	if (!browser) return undefined;
	const auth0 = await getClient();
	const result = await auth0.handleRedirectCallback();
	await refreshAuthState();
	return result.appState?.returnTo;
}

export interface GetAccessTokenOptions {
	/** Pass through to Auth0's getTokenSilently. Use 'off' to force a refresh-token rotation. */
	cacheMode?: 'off' | 'on' | 'cache-only';
}

/** Returns a valid access token for the backend API, or undefined if not authenticated. */
export async function getAccessToken(options?: GetAccessTokenOptions): Promise<string | undefined> {
	if (!browser || !client) return undefined;
	try {
		return await client.getTokenSilently({ cacheMode: options?.cacheMode });
	} catch (error) {
		console.error('Failed to get Auth0 access token', error);
		return undefined;
	}
}

export default authState;
