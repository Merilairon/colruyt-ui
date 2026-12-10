import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import { notify } from './notification';

/** Reactive connectivity state, mirroring `navigator.onLine`. Defaults to `true` on the server. */
const isOnline = writable<boolean>(browser ? navigator.onLine : true);

if (browser) {
	window.addEventListener('online', () => isOnline.set(true));
	window.addEventListener('offline', () => isOnline.set(false));

	// Skip the initial value; only notify on actual transitions.
	let isFirstValue = true;
	isOnline.subscribe((online) => {
		if (isFirstValue) {
			isFirstValue = false;
			return;
		}
		notify(online ? 'Back online.' : 'You are offline. Changes will be saved locally.');
	});
}

export default isOnline;
