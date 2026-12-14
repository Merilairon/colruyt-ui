import { expect, test } from '@playwright/test';

test.describe('language selection', () => {
	test('changing the language before hydration completes still applies', async ({ page }) => {
		await page.goto('/products');

		// Change the language as soon as the server-rendered select is visible:
		// Svelte has not attached its handlers yet, so only the native capture
		// in app.html records the choice. It must be applied after hydration.
		const navSelect = page.getByRole('combobox').first();
		await navSelect.waitFor();
		await navSelect.selectOption('fr');

		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produits', {
			timeout: 15_000
		});
		await expect(navSelect).toHaveValue('fr');
	});

	test('the chosen language persists across a reload', async ({ page }) => {
		await page.goto('/products');
		const navSelect = page.getByRole('combobox').first();
		await navSelect.waitFor();

		await navSelect.selectOption('nl');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Producten', {
			timeout: 15_000
		});

		await page.reload();
		const navSelectAfterReload = page.getByRole('combobox').first();
		await expect(navSelectAfterReload).toHaveValue('nl', { timeout: 15_000 });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Producten', {
			timeout: 15_000
		});
	});
});
