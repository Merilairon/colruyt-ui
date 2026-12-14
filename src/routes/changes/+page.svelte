<script lang="ts">
	import { AccordionItem, Accordion, Button } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';
	import { PlusOutline, AdjustmentsHorizontalOutline } from 'flowbite-svelte-icons';
	import filters from '../../stores/filters';
	import FilterPopup from '#lib/components/FilterPopup.svelte';
	import ProductsOverview from '#lib/components/ProductsOverview.svelte';
	import FilterManagerPopup from '#lib/components/FilterManagerPopup.svelte';

	let formModal = $state(false);
	let managerModal = $state(false);

	const addFilter = () => (formModal = true);
	const manageFilters = () => (managerModal = true);

	$effect(() => {});
</script>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.changes.nav')}</h1>

<div class="mb-6 flex justify-end">
	<Button
		color="light"
		aria-label={$_('page.changes.manageFilters')}
		class="cursor-pointer"
		onclick={manageFilters}
	>
		<AdjustmentsHorizontalOutline class="me-2 h-5 w-5" />
		{$_('page.changes.manageFilters')}
	</Button>
</div>
<Accordion flush class="pb-4">
	{#each $filters as filter (filter.filterName)}
		<AccordionItem>
			{#snippet header()}
				{filter.filterName}
			{/snippet}
			<ProductsOverview fromPercentage={filter.fromPercentage} toPercentage={filter.toPercentage} />
		</AccordionItem>
	{/each}
</Accordion>
<div class="flex justify-center">
	<Button
		color="light"
		aria-label={$_('page.changes.addFilter')}
		class="cursor-pointer"
		onclick={addFilter}
	>
		<PlusOutline class="me-2 h-5 w-5" />
		{$_('page.changes.addFilter')}
	</Button>
</div>

<FilterPopup bind:formModal />
<FilterManagerPopup bind:managerModal />
