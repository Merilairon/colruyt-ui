<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { handleRedirectCallback } from '#lib/auth/auth';
	import { _ } from 'svelte-i18n';

	let error: string | undefined = $state(undefined);

	onMount(async () => {
		try {
			const returnTo = await handleRedirectCallback();
			await goto(resolve(returnTo && returnTo.startsWith('/') ? (returnTo as '/') : '/'), {
				replaceState: true
			});
		} catch (e) {
			console.error(e);
			error = e instanceof Error ? e.message : 'Login failed';
		}
	});
</script>

<div
	class="flex min-h-[50vh] flex-col items-center justify-center gap-2 text-gray-900 dark:text-white"
>
	{#if error}
		<p class="text-danger-600 dark:text-danger-400">{error}</p>
		<a href={resolve('/')} class="underline">{$_('page.products.nav')}</a>
	{:else}
		<p>{$_('auth.completingLogin')}</p>
	{/if}
</div>
