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
	class="group flex h-full flex-col p-4 transition duration-200 ease-in-out hover:-translate-y-1 hover:shadow-lg dark:hover:border-gray-500"
>
	<div class="relative flex h-full flex-col">
		<a
			href={resolve(`products/${slugify(product.name)}-${product.productId}`)}
			aria-label={$_('common.viewDetails', { values: { name: product.LongName } })}
			class="flex h-full flex-col"
		>
			<div
				class="mx-auto mb-4 flex h-32 w-32 max-w-full items-center justify-center overflow-hidden rounded-xl bg-gray-100 p-2 transition-transform duration-200 group-hover:scale-105 dark:bg-gray-700/50"
			>
				<img
					alt={product.name}
					class="max-h-full max-w-full shrink-0 object-contain"
					src={safeImageUrl(product.squareImage)}
					loading="lazy"
				/>
			</div>
			<h5 class="mb-4 line-clamp-3 min-h-15 text-sm font-semibold text-surface">
				{product.LongName}
			</h5>

			<div class="mt-auto space-y-1.5">
				<div class="flex items-center justify-between gap-2">
					{#if priceChangeP1?.priceChangePercentage}
						<Badge color={priceChangeP1?.priceChange > 0 ? 'red' : 'green'} rounded class="text-xs">
							{priceChangeP1?.priceChange > 0 ? '+' : ''}{Math.floor(
								priceChangeP1?.priceChangePercentage * 10000 || 0
							) / 100}%
						</Badge>
					{:else}
						<span></span>
					{/if}
					<span class="rounded-md price-tag px-2 py-1 text-base font-bold tabular-nums">
						€{product.prices[0]?.basicPrice}
					</span>
				</div>
				{#if product.prices[0]?.quantityPrice}
					<div class="flex items-center justify-between gap-2">
						{#if priceChangeP2?.priceChangePercentage}
							<Badge
								color={priceChangeP2?.priceChange > 0 ? 'red' : 'green'}
								rounded
								class="text-xs"
							>
								{priceChangeP2?.priceChange > 0 ? '+' : ''}{Math.floor(
									priceChangeP2?.priceChangePercentage * 10000 || 0
								) / 100}%
							</Badge>
						{:else}
							<span></span>
						{/if}
						<span class="text-xs text-muted">
							€{product.prices[0]?.quantityPrice}{$_('page.products.from')}{product.prices[0]
								?.quantityPriceQuantity}
						</span>
					</div>
				{/if}
			</div>
		</a>
		{#if includeFavouriteButton}
			<div class="absolute top-0 right-0">
				<Button
					class="h-9 w-9 cursor-pointer p-0!"
					onclick={() => handleFavourite(product.productId)}
					pill
					color="light"
					aria-label={$_('common.addToFavourites')}
				>
					{#if $favourites.includes(product.productId)}
						<HeartSolid class="h-5 w-5 text-danger-500" />
					{:else}
						<HeartOutline class="h-5 w-5 text-gray-500 dark:text-gray-400" />
					{/if}
				</Button>
			</div>
		{/if}
		{#if product.IsNew || product.IsBio || hasActivePromotion(product)}
			<div class="absolute top-0 left-0 flex flex-col gap-1">
				{#if product.IsNew}
					<span class="rounded-md bg-accent-600 px-2 py-1 text-xs font-bold text-white uppercase">
						{$_('common.new')}
					</span>
				{/if}
				{#if product.IsBio}
					<span class="flex items-center rounded-md bg-success-600 p-1">
						<AppleFullOutline class="h-4 w-4 text-white" aria-label={$_('common.bio')} />
					</span>
				{/if}
				{#if hasActivePromotion(product)}
					<span class="rounded-md bg-accent-600 px-2 py-1 text-xs font-semibold text-white">
						{$_('shoppingList.promotion')}
					</span>
				{/if}
			</div>
		{/if}
	</div>

	<div class="pt-4"><ShoppingListControls {product} /></div>
</Card>
