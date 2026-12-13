import { browser } from '$app/env';
import { notify } from './notification.svelte';

/** Reactive connectivity state, mirroring `navigator.onLine`. Defaults to `true` on the server. */
let online = $state(browser ? navigator.onLine : true);

/** Reactive connectivity state; read as `isOnline.current` in components. */
export const isOnline = {
	get current(): boolean {
		return online;
	},
	set current(value: boolean) {
		online = value;
	}
};

if (browser) {
	window.addEventListener('online', () => {
		online = true;
		notify('Back online.');
	});
	window.addEventListener('offline', () => {
		online = false;
		notify('You are offline. Changes will be saved locally.');
	});
}
