<script lang="ts">
	import { Button, Spinner } from 'flowbite-svelte';

	let {
		empty = false,
		emptyText = '',
		loading = false,
		loadingText = '',
		error = false,
		errorText = '',
		retryText = '',
		onRetry = undefined
	} = $props();
</script>

{#if loading}
	<div class="loading-state animate-pulse">
		<div class="text-center">
			<Spinner />
			{#if loadingText}
				<p class="mt-2 text-center text-surface">{loadingText}</p>
			{/if}
		</div>
	</div>
{:else if error}
	<div class="loading-state">
		<div class="flex flex-col items-center gap-3 text-center text-surface">
			{errorText}
			{#if onRetry && retryText}
				<Button color="light" class="cursor-pointer" onclick={onRetry}>{retryText}</Button>
			{/if}
		</div>
	</div>
{:else if empty}
	<div class="loading-state">
		<div class="text-center text-surface">
			{emptyText}
		</div>
	</div>
{/if}
