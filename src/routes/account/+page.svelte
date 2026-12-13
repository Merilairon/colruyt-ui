<script lang="ts">
	import { Button, Input, Label, Modal } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import authState, { logout } from '#lib/auth/auth';
	import { deleteMe, getMe, updateMe, type MeProfile } from '#lib/api/me';
	import shoppingList from '../../stores/shoppingList';
	import favourites from '../../stores/favourite';
	import filters, { defaultFilters } from '../../stores/filters';
	import { notify } from '../../stores/notification';

	let profile: MeProfile | undefined = $state(undefined);
	let profileLoading = $state(true);

	let email = $state('');
	let emailError: string | undefined = $state(undefined);
	let savingEmail = $state(false);

	let oldPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let passwordError: string | undefined = $state(undefined);
	let savingPassword = $state(false);

	let confirmModal = $state(false);
	let confirmText = $state('');
	let isDeleting = $state(false);
	let deleteError: string | undefined = $state(undefined);

	const CONFIRM_WORD = 'DELETE';

	onMount(async () => {
		if (!$authState.isAuthenticated) {
			profileLoading = false;
			return;
		}
		try {
			profile = await getMe();
			email = profile.email;
		} catch (e) {
			console.error(e);
			notify($_('account.loadProfileError'));
		} finally {
			profileLoading = false;
		}
	});

	async function updateEmail() {
		emailError = undefined;
		if (!email || email === profile?.email) return;
		savingEmail = true;
		try {
			profile = await updateMe({ email });
			email = profile.email;
			notify($_('account.emailUpdated'));
		} catch (e) {
			console.error(e);
			emailError = e instanceof Error ? e.message : $_('account.updateEmailError');
		} finally {
			savingEmail = false;
		}
	}

	async function updatePassword() {
		passwordError = undefined;
		if (!oldPassword) {
			passwordError = $_('account.oldPasswordRequired');
			return;
		}
		if (newPassword.length < 8) {
			passwordError = $_('account.passwordTooShort');
			return;
		}
		if (newPassword !== confirmPassword) {
			passwordError = $_('account.passwordMismatch');
			return;
		}
		savingPassword = true;
		try {
			await updateMe({ password: newPassword, oldPassword });
			oldPassword = '';
			newPassword = '';
			confirmPassword = '';
			notify($_('account.passwordUpdated'));
		} catch (e) {
			console.error(e);
			passwordError = e instanceof Error ? e.message : $_('account.updatePasswordError');
		} finally {
			savingPassword = false;
		}
	}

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
			await deleteMe();
			// The backend account is gone - reset local caches so guest mode doesn't
			// resurrect data belonging to the now-deleted account.
			shoppingList.set([]);
			favourites.set([]);
			filters.set(defaultFilters);
			confirmModal = false;
			await logout();
		} catch (e) {
			console.error(e);
			deleteError = e instanceof Error ? e.message : 'Failed to delete account';
			isDeleting = false;
		}
	}
</script>

<svelte:head>
	<title>{$_('account.title')}</title>
</svelte:head>

<div class="mx-auto flex max-w-xl flex-col gap-8 text-gray-900 dark:text-white">
	<h1 class="text-3xl font-bold">{$_('account.title')}</h1>

	{#if $authState.isLoading}
		<p>{$_('auth.completingLogin')}</p>
	{:else if !$authState.isAuthenticated}
		<p>{$_('account.notLoggedIn')}</p>
		<Button color="light" class="w-fit cursor-pointer" onclick={() => goto(resolve('/'))}>
			{$_('page.products.nav')}
		</Button>
	{:else if profileLoading}
		<p>{$_('account.loading')}</p>
	{:else}
		<div class="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
			<h2 class="mb-4 text-xl font-semibold">{$_('account.email')}</h2>
			{#if emailError}
				<Label color="red" class="mb-2">{emailError}</Label>
			{/if}
			<form
				class="flex flex-col gap-4"
				onsubmit={(e) => {
					e.preventDefault();
					updateEmail();
				}}
			>
				<Label class="space-y-2">
					<span>{$_('account.email')}</span>
					<Input type="email" bind:value={email} required />
				</Label>
				<Button
					type="submit"
					class="w-fit cursor-pointer"
					disabled={savingEmail || email === profile?.email}
				>
					{$_('account.updateEmail')}
				</Button>
			</form>
			{#if $authState.user?.name}
				<dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
					<dt class="font-semibold">{$_('account.email')}</dt>
					<dd>{$authState.user?.name}</dd>
				</dl>
			{/if}
		</div>

		<div class="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
			<h2 class="mb-4 text-xl font-semibold">{$_('account.changePassword')}</h2>
			{#if passwordError}
				<Label color="red" class="mb-2">{passwordError}</Label>
			{/if}
			<form
				class="flex flex-col gap-4"
				onsubmit={(e) => {
					e.preventDefault();
					updatePassword();
				}}
			>
				<Label class="space-y-2">
					<span>{$_('account.oldPassword')}</span>
					<Input
						type="password"
						bind:value={oldPassword}
						autocomplete="current-password"
						required
					/>
				</Label>
				<Label class="space-y-2">
					<span>{$_('account.newPassword')}</span>
					<Input type="password" bind:value={newPassword} autocomplete="new-password" required />
				</Label>
				<Label class="space-y-2">
					<span>{$_('account.confirmPassword')}</span>
					<Input
						type="password"
						bind:value={confirmPassword}
						autocomplete="new-password"
						required
					/>
				</Label>
				<Button type="submit" class="w-fit cursor-pointer" disabled={savingPassword}>
					{$_('account.changePassword')}
				</Button>
			</form>
		</div>

		<div class="rounded-lg border border-danger-300 p-4 dark:border-danger-700">
			<h2 class="mb-2 text-xl font-semibold text-danger-600 dark:text-danger-400">
				{$_('account.dangerZone')}
			</h2>
			<p class="mb-4 text-sm text-gray-700 dark:text-gray-400">
				{$_('account.deleteWarning')}
			</p>
			<Button color="red" class="cursor-pointer" onclick={openConfirm}>
				{$_('account.deleteButton')}
			</Button>
		</div>
	{/if}
</div>

<Modal bind:open={confirmModal} size="sm" title={$_('account.deleteButton')}>
	<div class="flex flex-col space-y-4">
		<p class="text-sm text-gray-700 dark:text-gray-400">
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
