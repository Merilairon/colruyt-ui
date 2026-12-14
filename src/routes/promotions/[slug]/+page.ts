import { PUBLIC_API_BASE_URL } from '$app/env/public';

export const load = async ({ params, fetch }) => {
	try {
		const response = await fetch(
			`${PUBLIC_API_BASE_URL}/promotions/${encodeURIComponent(params.slug)}`
		);
		const promotion = await response.json();
		return { promotion, error: false };
	} catch {
		// The page renders its error state; the retry button refetches client-side.
		return { promotion: undefined, error: true };
	}
};
