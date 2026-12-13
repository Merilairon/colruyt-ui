<script lang="ts">
	import { Button, Input, Label } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';

	let {
		oldPassword = $bindable(),
		newPassword = $bindable(),
		confirmPassword = $bindable(),
		passwordError,
		savingPassword,
		onsubmit
	}: {
		oldPassword?: string;
		newPassword?: string;
		confirmPassword?: string;
		passwordError: string | undefined;
		savingPassword: boolean;
		onsubmit: () => void;
	} = $props();
</script>

<div class="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
	<h2 class="mb-4 text-xl font-semibold">{$_('account.changePassword')}</h2>
	{#if passwordError}
		<Label color="red" class="mb-2">{passwordError}</Label>
	{/if}
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			onsubmit();
		}}
	>
		<Label class="space-y-2">
			<span>{$_('account.oldPassword')}</span>
			<Input type="password" bind:value={oldPassword} autocomplete="current-password" required />
		</Label>
		<Label class="space-y-2">
			<span>{$_('account.newPassword')}</span>
			<Input type="password" bind:value={newPassword} autocomplete="new-password" required />
		</Label>
		<Label class="space-y-2">
			<span>{$_('account.confirmPassword')}</span>
			<Input type="password" bind:value={confirmPassword} autocomplete="new-password" required />
		</Label>
		<Button type="submit" class="w-fit cursor-pointer" disabled={savingPassword}>
			{$_('account.changePassword')}
		</Button>
	</form>
</div>
