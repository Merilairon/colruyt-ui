<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import authState, { logout } from '#lib/auth/auth';
	import { deleteMe, getMe, updateMe, type MeProfile } from '#lib/api/me';
	import shoppingList from '../../stores/shoppingList';
	import favourites from '../../stores/favourite';
	import filters, { defaultFilters } from '../../stores/filters';
	import { notify } from '../../stores/notification.svelte';
	import AccountEmailSection from '#lib/components/account/AccountEmailSection.svelte';
	import AccountPasswordSection from '#lib/components/account/AccountPasswordSection.svelte';
	import AccountDangerZone from '#lib/components/account/AccountDangerZone.svelte';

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

	async function deleteAccount() {
		await deleteMe();
		// The backend account is gone - reset local caches so guest mode doesn't
		// resurrect data belonging to the now-deleted account.
		shoppingList.set([]);
		favourites.set([]);
		filters.set(defaultFilters);
		await logout();
	}
</script>

<svelte:head>
	<title>{$_('account.title')}</title>
</svelte:head>

<div class="mx-auto flex max-w-xl flex-col gap-8 text-surface">
	<h1 class="text-3xl font-bold">{$_('account.title')}</h1>

	{#if $authState.isLoading}
		<p>{$_('auth.completingLogin')}</p>
	{:else if !$authState.isAuthenticated}
		<p>{$_('account.notLoggedIn')}</p>
		<Button color="light" class="w-fit cursor-pointer" onclick={() => goto(resolve('products'))}>
			{$_('page.products.nav')}
		</Button>
	{:else if profileLoading}
		<p>{$_('account.loading')}</p>
	{:else}
		<AccountEmailSection
			bind:email
			{emailError}
			{savingEmail}
			canSave={email !== profile?.email}
			profileName={$authState.user?.name}
			onsubmit={updateEmail}
		/>
		<AccountPasswordSection
			bind:oldPassword
			bind:newPassword
			bind:confirmPassword
			{passwordError}
			{savingPassword}
			onsubmit={updatePassword}
		/>
		<AccountDangerZone onconfirm={deleteAccount} />
	{/if}
</div>
