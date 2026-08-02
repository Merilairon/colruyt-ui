<script lang="ts">
	import { _ } from 'svelte-i18n';
</script>

<svelte:head>
	<title>{$_('legal.termsOfService.title')}</title>
</svelte:head>

<div class="mx-auto flex max-w-3xl flex-col gap-6 text-gray-900 dark:text-white">
	<h1 class="text-3xl font-bold">{$_('legal.termsOfService.title')}</h1>
	<p class="text-sm text-gray-500 dark:text-gray-400">{$_('legal.lastUpdated')}</p>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.termsOfService.serviceTitle')}</h2>
		<p>{$_('legal.termsOfService.serviceBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.termsOfService.warrantyTitle')}</h2>
		<p>{$_('legal.termsOfService.warrantyBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.termsOfService.acceptableUseTitle')}</h2>
		<p>{$_('legal.termsOfService.acceptableUseBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.termsOfService.liabilityTitle')}</h2>
		<p>{$_('legal.termsOfService.liabilityBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.termsOfService.changesTitle')}</h2>
		<p>{$_('legal.termsOfService.changesBody')}</p>
	</section>
</div>
