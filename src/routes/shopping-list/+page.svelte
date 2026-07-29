<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import {
		Badge,
		Button,
		Table,
		TableBody,
		TableBodyCell,
		TableBodyRow,
		TableHead,
		TableHeadCell
	} from 'flowbite-svelte';
	import { MinusOutline, PlusOutline, TrashBinOutline } from 'flowbite-svelte-icons';
	import shoppingList, { removeFromShoppingList, setShoppingListQuantity } from '../../stores/shoppingList';
	import { getEffectivePrice, hasActivePromotion, type Product } from '$lib/pricing';
	import StateDisplay from '$lib/components/StateDisplay.svelte';

	let productsById: Record<string, Product> = $state({});
	let doneFetching = $state(false);

	let idsKey = $derived(
		$shoppingList
			.map((item) => item.productId)
			.sort()
			.join(',')
	);

	onMount(fetchProducts);

	$effect(() => {
		void idsKey;
		fetchProducts();
	});

	async function fetchProducts() {
		const ids = $shoppingList.map((item) => item.productId);
		if (ids.length === 0) {
			productsById = {};
			doneFetching = true;
			return;
		}
		try {
			doneFetching = false;
			const response = await fetch(
				`https://colruyt.merilairon.com/api/products?page=1&size=${ids.length}&favourites=${ids}`
			);
			const data = await response.json();
			productsById = Object.fromEntries(
				(data.products ?? []).map((p: Product) => [p.productId, p])
			);
		} catch (error) {
			console.log(error);
		} finally {
			doneFetching = true;
		}
	}

	let lineItems = $derived(
		$shoppingList
			.map((item) => {
				const product = productsById[item.productId];
				if (!product) return undefined;
				const effective = getEffectivePrice(product, item.quantity);
				const basicPrice = product.prices?.[0]?.basicPrice ?? 0;
				return {
					item,
					product,
					effective,
					basicPrice,
					lineTotal: effective.unitPrice * item.quantity,
					savings: Math.max((basicPrice - effective.unitPrice) * item.quantity, 0)
				};
			})
			.filter((line): line is NonNullable<typeof line> => line !== undefined)
	);

	let subtotal = $derived(
		lineItems.reduce((sum, line) => sum + (line.product.prices?.[0]?.basicPrice ?? 0) * line.item.quantity, 0)
	);
	let totalSavings = $derived(lineItems.reduce((sum, line) => sum + line.savings, 0));
	let total = $derived(lineItems.reduce((sum, line) => sum + line.lineTotal, 0));
</script>

<h1 class="mb-4 text-3xl font-bold dark:text-white">{$_('page.shoppingList.nav')}</h1>

<StateDisplay
	loading={!doneFetching && $shoppingList.length > 0}
	loadingText={undefined}
	empty={$shoppingList.length === 0}
	emptyText={$_('page.shoppingList.empty')}
/>

{#if lineItems.length > 0}
	<Table>
		<TableHead>
			<TableHeadCell>{$_('shoppingList.product')}</TableHeadCell>
			<TableHeadCell>{$_('shoppingList.unitPrice')}</TableHeadCell>
			<TableHeadCell>{$_('shoppingList.quantity')}</TableHeadCell>
			<TableHeadCell>{$_('shoppingList.lineTotal')}</TableHeadCell>
			<TableHeadCell></TableHeadCell>
		</TableHead>
		<TableBody>
			{#each lineItems as line (line.item.productId)}
				<TableBodyRow>
					<TableBodyCell>
						<div class="flex items-center gap-3">
							<img
								src={line.product.thumbNail ?? line.product.squareImage}
								alt={line.product.LongName}
								class="h-12 w-12 rounded"
							/>
							<div>
								<span class="font-semibold text-gray-900 dark:text-white">{line.product.LongName}</span>
								{#if hasActivePromotion(line.product)}
									<Badge color="orange" class="ml-2">{$_('shoppingList.promotion')}</Badge>
								{:else if line.effective.source === 'p2'}
									<Badge color="red" class="ml-2">{$_('shoppingList.p2Applied')}</Badge>
								{/if}
							</div>
						</div>
					</TableBodyCell>
					<TableBodyCell>
						{#if line.effective.source !== 'basic'}
							<span class="mr-2 text-gray-400 line-through dark:text-gray-500"
								>€{line.basicPrice.toFixed(2)}</span
							>
							<span class="font-semibold text-orange-500 dark:text-orange-500"
								>€{line.effective.unitPrice.toFixed(2)}</span
							>
						{:else}
							<span>€{line.effective.unitPrice.toFixed(2)}</span>
						{/if}
					</TableBodyCell>
					<TableBodyCell>
						<div class="flex items-center gap-2">
							<Button
								size="xs"
								pill
								color="light"
								class="p-2! cursor-pointer"
								aria-label={$_('shoppingList.decrease')}
								onclick={() => setShoppingListQuantity(line.item.productId, line.item.quantity - 1)}
							>
								<MinusOutline class="h-3 w-3" />
							</Button>
							<span class="min-w-6 text-center">{line.item.quantity}</span>
							<Button
								size="xs"
								pill
								color="light"
								class="p-2! cursor-pointer"
								aria-label={$_('shoppingList.increase')}
								onclick={() => setShoppingListQuantity(line.item.productId, line.item.quantity + 1)}
							>
								<PlusOutline class="h-3 w-3" />
							</Button>
						</div>
					</TableBodyCell>
					<TableBodyCell>€{line.lineTotal.toFixed(2)}</TableBodyCell>
					<TableBodyCell>
						<Button
							size="xs"
							pill
							color="red"
							class="p-2! cursor-pointer"
							aria-label={$_('shoppingList.remove')}
							onclick={() => removeFromShoppingList(line.item.productId)}
						>
							<TrashBinOutline class="h-3 w-3" />
						</Button>
					</TableBodyCell>
				</TableBodyRow>
			{/each}
		</TableBody>
	</Table>

	<div class="mt-6 flex flex-col items-end gap-1 text-gray-900 dark:text-white">
		<div>{$_('shoppingList.subtotal')}: €{subtotal.toFixed(2)}</div>
		{#if totalSavings > 0}
			<div class="text-green-600 dark:text-green-400">
				{$_('shoppingList.savings')}: -€{totalSavings.toFixed(2)}
			</div>
		{/if}
		<div class="text-xl font-bold">{$_('shoppingList.total')}: €{total.toFixed(2)}</div>
	</div>
{/if}
