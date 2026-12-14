import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { productsQueryString, type ProductsPageParams } from '#lib/api/products';
import { getCategories, type Category } from '#lib/api/categories';

function parsePositiveInt(value: string | null, fallback: number): number {
	const parsed = parseInt(value ?? '', 10);
	return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function parsePrice(value: string | null): number | undefined {
	if (value === null || value === '') return undefined;
	const parsed = parseFloat(value);
	return Number.isNaN(parsed) || parsed < 0 ? undefined : parsed;
}

export const load = async ({ url, fetch }) => {
	const params: ProductsPageParams = {
		page: parsePositiveInt(url.searchParams.get('page'), 1),
		pageSize: parsePositiveInt(url.searchParams.get('pageSize'), 60),
		searchValue: (url.searchParams.get('searchValue') || '').toLowerCase(),
		includeUnavailable: url.searchParams.get('includeUnavailable') === 'true',
		sort: url.searchParams.get('sort') || 'asc',
		topCategoryId: url.searchParams.get('topCategoryId') || undefined,
		minPrice: parsePrice(url.searchParams.get('minPrice')),
		maxPrice: parsePrice(url.searchParams.get('maxPrice'))
	};

	try {
		const response = await fetch(`${PUBLIC_API_BASE_URL}/products?${productsQueryString(params)}`);
		const data = await response.json();
		// Categories are non-fatal: the chips row hides when unavailable.
		const categories = await getCategories().catch(() => [] as Category[]);
		return {
			params,
			products: data?.products ?? [],
			total: data?.total ?? 0,
			categories,
			error: false
		};
	} catch {
		// The page renders its error state; the retry button refetches client-side.
		return { params, products: [], total: 0, categories: [] as Category[], error: true };
	}
};
