import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const getAccessToken = vi.hoisted(() => vi.fn());

vi.mock('#lib/auth/auth.ts', () => ({
	getAccessToken
}));

import { authorizedFetch, UnauthenticatedError } from './client';

describe('authorizedFetch', () => {
	beforeEach(() => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
		);
		getAccessToken.mockReset().mockResolvedValue('test-token');
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('attaches the bearer token to the request', async () => {
		await authorizedFetch('/anything');

		const [, init] = vi.mocked(fetch).mock.calls[0];
		expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
	});

	it('throws UnauthenticatedError when there is no access token', async () => {
		getAccessToken.mockResolvedValueOnce(undefined);
		await expect(authorizedFetch('/anything')).rejects.toThrow(UnauthenticatedError);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('retries once with a rotated token when the first request returns 401', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: false, status: 401 })
				.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) })
		);
		getAccessToken.mockResolvedValueOnce('stale-token').mockResolvedValueOnce('fresh-token');

		const response = await authorizedFetch('/anything');

		expect(response.ok).toBe(true);
		expect(getAccessToken).toHaveBeenCalledTimes(2);
		expect(getAccessToken).toHaveBeenLastCalledWith({ cacheMode: 'off' });
		const secondInit = vi.mocked(fetch).mock.calls[1][1];
		expect((secondInit?.headers as Record<string, string>).Authorization).toBe(
			'Bearer fresh-token'
		);
	});

	it('throws UnauthenticatedError when the token cannot be rotated after a 401', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
		getAccessToken.mockResolvedValueOnce('stale-token').mockResolvedValueOnce(undefined);

		await expect(authorizedFetch('/anything')).rejects.toThrow(UnauthenticatedError);
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('throws when the retried request still fails', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
		getAccessToken.mockResolvedValueOnce('stale-token').mockResolvedValueOnce('fresh-token');

		await expect(authorizedFetch('/anything')).rejects.toThrow('failed with status 401');
	});

	it('throws for a non-401 error response', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

		await expect(authorizedFetch('/anything')).rejects.toThrow('failed with status 500');
		expect(getAccessToken).toHaveBeenCalledTimes(1);
	});
});
