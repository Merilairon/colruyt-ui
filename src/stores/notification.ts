import { writable } from 'svelte/store';

export interface Toast {
	id: number;
	message: string;
	timeoutId: ReturnType<typeof setTimeout>;
}

const toasts = writable<Toast[]>([]);

export function notify(message: string, durationMs: number = 4000) {
	toasts.update((current) => {
		const id = current.length > 0 ? Math.max(...current.map((toast) => toast.id)) + 1 : 0;
		const timeoutId = setTimeout(() => {
			dismiss(id);
		}, durationMs);
		return [...current, { id, message, timeoutId }];
	});
}

export function dismiss(id: number) {
	toasts.update((current) => {
		const toast = current.find((item) => item.id === id);
		if (toast) {
			clearTimeout(toast.timeoutId);
		}
		return current.filter((item) => item.id !== id);
	});
}

export default toasts;
