<script lang="ts">
	import { page } from '$app/state';
	import { PaginationNav, Search, Spinner, Select, Toggle } from 'flowbite-svelte';
	import { debounce } from '#lib/debounce';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import { goto } from '$app/navigation';
	import { _ } from 'svelte-i18n';
	import type { Product } from '#lib/pricing';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let pageSize = $state(60);
	// svelte-ignore state_referenced_locally
	let helper = $state({ start: 1, end: pageSize, page: 1, total: 100 });
	let includeUnavailable = $state(false);
	let savedSearchValue = $state('');
	let selectedSortValue = $state('asc');
	/** Route-scoped data: the products page owns its product set. */
	let products = $state<Product[]>([]);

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

	const searchProductsDebounced = debounce(searchProducts);

	function persistFiltersInUrl() {
		const url = new URL(page.url.toString());
		url.searchParams.set('searchValue', savedSearchValue);
		url.searchParams.set('page', helper.page.toString());
		url.searchParams.set('pageSize', pageSize.toString());
		url.searchParams.set('includeUnavailable', includeUnavailable.toString());

		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url, { shallow: true, replace: true, state: page.state });
	}

	function searchProducts(event: Event) {
		// reset pagination
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		const target = event.target as HTMLInputElement;
		if (target) {
			savedSearchValue = target.value.toLowerCase();
		}

		persistFiltersInUrl();

		fetchProducts(
			helper.page,
			!includeUnavailable,
			savedSearchValue ? savedSearchValue : undefined,
			selectedSortValue
		);
	}

	let fetchController: AbortController | undefined;
	let fetchError = $state(false);

	function fetchProducts(
		page: number,
		isAvailable: boolean,
		searchValue: string | undefined,
		sortValue: string | undefined
	) {
		fetchError = false;
		fetchController?.abort();
		const controller = new AbortController();
		fetchController = controller;
		fetch(
			`${PUBLIC_API_BASE_URL}/products?isAvailable=${isAvailable}&page=${page}&size=${pageSize}${searchValue ? `&search=${searchValue}` : ''}${sortValue ? `&sort=${sortValue}` : ''}`,
			{ signal: controller.signal }
		)
			.then((response) => response.json())
			.then((data) => {
				if (!data) return;
				helper.total = data.total || 0;
				if (pageSize > data.total) {
					helper.end = data.total;
				}
				products = data.products || [];
			})
			.catch((error) => {
				if (error?.name === 'AbortError') return;
				console.log(error);
				fetchError = true;
				return [];
			});
	}

	const retryFetch = () => {
		fetchProducts(
			helper.page,
			!includeUnavailable,
			savedSearchValue ? savedSearchValue : undefined,
			selectedSortValue
		);
	};

	const handleSortChange = () => {
		fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	};

	const handleAvailabilityChange = () => {
		// reset pagination: the available set (and totals) change with the filter
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		persistFiltersInUrl();
		fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	};

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;

		helper.start = pageSize * (helper.page - 1) + 1;
		helper.end = helper.start + pageSize - 1;

		persistFiltersInUrl();
		fetchProducts(helper.page, !includeUnavailable, savedSearchValue, selectedSortValue);
	};
</script>

<svelte:head>
	<title>Colruyt products</title>
	<meta name="description" content="An overview of all the products at Colruyt" />
</svelte:head>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.products.nav')}</h1>

<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
	<Search class="sm:col-span-3" value={savedSearchValue} oninput={searchProductsDebounced} />

	<Select
		items={[
			{ value: 'asc', name: $_('sort.biggestDiscount') },
			{ value: 'desc', name: $_('sort.biggestIncrease') }
		]}
		bind:value={selectedSortValue}
		onchange={handleSortChange}
	/>
</div>

<div class="mb-6 flex items-center">
	<Toggle bind:checked={includeUnavailable} onchange={handleAvailabilityChange}>
		<span class="text-sm text-muted">{$_('page.products.includeUnavailable')}</span>
	</Toggle>
</div>

{#if fetchError}
	<StateDisplay
		error={true}
		errorText={$_('common.errorTitle')}
		retryText={$_('common.retry')}
		onRetry={retryFetch}
	/>
{:else if products.length === 0}
	<div class="loading-state animate-pulse">
		<div class="text-center">
			{#if savedSearchValue}
				<span class="font-semibold text-surface">{$_('page.products.noResults')}</span>
			{:else}
				<Spinner />
			{/if}
		</div>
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
		{#each products as product (product.productId)}
			<ProductCard {product} includeFavouriteButton={true} />
		{/each}
	</div>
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
