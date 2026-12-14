<script lang="ts">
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
	import { _ } from 'svelte-i18n';
	import { browser } from '$app/env';
	import { removeFromShoppingList, setShoppingListQuantity } from '../../../stores/shoppingList';
	import { type PriceBenefit } from '#lib/pricing';
	import { daysRemaining } from '#lib/pricing';
	import { safeImageUrl } from '#lib/image';
	import type { LineItem } from './lineItem';

	let { lineItems }: { lineItems: LineItem[] } = $props();

	function promotionLabel(benefit: PriceBenefit | undefined) {
		if (!benefit) return '';
		if (benefit.benefitPercentage != null) {
			return `-${benefit.benefitPercentage}%`;
		}
		if (benefit.benefitAmount != null) {
			return `-€${(benefit.benefitAmount / 100).toFixed(2)}`;
		}
		return '';
	}

	function countdownText(days: number): string {
		if (days === 0) return $_('page.promotions.endsToday');
		if (days === 1) return $_('page.promotions.endsTomorrow');
		return $_('page.promotions.endsInDays', { values: { days } });
	}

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

{#snippet productCell(line: LineItem)}
	<div class="flex min-w-0 items-start gap-3">
		<img
			src={safeImageUrl(line.product.thumbNail ?? line.product.squareImage)}
			alt={line.product.LongName}
			class="h-12 w-12 shrink-0 rounded"
		/>
		<div class="min-w-0">
			<span class="block font-semibold text-surface md:inline">
				{line.product.LongName}
			</span>
			{#if line.effective.source === 'promotion'}
				<Badge color="orange" class="mt-1 inline-flex md:mt-0 md:ml-2">
					{promotionLabel(line.effective.benefit)}
					{line.effective.promotion?.texts?.[0]?.text ??
						line.effective.promotion?.promotionTexts?.[0]?.text ??
						$_('shoppingList.promotion')}
				</Badge>
				{@const days = daysRemaining(line.effective.promotion?.activeEndDate)}
				{#if days !== null}
					<Badge color="yellow" class="mt-1 inline-flex md:mt-0 md:ml-2">
						{countdownText(days)}
					</Badge>
				{/if}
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
		<span class="font-semibold text-accent-700 dark:text-accent-300">
			€{line.effective.unitPrice.toFixed(2)}
		</span>
	{:else}
		<span class="tabular-nums">€{line.effective.unitPrice.toFixed(2)}</span>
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
		<span class="font-semibold text-accent-700 dark:text-accent-300">
			€{line.lineTotal.toFixed(2)}
		</span>
	{:else}
		<span class="tabular-nums">€{line.lineTotal.toFixed(2)}</span>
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
						<div class="text-xs text-muted uppercase">
							{$_('shoppingList.unitPrice')}
						</div>
						{@render unitPriceCell(line)}
					</div>
					<div class="flex justify-center">
						{@render quantityCell(line)}
					</div>
					<div class="text-right">
						<div class="text-xs text-muted uppercase">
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
