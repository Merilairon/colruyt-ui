<script lang="ts">
	import { _ } from 'svelte-i18n';
</script>

<svelte:head>
	<title>{$_('legal.privacyPolicy.title')}</title>
</svelte:head>

<div class="mx-auto flex max-w-3xl flex-col gap-6 text-gray-900 dark:text-white">
	<h1 class="text-3xl font-bold">{$_('legal.privacyPolicy.title')}</h1>
	<p class="text-sm text-gray-500 dark:text-gray-400">{$_('legal.lastUpdated')}</p>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.privacyPolicy.dataCollectedTitle')}</h2>
		<p>{$_('legal.privacyPolicy.dataCollectedBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.privacyPolicy.purposeTitle')}</h2>
		<p>{$_('legal.privacyPolicy.purposeBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.privacyPolicy.sharingTitle')}</h2>
		<p>{$_('legal.privacyPolicy.sharingBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.privacyPolicy.rightsTitle')}</h2>
		<p>{$_('legal.privacyPolicy.rightsBody')}</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-semibold">{$_('legal.privacyPolicy.contactTitle')}</h2>
		<p>{$_('legal.privacyPolicy.contactBody')}</p>
	</section>
</div>
