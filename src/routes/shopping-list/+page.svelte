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
	import { browser } from '$app/env';
	import shoppingList, {
		removeFromShoppingList,
		setShoppingListQuantity
	} from '../../stores/shoppingList';
	import {
		getEffectivePrice,
		getP2Gap,
		getPromotionGap,
		getPromotionQuantities,
		type CartLine,
		type EffectivePrice,
		type P2Gap,
		type PriceBenefit,
		type Product,
		type Promotion,
		type PromotionGap
	} from '#lib/pricing.ts';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import { safeImageUrl } from '#lib/image.ts';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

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

	type LineItem = {
		item: { productId: string; quantity: number };
		product: Product;
		effective: EffectivePrice;
		gap: PromotionGap | undefined;
		p2Gap: P2Gap | undefined;
		basicPrice: number;
		lineTotalBasic: number;
		lineTotal: number;
		savings: number;
	};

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
				`${PUBLIC_API_BASE_URL}/products?page=1&size=${ids.length}&favourites=${ids}`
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
					const response = await fetch(`${PUBLIC_API_BASE_URL}/promotions/${id}`);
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
			...Object.fromEntries(
				fetched.filter((entry): entry is [string, Promotion] => entry !== undefined)
			)
		};
	}

	/** Swaps in the fully-detailed promotion (with `benefits`) for the lightweight stub the products endpoint returns. */
	function withEnrichedPromotions(product: Product): Product {
		return {
			...product,
			promotions: product.promotions?.map(
				(promotion) => promotionsById[promotion.promotionId] ?? promotion
			)
		};
	}

	let cartLines: CartLine[] = $derived(
		$shoppingList
			.map((item) => ({
				productId: item.productId,
				product:
					productsById[item.productId] && withEnrichedPromotions(productsById[item.productId]),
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
			.filter((line): line is NonNullable<typeof line> => line !== undefined) as LineItem[]
	);

	let subtotal = $derived(lineItems.reduce((sum, line) => sum + line.lineTotalBasic, 0));
	let totalSavings = $derived(lineItems.reduce((sum, line) => sum + line.savings, 0));
	let total = $derived(lineItems.reduce((sum, line) => sum + line.lineTotal, 0));

	let isMobile = $state(false);

	$effect(() => {
		if (!browser) return;
		const mql = window.matchMedia('(max-width: 767px)');
		const update = () => (isMobile = mql.matches);
		update();
		mql.addEventListener('change', update);
		return () => mql.removeEventListener('change', update);
	});
</script>

<h1 class="mb-4 text-3xl font-bold dark:text-white">{$_('page.shoppingList.nav')}</h1>

<StateDisplay
	loading={!initialLoadDone && $shoppingList.length > 0}
	loadingText={undefined}
	empty={$shoppingList.length === 0}
	emptyText={$_('page.shoppingList.empty')}
/>

{#snippet productCell(line: LineItem)}
	<div class="flex min-w-0 items-start gap-3">
		<img
			src={safeImageUrl(line.product.thumbNail ?? line.product.squareImage)}
			alt={line.product.LongName}
			class="h-12 w-12 shrink-0 rounded"
		/>
		<div class="min-w-0">
			<span class="block font-semibold text-gray-900 md:inline dark:text-white">
				{line.product.LongName}
			</span>
			{#if line.effective.source === 'promotion'}
				<Badge color="orange" class="mt-1 inline-flex md:mt-0 md:ml-2">
					{promotionLabel(line.effective.benefit)}
					{line.effective.promotion?.texts?.[0]?.text ??
						line.effective.promotion?.promotionTexts?.[0]?.text ??
						$_('shoppingList.promotion')}
				</Badge>
			{:else if line.effective.source === 'p2'}
				<Badge color="red" class="mt-1 inline-flex md:mt-0 md:ml-2">
					{$_('shoppingList.p2Applied')}
				</Badge>
			{/if}
			{#if line.gap}
				{@const gap = line.gap}
				<div class="mt-1 flex flex-wrap items-center gap-2">
					<Badge color="yellow">{$_('shoppingList.missingPromotion')}</Badge>
					<Button
						size="xs"
						pill
						color="yellow"
						class="cursor-pointer"
						aria-label={$_('shoppingList.addMissing', { values: { needed: gap.needed } })}
						onclick={() =>
							setShoppingListQuantity(line.item.productId, line.item.quantity + gap.needed)}
					>
						+{gap.needed}
					</Button>
				</div>
			{:else if line.p2Gap}
				{@const p2Gap = line.p2Gap}
				<div class="mt-1 flex flex-wrap items-center gap-2">
					<Badge color="yellow">{$_('shoppingList.missingP2')}</Badge>
					<Button
						size="xs"
						pill
						color="yellow"
						class="cursor-pointer"
						aria-label={$_('shoppingList.addMissing', { values: { needed: p2Gap.needed } })}
						onclick={() =>
							setShoppingListQuantity(line.item.productId, line.item.quantity + p2Gap.needed)}
					>
						+{p2Gap.needed}
					</Button>
				</div>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet unitPriceCell(line: LineItem)}
	{#if line.effective.source !== 'basic'}
		<span class="mr-2 text-gray-400 line-through dark:text-gray-500">
			€{line.basicPrice.toFixed(2)}
		</span>
		<span class="font-semibold text-orange-500 dark:text-orange-500">
			€{line.effective.unitPrice.toFixed(2)}
		</span>
	{:else}
		<span>€{line.effective.unitPrice.toFixed(2)}</span>
	{/if}
{/snippet}

{#snippet quantityCell(line: LineItem)}
	<div class="flex items-center gap-2">
		<Button
			size="xs"
			pill
			color="light"
			class="cursor-pointer p-2!"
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
			class="cursor-pointer p-2!"
			aria-label={$_('shoppingList.increase')}
			onclick={() => setShoppingListQuantity(line.item.productId, line.item.quantity + 1)}
		>
			<PlusOutline class="h-3 w-3" />
		</Button>
	</div>
{/snippet}

{#snippet lineTotalCell(line: LineItem)}
	{#if line.effective.source !== 'basic'}
		<span class="mr-2 text-gray-400 line-through dark:text-gray-500">
			€{line.lineTotalBasic.toFixed(2)}
		</span>
		<span class="font-semibold text-orange-500 dark:text-orange-500">
			€{line.lineTotal.toFixed(2)}
		</span>
	{:else}
		<span>€{line.lineTotal.toFixed(2)}</span>
	{/if}
{/snippet}

{#snippet removeButton(line: LineItem)}
	<Button
		size="xs"
		pill
		color="red"
		class="cursor-pointer p-2!"
		aria-label={$_('shoppingList.remove')}
		onclick={() => removeFromShoppingList(line.item.productId)}
	>
		<TrashBinOutline class="h-3 w-3" />
	</Button>
{/snippet}

{#if lineItems.length > 0}
	{#if isMobile}
		<div class="space-y-4">
			{#each lineItems as line (line.item.productId)}
				<div
					class="rounded-lg border border-gray-200 bg-white p-4 text-gray-500 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
				>
					<div class="flex items-start justify-between gap-3">
						{@render productCell(line)}
						{@render removeButton(line)}
					</div>
					<div class="mt-4 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
						<div>
							<div class="text-xs text-gray-700 uppercase dark:text-gray-400">
								{$_('shoppingList.unitPrice')}
							</div>
							{@render unitPriceCell(line)}
						</div>
						<div class="flex justify-center">
							{@render quantityCell(line)}
						</div>
						<div class="text-right">
							<div class="text-xs text-gray-700 uppercase dark:text-gray-400">
								{$_('shoppingList.lineTotal')}
							</div>
							{@render lineTotalCell(line)}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="overflow-x-auto">
			<Table>
				<TableHead>
					<TableHeadCell>{$_('shoppingList.product')}</TableHeadCell>
					<TableHeadCell>{$_('shoppingList.unitPrice')}</TableHeadCell>
					<TableHeadCell>{$_('shoppingList.quantity')}</TableHeadCell>
					<TableHeadCell>{$_('shoppingList.lineTotal')}</TableHeadCell>
					<TableHeadCell />
				</TableHead>
				<TableBody>
					{#each lineItems as line (line.item.productId)}
						<TableBodyRow>
							<TableBodyCell>{@render productCell(line)}</TableBodyCell>
							<TableBodyCell>{@render unitPriceCell(line)}</TableBodyCell>
							<TableBodyCell>{@render quantityCell(line)}</TableBodyCell>
							<TableBodyCell>{@render lineTotalCell(line)}</TableBodyCell>
							<TableBodyCell>{@render removeButton(line)}</TableBodyCell>
						</TableBodyRow>
					{/each}
				</TableBody>
			</Table>
		</div>
	{/if}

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
