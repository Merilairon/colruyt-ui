<script lang="ts">
	import {
		Modal,
		Button,
		Table,
		TableBody,
		TableBodyCell,
		TableBodyRow,
		TableHead,
		TableHeadCell
	} from 'flowbite-svelte';
	import filters from '../../stores/filters';
	import { _ } from 'svelte-i18n';
	import {
		ArrowDownOutline,
		ArrowUpOutline,
		CogOutline,
		TrashBinOutline
	} from 'flowbite-svelte-icons';
	import EditFilterPopup from './EditFilterPopup.svelte';
	let { managerModal = $bindable() } = $props();

	let editFilterModal = $state(false);
	let selectedFilter = $state<{
		filterName: string;
		fromPercentage?: number;
		toPercentage?: number;
		category?: string;
	} | null>(null);
	let selectedFilterIndex = $state(-1);

	const closeModal = () => (managerModal = false);
	const orderUp = (index: number) => {
		let clonedArray = [...$filters];
		const temp = clonedArray[index];
		clonedArray[index] = clonedArray[index - 1];
		clonedArray[index - 1] = temp;
		filters.set(clonedArray);
	};

	const orderDown = (index: number) => {
		let clonedArray = [...$filters];
		const temp = clonedArray[index];
		clonedArray[index] = clonedArray[index + 1];
		clonedArray[index + 1] = temp;
		filters.set(clonedArray);
	};

	const RemoveFilter = (index: number) => {
		filters.update((filters) => {
			filters.splice(index, 1);
			return filters;
		});
	};

	const openEditFilterModal = (index: number) => {
		selectedFilter = $filters[index];
		selectedFilterIndex = index;
		editFilterModal = true;
	};
</script>

{#if editFilterModal}
	<EditFilterPopup
		bind:formModal={editFilterModal}
		filter={selectedFilter}
		filterIndex={selectedFilterIndex}
	/>
{/if}
<Modal bind:open={managerModal} size="lg">
	<div class="flex flex-col space-y-6">
		<h3 class="mb-4 text-center text-xl font-medium text-surface">
			{$_('page.changes.manageFilters')}
		</h3>
		{#if $filters.length === 0}
			<h4 class="flex flex-col items-center justify-center">{$_('filter.noneAdded')}</h4>
		{:else}
			<div class="overflow-x-auto">
				<Table>
					<TableHead>
						<TableHeadCell align="center">{$_('filter.order')}</TableHeadCell>
						<TableHeadCell align="right">{$_('filter.filterName')}</TableHeadCell>
						<TableHeadCell align="right">{$_('filter.fromPercentage')}</TableHeadCell>
						<TableHeadCell align="right">{$_('filter.toPercentage')}</TableHeadCell>
						<TableHeadCell align="right">{$_('filter.category')}</TableHeadCell>
						<TableHeadCell align="center">{$_('filter.actions')}</TableHeadCell>
					</TableHead>
					<TableBody>
						{#each $filters as filter, index (filter.filterName)}
							<TableBodyRow>
								<TableBodyCell align="center">
									{#if index !== 0}
										<Button class="cursor-pointer" onclick={() => orderUp(index)}>
											<ArrowUpOutline />
										</Button>
									{/if}
									{#if index !== $filters.length - 1}
										<Button class="cursor-pointer" onclick={() => orderDown(index)}>
											<ArrowDownOutline />
										</Button>
									{/if}
								</TableBodyCell>
								<TableBodyCell align="right">{filter.filterName}</TableBodyCell>
								<TableBodyCell align="right">
									{filter.fromPercentage ? `${filter.fromPercentage}%` : $_('filter.notApplicable')}
								</TableBodyCell>
								<TableBodyCell align="right">
									{filter.toPercentage ? `${filter.toPercentage}%` : $_('filter.notApplicable')}
								</TableBodyCell>
								<TableBodyCell align="right">
									{filter.category || $_('filter.notApplicable')}
								</TableBodyCell>
								<TableBodyCell align="center">
									<Button class="cursor-pointer" onclick={() => openEditFilterModal(index)}>
										<CogOutline />
									</Button>
									<Button class="cursor-pointer" onclick={() => RemoveFilter(index)}>
										<TrashBinOutline />
									</Button>
								</TableBodyCell>
							</TableBodyRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		{/if}

		<Button onclick={closeModal} value="close">{$_('filter.close')}</Button>
	</div>
</Modal>
