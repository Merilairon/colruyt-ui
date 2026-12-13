<script lang="ts">
	import favourites from '../../stores/favourite';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { PaginationNav } from 'flowbite-svelte';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { _ } from 'svelte-i18n';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let pageSize = 60;
	let helper = $state({ page: 1, total: 100 });
	let filteredProducts: [] = $state([]);
	let doneFetching = $state(false);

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
			const response = await fetch(
				`${PUBLIC_API_BASE_URL}/products?page=${page}&size=${pageSize}&favourites=${$favourites}`
			);
			const data = await response.json();
			helper.total = data.total;
			filteredProducts = data.products;
		} catch (error) {
			console.log(error);
		} finally {
			doneFetching = true;
		}
	}

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;
		fetchProducts(helper.page);
	};
</script>

{#if $favourites.length === 0}
	<div class="text-center text-gray-900 dark:text-white">Add some favourites to see them here</div>
{:else}
	<StateDisplay
		loading={!doneFetching && filteredProducts.length === 0}
		empty={doneFetching && filteredProducts.length === 0}
		emptyText="No favourite products found"
	/>

	{#if filteredProducts.length > 0}
		<div class="mb-4 flex flex-col items-center justify-center gap-2">
			<div class="text-sm text-gray-700 dark:text-gray-400">
				{$_('pagination.showing')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.start}</span>
				{$_('pagination.to')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.end}</span>
				{$_('pagination.of')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.total}</span>
				{$_('pagination.entries')}
			</div>
		</div>

		<div
			class="mb-4 grid grid-flow-row auto-rows-max gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
		>
			{#each filteredProducts as product (product)}
				<ProductCard {product} includeFavouriteButton={true} />
			{/each}
		</div>

		<div class="mb-4 flex flex-col items-center justify-center gap-2">
			<div class="text-sm text-gray-700 dark:text-gray-400">
				{$_('pagination.showing')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.start}</span>
				{$_('pagination.to')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.end}</span>
				{$_('pagination.of')}
				<span class="font-semibold text-gray-900 dark:text-white">{paginationStatus.total}</span>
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
					<span class="sr-only">Previous</span>
					<ArrowLeftOutline class="h-5 w-5" />
				{/snippet}
				{#snippet nextContent()}
					<span class="sr-only">Next</span>
					<ArrowRightOutline class="h-5 w-5" />
				{/snippet}
			</PaginationNav>
		</div>
	{/if}
{/if}
