import { browser } from '$app/env';
import { get, writable } from 'svelte/store';
import { createAuth0Client, type Auth0Client, type User } from '@auth0/auth0-spa-js';
import {
	PUBLIC_AUTH0_AUDIENCE,
	PUBLIC_AUTH0_CLIENT_ID,
	PUBLIC_AUTH0_DOMAIN
} from '$app/env/public';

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
	// Kick off proactive refresh scheduling immediately so a session that never happens to
	// call an authenticated endpoint still keeps its access token warm in the background.
	if (isAuthenticated) {
		void getAccessToken();
	}
}

let refreshTimer: ReturnType<typeof setTimeout> | undefined;

/** How long before an access token's expiry to proactively renew it, ahead of it being needed. */
const REFRESH_BUFFER_SECONDS = 60;

/** Upper bound on a scheduled refresh delay, so a long-lived token doesn't rely on a single very distant timer. */
const MAX_REFRESH_DELAY_MS = 24 * 60 * 60 * 1000;

/** Reads the `exp` claim (seconds since epoch) out of a JWT without verifying its signature. */
function decodeJwtExpiry(token: string): number | undefined {
	const payload = token.split('.')[1];
	if (!payload) return undefined;
	try {
		const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
		const claims = JSON.parse(atob(base64)) as { exp?: unknown };
		return typeof claims.exp === 'number' ? claims.exp : undefined;
	} catch {
		return undefined;
	}
}

function clearScheduledRefresh(): void {
	if (refreshTimer) {
		clearTimeout(refreshTimer);
		refreshTimer = undefined;
	}
}

/** Schedules a silent, refresh-token-backed renewal shortly before the given access token expires. */
function scheduleProactiveRefresh(token: string): void {
	clearScheduledRefresh();
	const exp = decodeJwtExpiry(token);
	if (!exp) return;

	const delay = Math.min(
		Math.max(exp * 1000 - Date.now() - REFRESH_BUFFER_SECONDS * 1000, 0),
		MAX_REFRESH_DELAY_MS
	);

	refreshTimer = setTimeout(() => {
		void getAccessToken({ cacheMode: 'off' });
	}, delay);
}

/**
 * A scheduled `setTimeout` is not enough on its own: browsers throttle or fully suspend timers
 * in a backgrounded tab, and an OS sleep pauses JS execution entirely, so the proactive refresh
 * above can easily be missed while the user is away. This re-checks the token the moment the
 * user actually comes back — tab regains visibility, or the window regains focus (e.g. after
 * switching apps) — so a still-logged-in user always gets a fresh token instead of hitting a
 * stale one that only heals reactively on the next API call's 401.
 */
function refreshIfStillLoggedIn(): void {
	if (!get(authState).isAuthenticated) return;
	void getAccessToken();
}

let returnListenersAdded = false;

function ensureReturnListeners(): void {
	if (!browser || returnListenersAdded) return;
	returnListenersAdded = true;
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') refreshIfStillLoggedIn();
	});
	window.addEventListener('focus', refreshIfStillLoggedIn);
}

/** Initialises the Auth0 client and resolves any pending silent session. Safe to call multiple times. */
export async function initAuth(): Promise<void> {
	if (!browser) return;
	ensureReturnListeners();
	await getClient();
	await refreshAuthState();
}

export interface LoginOptions {
	/** Path (and query string) to return to after a successful login. Read back from `handleRedirectCallback()`. */
	returnTo?: string;
}

export async function login(options?: LoginOptions): Promise<void> {
	if (!browser) return;
	const auth0 = await getClient();
	await auth0.loginWithRedirect({
		authorizationParams: { redirect_uri: redirectUri() },
		...(options?.returnTo ? { appState: { returnTo: options.returnTo } } : {})
	});
}

let reauthenticating = false;

/** Marks the session as logged out and sends the user back through Auth0's login flow, returning them to where they were. */
async function reauthenticate(): Promise<void> {
	if (reauthenticating) return;
	reauthenticating = true;
	clearScheduledRefresh();
	authState.set({ isLoading: false, isAuthenticated: false, user: undefined });
	await login({ returnTo: `${window.location.pathname}${window.location.search}` });
}

export async function logout(): Promise<void> {
	if (!browser) return;
	clearScheduledRefresh();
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
		const token = await client.getTokenSilently({ cacheMode: options?.cacheMode });
		// An undefined token means Auth0 returned an opaque (non-JWT) access token;
		// there is no expiry to decode, so no proactive renewal can be scheduled.
		if (token) {
			scheduleProactiveRefresh(token);
		}
		return token;
	} catch (error) {
		console.error('Failed to get Auth0 access token', error);
		// The session the app believed was active can no longer be silently renewed (the
		// refresh token itself has expired, been revoked, or reuse detection tripped). Rather
		// than leave the UI showing a "logged in" user whose API calls will now silently fail,
		// proactively send them back through Auth0's login flow instead of waiting for them to
		// notice. A never-authenticated visitor (isAuthenticated already false) is left alone.
		if (get(authState).isAuthenticated) {
			await reauthenticate();
		}
		return undefined;
	}
}

export default authState;
