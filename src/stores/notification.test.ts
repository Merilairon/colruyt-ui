import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';
import notification, { notify } from './notification';

describe('notification store', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('shows the message immediately when notified', () => {
		notify('Promotion applied');
		expect(get(notification)).toEqual({ message: 'Promotion applied', visible: true });
	});

	it('hides the notification after the given duration', () => {
		notify('Promotion applied', 1000);
		vi.advanceTimersByTime(1000);
		expect(get(notification).visible).toBe(false);
	});

	it('resets the timer when notified again before it hides', () => {
		notify('First', 1000);
		vi.advanceTimersByTime(500);
		notify('Second', 1000);
		vi.advanceTimersByTime(500);
		expect(get(notification)).toEqual({ message: 'Second', visible: true });
		vi.advanceTimersByTime(500);
		expect(get(notification).visible).toBe(false);
	});
});
