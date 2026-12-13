<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { CartPlusSolid, MinusOutline, PlusOutline, TrashBinOutline } from 'flowbite-svelte-icons';
	import { _ } from 'svelte-i18n';
	import shoppingList, {
		addToShoppingList,
		removeFromShoppingList,
		setShoppingListQuantity
	} from '../../stores/shoppingList';
	import { getP2Quantity } from '../pricing';
	import { notify } from '../../stores/notification.svelte';

	let { product } = $props();

	let quantityInList = $derived(
		$shoppingList.find((item) => item.productId === product.productId)?.quantity ?? 0
	);
	let p2Quantity = $derived(getP2Quantity(product.prices?.[0]));

	function handleAdd(quantity: number) {
		addToShoppingList(product.productId, quantity);
		notify($_('shoppingList.added', { values: { name: product.LongName ?? product.name } }));
	}
</script>

<div class="flex flex-col items-center gap-1.5">
	{#if quantityInList > 0}
		<div class="flex items-center gap-2">
			<Button
				size="xs"
				pill
				color="light"
				class="cursor-pointer p-2!"
				aria-label={$_('shoppingList.decrease')}
				onclick={() => setShoppingListQuantity(product.productId, quantityInList - 1)}
			>
				<MinusOutline class="h-3 w-3" />
			</Button>
			<span class="min-w-6 text-center font-semibold text-surface tabular-nums">
				{quantityInList}
			</span>
			<Button
				size="xs"
				pill
				color="light"
				class="cursor-pointer p-2!"
				aria-label={$_('shoppingList.increase')}
				onclick={() => setShoppingListQuantity(product.productId, quantityInList + 1)}
			>
				<PlusOutline class="h-3 w-3" />
			</Button>
			<Button
				size="xs"
				pill
				color="red"
				class="cursor-pointer p-2!"
				aria-label={$_('shoppingList.remove')}
				onclick={() => removeFromShoppingList(product.productId)}
			>
				<TrashBinOutline class="h-3 w-3" />
			</Button>
		</div>
	{:else}
		<Button
			size="xs"
			color="green"
			class="w-full cursor-pointer justify-center"
			onclick={() => handleAdd(1)}
		>
			<CartPlusSolid class="mr-1 h-4 w-4" />
			{$_('shoppingList.add')}
		</Button>
	{/if}
	{#if quantityInList === 0 && p2Quantity && p2Quantity > 1}
		<Button
			size="xs"
			color="orange"
			class="w-full cursor-pointer justify-center"
			onclick={() => handleAdd(p2Quantity)}
		>
			{$_('shoppingList.addP2', { values: { quantity: p2Quantity } })}
		</Button>
	{/if}
</div>
