/** The full URL-param contract of the products page, parsed once in the load function. */
export interface ProductsPageParams {
	page: number;
	pageSize: number;
	searchValue: string;
	includeUnavailable: boolean;
	sort: string;
	topCategoryId?: string;
	minPrice?: number;
	maxPrice?: number;
}

export function productsQueryString(params: ProductsPageParams): string {
	const qs = new URLSearchParams({
		isAvailable: String(!params.includeUnavailable),
		page: String(params.page),
		size: String(params.pageSize)
	});
	if (params.searchValue) qs.set('search', params.searchValue);
	if (params.sort) qs.set('sort', params.sort);
	if (params.topCategoryId) qs.set('topCategoryId', params.topCategoryId);
	if (params.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
	if (params.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
	return qs.toString();
}
