import { writable } from 'svelte/store';

export interface Notification {
	message: string;
	visible: boolean;
}

const notification = writable<Notification>({ message: '', visible: false });

let hideTimeout: ReturnType<typeof setTimeout> | undefined;

export function notify(message: string, durationMs: number = 4000) {
	clearTimeout(hideTimeout);
	notification.set({ message, visible: true });
	hideTimeout = setTimeout(() => {
		notification.update((current) => ({ ...current, visible: false }));
	}, durationMs);
}

export default notification;
