import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('$lib/auth/auth', () => ({
	getAccessToken: vi.fn().mockResolvedValue('test-token')
}));

import { deleteMe, updateMe } from './me';
import { getAccessToken } from '$lib/auth/auth';

describe('updateMe', () => {
	beforeEach(() => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('sends a PATCH request with the old and new password', async () => {
		await updateMe({ password: 'new-password', oldPassword: 'current-password' });

		expect(fetch).toHaveBeenCalledTimes(1);
		const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
		expect(url).toContain('/me');
		expect(init.method).toBe('PATCH');
		expect(init.body).toBe(
			JSON.stringify({ password: 'new-password', oldPassword: 'current-password' })
		);
		expect(init.headers.Authorization).toBe('Bearer test-token');
	});

	it('throws when the backend rejects the request', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
		await expect(
			updateMe({ password: 'new-password', oldPassword: 'current-password' })
		).rejects.toThrow();
	});

	it('throws when there is no access token', async () => {
		(getAccessToken as ReturnType<typeof vi.fn>).mockResolvedValueOnce(undefined);
		await expect(updateMe({ password: 'new-password' })).rejects.toThrow();
	});
});

describe('deleteMe', () => {
	beforeEach(() => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 }));
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('sends a DELETE request with the required confirmation body and bearer token', async () => {
		await deleteMe();

		expect(fetch).toHaveBeenCalledTimes(1);
		const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
		expect(url).toContain('/me');
		expect(init.method).toBe('DELETE');
		expect(init.body).toBe(JSON.stringify({ confirm: 'DELETE' }));
		expect(init.headers.Authorization).toBe('Bearer test-token');
	});

	it('throws when the backend rejects the request', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }));
		await expect(deleteMe()).rejects.toThrow();
	});

	it('throws when there is no access token (not authenticated)', async () => {
		(getAccessToken as ReturnType<typeof vi.fn>).mockResolvedValueOnce(undefined);
		await expect(deleteMe()).rejects.toThrow();
	});
});
