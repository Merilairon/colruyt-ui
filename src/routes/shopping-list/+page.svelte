<script lang="ts">
	import { _ } from 'svelte-i18n';
	import shoppingList from '../../stores/shoppingList';
	import {
		getEffectivePrice,
		getP2Gap,
		getPromotionGap,
		getPromotionQuantities,
		type CartLine,
		type Product,
		type Promotion
	} from '#lib/pricing';
	import StateDisplay from '#lib/components/StateDisplay.svelte';
	import ShoppingListLines from '#lib/components/shopping-list/ShoppingListLines.svelte';
	import ShoppingListTotals from '#lib/components/shopping-list/ShoppingListTotals.svelte';
	import type { LineItem } from '#lib/components/shopping-list/lineItem';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let productsById: Record<string, Product> = $state({});
	/** Products embed lightweight promotion stubs without `benefits`; full promotion details are fetched separately. */
	let promotionsById: Record<string, Promotion> = $state({});
	let initialLoadDone = $state(false);
	let fetchError = $state(false);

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
			fetchError = false;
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
			fetchError = true;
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
</script>

<h1 class="mb-6 text-2xl font-bold text-surface">{$_('page.shoppingList.nav')}</h1>

<StateDisplay
	loading={!initialLoadDone && $shoppingList.length > 0}
	loadingText={undefined}
	empty={$shoppingList.length === 0}
	emptyText={$_('page.shoppingList.empty')}
	error={fetchError && initialLoadDone}
	errorText={$_('common.errorTitle')}
	retryText={$_('common.retry')}
	onRetry={fetchProducts}
/>

{#if lineItems.length > 0}
	<ShoppingListLines {lineItems} />
	<ShoppingListTotals {subtotal} {totalSavings} {total} />
{/if}
