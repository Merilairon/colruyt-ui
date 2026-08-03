import { browser } from '$app/environment';
import { get, type Readable, type Writable } from 'svelte/store';
import defaultAuthState, { type AuthState } from '$lib/auth/auth';
import { notify } from './notification';

export interface SyncedStoreOptions<T> {
	/** localStorage-backed writable store used for guest mode and as an optimistic-update cache. */
	localStore: Writable<T>;
	get: () => Promise<T>;
	put: (value: T) => Promise<T>;
	isEmpty: (value: T) => boolean;
	/** Human-readable name used in sync-failure toasts, e.g. "shopping list". */
	label: string;
	/** Overridable for testing; defaults to the real Auth0-backed auth state. */
	authStore?: Readable<AuthState>;
}

function pendingSyncKey(label: string): string {
	return `sync-pending:${label}`;
}

function isPendingSync(label: string): boolean {
	if (!browser) return false;
	return window.localStorage.getItem(pendingSyncKey(label)) === 'true';
}

function setPendingSync(label: string, pending: boolean): void {
	if (!browser) return;
	if (pending) {
		window.localStorage.setItem(pendingSyncKey(label), 'true');
	} else {
		window.localStorage.removeItem(pendingSyncKey(label));
	}
}

/**
 * Adds backend synchronisation on top of an existing localStorage-backed writable store,
 * without changing its public shape:
 *
 * - Logged out: behaves exactly like `localStore` (guest mode, localStorage only).
 * - Logs in: fetches backend data. If backend is empty but local isn't, pushes local data to
 *   the backend once (migration). Otherwise, backend data replaces local state. If a previous
 *   sync attempt is still pending (failed while offline), the local value is pushed instead,
 *   so offline edits are never clobbered by stale remote data.
 * - While logged in: every mutation is also pushed to the backend (optimistic - local store is
 *   updated first, then synced; sync failures show a toast but keep the local value, and are
 *   flagged as "pending" so they're retried automatically once the connection is restored).
 * - Logs out: sync stops; whatever is currently in the local store/localStorage remains.
 */
export function createSyncedStore<T>(options: SyncedStoreOptions<T>): Writable<T> {
	const {
		localStore,
		get: getRemote,
		put: putRemote,
		isEmpty,
		label,
		authStore = defaultAuthState
	} = options;

	let syncEnabled = false;
	// Guards against reacting to our own PUTs (which don't change what the user should see).
	let applyingRemoteValue = false;

	function attemptPut(value: T): void {
		if (typeof navigator !== 'undefined' && !navigator.onLine) {
			setPendingSync(label, true);
			notify(`Could not save your ${label} changes to your account. They're kept locally.`);
			return;
		}
		putRemote(value)
			.then(() => setPendingSync(label, false))
			.catch((error) => {
				console.error(`Failed to sync ${label} to backend`, error);
				notify(`Could not save your ${label} changes to your account. They're kept locally.`);
				setPendingSync(label, true);
			});
	}

	async function syncOnLogin(): Promise<void> {
		try {
			if (isPendingSync(label)) {
				// An earlier mutation failed to sync (e.g. offline); push it now rather than
				// risking overwriting it with potentially stale remote data.
				await putRemote(get(localStore));
				setPendingSync(label, false);
				syncEnabled = true;
				return;
			}

			const remoteValue = await getRemote();
			const localValue = get(localStore);
			if (isEmpty(remoteValue) && !isEmpty(localValue)) {
				await putRemote(localValue);
				// Local value is already correct; backend now mirrors it.
			} else {
				applyingRemoteValue = true;
				localStore.set(remoteValue);
				applyingRemoteValue = false;
			}
			syncEnabled = true;
		} catch (error) {
			console.error(`Failed to sync ${label} on login`, error);
			notify(`Could not sync your ${label} with your account. Using the local copy for now.`);
			// Leave sync disabled - mutations stay local-only until the next successful login sync.
			syncEnabled = false;
		}
	}

	if (browser) {
		authStore.subscribe((state) => {
			if (state.isLoading) return;
			if (state.isAuthenticated) {
				void syncOnLogin();
			} else {
				syncEnabled = false;
			}
		});

		localStore.subscribe((value) => {
			if (!syncEnabled || applyingRemoteValue) return;
			attemptPut(value);
		});

		window.addEventListener('online', () => {
			if (syncEnabled && isPendingSync(label)) {
				attemptPut(get(localStore));
			}
		});
	}

	return localStore;
}
