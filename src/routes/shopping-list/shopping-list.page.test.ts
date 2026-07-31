import { describe, it, expect, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, waitFor } from '@testing-library/svelte';
import { locale } from 'svelte-i18n';
import '../../lib/i18n';
import ShoppingListPage from './+page.svelte';
import shoppingList from '../../stores/shoppingList';

function makeProduct(id: string) {
	return {
		productId: id,
		name: `Product ${id}`,
		LongName: `Long product ${id}`,
		squareImage: '',
		thumbNail: '',
		technicalArticleNumber: '',
		prices: [{ basicPrice: 100 }],
		promotions: []
	};
}

describe('shopping-list page loading spinner', () => {
	beforeEach(() => {
		locale.set('en');
		shoppingList.set([]);
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({ json: async () => ({ products: [] }) }))
		);
	});

	it('shows the spinner during the initial load and hides it when products are fetched', async () => {
		(vi.mocked(fetch) as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
			json: async () => ({ products: [makeProduct('p1')] })
		});
		shoppingList.set([{ productId: 'p1', quantity: 1 }]);

		const { container } = render(ShoppingListPage);

		expect(container.querySelector('[role="status"]')).toBeInTheDocument();
		await waitFor(() => {
			expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
		});
	});

	it('does not reshow the spinner when an item quantity changes', async () => {
		(vi.mocked(fetch) as ReturnType<typeof vi.fn>).mockResolvedValue({
			json: async () => ({ products: [makeProduct('p1')] })
		});
		shoppingList.set([{ productId: 'p1', quantity: 1 }]);

		const { container } = render(ShoppingListPage);
		await waitFor(() => {
			expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
		});

		shoppingList.update((items) => items.map((item) => ({ ...item, quantity: 5 })));

		expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
	});

	it('does not reshow the spinner when an item is added or removed after the initial load', async () => {
		(vi.mocked(fetch) as ReturnType<typeof vi.fn>).mockResolvedValue({
			json: async () => ({ products: [makeProduct('p1')] })
		});
		shoppingList.set([{ productId: 'p1', quantity: 1 }]);

		const { container } = render(ShoppingListPage);
		await waitFor(() => {
			expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
		});

		shoppingList.set([
			{ productId: 'p1', quantity: 1 },
			{ productId: 'p2', quantity: 1 }
		]);

		expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
	});
});
