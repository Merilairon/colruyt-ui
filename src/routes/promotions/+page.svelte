<script lang="ts">
	import { Button, Label, PaginationNav, Select } from 'flowbite-svelte';
	import { ArrowLeftOutline, ArrowRightOutline } from 'flowbite-svelte-icons';
	import promotions from '../../stores/promotions';
	import { onMount } from 'svelte';
	import PromotionCard from '#lib/components/PromotionCard.svelte';
	import { _ } from 'svelte-i18n';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let pageSize = 60;
	let helper = $state({ page: 1, total: 100 });
	let filteredPromotions = $state($promotions);
	let selectedSortOption = $state('desc');
	let sortOptions = [
		{ value: 'asc', name: 'Ascending' },
		{ value: 'desc', name: 'Descending' }
	];
	let doneFetching = $state(false);


	let paginationStatus = $derived.by(() => {
		const start = pageSize * (helper.page - 1) + 1;
		const end = Math.min(start + pageSize - 1, helper.total);
		return { start, end, total: helper.total };
	});

	onMount(async () => {
		await fetchPromotions(helper.page);
	});

	async function fetchPromotions(page: number) {
		try {
			doneFetching = false;
			const response = await fetch(
				`${PUBLIC_API_BASE_URL}/promotions?page=${page}&size=${pageSize}&sort=${selectedSortOption}`
			);
			const data = await response.json();
			helper.total = data.total;
			promotions.set(data.promotions);
			filteredPromotions = $promotions;
		} catch (error) {
			console.log(error);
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

<div class="mb-5 flex w-full max-w-sm flex-col items-stretch gap-2 sm:flex-row sm:items-end">
	<Label class="flex-1">
		Sort: <Select
			onchange={sortPromotions}
			class="mt-2"
			items={sortOptions}
			bind:value={selectedSortOption}
		/>
	</Label>
	<Button class="cursor-pointer" onclick={resetSort}>Reset</Button>
</div>

<StateDisplay 
    loading={!doneFetching} 
    empty={filteredPromotions.length === 0 && doneFetching} 
    emptyText="No promotions found" 
/>

{#if filteredPromotions.length > 0}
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
		{#each filteredPromotions as promotion (promotion.promotionId)}
			<PromotionCard promotion={promotion} />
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
