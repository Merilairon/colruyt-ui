<script lang="ts">
	import { Button, Toggle } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';
	import { resolve } from '$app/paths';
	import cookieConsent, {
		acceptAll,
		rejectOptional,
		setAnalytics,
		save
	} from '../../stores/cookieConsent';

	let customizing = $state(false);
</script>

{#if !$cookieConsent.decided}
	<div
		class="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white p-4 shadow-lg sm:p-6 dark:border-gray-700 dark:bg-gray-800"
		role="dialog"
		aria-label={$_('cookieBanner.title')}
	>
		<div class="mx-auto flex max-w-4xl flex-col gap-4">
			<div class="flex flex-col gap-2 text-sm text-gray-700 dark:text-gray-300">
				<h2 class="text-base font-semibold text-gray-900 dark:text-white">
					{$_('cookieBanner.title')}
				</h2>
				<p>
					{$_('cookieBanner.description')}

					<a
						href={resolve('cookie-policy')}
						class="underline hover:text-gray-900 dark:hover:text-white"
					>
						{$_('cookieBanner.learnMore')}
					</a>
				</p>
			</div>

			{#if customizing}
				<div class="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-600">
					<div class="flex items-center justify-between gap-4">
						<div>
							<p class="font-medium text-gray-900 dark:text-white">
								{$_('cookieBanner.necessary')}
							</p>
							<p class="text-xs text-gray-500 dark:text-gray-400">
								{$_('cookieBanner.necessaryDescription')}
							</p>
						</div>
						<Toggle checked disabled />
					</div>
					<div class="flex items-center justify-between gap-4">
						<div>
							<p class="font-medium text-gray-900 dark:text-white">
								{$_('cookieBanner.analytics')}
							</p>
							<p class="text-xs text-gray-500 dark:text-gray-400">
								{$_('cookieBanner.analyticsDescription')}
							</p>
						</div>
						<Toggle
							checked={$cookieConsent.analytics}
							onchange={(e: Event) => setAnalytics((e.currentTarget as HTMLInputElement).checked)}
						/>
					</div>
				</div>
			{/if}

			<div class="flex flex-wrap justify-end gap-2">
				{#if customizing}
					<Button color="light" class="cursor-pointer" onclick={save}>
						{$_('cookieBanner.savePreferences')}
					</Button>
				{:else}
					<Button color="light" class="cursor-pointer" onclick={() => (customizing = true)}>
						{$_('cookieBanner.customize')}
					</Button>
				{/if}
				<Button color="light" class="cursor-pointer" onclick={rejectOptional}>
					{$_('cookieBanner.rejectOptional')}
				</Button>
				<Button color="red" class="cursor-pointer" onclick={acceptAll}>
					{$_('cookieBanner.acceptAll')}
				</Button>
			</div>
		</div>
	</div>
{/if}
