import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';

vi.mock('$app/environment', () => ({ browser: true }));

const {
	createAuth0Client,
	getTokenSilently,
	isAuthenticated,
	getUser,
	loginWithRedirect,
	logout,
	handleRedirectCallback
} = vi.hoisted(() => ({
	createAuth0Client: vi.fn(),
	getTokenSilently: vi.fn(),
	isAuthenticated: vi.fn(),
	getUser: vi.fn(),
	loginWithRedirect: vi.fn(),
	logout: vi.fn(),
	handleRedirectCallback: vi.fn()
}));

vi.mock('@auth0/auth0-spa-js', () => ({
	createAuth0Client: (...args: unknown[]) => createAuth0Client(...args)
}));

async function importAuth() {
	return import('./auth');
}

/** Builds a syntactically valid (unsigned) JWT whose `exp` claim is `expiresInSeconds` from now. */
function fakeAccessToken(expiresInSeconds: number): string {
	const payload = { exp: Math.floor(Date.now() / 1000) + expiresInSeconds };
	return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('auth', () => {
	beforeEach(() => {
		createAuth0Client.mockResolvedValue({
			getTokenSilently,
			isAuthenticated,
			getUser,
			loginWithRedirect,
			logout,
			handleRedirectCallback
		});
		getTokenSilently.mockResolvedValue('test-access-token');
		isAuthenticated.mockResolvedValue(true);
		getUser.mockResolvedValue({ email: 'test@example.com' });
	});

	afterEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
	});

	describe('client creation', () => {
		it('creates the client with refresh tokens enabled and fallback enabled', async () => {
			const { initAuth } = await importAuth();
			await initAuth();
			expect(createAuth0Client).toHaveBeenCalledTimes(1);
			const options = createAuth0Client.mock.calls[0][0];
			expect(options.useRefreshTokens).toBe(true);
			expect(options.useRefreshTokensFallback).toBe(true);
			expect(options.cacheLocation).toBe('localstorage');
		});
	});

	describe('getAccessToken', () => {
		it('returns the cached access token by default', async () => {
			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			const token = await getAccessToken();
			expect(token).toBe('test-access-token');
			expect(getTokenSilently).toHaveBeenCalledWith({ cacheMode: undefined });
		});

		it('forces a token refresh when cacheMode is off', async () => {
			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			const token = await getAccessToken({ cacheMode: 'off' });
			expect(token).toBe('test-access-token');
			expect(getTokenSilently).toHaveBeenLastCalledWith({ cacheMode: 'off' });
		});

		it('returns undefined and logs when getTokenSilently fails', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			getTokenSilently.mockRejectedValue(new Error('consent_required'));
			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			const token = await getAccessToken();
			expect(token).toBeUndefined();
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'Failed to get Auth0 access token',
				expect.any(Error)
			);
			consoleErrorSpy.mockRestore();
		});
	});

	describe('proactive refresh', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('schedules a silent, refresh-token-backed renewal shortly before the access token expires', async () => {
			vi.useFakeTimers();
			isAuthenticated.mockResolvedValue(false); // isolate the schedule set up by the explicit call below
			getTokenSilently.mockResolvedValue(fakeAccessToken(120));

			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			await getAccessToken();
			getTokenSilently.mockClear();

			// 60s buffer before the 120s expiry: nothing should happen before the 60s mark.
			await vi.advanceTimersByTimeAsync(59_000);
			expect(getTokenSilently).not.toHaveBeenCalled();

			await vi.advanceTimersByTimeAsync(2_000);
			expect(getTokenSilently).toHaveBeenCalledWith({ cacheMode: 'off' });
		});

		it('proactively fetches a token as soon as the session is established, ahead of any API call', async () => {
			isAuthenticated.mockResolvedValue(true);
			getTokenSilently.mockResolvedValue(fakeAccessToken(3600));

			const { initAuth } = await importAuth();
			await initAuth();

			await vi.waitFor(() => expect(getTokenSilently).toHaveBeenCalled());
		});

		it('cancels the scheduled renewal on logout', async () => {
			vi.useFakeTimers();
			isAuthenticated.mockResolvedValue(false);
			getTokenSilently.mockResolvedValue(fakeAccessToken(120));

			const { initAuth, getAccessToken, logout: authLogout } = await importAuth();
			await initAuth();
			await getAccessToken();
			getTokenSilently.mockClear();

			await authLogout();
			await vi.advanceTimersByTimeAsync(120_000);
			expect(getTokenSilently).not.toHaveBeenCalled();
		});

		it('does not schedule a renewal for an opaque (non-JWT) access token', async () => {
			vi.useFakeTimers();
			isAuthenticated.mockResolvedValue(false);
			getTokenSilently.mockResolvedValue('opaque-access-token');

			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			const token = await getAccessToken();
			expect(token).toBe('opaque-access-token');

			getTokenSilently.mockClear();
			await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
			expect(getTokenSilently).not.toHaveBeenCalled();
		});
	});

	describe('refresh on return to the site', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('refreshes the token when the tab becomes visible again while still logged in', async () => {
			const addDocListener = vi.spyOn(document, 'addEventListener');
			isAuthenticated.mockResolvedValue(true);
			getTokenSilently.mockResolvedValue(fakeAccessToken(3600));

			const { initAuth } = await importAuth();
			await initAuth();
			getTokenSilently.mockClear();

			const visibilityHandler = addDocListener.mock.calls.find(
				([event]) => event === 'visibilitychange'
			)?.[1] as () => void;
			expect(visibilityHandler).toBeDefined();

			// jsdom's default document.visibilityState is 'visible'.
			visibilityHandler();

			await vi.waitFor(() =>
				expect(getTokenSilently).toHaveBeenCalledWith({ cacheMode: undefined })
			);
		});

		it('does not refresh on visibility change when the user is logged out', async () => {
			const addDocListener = vi.spyOn(document, 'addEventListener');
			isAuthenticated.mockResolvedValue(false);

			const { initAuth } = await importAuth();
			await initAuth();
			getTokenSilently.mockClear();

			const visibilityHandler = addDocListener.mock.calls.find(
				([event]) => event === 'visibilitychange'
			)?.[1] as () => void;
			visibilityHandler();

			expect(getTokenSilently).not.toHaveBeenCalled();
		});

		it('refreshes the token when the window regains focus while still logged in', async () => {
			const addWindowListener = vi.spyOn(window, 'addEventListener');
			isAuthenticated.mockResolvedValue(true);
			getTokenSilently.mockResolvedValue(fakeAccessToken(3600));

			const { initAuth } = await importAuth();
			await initAuth();
			getTokenSilently.mockClear();

			const focusHandler = addWindowListener.mock.calls.find(
				([event]) => event === 'focus'
			)?.[1] as () => void;
			expect(focusHandler).toBeDefined();
			focusHandler();

			await vi.waitFor(() =>
				expect(getTokenSilently).toHaveBeenCalledWith({ cacheMode: undefined })
			);
		});

		it('registers the return listeners only once across repeated initAuth calls', async () => {
			const addDocListener = vi.spyOn(document, 'addEventListener');
			isAuthenticated.mockResolvedValue(true);

			const { initAuth } = await importAuth();
			await initAuth();
			await initAuth();

			const visibilityRegistrations = addDocListener.mock.calls.filter(
				([event]) => event === 'visibilitychange'
			);
			expect(visibilityRegistrations).toHaveLength(1);
		});
	});

	describe('session expiry triggers proactive re-login', () => {
		it('marks the session logged out and redirects to login when a refresh fails outright', async () => {
			isAuthenticated.mockResolvedValue(true);

			const authModule = await importAuth();
			const { initAuth, getAccessToken } = authModule;
			await initAuth();
			await getAccessToken();
			expect(get(authModule.default).isAuthenticated).toBe(true);

			getTokenSilently.mockRejectedValue(new Error('login_required'));
			const token = await getAccessToken({ cacheMode: 'off' });

			expect(token).toBeUndefined();
			expect(get(authModule.default).isAuthenticated).toBe(false);
			expect(loginWithRedirect).toHaveBeenCalledTimes(1);
			expect(loginWithRedirect.mock.calls[0][0].appState).toEqual({
				returnTo: `${window.location.pathname}${window.location.search}`
			});
		});

		it('does not redirect a visitor who was never authenticated', async () => {
			isAuthenticated.mockResolvedValue(false);
			getTokenSilently.mockRejectedValue(new Error('login_required'));

			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();

			await getAccessToken();

			expect(loginWithRedirect).not.toHaveBeenCalled();
		});

		it('only redirects once even if multiple refresh attempts fail concurrently', async () => {
			isAuthenticated.mockResolvedValue(true);

			const { initAuth, getAccessToken } = await importAuth();
			await initAuth();
			await getAccessToken();

			getTokenSilently.mockRejectedValue(new Error('login_required'));
			await Promise.all([getAccessToken(), getAccessToken({ cacheMode: 'off' })]);

			expect(loginWithRedirect).toHaveBeenCalledTimes(1);
		});
	});
});
