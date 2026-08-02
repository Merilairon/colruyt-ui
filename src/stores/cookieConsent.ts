import { browser } from '$app/environment';
import { writable } from 'svelte/store';

export interface CookieConsent {
	necessary: true;
	analytics: boolean;
	decided: boolean;
}

const storageKey = 'cookieConsent';
const defaultValue: CookieConsent = { necessary: true, analytics: false, decided: false };

function loadInitial(): CookieConsent {
	if (!browser) return defaultValue;
	try {
		const raw = window.localStorage.getItem(storageKey);
		if (!raw) return defaultValue;
		const parsed = JSON.parse(raw) as Partial<CookieConsent>;
		return {
			necessary: true,
			analytics: parsed.analytics === true,
			decided: parsed.decided === true
		};
	} catch {
		return defaultValue;
	}
}

const cookieConsent = writable<CookieConsent>(loadInitial());

cookieConsent.subscribe((value) => {
	if (browser) {
		window.localStorage.setItem(storageKey, JSON.stringify(value));
	}
});

export function acceptAll() {
	cookieConsent.set({ necessary: true, analytics: true, decided: true });
}

export function rejectOptional() {
	cookieConsent.set({ necessary: true, analytics: false, decided: true });
}

export function setAnalytics(analytics: boolean) {
	cookieConsent.update((value) => ({ ...value, analytics }));
}

export function save() {
	cookieConsent.update((value) => ({ ...value, decided: true }));
}

export default cookieConsent;
