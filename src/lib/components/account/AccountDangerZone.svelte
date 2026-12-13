<script lang="ts">
	import { Button, Input, Label, Modal } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';

	const CONFIRM_WORD = 'DELETE';

	let { onconfirm }: { onconfirm: () => Promise<void> } = $props();

	let confirmModal = $state(false);
	let confirmText = $state('');
	let isDeleting = $state(false);
	let deleteError: string | undefined = $state(undefined);

	function openConfirm() {
		confirmText = '';
		deleteError = undefined;
		confirmModal = true;
	}

	async function confirmDelete() {
		if (confirmText !== CONFIRM_WORD) return;
		isDeleting = true;
		deleteError = undefined;
		try {
			await onconfirm();
			confirmModal = false;
		} catch (e) {
			console.error(e);
			deleteError = e instanceof Error ? e.message : 'Failed to delete account';
		} finally {
			isDeleting = false;
		}
	}
</script>

<div class="rounded-lg border border-danger-300 p-4 dark:border-danger-700">
	<h2 class="mb-2 text-xl font-semibold text-danger-600 dark:text-danger-400">
		{$_('account.dangerZone')}
	</h2>
	<p class="mb-4 text-sm text-muted">
		{$_('account.deleteWarning')}
	</p>
	<Button color="red" class="cursor-pointer" onclick={openConfirm}>
		{$_('account.deleteButton')}
	</Button>
</div>

<Modal bind:open={confirmModal} size="sm" title={$_('account.deleteButton')}>
	<div class="flex flex-col space-y-4">
		<p class="text-sm text-muted">
			{$_('account.deleteConfirmPrompt', { values: { word: CONFIRM_WORD } })}
		</p>
		{#if deleteError}
			<Label color="red">{deleteError}</Label>
		{/if}
		<Label class="space-y-2">
			<span>{CONFIRM_WORD}</span>
			<Input type="text" bind:value={confirmText} autocomplete="off" />
		</Label>
		<div class="flex justify-end gap-2">
			<Button color="light" class="cursor-pointer" onclick={() => (confirmModal = false)}>
				{$_('account.cancel')}
			</Button>
			<Button
				color="red"
				class="cursor-pointer"
				disabled={confirmText !== CONFIRM_WORD || isDeleting}
				onclick={confirmDelete}
			>
				{$_('account.deleteButton')}
			</Button>
		</div>
	</div>
</Modal>
