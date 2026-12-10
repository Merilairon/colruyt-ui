import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get, writable } from 'svelte/store';

// $app/environment is aliased to a mock in vitest.config.ts (browser = false by default);
// override it to true for these tests since createSyncedStore only wires up sync in the browser.
vi.mock('$app/environment', () => ({ browser: true }));

import { createSyncedStore } from './syncedStore';
import type { AuthState } from '#lib/auth/auth.ts';

function authStoreWith(state: AuthState) {
	return writable<AuthState>(state);
}

const loggedOut: AuthState = { isLoading: false, isAuthenticated: false, user: undefined };
const loading: AuthState = { isLoading: true, isAuthenticated: false, user: undefined };
const loggedIn: AuthState = { isLoading: false, isAuthenticated: true, user: undefined };

describe('createSyncedStore', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		window.localStorage.clear();
		Object.defineProperty(window.navigator, 'onLine', { value: true, configurable: true });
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

	it('flags a mutation as pending and skips the network call while offline', async () => {
		const local = writable<string[]>([]);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi.fn().mockResolvedValue([]);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'offline-test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		Object.defineProperty(window.navigator, 'onLine', { value: false, configurable: true });

		local.set(['offline-edit']);
		await Promise.resolve();
		expect(putRemote).not.toHaveBeenCalled();
		expect(window.localStorage.getItem('sync-pending:offline-test')).toBe('true');
	});

	it('flags a mutation as pending when the network call fails', async () => {
		const local = writable<string[]>([]);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi.fn().mockRejectedValue(new Error('network error'));
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'failure-test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		local.set(['unsynced-edit']);
		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledWith(['unsynced-edit']));
		await vi.waitFor(() =>
			expect(window.localStorage.getItem('sync-pending:failure-test')).toBe('true')
		);
	});

	it('retries and clears the pending flag once the connection comes back online', async () => {
		const local = writable<string[]>([]);
		const getRemote = vi.fn().mockResolvedValue([]);
		const putRemote = vi
			.fn()
			.mockRejectedValueOnce(new Error('network error'))
			.mockResolvedValue([]);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'retry-test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(getRemote).toHaveBeenCalledTimes(1));
		local.set(['retry-me']);
		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledTimes(1));
		await vi.waitFor(() =>
			expect(window.localStorage.getItem('sync-pending:retry-test')).toBe('true')
		);

		window.dispatchEvent(new Event('online'));
		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledTimes(2));
		await vi.waitFor(() =>
			expect(window.localStorage.getItem('sync-pending:retry-test')).toBeNull()
		);
	});

	it('pushes local data instead of adopting remote data on login when a sync is still pending', async () => {
		window.localStorage.setItem('sync-pending:pending-login-test', 'true');
		const local = writable<string[]>(['offline-edit']);
		const getRemote = vi.fn();
		const putRemote = vi.fn().mockResolvedValue(['offline-edit']);
		createSyncedStore({
			localStore: local,
			get: getRemote,
			put: putRemote,
			isEmpty: (v) => v.length === 0,
			label: 'pending-login-test',
			authStore: authStoreWith(loggedIn)
		});

		await vi.waitFor(() => expect(putRemote).toHaveBeenCalledWith(['offline-edit']));
		expect(getRemote).not.toHaveBeenCalled();
		expect(get(local)).toEqual(['offline-edit']);
		expect(window.localStorage.getItem('sync-pending:pending-login-test')).toBeNull();
	});
});
