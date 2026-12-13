<script lang="ts">
	import { Badge, Card } from 'flowbite-svelte';

	import { resolve } from '$app/paths';
	import { safeImageUrl } from '../image';

	const { promotion = $bindable() } = $props();
</script>

<Card class={promotion.topPromo ? 'relative p-4 shadow-accent-500 sm:p-8' : 'relative p-4 sm:p-8'}>
	<a href={resolve(`promotions/${promotion.promotionId}`)} class="mb-4">
		<div class="card-image">
			<img
				class="rounded-xl"
				src={safeImageUrl(promotion.products[0]?.thumbNail)}
				alt={promotion.promotionId}
			/>
		</div>
		<div class="px-5 pb-5">
			<div>
				<h5 class="text-center text-xl font-semibold tracking-tight text-gray-900 dark:text-white">
					{#if promotion.promotionTexts && promotion.promotionTexts.length > 0}
						{promotion.promotionTexts[0]?.text}
					{:else if promotion.seoBrandList}
						{#each promotion.seoBrandList.slice(0, 5) as brandName (brandName)}
							{brandName}<br />
						{/each}
					{/if}
				</h5>
			</div>
		</div>

		<div class="promo-info-left">
			<Badge color="red" class="ms-3" rounded>
				-{promotion.benefits[0]?.benefitPercentage
					? `${promotion.benefits[0]?.benefitPercentage}%`
					: `€${promotion.benefits[0]?.benefitAmount / 100}`}
			</Badge>
		</div>
		<div class="promo-info-right">
			<span class="text font-bold text-danger-700 dark:text-white">
				From {promotion.benefits[0]?.minLimit}
				{promotion?.benefits[0]?.limitUnit}
			</span>
		</div>

		{#if promotion.topPromo}
			<div class="top-promo font-bold">
				<span class="text-accent-500">TOP</span> Promo
			</div>
		{/if}
	</a>
</Card>

<style>
	.card-image {
		display: flex;
		justify-content: center;
		align-items: center;
		width: 120px;
		height: 120px;
		margin-left: auto;
		margin-right: auto;
		margin-bottom: 20px;
		max-width: 100%;
	}

	.card-image img {
		max-width: 100%;
		max-height: 100%;
		flex-shrink: 0;
	}

	.top-promo {
		background-color: darkslategray;
		border-radius: 5px;
		color: white;
		padding: 5px;
		position: absolute;
		top: 0;
		left: 0;
	}

	.promo-info-right {
		position: absolute;
		bottom: 1em;
		right: 1em;
	}

	.promo-info-left {
		position: absolute;
		bottom: 1em;
		left: 0;
	}
</style>
