import { expect, test, type Page } from '@playwright/test';
import { waitForHydration } from './helpers';

/**
 * Seeds favourites with products that have a non-zero P1 price change, so the
 * price-change badges on the favourites grid are guaranteed to render.
 * With SSR (F10) the first products page is fetched server-side, so no
 * client-side request happens on load; we trigger one via the availability
 * toggle to learn the API base URL, then query the changes endpoint for
 * products with price changes.
 */
async function seedFavourites(page: Page): Promise<string[]> {
	await page.goto('/products');
	await page.locator('[data-index]').first().waitFor();
	await waitForHydration(page, 'input[type="search"]', 'input');

	const responsePromise = page.waitForResponse((r) => r.url().includes('/products?'));
	await page.getByText('Include unavailable products').click();
	const response = await responsePromise;
	const apiBase = response.url().split('/products?')[0];

	const changes = await page.evaluate(async (apiBase: string) => {
		const res = await fetch(`${apiBase}/products/changes?page=1&size=5`);
		return res.json();
	}, apiBase);
	const ids: string[] = changes.products.map((p: { productId: string }) => p.productId);
	expect(ids.length).toBeGreaterThanOrEqual(1);

	await page.evaluate((ids: string[]) => {
		window.localStorage.setItem('favourites', JSON.stringify(ids));
	}, ids);
	await page.goto('/favourites');
	return ids;
}

test.describe('favourites', () => {
	test('shows favourited products with price-change badges and sort options', async ({ page }) => {
		const ids = await seedFavourites(page);

		const cards = page.locator('[data-index]');
		await expect(cards.first()).toBeVisible();
		expect(await cards.count()).toBe(ids.length);

		// Every seeded product has a P1 price change, so every card carries a badge.
		await expect(cards.getByText(/-?\d+(\.\d+)?%/).first()).toBeVisible();

		// Sort defaults to biggest discount first (asc), matching the deals-dashboard intent.
		const sortSelect = page.getByRole('main').getByRole('combobox');
		await expect(sortSelect).toHaveValue('asc');
		await expect(sortSelect.getByRole('option', { name: /biggest/i })).toHaveCount(2);
	});

	test('add all puts every favourite on the shopping list', async ({ page }) => {
		const ids = await seedFavourites(page);

		await page.getByRole('button', { name: 'Add all to shopping list' }).click();

		await page.goto('/shopping-list');
		const removeButtons = page.getByRole('button', { name: 'Remove' });
		await expect(removeButtons.first()).toBeVisible();
		await expect(removeButtons).toHaveCount(ids.length);
	});
});
