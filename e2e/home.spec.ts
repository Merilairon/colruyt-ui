import { expect, test } from '@playwright/test';

test.describe('home', () => {
	test('renders the app shell with navigation and footer', async ({ page }) => {
		await page.goto('/');

		// The navbar's <nav> wrapper is zero-height (its content is
		// position: fixed), so assert on its visible content instead.
		await expect(page.getByRole('link', { name: 'Colruit Logo Colruit' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Products' }).first()).toBeVisible();
		await expect(page.getByRole('link', { name: 'Shopping List' }).first()).toBeVisible();
		await expect(page.getByRole('contentinfo')).toBeVisible();
	});

	test('navigates to the products page via the navbar', async ({ page }) => {
		await page.goto('/');
		await page
			.getByRole('navigation')
			.filter({ hasText: 'Colruit' })
			.getByRole('link', { name: 'Products' })
			.click();

		await expect(page).toHaveURL(/\/products$/);
	});
});
