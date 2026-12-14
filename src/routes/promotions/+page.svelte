<script lang="ts">
	import { Button, PaginationNav, Select } from 'flowbite-svelte';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import { onMount } from 'svelte';
	import PromotionCard from '#lib/components/PromotionCard.svelte';
	import { _ } from 'svelte-i18n';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import type { Promotion } from '#lib/pricing';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let pageSize = 60;
	// svelte-ignore state_referenced_locally
	let helper = $state({ page: 1, total: data?.total ?? 100 });
	/** Route-scoped data: the promotions page owns its promotion set. */
	// svelte-ignore state_referenced_locally
	let promotions = $state<Promotion[]>(data?.promotions ?? []);
	// svelte-ignore state_referenced_locally
	let selectedSortOption = $state(data?.sort ?? 'desc');
	let sortOptions = [
		{ value: 'asc', name: $_('sort.ascending') },
		{ value: 'desc', name: $_('sort.descending') }
	];
	/** Seeded by the load function (F10): the server rendered the first page. */
	// svelte-ignore state_referenced_locally
	let doneFetching = $state(data !== undefined);
	// svelte-ignore state_referenced_locally
	let fetchError = $state(data?.error ?? false);

	let paginationStatus = $derived.by(() => {
		const start = pageSize * (helper.page - 1) + 1;
		const end = Math.min(start + pageSize - 1, helper.total);
		return { start, end, total: helper.total };
	});

	onMount(async () => {
		// Seeded by the load function: no client-side refetch on load (F10).
		if (data) return;
		await fetchPromotions(helper.page);
	});

	async function fetchPromotions(page: number) {
		try {
			doneFetching = false;
			fetchError = false;
			const response = await fetch(
				`${PUBLIC_API_BASE_URL}/promotions?page=${page}&size=${pageSize}&sort=${selectedSortOption}`
			);
			const data = await response.json();
			helper.total = data.total;
			promotions = data.promotions;
		} catch (error) {
			console.log(error);
			fetchError = true;
		}
		doneFetching = true;
	}

	const handlePageChange = (pageNr: number) => {
		helper.page = pageNr;
		fetchPromotions(helper.page);
	};

	const sortPromotions = async () => {
		await fetchPromotions(helper.page);
	};

	const resetSort = async () => {
		selectedSortOption = 'desc';
		await sortPromotions();
	};
</script>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.promotions.nav')}</h1>

<div class="mb-6 flex w-full max-w-sm items-center gap-2">
	<Select
		onchange={sortPromotions}
		class="flex-1"
		items={sortOptions}
		bind:value={selectedSortOption}
	/>
	<Button color="light" class="shrink-0 cursor-pointer" onclick={resetSort}>
		{$_('sort.reset')}
	</Button>
</div>

<StateDisplay
	loading={!doneFetching}
	empty={promotions.length === 0 && doneFetching && !fetchError}
	emptyText={$_('page.promotions.noneFound')}
	error={fetchError && doneFetching}
	errorText={$_('common.errorTitle')}
	retryText={$_('common.retry')}
	onRetry={() => fetchPromotions(helper.page)}
/>

{#if promotions.length > 0 && !fetchError}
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
		{#each promotions as promotion (promotion.promotionId)}
			<PromotionCard {promotion} />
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
