<script lang="ts">
	import {
		Button,
		DarkMode,
		Navbar,
		NavBrand,
		NavHamburger,
		NavLi,
		NavUl,
		Select
	} from 'flowbite-svelte';
	import { _, locale, locales } from 'svelte-i18n';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { UserCircleSolid } from 'flowbite-svelte-icons';
	import { fade } from 'svelte/transition';
	import { isOnline } from '../../../stores/connectivity.svelte';
	import authState, { login, logout } from '#lib/auth/auth';

	let activeUrl: string = $derived(page.url.pathname);
	// flowbite-svelte's NavHamburger/NavUl mobile toggle relies on a shared context object
	// whose reactivity doesn't propagate across components (upstream bug), so the mobile
	// menu is managed manually here instead.
	let mobileMenuOpen = $state(false);

	$effect(() => {
		void activeUrl;
		mobileMenuOpen = false;
	});
</script>

<div class="relative px-2 sm:px-4 md:px-8">
	<Navbar
		class="fixed inset-s-0 top-0 z-20 w-full border-b border-gray-200 bg-white px-2 py-2.5 shadow-sm sm:px-4 dark:border-gray-800 dark:bg-gray-900"
		color="form"
	>
		<NavBrand href="/">
			<img alt="Colruit Logo" class="me-3 h-6 sm:h-9" src="/images/colruit-logo.svg" />
			<span class="self-center text-xl font-bold whitespace-nowrap text-surface"> Colruit </span>
		</NavBrand>

		<NavHamburger
			onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
			aria-expanded={mobileMenuOpen}
		/>

		<NavUl {activeUrl} transition={fade}>
			<NavLi href="/products">{$_('page.products.nav')}</NavLi>
			<NavLi href="/changes">{$_('page.changes.nav')}</NavLi>
			<NavLi href="/promotions">{$_('page.promotions.nav')}</NavLi>
			<NavLi href="/favourites">{$_('page.favourites.nav')}</NavLi>
			<NavLi href="/shopping-list">{$_('page.shoppingList.nav')}</NavLi>
		</NavUl>
		{#if mobileMenuOpen}
			<div
				class="absolute inset-x-0 top-full z-50 w-full border-t border-gray-100 bg-white p-4 shadow-lg md:hidden dark:border-gray-800 dark:bg-gray-900"
				transition:fade={{ duration: 150 }}
			>
				<ul class="flex flex-col gap-1">
					<NavLi href="/products" onclick={() => (mobileMenuOpen = false)}>
						{$_('page.products.nav')}
					</NavLi>

					<NavLi href="/changes" onclick={() => (mobileMenuOpen = false)}>
						{$_('page.changes.nav')}
					</NavLi>

					<NavLi href="/promotions" onclick={() => (mobileMenuOpen = false)}>
						{$_('page.promotions.nav')}
					</NavLi>

					<NavLi href="/favourites" onclick={() => (mobileMenuOpen = false)}>
						{$_('page.favourites.nav')}
					</NavLi>

					<NavLi href="/shopping-list" onclick={() => (mobileMenuOpen = false)}>
						{$_('page.shoppingList.nav')}
					</NavLi>
				</ul>
				{@render navControls(true)}
			</div>
		{/if}
		<div class="hidden items-center justify-center gap-4 md:flex">
			{@render navControls(false)}
		</div>
	</Navbar>
</div>

{#snippet navControls(mobile: boolean)}
	{#if mobile}
		<div class="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
			<div class="flex flex-col gap-4">
				{@render connectivityBadge()}
				<div class="flex items-center gap-4">
					<DarkMode class="cursor-pointer" />
					<Select
						bind:value={$locale}
						onchange={() => (mobileMenuOpen = false)}
						placeholder={undefined}
						data-locale-select
						class="w-full"
					>
						{#each $locales as l (l)}
							<option value={l}>{$_(`locale.${l}`)}</option>
						{/each}
					</Select>
				</div>
				{#if !$authState.isLoading}
					<div class="flex flex-col gap-2">
						{#if $authState.isAuthenticated}
							<a
								href={resolve('account')}
								onclick={() => (mobileMenuOpen = false)}
								class="flex items-center gap-1 text-sm whitespace-nowrap text-surface hover:underline"
							>
								<UserCircleSolid class="h-5 w-5" />
								{$authState.user?.email ?? $authState.user?.name}
							</a>
							<Button
								color="light"
								class="w-full cursor-pointer"
								onclick={() => {
									mobileMenuOpen = false;
									void logout();
								}}
							>
								{$_('auth.logout')}
							</Button>
						{:else}
							<Button
								color="light"
								class="w-full cursor-pointer"
								onclick={() => {
									mobileMenuOpen = false;
									void login();
								}}
							>
								{$_('auth.login')}
							</Button>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	{:else}
		{@render connectivityBadge()}
		<DarkMode class="cursor-pointer" />
		<div class="w-36 shrink-0">
			<Select bind:value={$locale} placeholder={undefined} data-locale-select>
				{#each $locales as l (l)}
					<option value={l}>{$_(`locale.${l}`)}</option>
				{/each}
			</Select>
		</div>
		{#if !$authState.isLoading}
			<div class="flex shrink-0 items-center gap-4">
				{#if $authState.isAuthenticated}
					<a
						href={resolve('account')}
						class="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap text-surface hover:underline"
					>
						<UserCircleSolid class="h-5 w-5" />
						{$authState.user?.email ?? $authState.user?.name}
					</a>
					<Button color="light" class="shrink-0 cursor-pointer" onclick={() => logout()}>
						{$_('auth.logout')}
					</Button>
				{:else}
					<Button color="light" class="shrink-0 cursor-pointer" onclick={() => login()}>
						{$_('auth.login')}
					</Button>
				{/if}
			</div>
		{/if}
	{/if}
{/snippet}

{#snippet connectivityBadge()}
	<div
		class="flex shrink-0 items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300"
		aria-live="polite"
		title={isOnline.current ? $_('connectivity.online') : $_('connectivity.offline')}
	>
		<span
			class="h-2.5 w-2.5 rounded-full {isOnline.current ? 'bg-success-500' : 'bg-danger-500'}"
			aria-hidden="true"
		></span>
		{isOnline.current ? $_('connectivity.online') : $_('connectivity.offline')}
	</div>
{/snippet}
