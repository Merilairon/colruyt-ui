<script lang="ts">
	import { page } from '$app/state';
	import { PaginationNav, Spinner, Button } from 'flowbite-svelte';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { goto } from '$app/navigation';
	import { _ } from 'svelte-i18n';
	import type { Product } from '#lib/pricing';
	import { matchesCategory } from '#lib/category';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let {
		fromPercentage = $bindable(),
		toPercentage = $bindable(),
		category = $bindable()
	} = $props();

	let pageSize = 60;
	let helper = $state({ start: 1, end: pageSize, page: 1, total: 100 });
	let doneFetching = $state(false);
	let fetchError = $state(false);
	/** Route-scoped data: each accordion instance owns its product set. */
	let products = $state<Product[]>([]);

	/**
	 * Interim client-side category filter. `GET /products/changes` ignores the
	 * `category` param today, so category-type change filters would silently
	 * show all price drops. This filters each fetched page; totals and
	 * pagination still reflect the unfiltered set until the backend adds the
	 * param (docs/BACKEND_CATEGORY_IMPLEMENTATION.md, item 1) — then this
	 * derived value and `matchesCategory` can be removed.
	 */
	let visibleProducts = $derived(
		category ? products.filter((product) => matchesCategory(product, category)) : products
	);

	onMount(async () => {
		await fetchProducts(helper.page);
	});

	function fetchProducts(page: number) {
		doneFetching = false;
		fetchError = false;
		let url = `${PUBLIC_API_BASE_URL}/products/changes?&page=${page}&size=${pageSize}&fromPerc=${fromPercentage || -1000}&toPerc=${toPercentage || 0}`;
		if (category) {
			url += `&category=${category}`;
		}
		fetch(url)
			.then((response) => response.json())
			.then((data) => {
				helper.total = data.total;
				if (pageSize > data.total) {
					helper.end = data.total;
				}
				products = data.products;
				doneFetching = true;
			})
			.catch((error) => {
				console.log(error);
				fetchError = true;
				doneFetching = true;
				return [];
			});
	}

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;

		helper.start = pageSize * (helper.page - 1) + 1;
		helper.end = helper.start + pageSize - 1;

		const url = new URL(page.url.toString());
		url.searchParams.set('page', helper.page.toString());
		url.searchParams.set('pageSize', pageSize.toString());

		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url, { shallow: true, replace: true, state: page.state });
		fetchProducts(helper.page);
	};
</script>

{#if products.length === 0 && !doneFetching}
	<div class="loading-state animate-pulse">
		<div class="text-center">
			<Spinner />
		</div>
	</div>
{:else if fetchError}
	<div class="loading-state">
		<div class="flex flex-col items-center gap-3 text-center text-surface">
			{$_('common.errorTitle')}
			<Button color="light" class="cursor-pointer" onclick={() => fetchProducts(helper.page)}>
				{$_('common.retry')}
			</Button>
		</div>
	</div>
{:else if visibleProducts.length === 0 && doneFetching}
	<div class="loading-state">
		<div class="text-center text-surface">{$_('page.products.noneFound')}</div>
	</div>
{:else}
	<div class="mb-4 flex flex-col items-center justify-center gap-2">
		<div class="text-sm text-muted">
			{$_('pagination.showing')}
			<span class="font-semibold text-surface">{helper.start}</span>
			{$_('pagination.to')}
			<span class="font-semibold text-surface">{helper.end}</span>
			{$_('pagination.of')}
			<span class="font-semibold text-surface">{helper.total}</span>
			{$_('pagination.entries')}
		</div>
	</div>
	<div
		class="mb-4 grid grid-flow-row auto-rows-max gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-6 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
	>
		{#each visibleProducts as product (product.productId)}
			<ProductCard {product} includeFavouriteButton={true} />
		{/each}
	</div>
	<div class="mb-4 flex flex-col items-center justify-center gap-2">
		<div class="mb-4 flex flex-col items-center justify-center gap-2">
			<div class="text-sm text-muted">
				{$_('pagination.showing')}
				<span class="font-semibold text-surface">{helper.start}</span>
				{$_('pagination.to')}
				<span class="font-semibold text-surface">{helper.end}</span>
				{$_('pagination.of')}
				<span class="font-semibold text-surface">{helper.total}</span>
				{$_('pagination.entries')}
			</div>
		</div>

		<PaginationNav
			currentPage={helper.page}
			onPageChange={handlePageChange}
			totalPages={Math.ceil(helper.total / pageSize)}
			table
			size="large"
		>
			{#snippet prevContent()}
				<span class="sr-only">{$_('pagination.previous')}</span>
				<ArrowLeftOutline class="h-5 w-5" />
			{/snippet}
			{#snippet nextContent()}
				<span class="sr-only">{$_('pagination.next')}</span>
				<ArrowRightOutline class="h-5 w-5" />
			{/snippet}
		</PaginationNav>
	</div>
{/if}
