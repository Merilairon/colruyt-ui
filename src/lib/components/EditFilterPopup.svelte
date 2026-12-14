<script lang="ts">
	import { Modal, Label, Button, Input, Select } from 'flowbite-svelte';
	import filters from '../../stores/filters';
	import { _ } from 'svelte-i18n';
	let { formModal = $bindable(), filter, filterIndex } = $props();
	let error = $state('');
	let filterType = $state('percentage');

	function onaction({ action, data }: { action: string; data: FormData }) {
		error = '';
		if (action === 'edit') {
			const filterName = data.get('filterName')?.toString() || '';
			const newFilter: {
				filterName: string;
				fromPercentage?: number;
				toPercentage?: number;
				category?: string;
			} = { filterName };

			if (filterType === 'percentage') {
				const from = Number.parseFloat(data.get('fromPercentage')?.toString() || '0');
				const to = Number.parseFloat(data.get('toPercentage')?.toString() || '0');

				if (from > to) {
					error = 'filter.fromToError';
					return false;
				}

				newFilter.fromPercentage = from;
				newFilter.toPercentage = to;
			} else {
				newFilter.category = data.get('category')?.toString() || '';
			}

			filters.update((f) => {
				f[filterIndex] = newFilter;
				return f;
			});
		}
		formModal = false;
		return false;
	}

	$effect(() => {
		if (filter.category) {
			filterType = 'category';
		}
	});
</script>

<Modal form bind:open={formModal} size="xs" {onaction}>
	<div class="flex flex-col space-y-6">
		<h3 class="mb-4 text-xl font-medium text-surface">{$_('filter.addTitle')}</h3>
		{#if error}
			<Label color="red">{$_(error)}</Label>
		{/if}
		<Label class="space-y-2">
			<span>{$_('filter.filterName')}</span>
			<Input
				type="text"
				name="filterName"
				placeholder={$_('filter.filterNamePlaceholder')}
				required
				value={filter.filterName}
			/>
		</Label>
		<Label class="space-y-2">
			<span>{$_('filter.filterType')}</span>
			<Select
				bind:value={filterType}
				items={[
					{ value: 'percentage', name: $_('filter.percentage') },
					{ value: 'category', name: $_('filter.category') }
				]}
			/>
		</Label>

		{#if filterType === 'percentage'}
			<Label class="space-y-2">
				<span>{$_('filter.fromPercentage')}</span>
				<Input
					type="number"
					name="fromPercentage"
					placeholder="-100"
					required
					value={filter.fromPercentage}
				/>
			</Label>
			<Label class="space-y-2">
				<span>{$_('filter.toPercentage')}</span>
				<Input
					type="number"
					name="toPercentage"
					placeholder="0"
					required
					value={filter.toPercentage}
				/>
			</Label>
		{:else}
			<Label class="space-y-2">
				<span>{$_('filter.category')}</span>
				<Input
					type="text"
					name="category"
					placeholder={$_('filter.categoryPlaceholder')}
					required
					value={filter.category}
				/>
			</Label>
		{/if}

		<Button type="submit" value="edit">{$_('filter.saveChanges')}</Button>
	</div>
</Modal>
