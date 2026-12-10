<script lang="ts">
	import { page } from '$app/state';
	import { A, Badge, Button, Spinner } from 'flowbite-svelte';
	import { Chart } from '@flowbite-svelte-plugins/chart';
	import { ArrowLeftOutline } from 'flowbite-svelte-icons';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { hasActivePromotion, type Product, type ProductPrice } from '#lib/pricing.ts';
	import { safeImageUrl } from '#lib/image.ts';
	import ShoppingListControls from '#lib/components/ShoppingListControls.svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let previousPage: string = '/products';

	afterNavigate(({ from, shallow, type }) => {
		if (shallow && type === 'goto') return;
		previousPage = from?.url.href.replace(from?.url.protocol + '//' + from?.url.host, '') || previousPage;
	});

	let product = $state<Product | undefined>(undefined);
	let options = $state({
		theme: {
			mode: 'dark' as const
		},
		chart: {
			height: '400px',
			maxWidth: '100%',
			type: 'area' as const,
			fontFamily: 'Inter, sans-serif',
			background: '#475569',
			dropShadow: {
				enabled: false
			},
			toolbar: {
				show: true
			}
		},
		dataLabels: {
			enabled: false
		},
		fill: {
			type: 'gradient' as const,
			gradient: {
				shadeIntensity: 1,
				opacityFrom: 0.7,
				opacityTo: 0.9,
				stops: [0, 90, 100]
			}
		},
		stroke: {
			curve: 'stepline' as const
		},
		tooltip: {
			enabled: true,
			x: {
				show: true
			}
		},
		series: [
			{
				name: 'Price P1',
				// return the prices sorted by date
				data: [] as { x: string; y: number }[],
				color: '#f5782d'
			},
			{
				name: 'Price P2',
				// return the prices sorted by date
				data: [] as { x: string; y: number }[],
				color: '#f52d5a'
			}
		],
		xaxis: {
			type: 'datetime' as const
		},
		yaxis: {
			min: 0
		}
	});

	onMount(async () => {
		try {
			const productId = page.params.slug?.split('-').pop();
			if (!productId) {
				console.error('Product ID not found in URL');
				return;
			}
			const response = await fetch(
				`${PUBLIC_API_BASE_URL}/products/${productId}`
			);
			product = await response.json();
			options = {
				...options,
				series: [
					{
						...options.series[0],
						data:
							product?.prices
								?.filter((p): p is ProductPrice => !!p)
								?.sort(
									(a, b) =>
										new Date(a.date ?? '').getTime() - new Date(b.date ?? '').getTime()
								)
								?.map((p) => ({ x: p.date ?? '', y: p.basicPrice })) ?? []
					},
					{
						...options.series[1],
						data:
							product?.prices
								?.filter(
									(p): p is ProductPrice & { quantityPrice: number } =>
										!!p && p.quantityPrice !== undefined
								)
								?.sort(
									(a, b) =>
										new Date(a.date ?? '').getTime() - new Date(b.date ?? '').getTime()
								)
								?.map((p) => ({ x: p.date ?? '', y: p.quantityPrice })) ?? []
					}
				]
			};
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
				<img src={safeImageUrl(product.squareImage)} alt={product.LongName} class="w-half rounded-xl" />
			</div>
			<div class="md:w-1/2 md:pl-8">
				<h1 class="mb-4 text-3xl font-bold dark:text-white">{product.LongName}</h1>
				<div class="mb-4 flex items-center">
					<span class="text-2xl font-bold dark:text-white">€{product?.prices?.[0]?.basicPrice}</span>
					<span class="ml-2 text-gray-500 dark:text-white">incl. VAT</span>
				</div>

				{#if product.prices?.[0]?.quantityPrice}
					<div class="mb-4 flex items-center">
						<span class="text-2xl font-bold text-orange-500 dark:text-orange-500"
							>€{product?.prices?.[0]?.quantityPrice}</span
						>
						<span class="ml-2 text-orange-500 dark:text-orange-500"
							>incl. VAT from {product?.prices?.[0]?.quantityPriceQuantity}</span
						>
					</div>
				{/if}
				{#if hasActivePromotion(product)}
					<Badge color="orange" class="mb-4">{$_('shoppingList.promotion')}</Badge>
				{/if}
				<div class="mb-4"><ShoppingListControls product={product} /></div>
				<Chart options={options} />
			</div>
		</div>

		<div class="flex flex-col md:flex-row">
			<div class="md:w-1/2">
				<A
					target="_blank"
					href="https://fic.colruytgroup.com/productinfo/en/algc/{product.technicalArticleNumber}"
					class="font-medium text-orange-500 hover:underline"
					>{$_('page.products.slug.productInfo')}</A
				>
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

<style>
	.loading-state {
		display: grid;
		place-items: center;
		min-height: 200px;
	}
</style>
