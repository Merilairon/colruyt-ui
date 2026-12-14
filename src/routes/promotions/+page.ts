import { PUBLIC_API_BASE_URL } from '$app/env/public';

export const load = async ({ url, fetch }) => {
	const sort = url.searchParams.get('sort') || 'desc';
	try {
		const response = await fetch(
			`${PUBLIC_API_BASE_URL}/promotions?page=1&size=60&sort=${encodeURIComponent(sort)}`
		);
		const data = await response.json();
		return {
			sort,
			promotions: data?.promotions ?? [],
			total: data?.total ?? 0,
			error: false
		};
	} catch {
		// The page renders its error state; the retry button refetches client-side.
		return { sort, promotions: [], total: 0, error: true };
	}
};
