import { expect, test } from '@playwright/test';
import { waitForHydration } from './helpers';

test.describe('products', () => {
	test('loads the product grid', async ({ page }) => {
		await page.goto('/products');

		const productLinks = page.getByRole('link', { name: /View details for/ });
		await expect(productLinks.first()).toBeVisible();
		expect(await productLinks.count()).toBeGreaterThanOrEqual(1);
	});

	test('searching filters the product grid', async ({ page }) => {
		await page.goto('/products');

		const productLinks = page.getByRole('link', { name: /View details for/ });
		await productLinks.first().waitFor();

		// The grid is server-rendered, so the input is visible before hydration;
		// typing before hydration completes would be lost.
		await waitForHydration(page, 'input[type="search"]', 'input');

		await page.getByPlaceholder('Search').fill('zzzz-no-such-product-xyz');
		// The search input is debounced (300ms) and triggers URL-driven shallow navigation.
		await expect(page).toHaveURL(/searchValue=zzzz-no-such-product-xyz/, { timeout: 15_000 });
		await expect(productLinks).toHaveCount(0);
		await expect(page.getByText('No results found')).toBeVisible();
	});

	test('filtering by category persists in the URL and survives reload', async ({ page }) => {
		await page.goto('/products');

		// The chips row is server-rendered with the categories; clicking before
		// hydration completes would be lost.
		await waitForHydration(page, 'input[type="search"]', 'input');

		const firstChip = page
			.getByRole('group', { name: 'Filter by category' })
			.getByRole('button')
			.nth(1);
		const chipName = await firstChip.textContent();

		const responsePromise = page.waitForResponse((r) => r.url().includes('topCategoryId='));
		await firstChip.click();
		await responsePromise;

		// The chip selection is URL-driven, so it survives a reload (SSR renders
		// the filtered page server-side) and the chip stays highlighted.
		await expect(page).toHaveURL(/topCategoryId=/);
		await page.reload();
		await expect(page).toHaveURL(/topCategoryId=/);

		const reselectedChip = page
			.getByRole('group', { name: 'Filter by category' })
			.getByRole('button', { name: chipName?.trim() });
		await expect(reselectedChip).toBeVisible();
		await expect(reselectedChip).toHaveAttribute('aria-pressed', 'true');
	});

	test('opens a product detail page from the grid', async ({ page }) => {
		await page.goto('/products');

		await page
			.getByRole('link', { name: /View details for/ })
			.first()
			.click();

		await expect(page).toHaveURL(/\/products\/.+$/);
		await expect(page.getByRole('button', { name: 'Go back' })).toBeVisible();
		await expect(page.getByText('incl. VAT').first()).toBeVisible();
	});
});
