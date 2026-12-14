<script lang="ts">
	import { Badge, Card } from 'flowbite-svelte';

	import { resolve } from '$app/paths';
	import { safeImageUrl } from '../image';
	import { _ } from 'svelte-i18n';
	import { daysRemaining } from '../pricing';

	const { promotion = $bindable() } = $props();

	function countdownText(activeEndDate: string): string | undefined {
		const days = daysRemaining(activeEndDate);
		if (days === null) return undefined;
		if (days === 0) return $_('page.promotions.endsToday');
		if (days === 1) return $_('page.promotions.endsTomorrow');
		return $_('page.promotions.endsInDays', { values: { days } });
	}
</script>

<Card
	class="group relative flex h-full flex-col overflow-hidden p-4 transition duration-200 ease-in-out hover:-translate-y-1 hover:shadow-lg dark:hover:border-gray-500 {promotion.topPromo
		? 'ring-2 ring-accent-500'
		: ''}"
>
	<a href={resolve(`promotions/${promotion.promotionId}`)} class="flex h-full flex-col">
		<div
			class="mx-auto mb-4 flex h-32 w-32 max-w-full items-center justify-center overflow-hidden rounded-xl bg-gray-100 p-2 transition-transform duration-200 group-hover:scale-105 dark:bg-gray-700/50"
		>
			<img
				class="max-h-full max-w-full shrink-0 object-contain"
				src={safeImageUrl(promotion.products[0]?.thumbNail)}
				alt={promotion.promotionId}
			/>
		</div>
		<div>
			<h5 class="mb-4 line-clamp-3 min-h-15 text-sm font-semibold text-surface">
				{#if promotion.promotionTexts && promotion.promotionTexts.length > 0}
					{promotion.promotionTexts[0]?.text}
				{:else if promotion.seoBrandList}
					{#each promotion.seoBrandList.slice(0, 5) as brandName (brandName)}
						{brandName}<br />
					{/each}
				{/if}
			</h5>
		</div>

		<div
			class="mt-auto flex items-center justify-between gap-2 border-t border-gray-200 pt-3 dark:border-gray-700"
		>
			<div class="flex items-center gap-2">
				<Badge color="red" rounded class="text-sm font-bold">
					-{promotion.benefits[0]?.benefitPercentage
						? `${promotion.benefits[0]?.benefitPercentage}%`
						: `€${promotion.benefits[0]?.benefitAmount / 100}`}
				</Badge>
				{#if countdownText(promotion.activeEndDate)}
					<Badge color="yellow" rounded class="text-sm font-bold">
						{countdownText(promotion.activeEndDate)}
					</Badge>
				{/if}
			</div>
			<span class="text-xs text-muted">
				{$_('common.from', {
					values: {
						value: `${promotion.benefits[0]?.minLimit} ${promotion?.benefits[0]?.limitUnit}`
					}
				})}
			</span>
		</div>
	</a>

	{#if promotion.topPromo}
		<div
			class="absolute top-0 left-0 rounded-br-lg bg-yellow-300 px-2.5 py-1 text-xs font-bold text-gray-900 uppercase"
		>
			{$_('page.promotions.topPromo')}
		</div>
	{/if}
</Card>
