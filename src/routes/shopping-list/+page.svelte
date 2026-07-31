<script lang="ts">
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
	import {
		getEffectivePrice,
		getP2Gap,
		getPromotionGap,
		getPromotionQuantities,
		type CartLine,
		type PriceBenefit,
		type Product,
		type Promotion
	} from '$lib/pricing';
	import StateDisplay from '$lib/components/StateDisplay.svelte';

	function promotionLabel(benefit: PriceBenefit | undefined) {
		if (!benefit) return '';
		if (benefit.benefitPercentage != null) {
			return `-${benefit.benefitPercentage}%`;
		}
		if (benefit.benefitAmount != null) {
			return `-\u20ac${(benefit.benefitAmount / 100).toFixed(2)}`;
		}
		return '';
	}

	let productsById: Record<string, Product> = $state({});
	/** Products embed lightweight promotion stubs without `benefits`; full promotion details are fetched separately. */
	let promotionsById: Record<string, Promotion> = $state({});
	let initialLoadDone = $state(false);

	let idsKey = $derived(
		$shoppingList
			.map((item) => item.productId)
			.sort()
			.join(',')
	);

	$effect(() => {
		void idsKey;
		fetchProducts();
	});

	async function fetchProducts() {
		const ids = $shoppingList.map((item) => item.productId);
		if (ids.length === 0) {
			productsById = {};
			initialLoadDone = true;
			return;
		}
		try {
			const response = await fetch(
				`https://colruyt.merilairon.com/api/products?page=1&size=${ids.length}&favourites=${ids}`
			);
			const data = await response.json();
			productsById = Object.fromEntries(
				(data.products ?? []).map((p: Product) => [p.productId, p])
			);
			await fetchPromotionDetails();
		} catch (error) {
			console.log(error);
		} finally {
			initialLoadDone = true;
		}
	}

	async function fetchPromotionDetails() {
		const promotionIds = Object.values(productsById).flatMap(
			(product) => product.promotions?.map((promotion) => promotion.promotionId) ?? []
		);
		const missingIds = promotionIds.filter(
			(id, index) => !promotionsById[id] && promotionIds.indexOf(id) === index
		);
		if (missingIds.length === 0) return;

		const fetched = await Promise.all(
			missingIds.map(async (id) => {
				try {
					const response = await fetch(`https://colruyt.merilairon.com/api/promotions/${id}`);
					const promotion: Promotion = await response.json();
					return [id, promotion] as const;
				} catch (error) {
					console.log(error);
					return undefined;
				}
			})
		);
		promotionsById = {
			...promotionsById,
			...Object.fromEntries(fetched.filter((entry): entry is [string, Promotion] => entry !== undefined))
		};
	}

	/** Swaps in the fully-detailed promotion (with `benefits`) for the lightweight stub the products endpoint returns. */
	function withEnrichedPromotions(product: Product): Product {
		return {
			...product,
			promotions: product.promotions?.map((promotion) => promotionsById[promotion.promotionId] ?? promotion)
		};
	}

	let cartLines: CartLine[] = $derived(
		$shoppingList
			.map((item) => ({
				productId: item.productId,
				product: productsById[item.productId] && withEnrichedPromotions(productsById[item.productId]),
				quantity: item.quantity
			}))
			.filter((line) => Boolean(line.product)) as CartLine[]
	);

	let promotionQuantities = $derived(getPromotionQuantities(cartLines));

	let lineItems = $derived(
		$shoppingList
			.map((item) => {
				const rawProduct = productsById[item.productId];
				if (!rawProduct) return undefined;
				const product = withEnrichedPromotions(rawProduct);
				const promotionQuantity = product.promotions
					?.map((promotion) => promotionQuantities.get(promotion.promotionId))
					.find((total): total is number => total !== undefined);
				const effective = getEffectivePrice(product, item.quantity, { promotionQuantity });
				const gap = getPromotionGap(product, (id) => promotionQuantities.get(id));
				const p2Gap = getP2Gap(product, item.quantity);
				const basicPrice = product.prices?.[0]?.basicPrice ?? 0;
				return {
					item,
					product,
					effective,
					gap,
					p2Gap,
					basicPrice,
					lineTotalBasic: basicPrice * item.quantity,
					lineTotal: effective.unitPrice * item.quantity,
					savings: Math.max((basicPrice - effective.unitPrice) * item.quantity, 0)
				};
			})
			.filter((line): line is NonNullable<typeof line> => line !== undefined)
	);

	let subtotal = $derived(lineItems.reduce((sum, line) => sum + line.lineTotalBasic, 0));
	let totalSavings = $derived(lineItems.reduce((sum, line) => sum + line.savings, 0));
	let total = $derived(lineItems.reduce((sum, line) => sum + line.lineTotal, 0));
</script>

<h1 class="mb-4 text-3xl font-bold dark:text-white">{$_('page.shoppingList.nav')}</h1>

<StateDisplay
	loading={!initialLoadDone && $shoppingList.length > 0}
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
								{#if line.effective.source === 'promotion'}
									<Badge color="orange" class="ml-2"
										>{promotionLabel(line.effective.benefit)}
										{line.effective.promotion?.texts?.[0]?.text ??
											line.effective.promotion?.promotionTexts?.[0]?.text ??
											$_('shoppingList.promotion')}</Badge
									>
								{:else if line.effective.source === 'p2'}
									<Badge color="red" class="ml-2">{$_('shoppingList.p2Applied')}</Badge>
								{/if}
								{#if line.gap}
								{@const gap = line.gap}
								<div class="mt-1 flex items-center gap-2">
									<Badge color="yellow">{$_('shoppingList.missingPromotion')}</Badge>
									<Button
										size="xs"
										pill
										color="yellow"
										class="cursor-pointer"
										aria-label={$_('shoppingList.addMissing', { values: { needed: gap.needed } })}
										onclick={() => setShoppingListQuantity(line.item.productId, line.item.quantity + gap.needed)}
									>
										+{gap.needed}
									</Button>
								</div>
								{:else if line.p2Gap}
								{@const p2Gap = line.p2Gap}
								<div class="mt-1 flex items-center gap-2">
									<Badge color="yellow">{$_('shoppingList.missingP2')}</Badge>
									<Button
										size="xs"
										pill
										color="yellow"
										class="cursor-pointer"
										aria-label={$_('shoppingList.addMissing', { values: { needed: p2Gap.needed } })}
										onclick={() => setShoppingListQuantity(line.item.productId, line.item.quantity + p2Gap.needed)}
									>
										+{p2Gap.needed}
									</Button>
								</div>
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
					<TableBodyCell>
						{#if line.effective.source !== 'basic'}
							<span class="mr-2 text-gray-400 line-through dark:text-gray-500"
								>€{line.lineTotalBasic.toFixed(2)}</span
							>
							<span class="font-semibold text-orange-500 dark:text-orange-500"
								>€{line.lineTotal.toFixed(2)}</span
							>
						{:else}
							<span>€{line.lineTotal.toFixed(2)}</span>
						{/if}
					</TableBodyCell>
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
