<script lang="ts">
	import { Badge, Button, Card } from 'flowbite-svelte';
	import { AppleFullOutline, HeartOutline, HeartSolid } from 'flowbite-svelte-icons';
	import favourites from '../../stores/favourite';
	import { _ } from 'svelte-i18n';
	import { slugify } from '../slugify';
	import { resolve } from '$app/paths';
	import { hasActivePromotion, type PriceChange } from '../pricing';
	import { safeImageUrl } from '../image';
	import ShoppingListControls from './ShoppingListControls.svelte';

	let { includeFavouriteButton = false, product } = $props();

	let priceChangeP1 = $state({
		priceChange: 0,
		priceChangePercentage: 0
	});
	let priceChangeP2 = $state({
		priceChange: 0,
		priceChangePercentage: 0
	});

	function handleFavourite(productId: string) {
		favourites.update((favs) => {
			if (favs.includes(productId)) {
				return favs.filter((fav) => fav !== productId);
			}
			return [...favs, productId];
		});
	}

	$effect(() => {
		priceChangeP1 = product.priceChanges?.find((pc: PriceChange) => pc.priceChangeType === 'P1');
		priceChangeP2 = product.priceChanges?.find((pc: PriceChange) => pc.priceChangeType === 'P2');
	});
</script>

<Card
	data-index={product.productId}
	class="flex h-full flex-col p-4 transition-transform duration-200 ease-in-out hover:scale-105 sm:p-8"
>
	<div class="relative">
		<a
			href={resolve(`products/${slugify(product.name)}-${product.productId}`)}
			aria-label={`View details for ${product.LongName}`}
		>
			<div class="mx-auto mb-5 flex h-30 w-30 max-w-full items-center justify-center">
				<img
					alt={product.name}
					class="max-h-full max-w-full shrink-0 rounded-xl"
					src={safeImageUrl(product.squareImage)}
					loading="lazy"
				/>
			</div>
			<div class="px-5 pb-5">
				<h5
					class="min-h-22.5 text-center text-xl font-semibold tracking-tight text-gray-900 dark:text-white"
				>
					{product.LongName}
				</h5>
			</div>
			<div class="flex items-center justify-between">
				<Badge color="red" class="ms-3" rounded>
					{priceChangeP1?.priceChange > 0 ? '+' : ''}{Math.floor(
						priceChangeP1?.priceChangePercentage * 10000 || 0
					) / 100}%
				</Badge>
				<div class="text-right">
					<span class="text-sm font-bold text-gray-900 dark:text-white">
						€{product.prices[0]?.basicPrice}
					</span>
				</div>
			</div>
			{#if product.prices[0]?.quantityPrice}
				<div class="flex items-center justify-between">
					<Badge color="red" class="ms-3" rounded>
						{priceChangeP2?.priceChange > 0 ? '+' : ''}{Math.floor(
							priceChangeP2?.priceChangePercentage * 10000 || 0
						) / 100}%
					</Badge>
					<div class="text-right">
						<span class="text font-bold text-accent-500 dark:text-accent-500">
							€{product.prices[0]?.quantityPrice}{$_('page.products.from')}{product.prices[0]
								?.quantityPriceQuantity}
						</span>
					</div>
				</div>
			{/if}
		</a>
		{#if includeFavouriteButton}
			<div class="absolute top-0 right-0">
				<Button
					class="h-8 w-8 cursor-pointer p-2!"
					onclick={() => handleFavourite(product.productId)}
					pill
					color="red"
					style="margin-left: auto; order: 0;"
					aria-label="Add to favourites"
				>
					{#if $favourites.includes(product.productId)}
						<HeartSolid class="h-6 w-6" />
					{:else}
						<HeartOutline class="h-6 w-6" />
					{/if}
				</Button>
			</div>
		{/if}
		{#if product.IsNew}
			<div
				class="absolute top-0 left-0 rounded-[5px] bg-[darkslategray] p-[5px] font-bold text-white"
			>
				<span class="text-success-500">New</span>
			</div>
		{/if}
		{#if product.IsBio}
			<div
				class="absolute top-10 left-0 rounded-[5px] bg-[darkslategray] p-[5px] font-bold text-white"
			>
				<AppleFullOutline class="h-6 w-6 text-success-500" />
			</div>
		{/if}
		{#if hasActivePromotion(product)}
			<Badge color="orange" class="promo-badge mt-2">{$_('shoppingList.promotion')}</Badge>
		{/if}
	</div>

	<div class="mt-auto flex justify-center pt-3"><ShoppingListControls {product} /></div>
</Card>
