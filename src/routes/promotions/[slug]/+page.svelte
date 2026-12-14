<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { Button, Spinner } from 'flowbite-svelte';
	import { ArrowLeftOutline } from 'flowbite-svelte-icons';
	import { _ } from 'svelte-i18n';
	import { type Promotion } from '#lib/pricing';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { safeImageUrl } from '#lib/image';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let previousPage: string = '/promotions';

	afterNavigate(({ from, shallow, type }) => {
		if (shallow && type === 'goto') return;
		previousPage =
			from?.url.href.replace(from?.url.protocol + '//' + from?.url.host, '') || previousPage;
	});

	/** Seeded by the load function (F10); the retry button refetches client-side. */
	// svelte-ignore state_referenced_locally
	let promotion: (Promotion & { message?: string }) | undefined = $state(data?.promotion);
	// svelte-ignore state_referenced_locally
	let fetchError = $state(data?.error ?? false);

	async function fetchPromotion() {
		fetchError = false;
		try {
			let response = await fetch(`${PUBLIC_API_BASE_URL}/promotions/${page.params.slug}`);
			promotion = await response.json();
		} catch (error) {
			console.log(error);
			fetchError = true;
		}
	}

	const goBack = () => {
		window.history.back();
	};
</script>

<svelte:head>
	{#if promotion && promotion.message !== 'Promotion not found'}
		<title>{promotion.promotionTexts?.[0]?.text ?? promotion.promotionId} — Colruyt</title>
		<meta name="description" content={$_('page.promotions.slug.seoDescription')} />
		<meta
			property="og:title"
			content={promotion.promotionTexts?.[0]?.text ?? promotion.promotionId}
		/>
		<meta property="og:description" content={$_('page.promotions.slug.seoDescription')} />
		{#if promotion.products?.[0]?.squareImage}
			<meta property="og:image" content={safeImageUrl(promotion.products[0].squareImage)} />
		{/if}
		<meta property="og:type" content="website" />
	{/if}
</svelte:head>

<div>
	<Button
		color="light"
		aria-label={$_('common.goBack')}
		class="mb-6 cursor-pointer"
		onclick={goBack}
	>
		<ArrowLeftOutline class="me-2 h-5 w-5" />
		{$_('common.back')}
	</Button>
	{#if fetchError}
		<div class="loading-state">
			<div class="flex flex-col items-center gap-3 text-center text-surface">
				{$_('common.errorTitle')}
				<Button color="light" class="cursor-pointer" onclick={fetchPromotion}>
					{$_('common.retry')}
				</Button>
			</div>
		</div>
	{:else if promotion && promotion.message !== 'Promotion not found'}
		<div class="mb-8">
			<h1 class="mb-4 text-2xl font-bold text-surface">{$_('page.promotions.slug.info')}</h1>
			<div class="space-y-1 text-surface">
				<p>
					<span class="font-semibold">{$_('page.promotions.slug.promotionCode')}:</span>
					<span class="text-muted"> {promotion?.promotionId}</span>
				</p>
				<p>
					<span class="font-semibold">{$_('page.promotions.slug.promotionType')}:</span>
					<span class="text-muted"> {promotion?.promotionType}</span>
				</p>
				<p>
					<span class="font-semibold">{$_('page.promotions.slug.promotionActive')}:</span>
					<span class="text-muted">
						{promotion?.activeStartDate.toLocaleString().replaceAll('-', '/')} -
						{promotion?.activeEndDate.toLocaleString().replaceAll('-', '/')}
					</span>
				</p>
			</div>
			<div class="mt-4 flex flex-wrap gap-3">
				{#each promotion?.benefits as benefit, index (benefit.id ?? index)}
					<div
						class="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800"
					>
						<span class="rounded-md price-tag px-2.5 py-1 text-xl font-bold tabular-nums">
							- {benefit.benefitAmount
								? '€' + benefit.benefitAmount / 100
								: benefit.benefitPercentage + '%'}
						</span>
						<div class="text-sm text-muted">
							{$_('page.promotions.slug.benefitFrom', {
								values: { value: `${benefit.minLimit} ${benefit.limitUnit}` }
							})}<br />
							{#if benefit.maxLimit}
								{$_('page.promotions.slug.benefitTo', {
									values: { value: `${benefit.maxLimit} ${benefit.limitUnit}` }
								})}
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
		<div class="products-panel">
			<h1 class="mb-4 text-2xl font-bold text-surface">
				{$_('page.promotions.slug.productsTitle')}
			</h1>
			<div
				class="mb-4 grid auto-cols-max grid-flow-col grid-rows-1 gap-4 overflow-scroll overflow-y-hidden md:gap-6"
				role="list"
				aria-label={$_('page.promotions.slug.productList')}
			>
				{#each promotion.products as product (product.productId)}
					<div role="listitem">
						<ProductCard {product} includeFavouriteButton={false} />
					</div>
				{/each}
			</div>
		</div>
	{:else if promotion && promotion.message === 'Promotion not found'}
		<div class="text-center">
			<h1 class="text-3xl font-bold text-surface">{$_('page.promotions.slug.notFound')}</h1>
		</div>
	{:else}
		<div class="loading-state">
			<div class="text-center">
				<Spinner />
			</div>
		</div>
	{/if}
</div>
