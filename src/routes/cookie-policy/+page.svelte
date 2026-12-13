<script lang="ts">
	import { _ } from 'svelte-i18n';
	import {
		Table,
		TableBody,
		TableBodyCell,
		TableBodyRow,
		TableHead,
		TableHeadCell
	} from 'flowbite-svelte';

	const rows = [
		{ key: 'shoppingList', category: 'necessary' },
		{ key: 'favourites', category: 'necessary' },
		{ key: 'filters', category: 'necessary' },
		{ key: 'darkMode', category: 'necessary' },
		{ key: 'authSession', category: 'necessary' },
		{ key: 'cookieConsent', category: 'necessary' },
		{ key: 'analyticsPlaceholder', category: 'analytics' }
	] as const;
</script>

<svelte:head>
	<title>{$_('legal.cookiePolicy.title')}</title>
</svelte:head>

<div class="mx-auto flex max-w-3xl flex-col gap-6 text-gray-900 dark:text-white">
	<h1 class="text-3xl font-bold">{$_('legal.cookiePolicy.title')}</h1>
	<p class="text-sm text-gray-500 dark:text-gray-400">{$_('legal.lastUpdated')}</p>

	<p>{$_('legal.cookiePolicy.intro')}</p>

	<div class="overflow-x-auto">
		<Table>
			<TableHead>
				<TableHeadCell>{$_('legal.cookiePolicy.columnName')}</TableHeadCell>
				<TableHeadCell>{$_('legal.cookiePolicy.columnPurpose')}</TableHeadCell>
				<TableHeadCell>{$_('legal.cookiePolicy.columnDuration')}</TableHeadCell>
				<TableHeadCell>{$_('legal.cookiePolicy.columnCategory')}</TableHeadCell>
			</TableHead>
			<TableBody>
				{#each rows as row (row.key)}
					<TableBodyRow>
						<TableBodyCell>{$_(`legal.cookiePolicy.items.${row.key}.name`)}</TableBodyCell>
						<TableBodyCell>{$_(`legal.cookiePolicy.items.${row.key}.purpose`)}</TableBodyCell>
						<TableBodyCell>{$_(`legal.cookiePolicy.items.${row.key}.duration`)}</TableBodyCell>
						<TableBodyCell>{$_(`legal.cookiePolicy.category.${row.category}`)}</TableBodyCell>
					</TableBodyRow>
				{/each}
			</TableBody>
		</Table>
	</div>
</div>
