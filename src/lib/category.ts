/**
 * Interim client-side category matching. `GET /products/changes` ignores the
 * `category` query param today, so category-type change filters would
 * otherwise silently show every price drop. This matches the filter's free
 * text against the product's top category name, case-insensitive substring.
 *
 * Once the backend accepts `category` on the endpoint
 * (see docs/BACKEND_CATEGORY_IMPLEMENTATION.md, item 1), the client-side
 * filter and this helper can be removed.
 */
export function matchesCategory(product: { topCategoryName?: string }, category: string): boolean {
	const name = product.topCategoryName?.toLowerCase().trim();
	const query = category.toLowerCase().trim();
	if (!name || !query) return false;
	return name.includes(query);
}
