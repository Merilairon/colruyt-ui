<script lang="ts">
	import { page } from '$app/state';
	import { PaginationNav, Search, Spinner, Select } from 'flowbite-svelte';
	import { debounce } from '#lib/debounce.ts';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import products from '../../stores/products';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { goto } from '$app/navigation';
	import { _ } from 'svelte-i18n';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let pageSize = $state(60);
	// svelte-ignore state_referenced_locally
	let helper = $state({ start: 1, end: pageSize, page: 1, total: 100 });
	let includeUnavailable = false;
	let savedSearchValue = $state('');
	let selectedSortValue = $state('asc');

	onMount(async () => {
		if (page.url.searchParams.get('includeUnavailable')) {
			includeUnavailable = page.url.searchParams.get('includeUnavailable') === 'true';
		}
		if (page.url.searchParams.get('page')) {
			const pageParam = page.url.searchParams.get('page');
			if (pageParam) {
				helper.page = parseInt(pageParam);
				helper.start += pageSize * (helper.page - 1);
				helper.end = helper.start + pageSize - 1;
			}
		}
		if (page.url.searchParams.get('pageSize')) {
			const pageSizeParam = page.url.searchParams.get('pageSize');
			if (pageSizeParam) {
				pageSize = parseInt(pageSizeParam);
			}
		}
		if (page.url.searchParams.get('searchValue')) {
			savedSearchValue = page.url.searchParams.get('searchValue') || '';
		}
		await fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	});

	const searchProductsDebounced = debounce(searchProducts, 1000);

	function searchProducts(event: Event) {
		// reset pagination
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		const target = event.target as HTMLInputElement;
		if (target) {
			savedSearchValue = target.value.toLowerCase();
		}

		const url = new URL(page.url.toString());
		url.searchParams.set('searchValue', savedSearchValue);
		url.searchParams.set('page', helper.page.toString());
		url.searchParams.set('pageSize', pageSize.toString());

		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url, { shallow: true, replace: true, state: page.state });

		fetchProducts(
			helper.page,
			!includeUnavailable,
			savedSearchValue ? savedSearchValue : undefined,
			selectedSortValue
		);
	}

	function fetchProducts(
		page: number,
		isAvailable: boolean,
		searchValue: string | undefined,
		sortValue: string | undefined
	) {
		fetch(
			`${PUBLIC_API_BASE_URL}/products?isAvailable=${isAvailable}&page=${page}&size=${pageSize}${searchValue ? `&search=${searchValue}` : ''}${sortValue ? `&sort=${sortValue}` : ''}`
		)
			.then((response) => response.json())
			.then((data) => {
				if (!data) return;
				helper.total = data.total || 0;
				if (pageSize > data.total) {
					helper.end = data.total;
				}
				products.set(data.products || []);
			})
			.catch((error) => {
				console.log(error);
				return [];
			});
	}

	const handleSortChange = () => {
		fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	};

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;

		helper.start = pageSize * (helper.page - 1) + 1;
		helper.end = helper.start + pageSize - 1;

		const url = new URL(page.url.toString());
		url.searchParams.set('searchValue', savedSearchValue);
		url.searchParams.set('page', helper.page.toString());
		url.searchParams.set('pageSize', pageSize.toString());

		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url, { shallow: true, replace: true, state: page.state });
		fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	};
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-4">
	<Search
		class="mb-4 sm:col-span-3"
		value={savedSearchValue}
		oninput={searchProductsDebounced}
	/>

	<Select
		class="mb-4"
		items={[
			{ value: 'desc', name: $_('sort.descending') },
			{ value: 'asc', name: $_('sort.ascending') }
		]}
		bind:value={selectedSortValue}
		onchange={handleSortChange}
	/>
</div>

{#if $products.length === 0}
	<div class="loading-state animate-pulse">
		<div class="text-center">
			{#if savedSearchValue}
				<span class="font-semibold text-gray-900 dark:text-white">No results found</span>
			{:else}
				<Spinner />
			{/if}
		</div>
	</div>
{:else}
	<div class="mb-4 flex flex-col items-center justify-center gap-2">
		<div class="text-sm text-gray-700 dark:text-gray-400">
			{$_('pagination.showing')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.start}</span>
			{$_('pagination.to')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.end}</span>
			{$_('pagination.of')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.total}</span>
			{$_('pagination.entries')}
		</div>
	</div>
	<div
		class="mb-4 grid grid-flow-row auto-rows-max gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
	>
		{#each $products as product (product.productId)}
			<ProductCard product={product} includeFavouriteButton={true} />
		{/each}
	</div>
	<div class="mb-4 flex flex-col items-center justify-center gap-2">
		<div class="text-sm text-gray-700 dark:text-gray-400">
			{$_('pagination.showing')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.start}</span>
			{$_('pagination.to')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.end}</span>
			{$_('pagination.of')}
			<span class="font-semibold text-gray-900 dark:text-white">{helper.total}</span>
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

<style>
	.loading-state {
		display: grid;
		place-items: center;
		min-height: 200px;
	}
</style>
