<script lang="ts">
	import { page } from '$app/state';
	import { A, Badge, Button, Spinner } from 'flowbite-svelte';
	import { ArrowLeftOutline } from 'flowbite-svelte-icons';
	import { afterNavigate } from '$app/navigation';
	import { _ } from 'svelte-i18n';
	import { hasActivePromotion, type Product } from '#lib/pricing';
	import { safeImageUrl } from '#lib/image';
	import ShoppingListControls from '#lib/components/ShoppingListControls.svelte';
	import PriceHistoryChart from '#lib/components/product-detail/PriceHistoryChart.svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let previousPage: string = '/products';

	afterNavigate(({ from, shallow, type }) => {
		if (shallow && type === 'goto') return;
		previousPage =
			from?.url.href.replace(from?.url.protocol + '//' + from?.url.host, '') || previousPage;
	});

	/** Seeded by the load function (F10); the retry button refetches client-side. */
	// svelte-ignore state_referenced_locally
	let product = $state<Product | undefined>(data?.product);
	// svelte-ignore state_referenced_locally
	let fetchError = $state(data?.error ?? false);

	async function fetchProduct() {
		fetchError = false;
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
			fetchError = true;
		}
	}

	const goBack = () => {
		window.history.back();
	};
</script>

<svelte:head>
	{#if product && product.message !== 'Product not found'}
		<title>{product.LongName} — Colruyt</title>
		<meta
			name="description"
			content={$_('page.products.slug.seoDescription', {
				values: { name: product.LongName, price: product?.prices?.[0]?.basicPrice ?? 0 }
			})}
		/>
		<meta property="og:title" content={product.LongName} />
		<meta
			property="og:description"
			content={$_('page.products.slug.seoDescription', {
				values: { name: product.LongName, price: product?.prices?.[0]?.basicPrice ?? 0 }
			})}
		/>
		<meta property="og:image" content={safeImageUrl(product.squareImage)} />
		<meta property="og:type" content="product" />
	{/if}
</svelte:head>

<div>
	<Button
		color="light"
		aria-label={$_('common.goBack')}
		class="mb-6 cursor-pointer"
		onclick={goBack}
	>
		<ArrowLeftOutline class="me-2 h-5 w-5" />
		{$_('common.back')}
	</Button>
</div>

{#if fetchError}
	<div class="loading-state">
		<div class="flex flex-col items-center gap-3 text-center text-surface">
			{$_('common.errorTitle')}
			<Button color="light" class="cursor-pointer" onclick={fetchProduct}>
				{$_('common.retry')}
			</Button>
		</div>
	</div>
{:else if product && product.message !== 'Product not found'}
	<div class="container mx-auto px-4">
		<div class="flex flex-col md:flex-row md:gap-10">
			<div
				class="mb-6 flex items-center justify-center rounded-2xl border border-gray-200 bg-white p-6 md:mb-0 md:w-1/2 dark:border-gray-700 dark:bg-gray-800"
			>
				<img
					src={safeImageUrl(product.squareImage)}
					alt={product.LongName}
					class="max-h-80 w-auto max-w-full rounded-xl"
				/>
			</div>
			<div class="md:w-1/2">
				<h1 class="mb-4 text-3xl font-bold text-surface">{product.LongName}</h1>
				<div class="mb-4 flex flex-wrap items-center gap-3">
					<span class="rounded-md price-tag px-3 py-1.5 text-2xl font-bold tabular-nums">
						€{product?.prices?.[0]?.basicPrice}
					</span>
					<span class="text-sm text-muted">{$_('page.products.slug.inclVat')}</span>
				</div>

				{#if product.prices?.[0]?.quantityPrice}
					<div class="mb-4 flex flex-wrap items-center gap-3">
						<span class="text-xl font-bold text-accent-700 tabular-nums dark:text-accent-300">
							€{product?.prices?.[0]?.quantityPrice}
						</span>
						<span class="text-sm text-muted">
							{$_('page.products.slug.inclVatFrom', {
								values: { quantity: product?.prices?.[0]?.quantityPriceQuantity }
							})}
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

		<div class="mt-6 flex flex-col md:flex-row">
			<div class="md:w-1/2">
				<A
					target="_blank"
					href="https://fic.colruytgroup.com/productinfo/en/algc/{product.technicalArticleNumber}"
					class="font-medium text-accent-700 hover:underline dark:text-accent-300"
				>
					{$_('page.products.slug.productInfo')}
				</A>
			</div>
		</div>
	</div>
{:else if product && product.message === 'Product not found'}
	<div class="text-center">
		<h1 class="text-3xl font-bold text-surface">{$_('page.products.slug.notFound')}</h1>
	</div>
{:else}
	<div class="loading-state">
		<div class="text-center">
			<Spinner />
		</div>
	</div>
{/if}
