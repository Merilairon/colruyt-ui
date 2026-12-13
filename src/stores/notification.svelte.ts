export interface Toast {
	id: number;
	message: string;
	timeoutId: ReturnType<typeof setTimeout>;
}

let toasts = $state<Toast[]>([]);

/** Reactive toast list; read as `toastList.toasts` in components. */
export const toastList = {
	get toasts(): Toast[] {
		return toasts;
	}
};

/** Non-reactive read of the current toast list (tests, plain modules). */
export function getToasts(): Toast[] {
	return toasts;
}

/** Removes all toasts without firing their timeouts (test isolation). */
export function clearToasts(): void {
	for (const toast of toasts) {
		clearTimeout(toast.timeoutId);
	}
	toasts = [];
}

export function notify(message: string, durationMs: number = 4000) {
	const id = toasts.length > 0 ? Math.max(...toasts.map((toast) => toast.id)) + 1 : 0;
	const timeoutId = setTimeout(() => {
		dismiss(id);
	}, durationMs);
	toasts = [...toasts, { id, message, timeoutId }];
}

export function dismiss(id: number) {
	const toast = toasts.find((item) => item.id === id);
	if (toast) {
		clearTimeout(toast.timeoutId);
	}
	toasts = toasts.filter((item) => item.id !== id);
}
