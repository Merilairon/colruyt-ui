<script lang="ts">
	import { Button, Input, Label } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';

	let {
		email = $bindable(),
		emailError,
		savingEmail,
		canSave,
		profileName,
		onsubmit
	}: {
		email?: string;
		emailError: string | undefined;
		savingEmail: boolean;
		canSave: boolean;
		profileName: string | undefined;
		onsubmit: () => void;
	} = $props();
</script>

<div class="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
	<h2 class="mb-4 text-xl font-semibold">{$_('account.email')}</h2>
	{#if emailError}
		<Label color="red" class="mb-2">{emailError}</Label>
	{/if}
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			onsubmit();
		}}
	>
		<Label class="space-y-2">
			<span>{$_('account.email')}</span>
			<Input type="email" bind:value={email} required />
		</Label>
		<Button type="submit" class="w-fit cursor-pointer" disabled={savingEmail || !canSave}>
			{$_('account.updateEmail')}
		</Button>
	</form>
	{#if profileName}
		<dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
			<dt class="font-semibold">{$_('account.email')}</dt>
			<dd>{profileName}</dd>
		</dl>
	{/if}
</div>
