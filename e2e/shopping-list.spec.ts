import { expect, test } from '@playwright/test';
import { waitForHydration } from './helpers';

test.describe('shopping list', () => {
	test.beforeEach(async ({ page }) => {
		// Guest state lives in localStorage; start every test with an empty list.
		await page.goto('/');
		await page.evaluate(() => localStorage.removeItem('shoppingList'));
	});

	test('adds a product from the grid and removes it from the list page', async ({ page }) => {
		await page.goto('/products');

		const firstCard = page.getByRole('link', { name: /View details for/ }).first();
		await firstCard.waitFor();
		// The grid is server-rendered; clicks before hydration are lost.
		await waitForHydration(page, 'input[type="search"]', 'input');

		await page.getByRole('button', { name: 'Add', exact: true }).first().click();

		await page.goto('/shopping-list');
		await expect(page.getByRole('button', { name: 'Remove' }).first()).toBeVisible();

		await page.getByRole('button', { name: 'Remove' }).first().click();
		await expect(page.getByText('Your shopping list is empty')).toBeVisible();
	});

	test('shows the empty state for a guest with no items', async ({ page }) => {
		await page.goto('/shopping-list');

		await expect(page.getByText('Your shopping list is empty')).toBeVisible();
	});
});
