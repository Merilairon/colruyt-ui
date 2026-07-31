import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';
import toasts, { notify, dismiss, type Toast } from './notification';

describe('notification store', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		toasts.set([]);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('adds a toast when notified', () => {
		notify('First');
		const list = get(toasts);
		expect(list).toHaveLength(1);
		expect(list[0].message).toBe('First');
		expect(list[0].id).toBe(0);
	});

	it('removes a toast after the given duration', () => {
		notify('First', 1000);
		vi.advanceTimersByTime(1000);
		expect(get(toasts)).toEqual<Toast[]>([]);
	});

	it('keeps earlier toasts when a new one is added', () => {
		notify('First', 1000);
		vi.advanceTimersByTime(500);
		notify('Second', 1000);
		const list = get(toasts);
		expect(list).toHaveLength(2);
		expect(list[0].message).toBe('First');
		expect(list[1].message).toBe('Second');
	});

	it('removes only the dismissed toast', () => {
		notify('First', 1000);
		notify('Second', 1000);
		const list = get(toasts);
		dismiss(list[0].id);
		expect(get(toasts)).toEqual<Toast[]>([
			{ id: list[1].id, message: list[1].message, timeoutId: list[1].timeoutId }
		]);
	});

	it('clears the timeout when a toast is dismissed early', () => {
		notify('First', 1000);
		const list = get(toasts);
		dismiss(list[0].id);
		expect(get(toasts)).toEqual<Toast[]>([]);
		vi.advanceTimersByTime(2000);
		expect(get(toasts)).toEqual<Toast[]>([]);
	});
});
