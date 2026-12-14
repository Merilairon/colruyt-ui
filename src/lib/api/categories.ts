import { PUBLIC_API_BASE_URL } from '$app/env/public';

export interface Category {
	topCategoryId: string;
	topCategoryName: string;
	productCount: number;
}

/**
 * Categories are small and stable; cache them for the app lifetime so every
 * products-page mount reuses the first fetch.
 */
let categoryCache: Category[] | undefined;

export async function getCategories(): Promise<Category[]> {
	if (categoryCache) return categoryCache;
	const response = await fetch(`${PUBLIC_API_BASE_URL}/categories`);
	const data = await response.json();
	const categories: Category[] = data?.categories ?? [];
	categoryCache = categories;
	return categories;
}
