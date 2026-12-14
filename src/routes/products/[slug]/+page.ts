import { PUBLIC_API_BASE_URL } from '$app/env/public';

export const load = async ({ params, fetch }) => {
	try {
		const productId = params.slug?.split('-').pop();
		if (!productId) {
			return { product: undefined, error: false };
		}
		const response = await fetch(
			`${PUBLIC_API_BASE_URL}/products/${encodeURIComponent(productId)}`
		);
		const product = await response.json();
		return { product, error: false };
	} catch {
		// The page renders its error state; the retry button refetches client-side.
		return { product: undefined, error: true };
	}
};
