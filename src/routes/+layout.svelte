
<script lang="ts">
	import '../app.css';
	import { _, locale, locales } from 'svelte-i18n';

	import {
		Button,
		DarkMode,
		Navbar,
		NavBrand,
		NavHamburger,
		NavLi,
		NavUl,
		Footer,
		FooterCopyright,
		FooterIcon,
		Select,
		Toast
	} from 'flowbite-svelte';

	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { CaretUpSolid, GithubSolid, UserCircleSolid } from 'flowbite-svelte-icons';
	import { browser, dev } from '$app/env';
	import { onMount } from 'svelte';
	import { flip } from 'svelte/animate';
	import { fade, fly } from 'svelte/transition';
	import toasts, { dismiss } from '../stores/notification';
	import isOnline from '../stores/connectivity';
	import authState, { login, logout } from '#lib/auth/auth.ts';
	import type { Component } from 'svelte';

	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();
	let activeUrl: string = $derived(page.url.pathname);
	let hideSpeedDial = $state(true);
	// flowbite-svelte's NavHamburger/NavUl mobile toggle relies on a shared context object
	// whose reactivity doesn't propagate across components (upstream bug), so the mobile
	// menu is managed manually here instead.
	let mobileMenuOpen = $state(false);
	// Loaded lazily (rather than statically imported) so that a browser extension blocking
	// this specific module (e.g. an ad blocker's cookie-notice filter list) can only ever
	// fail this one dynamic import in isolation, instead of failing SvelteKit's own node
	// loading/hydration for the whole layout.
	let CookieNotice = $state<Component | null>(null);

	$effect(() => {
		void activeUrl;
		mobileMenuOpen = false;
	});

	onMount(() => {
		if (browser) {
			window.addEventListener('scroll', () => {
				hideSpeedDial = window.scrollY <= 200;
			});

			if (!dev && 'serviceWorker' in navigator) {
                navigator.serviceWorker.register('/service-worker.js')
                    .then((reg) => {
					console.log('Service worker registered.', reg);
				});
			}

			import('#lib/components/CookieNotice.svelte')
				.then((module) => {
				CookieNotice = module.default;
				})
				.catch((error) => {
					console.error(
						'Could not load the cookie notice (likely blocked by a browser extension such as an ad blocker); continuing without it.',
						error
					);
			});
		}
	});

	const scrollToTop = () => {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};
</script>

<svelte:head>
	<link rel="manifest" href="/manifest.json" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<div class="relative px-2 sm:px-4 md:px-8">
		<Navbar
			class="fixed inset-s-0 top-0 z-20 w-full bg-white px-2 py-2.5 shadow-lg sm:px-4 dark:bg-slate-600"
			color="form"
		>
			<NavBrand href="/">
				<img alt="Colruit Logo" class="me-3 h-6 sm:h-9" src="/images/colruit-logo.svg" />
				<span class="self-center text-xl font-semibold whitespace-nowrap dark:text-white"
					>Colruit</span
				>
			</NavBrand>

			<NavHamburger
				onclick={() => mobileMenuOpen = !mobileMenuOpen}
				aria-expanded={mobileMenuOpen}
			/>

			<NavUl activeUrl={activeUrl} transition={fade}>
				<NavLi href="/products">{$_('page.products.nav')}</NavLi>
				<NavLi href="/changes">{$_('page.changes.nav')}</NavLi>
				<NavLi href="/promotions">{$_('page.promotions.nav')}</NavLi>
				<NavLi href="/favourites">{$_('page.favourites.nav')}</NavLi>
				<NavLi href="/shopping-list">{$_('page.shoppingList.nav')}</NavLi>
			</NavUl>
			{#if mobileMenuOpen}
				<div
					class="absolute inset-x-0 top-full z-50 w-full border-t border-gray-100 bg-white p-4 shadow-lg md:hidden dark:border-gray-700 dark:bg-gray-800"
					transition:fade={{ duration: 150 }}
				>
					<ul class="flex flex-col gap-1">
						<NavLi
							href="/products"
							onclick={() => mobileMenuOpen = false}
						>{$_('page.products.nav')}</NavLi>

						<NavLi
							href="/changes"
							onclick={() => mobileMenuOpen = false}
						>{$_('page.changes.nav')}</NavLi>

						<NavLi
							href="/promotions"
							onclick={() => mobileMenuOpen = false}
						>{$_('page.promotions.nav')}</NavLi>

						<NavLi
							href="/favourites"
							onclick={() => mobileMenuOpen = false}
						>{$_('page.favourites.nav')}</NavLi>

						<NavLi
							href="/shopping-list"
							onclick={() => mobileMenuOpen = false}
						>{$_('page.shoppingList.nav')}</NavLi>
					</ul>
					{@render navControls(true)}
				</div>
			{/if}
			<div class="hidden md:flex items-center justify-center gap-4">
				{@render navControls(false)}
			</div>
		</Navbar>
	</div>
	<main class="flex-1 p-4 sm:p-6 md:p-8" style="margin-top: 5em">
		{@render children?.()}
	</main>
	<Footer footerType="sitemap">
		<div
			class="flex flex-col items-center gap-2 bg-gray-100 px-4 py-6 text-center text-gray-700 md:flex-row md:justify-between md:gap-4 md:text-left dark:bg-gray-700 dark:text-white"
		>
			<FooterCopyright
				class="text-sm text-gray-900 dark:text-gray-200"
				href="/"
				by="Merilairon™"
			/>
			<span class="text-sm">{$_('footer')}</span>

			<div
				class="flex flex-col items-center gap-2 text-sm md:flex-row md:gap-4"
			>
				<a
					href={resolve('privacy-policy')}
					class="hover:underline"
				>{$_('legal.privacyPolicy.title')}</a>

				<a
					href={resolve('cookie-policy')}
					class="hover:underline"
				>{$_('legal.cookiePolicy.title')}</a>

				<a
					href={resolve('terms-of-service')}
					class="hover:underline"
				>{$_('legal.termsOfService.title')}</a>
			</div>
			<div class="flex space-x-6 rtl:space-x-reverse">
				<FooterIcon href="https://github.com/Merilairon/colruyt-ui">
					<GithubSolid
						class="h-5 w-5 text-gray-500 hover:text-gray-900 dark:text-gray-500 dark:hover:text-white"
					/>
				</FooterIcon>
			</div>
		</div>
	</Footer>
</div>

{#if CookieNotice}
	<svelte:boundary
		onerror={(error) =>
			console.error(
				'CookieNotice failed to render (likely removed by a browser extension such as an ad blocker); continuing without it.',
				error
			)}
	>
		<CookieNotice />
		{#snippet failed()}
			<!-- Silently degrade: the cookie notice is non-essential, so hide it rather than crash the app. -->
		{/snippet}
	</svelte:boundary>
{/if}

{#if !hideSpeedDial}
	<Button
		color="red"
		onclick={scrollToTop}
		pill={true}
		class="fixed inset-e-6 bottom-6 cursor-pointer p-3!"
	>
		<CaretUpSolid class="h-8 w-8" />
	</Button>
{/if}

<div class="fixed inset-e-5 top-20 z-50 flex flex-col gap-2">
	{#each $toasts as toast (toast.id)}
		<div animate:flip={{ duration: 200 }} transition:fly={{ y: 20, duration: 200 }}>
			<Toast color="orange" onclose={() => dismiss(toast.id)}>
				{toast.message}
			</Toast>
		</div>
	{/each}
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
						onchange={() => mobileMenuOpen = false}
						placeholder={undefined}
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
								onclick={() => mobileMenuOpen = false}
								class="flex items-center gap-1 whitespace-nowrap text-sm text-gray-900 hover:underline dark:text-white"
							>
								<UserCircleSolid class="h-5 w-5" />
								{$authState.user?.email ?? $authState.user?.name}
							</a>
							<Button
								color="light"
								class="cursor-pointer w-full"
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
								class="cursor-pointer w-full"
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
			<Select bind:value={$locale} placeholder={undefined}>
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
						class="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-gray-900 hover:underline dark:text-white"
					>
						<UserCircleSolid class="h-5 w-5" />
						{$authState.user?.email ?? $authState.user?.name}
					</a>
					<Button color="light" class="cursor-pointer shrink-0" onclick={() => logout()}>
						{$_('auth.logout')}
					</Button>
				{:else}
					<Button color="light" class="cursor-pointer shrink-0" onclick={() => login()}>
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
		title={$isOnline ? $_('connectivity.online') : $_('connectivity.offline')}
	>
		<span
			class="h-2.5 w-2.5 rounded-full {$isOnline ? 'bg-green-500' : 'bg-red-500'}"
			aria-hidden="true"
		></span>
		{$isOnline ? $_('connectivity.online') : $_('connectivity.offline')}
	</div>
{/snippet}
