<script lang="ts">
	import { Modal, Label, Button, Input, Select } from 'flowbite-svelte';
	import filters from '../../stores/filters';
	import { _ } from 'svelte-i18n';
	let { formModal = $bindable() } = $props();
	let error = $state('');
	let filterType = $state('percentage');

	function onaction({ action, data }: { action: string; data: FormData }) {
		error = '';
		if (action === 'add') {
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
				f.push(newFilter);
				return f;
			});
		}
		formModal = false;
		return false;
	}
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
				<Input type="number" name="fromPercentage" placeholder="-100" required />
			</Label>
			<Label class="space-y-2">
				<span>{$_('filter.toPercentage')}</span>
				<Input type="number" name="toPercentage" placeholder="0" required />
			</Label>
		{:else}
			<Label class="space-y-2">
				<span>{$_('filter.category')}</span>
				<Input
					type="text"
					name="category"
					placeholder={$_('filter.categoryPlaceholder')}
					required
				/>
			</Label>
		{/if}

		<Button type="submit" value="add">{$_('filter.addButton')}</Button>
	</div>
</Modal>
