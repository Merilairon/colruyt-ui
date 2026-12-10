import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const getAccessToken = vi.hoisted(() => vi.fn());

vi.mock('#lib/auth/auth.ts', () => ({
	getAccessToken
}));

import { deleteMe, updateMe } from './me';

describe('updateMe', () => {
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

	it('sends a PATCH request with the old and new password', async () => {
		await updateMe({ password: 'new-password', oldPassword: 'current-password' });

		expect(fetch).toHaveBeenCalledTimes(1);
		const [url, init] = vi.mocked(fetch).mock.calls[0];
		expect(url).toContain('/me');
		expect(init?.method).toBe('PATCH');
		expect(init?.body).toBe(
			JSON.stringify({ password: 'new-password', oldPassword: 'current-password' })
		);
		expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
	});

	it('throws when the backend rejects the request', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }));
		await expect(
			updateMe({ password: 'new-password', oldPassword: 'current-password' })
		).rejects.toThrow();
	});

	it('throws when there is no access token', async () => {
		getAccessToken.mockResolvedValueOnce(undefined);
		await expect(updateMe({ password: 'new-password' })).rejects.toThrow('No Auth0 access token');
	});

	it('retries with a fresh token when the first request returns 401', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: false, status: 401 })
				.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) })
		);
		getAccessToken.mockResolvedValueOnce('stale-token').mockResolvedValueOnce('fresh-token');

		await updateMe({ password: 'new-password', oldPassword: 'current-password' });

		expect(getAccessToken).toHaveBeenCalledTimes(2);
		expect(getAccessToken).toHaveBeenLastCalledWith({ cacheMode: 'off' });
		expect(vi.mocked(fetch).mock.calls.length).toBe(2);
		const firstInit = vi.mocked(fetch).mock.calls[0][1];
		const secondInit = vi.mocked(fetch).mock.calls[1][1];
		expect((firstInit?.headers as Record<string, string>).Authorization).toBe('Bearer stale-token');
		expect((secondInit?.headers as Record<string, string>).Authorization).toBe(
			'Bearer fresh-token'
		);
	});

	it('throws UnauthenticatedError when the token cannot be refreshed after a 401', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
		getAccessToken.mockResolvedValueOnce('stale-token').mockResolvedValueOnce(undefined);

		await expect(
			updateMe({ password: 'new-password', oldPassword: 'current-password' })
		).rejects.toThrow('No Auth0 access token');
		expect(fetch).toHaveBeenCalledTimes(1);
	});
});

describe('deleteMe', () => {
	beforeEach(() => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 }));
		getAccessToken.mockReset().mockResolvedValue('test-token');
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('sends a DELETE request with the required confirmation body and bearer token', async () => {
		await deleteMe();

		expect(fetch).toHaveBeenCalledTimes(1);
		const [url, init] = vi.mocked(fetch).mock.calls[0];
		expect(url).toContain('/me');
		expect(init?.method).toBe('DELETE');
		expect(init?.body).toBe(JSON.stringify({ confirm: 'DELETE' }));
		expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
	});

	it('throws when the backend rejects the request', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }));
		await expect(deleteMe()).rejects.toThrow();
	});

	it('throws when there is no access token (not authenticated)', async () => {
		getAccessToken.mockResolvedValueOnce(undefined);
		await expect(deleteMe()).rejects.toThrow('No Auth0 access token');
	});
});
