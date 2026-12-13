<script lang="ts">
	import { _ } from 'svelte-i18n';

	let { subtotal, totalSavings, total }: { subtotal: number; totalSavings: number; total: number } =
		$props();
</script>

<div class="mt-6 flex flex-col items-end gap-1 text-surface">
	<div>{$_('shoppingList.subtotal')}: €{subtotal.toFixed(2)}</div>
	{#if totalSavings > 0}
		<div class="text-success-600 dark:text-success-400">
			{$_('shoppingList.savings')}: -€{totalSavings.toFixed(2)}
		</div>
	{/if}
	<div class="text-xl font-bold">{$_('shoppingList.total')}: €{total.toFixed(2)}</div>
</div>
