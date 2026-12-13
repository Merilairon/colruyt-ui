<script lang="ts">
	import { _ } from 'svelte-i18n';

	let { subtotal, totalSavings, total }: { subtotal: number; totalSavings: number; total: number } =
		$props();
</script>

<div class="mt-6 flex justify-end">
	<div
		class="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800"
	>
		<div class="flex items-center justify-between text-surface">
			<span class="text-muted">{$_('shoppingList.subtotal')}</span>
			<span class="tabular-nums">€{subtotal.toFixed(2)}</span>
		</div>
		{#if totalSavings > 0}
			<div
				class="mt-1 flex items-center justify-between font-semibold text-success-700 dark:text-success-300"
			>
				<span>{$_('shoppingList.savings')}</span>
				<span class="tabular-nums">-€{totalSavings.toFixed(2)}</span>
			</div>
		{/if}
		<div
			class="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-700"
		>
			<span class="font-semibold text-surface">{$_('shoppingList.total')}</span>
			<span class="rounded-md price-tag px-2.5 py-1 text-lg font-bold tabular-nums">
				€{total.toFixed(2)}
			</span>
		</div>
	</div>
</div>
