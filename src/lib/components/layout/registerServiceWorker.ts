import { dev } from '$app/env';
import { get } from 'svelte/store';
import { _ } from 'svelte-i18n';
import { notify } from '../../../stores/notification.svelte';

/**
 * Registers the PWA service worker and notifies the user when a new version
 * has finished installing, so they know a refresh will pick it up instead of
 * staying on a stale cache until the next visit.
 */
export function registerServiceWorker(): void {
	if (dev || !('serviceWorker' in navigator)) return;

	navigator.serviceWorker
		.register('/service-worker.js')
		.then((registration) => {
			console.log('Service worker registered.', registration);
			registration.addEventListener('updatefound', () => {
				const installing = registration.installing;
				if (!installing) return;
				installing.addEventListener('statechange', () => {
					if (installing.state === 'installed' && navigator.serviceWorker.controller) {
						notify(get(_)('pwa.updateAvailable'));
					}
				});
			});
		})
		.catch((error) => {
			console.error('Service worker registration failed:', error);
		});
}
