<script lang="ts">
	import { page } from '$app/state';
	import { Button, Input, PaginationNav, Search, Spinner, Select, Toggle } from 'flowbite-svelte';
	import { debounce } from '#lib/debounce';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { onMount } from 'svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import { goto } from '$app/navigation';
	import { _ } from 'svelte-i18n';
	import type { Product } from '#lib/pricing';
	import { productsQueryString, type ProductsPageParams } from '#lib/api/products';
	import { getCategories, type Category } from '#lib/api/categories';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	interface ProductsBrowserInitial {
		params: ProductsPageParams;
		products: Product[];
		total: number;
		categories?: Category[];
		error: boolean;
	}

	/** Server-loaded first page (F10). Absent only when the component is used without a load function. */
	let { initial }: { initial?: ProductsBrowserInitial } = $props();

	// svelte-ignore state_referenced_locally
	const seededParams = initial?.params;
	const initialPage = seededParams?.page ?? 1;
	const initialPageSize = seededParams?.pageSize ?? 60;
	// svelte-ignore state_referenced_locally
	const initialTotal = initial?.total ?? 100;

	let pageSize = $state(initialPageSize);
	let helper = $state({
		start: 1 + initialPageSize * (initialPage - 1),
		end: initialPageSize > initialTotal ? initialTotal : initialPageSize * initialPage,
		page: initialPage,
		total: initialTotal
	});
	let includeUnavailable = $state(seededParams?.includeUnavailable ?? false);
	let savedSearchValue = $state(seededParams?.searchValue ?? '');
	let selectedSortValue = $state(seededParams?.sort ?? 'asc');
	let selectedCategoryId = $state<string | undefined>(seededParams?.topCategoryId);
	let minPrice = $state<number | undefined>(seededParams?.minPrice);
	let maxPrice = $state<number | undefined>(seededParams?.maxPrice);
	/** Draft values for the price inputs; applied on change (Enter/blur). */
	let minPriceInput = $state<string | number>(
		seededParams?.minPrice !== undefined ? seededParams.minPrice : ''
	);
	let maxPriceInput = $state<string | number>(
		seededParams?.maxPrice !== undefined ? seededParams.maxPrice : ''
	);
	/** Route-scoped data: the products page owns its product set. */
	// svelte-ignore state_referenced_locally
	let products = $state<Product[]>(initial?.products ?? []);
	/** Seeded by the load function so the chips render server-side (F5). */
	// svelte-ignore state_referenced_locally
	let categories = $state<Category[]>(initial?.categories ?? []);

	onMount(async () => {
		// Seeded by the load function: no client-side refetch on load (F10).
		if (initial) {
			// The load function fetches categories in parallel; refetch only if
			// that failed (e.g. transient /categories error) — non-fatal either way.
			if (categories.length === 0) {
				getCategories()
					.then((fetched) => (categories = fetched))
					.catch(() => {});
			}
			return;
		}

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
		await fetchProducts();
	});

	const searchProductsDebounced = debounce(searchProducts);

	function persistFiltersInUrl() {
		const url = new URL(page.url.toString());
		url.searchParams.set('searchValue', savedSearchValue);
		url.searchParams.set('page', helper.page.toString());
		url.searchParams.set('pageSize', pageSize.toString());
		url.searchParams.set('includeUnavailable', includeUnavailable.toString());
		url.searchParams.set('sort', selectedSortValue);
		if (selectedCategoryId) {
			url.searchParams.set('topCategoryId', selectedCategoryId);
		} else {
			url.searchParams.delete('topCategoryId');
		}
		if (minPrice !== undefined) {
			url.searchParams.set('minPrice', String(minPrice));
		} else {
			url.searchParams.delete('minPrice');
		}
		if (maxPrice !== undefined) {
			url.searchParams.set('maxPrice', String(maxPrice));
		} else {
			url.searchParams.delete('maxPrice');
		}

		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url, { shallow: true, replace: true, state: page.state });
	}

	function currentParams(): ProductsPageParams {
		return {
			page: helper.page,
			pageSize,
			searchValue: savedSearchValue,
			includeUnavailable,
			sort: selectedSortValue,
			topCategoryId: selectedCategoryId,
			minPrice,
			maxPrice
		};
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
		fetchProducts();
	}

	let fetchController: AbortController | undefined;
	// svelte-ignore state_referenced_locally
	let fetchError = $state(initial?.error ?? false);

	function fetchProducts() {
		fetchError = false;
		fetchController?.abort();
		const controller = new AbortController();
		fetchController = controller;
		fetch(`${PUBLIC_API_BASE_URL}/products?${productsQueryString(currentParams())}`, {
			signal: controller.signal
		})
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
		fetchProducts();
	};

	const handleSortChange = () => {
		persistFiltersInUrl();
		fetchProducts();
	};

	const handleAvailabilityChange = () => {
		// reset pagination: the available set (and totals) change with the filter
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		persistFiltersInUrl();
		fetchProducts();
	};

	const handleCategoryChange = (categoryId: string | undefined) => {
		selectedCategoryId = categoryId;
		// reset pagination: the filtered set (and totals) change with the category
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		persistFiltersInUrl();
		fetchProducts();
	};

	function parsePriceInput(value: string | number | null | undefined): number | undefined {
		// Svelte coerces bind:value on number inputs to a number; empty is ''.
		if (value === undefined || value === null || value === '') return undefined;
		const parsed = typeof value === 'number' ? value : parseFloat(value);
		return Number.isNaN(parsed) || parsed < 0 ? undefined : parsed;
	}

	const handlePriceChange = () => {
		minPrice = parsePriceInput(minPriceInput);
		maxPrice = parsePriceInput(maxPriceInput);
		// reset pagination: the filtered set (and totals) change with the range
		helper.page = 1;
		helper.start = 1;
		helper.end = pageSize;

		persistFiltersInUrl();
		fetchProducts();
	};

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;

		helper.start = pageSize * (helper.page - 1) + 1;
		helper.end = helper.start + pageSize - 1;

		persistFiltersInUrl();
		fetchProducts();
	};
</script>

<svelte:head>
	<title>{$_('page.products.seoTitle')}</title>
	<meta name="description" content={$_('page.products.seoDescription')} />
</svelte:head>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.products.nav')}</h1>

<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
	<Search class="sm:col-span-2" value={savedSearchValue} oninput={searchProductsDebounced} />

	<Select
		items={[
			{ value: 'asc', name: $_('sort.biggestDiscount') },
			{ value: 'desc', name: $_('sort.biggestIncrease') },
			{ value: 'priceAsc', name: $_('sort.priceLowToHigh') },
			{ value: 'priceDesc', name: $_('sort.priceHighToLow') }
		]}
		bind:value={selectedSortValue}
		onchange={handleSortChange}
	/>

	<div class="flex gap-2">
		<Input
			type="number"
			min="0"
			step="0.01"
			placeholder={$_('page.products.minPrice')}
			aria-label={$_('page.products.minPrice')}
			bind:value={minPriceInput}
			onchange={handlePriceChange}
		/>
		<Input
			type="number"
			min="0"
			step="0.01"
			placeholder={$_('page.products.maxPrice')}
			aria-label={$_('page.products.maxPrice')}
			bind:value={maxPriceInput}
			onchange={handlePriceChange}
		/>
	</div>
</div>

<div class="mb-6 flex items-center">
	<Toggle bind:checked={includeUnavailable} onchange={handleAvailabilityChange}>
		<span class="text-sm text-muted">{$_('page.products.includeUnavailable')}</span>
	</Toggle>
</div>

{#if categories.length > 0}
	<div class="mb-6 flex flex-wrap gap-2" role="group" aria-label={$_('page.products.categories')}>
		<Button
			pill
			color={selectedCategoryId === undefined ? 'primary' : 'light'}
			class="cursor-pointer"
			aria-pressed={selectedCategoryId === undefined}
			onclick={() => handleCategoryChange(undefined)}
		>
			{$_('page.products.allCategories')}
		</Button>
		{#each categories as category (category.topCategoryId)}
			<Button
				pill
				color={selectedCategoryId === category.topCategoryId ? 'primary' : 'light'}
				class="cursor-pointer"
				aria-pressed={selectedCategoryId === category.topCategoryId}
				onclick={() => handleCategoryChange(category.topCategoryId)}
			>
				{category.topCategoryName}
				<span class="ms-1 text-xs opacity-70">{category.productCount}</span>
			</Button>
		{/each}
	</div>
{/if}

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
			{#if savedSearchValue || selectedCategoryId || minPrice !== undefined || maxPrice !== undefined}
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
