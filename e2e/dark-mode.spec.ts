import { expect, test } from '@playwright/test';

test.describe('dark mode', () => {
	test('toggles the dark class on the document', async ({ page }) => {
		await page.goto('/');
		// Wait for hydration: the toggle only works once Svelte has attached
		// the click handler to the server-rendered button.
		await page.waitForLoadState('networkidle');

		const toggle = page.getByRole('button', { name: 'Dark mode' });
		await toggle.click();

		await expect(page.locator('html')).toHaveClass(/dark/);

		await toggle.click();
		await expect(page.locator('html')).not.toHaveClass(/dark/);
	});
});

// Auth-gated flows (account profile, favourites sync) are deliberately not
// covered here: there is no e2e Auth0 strategy yet. They are exercised by the
// unit suite until one exists.
test.describe('auth-gated pages', () => {
	test('account page shows the logged-out notice for guests', async ({ page }) => {
		await page.goto('/account');
		await expect(
			page.getByRole('main').filter({ hasText: 'You need to be logged in to view this page.' })
		).toBeVisible();
	});
});
