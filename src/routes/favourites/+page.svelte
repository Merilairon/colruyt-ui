<script lang="ts">
	import favourites from '../../stores/favourite';
	import { addToShoppingList } from '../../stores/shoppingList';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { Button, PaginationNav, Select } from 'flowbite-svelte';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { _ } from 'svelte-i18n';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import type { Product } from '#lib/pricing';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let pageSize = 60;
	let helper = $state({ page: 1, total: 100 });
	let filteredProducts = $state<Product[]>([]);
	let selectedSortOption = $state('asc');
	let doneFetching = $state(false);
	let fetchError = $state(false);

	let paginationStatus = $derived.by(() => {
		const start = pageSize * (helper.page - 1) + 1;
		const end = Math.min(start + pageSize - 1, helper.total);
		return { start, end, total: helper.total };
	});

	onMount(async () => {
		await fetchProducts(helper.page);
	});

	async function fetchProducts(page: number) {
		if ($favourites.length === 0) {
			filteredProducts = [];
			return;
		}
		try {
			doneFetching = false;
			fetchError = false;
			const response = await fetch(
				`${PUBLIC_API_BASE_URL}/products?page=${page}&size=${pageSize}&sort=${selectedSortOption}&favourites=${$favourites}`
			);
			const data = await response.json();
			helper.total = data.total;
			filteredProducts = data.products;
		} catch (error) {
			console.log(error);
			fetchError = true;
		} finally {
			doneFetching = true;
		}
	}

	const handleSortChange = () => {
		// the backend sorts the favourites set by price-change percentage
		helper.page = 1;
		fetchProducts(helper.page);
	};

	const addAllToShoppingList = () => {
		for (const product of filteredProducts) {
			addToShoppingList(product.productId);
		}
	};

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;
		fetchProducts(helper.page);
	};
</script>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.favourites.nav')}</h1>

{#if $favourites.length > 0}
	<div class="mb-6 flex w-full max-w-md items-center gap-2">
		<Select
			onchange={handleSortChange}
			class="flex-1"
			items={[
				{ value: 'asc', name: $_('sort.biggestDiscount') },
				{ value: 'desc', name: $_('sort.biggestIncrease') }
			]}
			bind:value={selectedSortOption}
		/>
		<Button
			color="light"
			class="shrink-0 cursor-pointer"
			disabled={filteredProducts.length === 0}
			onclick={addAllToShoppingList}
		>
			{$_('page.favourites.addAll')}
		</Button>
	</div>
{/if}

{#if $favourites.length === 0}
	<div class="loading-state">
		<div class="text-center text-muted">{$_('page.favourites.empty')}</div>
	</div>
{:else}
	<StateDisplay
		loading={!doneFetching && filteredProducts.length === 0}
		empty={doneFetching && filteredProducts.length === 0 && !fetchError}
		emptyText={$_('page.favourites.noneFound')}
		error={fetchError && doneFetching}
		errorText={$_('common.errorTitle')}
		retryText={$_('common.retry')}
		onRetry={() => fetchProducts(helper.page)}
	/>

	{#if filteredProducts.length > 0 && !fetchError}
		<div class="mb-4 flex flex-col items-center justify-center gap-2">
			<div class="text-sm text-muted">
				{$_('pagination.showing')}
				<span class="font-semibold text-surface">{paginationStatus.start}</span>
				{$_('pagination.to')}
				<span class="font-semibold text-surface">{paginationStatus.end}</span>
				{$_('pagination.of')}
				<span class="font-semibold text-surface">{paginationStatus.total}</span>
				{$_('pagination.entries')}
			</div>
		</div>

		<div
			class="mb-4 grid grid-flow-row auto-rows-max gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-6 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
		>
			{#each filteredProducts as product (product)}
				<ProductCard {product} includeFavouriteButton={true} />
			{/each}
		</div>

		<div class="mb-4 flex flex-col items-center justify-center gap-2">
			<div class="text-sm text-muted">
				{$_('pagination.showing')}
				<span class="font-semibold text-surface">{paginationStatus.start}</span>
				{$_('pagination.to')}
				<span class="font-semibold text-surface">{paginationStatus.end}</span>
				{$_('pagination.of')}
				<span class="font-semibold text-surface">{paginationStatus.total}</span>
				{$_('pagination.entries')}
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
{/if}
