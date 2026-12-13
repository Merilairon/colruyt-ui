<script lang="ts">
	import { page } from '$app/state';
	import { A, Badge, Button, Spinner } from 'flowbite-svelte';
	import { ArrowLeftOutline } from 'flowbite-svelte-icons';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { hasActivePromotion, type Product } from '#lib/pricing';
	import { safeImageUrl } from '#lib/image';
	import ShoppingListControls from '#lib/components/ShoppingListControls.svelte';
	import PriceHistoryChart from '#lib/components/product-detail/PriceHistoryChart.svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let previousPage: string = '/products';

	afterNavigate(({ from, shallow, type }) => {
		if (shallow && type === 'goto') return;
		previousPage =
			from?.url.href.replace(from?.url.protocol + '//' + from?.url.host, '') || previousPage;
	});

	let product = $state<Product | undefined>(undefined);

	onMount(async () => {
		try {
			const productId = page.params.slug?.split('-').pop();
			if (!productId) {
				console.error('Product ID not found in URL');
				return;
			}
			const response = await fetch(`${PUBLIC_API_BASE_URL}/products/${productId}`);
			product = await response.json();
		} catch (error) {
			console.log(error);
		}
	});

	const goBack = () => {
		window.history.back();
	};
</script>

<div>
	<Button color="red" aria-label="Go back" class="mb-4 cursor-pointer" onclick={goBack}>
		<ArrowLeftOutline class="ms-2 h-5 w-5" />
		Back
	</Button>
</div>

{#if product && product.message !== 'Product not found'}
	<div class="container mx-auto px-4">
		<div class="flex flex-col md:flex-row">
			<div class="md:w-1/2">
				<img
					src={safeImageUrl(product.squareImage)}
					alt={product.LongName}
					class="w-half rounded-xl"
				/>
			</div>
			<div class="md:w-1/2 md:pl-8">
				<h1 class="mb-4 text-3xl font-bold dark:text-white">{product.LongName}</h1>
				<div class="mb-4 flex items-center">
					<span class="text-2xl font-bold dark:text-white">
						€{product?.prices?.[0]?.basicPrice}
					</span>
					<span class="ml-2 text-gray-500 dark:text-white">incl. VAT</span>
				</div>

				{#if product.prices?.[0]?.quantityPrice}
					<div class="mb-4 flex items-center">
						<span class="text-2xl font-bold text-accent-500 dark:text-accent-500">
							€{product?.prices?.[0]?.quantityPrice}
						</span>
						<span class="ml-2 text-accent-500 dark:text-accent-500">
							incl. VAT from {product?.prices?.[0]?.quantityPriceQuantity}
						</span>
					</div>
				{/if}
				{#if hasActivePromotion(product)}
					<Badge color="orange" class="mb-4">{$_('shoppingList.promotion')}</Badge>
				{/if}
				<div class="mb-4"><ShoppingListControls {product} /></div>
				<PriceHistoryChart prices={product.prices ?? []} />
			</div>
		</div>

		<div class="flex flex-col md:flex-row">
			<div class="md:w-1/2">
				<A
					target="_blank"
					href="https://fic.colruytgroup.com/productinfo/en/algc/{product.technicalArticleNumber}"
					class="font-medium text-accent-500 hover:underline"
				>
					{$_('page.products.slug.productInfo')}
				</A>
			</div>
		</div>
	</div>
{:else if product && product.message === 'Product not found'}
	<div class="text-center">
		<h1 class="text-3xl font-bold dark:text-white">Product not found</h1>
	</div>
{:else}
	<div class="loading-state">
		<div class="text-center">
			<Spinner />
		</div>
	</div>
{/if}
