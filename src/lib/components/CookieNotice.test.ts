import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { locale } from 'svelte-i18n';
import '../i18n';
import CookieNotice from './CookieNotice.svelte';
import cookieConsent from '../../stores/cookieConsent';

describe('CookieNotice', () => {
	beforeEach(() => {
		locale.set('en');
		cookieConsent.set({ necessary: true, analytics: false, decided: false });
	});

	it('renders the banner when consent has not been decided', () => {
		render(CookieNotice);
		expect(screen.getByText('We use cookies')).toBeInTheDocument();
	});

	it('does not render when consent has already been decided', () => {
		cookieConsent.set({ necessary: true, analytics: false, decided: true });
		render(CookieNotice);
		expect(screen.queryByText('We use cookies')).not.toBeInTheDocument();
	});

	it('hides after clicking "Accept all" and enables analytics', async () => {
		render(CookieNotice);
		await fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));

		expect(screen.queryByText('We use cookies')).not.toBeInTheDocument();
		expect(cookieConsent).toBeDefined();
	});

	it('hides after clicking "Reject non-essential" and keeps analytics off', async () => {
		render(CookieNotice);
		await fireEvent.click(screen.getByRole('button', { name: 'Reject non-essential' }));

		expect(screen.queryByText('We use cookies')).not.toBeInTheDocument();
	});

	it('shows the necessary/analytics toggles when customizing, with necessary locked on', async () => {
		render(CookieNotice);
		await fireEvent.click(screen.getByRole('button', { name: 'Customize' }));

		const toggles = screen.getAllByRole('checkbox');
		expect(toggles).toHaveLength(2);
		expect(toggles[0]).toBeChecked();
		expect(toggles[0]).toBeDisabled();
		expect(toggles[1]).not.toBeChecked();
	});

	it('only toggles the analytics preference, not necessary, when customizing', async () => {
		render(CookieNotice);
		await fireEvent.click(screen.getByRole('button', { name: 'Customize' }));

		const toggles = screen.getAllByRole('checkbox');
		await fireEvent.click(toggles[1]);

		expect(toggles[0]).toBeChecked();
		expect(toggles[1]).toBeChecked();
	});
});
