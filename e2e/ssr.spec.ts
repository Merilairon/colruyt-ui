import { expect, test } from '@playwright/test';

// F10: the list and detail pages must render real content from server HTML,
// with no JavaScript running — the definitive SSR proof.
test.describe('server-side rendering (JS disabled)', () => {
	test.use({ javaScriptEnabled: false });

	test('renders the products page from server HTML', async ({ page }) => {
		await page.goto('/products');

		const productLinks = page.getByRole('link', { name: /View details for/ });
		await expect(productLinks.first()).toBeVisible();
		expect(await productLinks.count()).toBeGreaterThanOrEqual(1);
	});

	test('renders a product detail page from server HTML', async ({ page }) => {
		await page.goto('/products');

		const firstLink = page.getByRole('link', { name: /View details for/ }).first();
		await firstLink.waitFor();
		const href = await firstLink.getAttribute('href');
		expect(href).toBeTruthy();

		await page.goto(href!);

		const heading = page.getByRole('heading', { level: 1 });
		await expect(heading).toBeVisible();
		const productName = (await heading.textContent())?.trim() ?? '';
		expect(productName.length).toBeGreaterThan(0);

		// SEO: the title and Open Graph tags are server-rendered.
		await expect(page).toHaveTitle(new RegExp(`${productName}`));
		const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
		expect(ogTitle).toBe(productName);
		expect(await page.locator('meta[property="og:type"]').getAttribute('content')).toBe('product');
	});

	test('renders a promotion detail page from server HTML', async ({ page }) => {
		await page.goto('/promotions');

		// SSR renders route-relative hrefs (e.g. "./promotions/123"), so match
		// on the contained path, not a leading slash.
		const promotionLink = page.locator('main a[href*="/promotions/"]').first();
		await promotionLink.waitFor();
		const href = await promotionLink.getAttribute('href');
		expect(href).toBeTruthy();

		await page.goto(href!);

		await expect(page.locator('main')).toContainText(/\w/);
		expect(await page.locator('meta[property="og:title"]').count()).toBeGreaterThanOrEqual(1);
	});
});
