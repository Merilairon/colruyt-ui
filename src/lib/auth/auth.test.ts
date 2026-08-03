import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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
});
