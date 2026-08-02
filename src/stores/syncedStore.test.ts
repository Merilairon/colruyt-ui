import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get, writable } from 'svelte/store';

// $app/environment is aliased to a mock in vitest.config.ts (browser = false by default);
// override it to true for these tests since createSyncedStore only wires up sync in the browser.
vi.mock('$app/environment', () => ({ browser: true }));

import { createSyncedStore } from './syncedStore';
import type { AuthState } from '$lib/auth/auth';

function authStoreWith(state: AuthState) {
	return writable<AuthState>(state);
}

const loggedOut: AuthState = { isLoading: false, isAuthenticated: false, user: undefined };
const loading: AuthState = { isLoading: true, isAuthenticated: false, user: undefined };
const loggedIn: AuthState = { isLoading: false, isAuthenticated: true, user: undefined };

describe('createSyncedStore', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it('behaves like a plain local store while loading auth state (no remote calls)', async () => {
		const local = writable<string[]>(['a']);
		const getRemote = vi.fn();
		const putRemote = vi.fn();
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loading)
		});

		await Promise.resolve();
		expect(getRemote).not.toHaveBeenCalled();
		expect(putRemote).not.toHaveBeenCalled();
		expect(get(local)).toEqual(['a']);
	});

	it('behaves like a plain local store while logged out (guest mode)', async () => {
		const local = writable<string[]>(['a']);
		const getRemote = vi.fn();
		const putRemote = vi.fn();
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loggedOut)
		});

		local.set(['a', 'b']);
		await Promise.resolve();
		expect(getRemote).not.toHaveBeenCalled();
		expect(putRemote).not.toHaveBeenCalled();
		expect(get(local)).toEqual(['a', 'b']);
	});

	it('migrates local data to the backend on first login when the backend is empty', async () => {
		const local = writable<string[]>(['local-1', 'local-2']);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi.fn().mockResolvedValue(['local-1', 'local-2']);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledWith(['local-1', 'local-2']));
		// Local value is kept as-is (it's what got pushed).
		expect(get(local)).toEqual(['local-1', 'local-2']);
	});

	it('adopts backend data on login when the backend already has data', async () => {
		const local = writable<string[]>(['local-only']);
		const getRemote = vi.fn().mockResolvedValue(['remote-1', 'remote-2']);
		const putRemote = vi.fn().mockResolvedValue(['remote-1', 'remote-2']);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(get(local)).toEqual(['remote-1', 'remote-2']));
		// Adopting remote data must not itself trigger a PUT.
		expect(putRemote).not.toHaveBeenCalled();
	});

	it('pushes subsequent mutations to the backend while logged in', async () => {
		const local = writable<string[]>([]);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi.fn().mockResolvedValue([]);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		local.set(['new-item']);
		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledWith(['new-item']));
	});

	it('stops syncing and preserves the local value after logout', async () => {
		const local = writable<string[]>([]);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi.fn().mockResolvedValue([]);
		const auth = authStoreWith(loggedIn);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: auth
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		auth.set(loggedOut);
		putRemote.mockClear();

		local.set(['kept-locally']);
		await Promise.resolve();
		expect(putRemote).not.toHaveBeenCalled();
		expect(get(local)).toEqual(['kept-locally']);
	});

	it('keeps the local value and disables sync when the login sync request fails', async () => {
		const local = writable<string[]>(['a']);
		const getRemote = vi.fn().mockRejectedValue(new Error('network error'));
		const putRemote = vi.fn();
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		expect(get(local)).toEqual(['a']);

		local.set(['a', 'b']);
		await Promise.resolve();
		expect(putRemote).not.toHaveBeenCalled();
	});
});
