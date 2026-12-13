<script lang="ts">
	import { Footer, FooterCopyright, FooterIcon } from 'flowbite-svelte';
	import { _ } from 'svelte-i18n';
	import { resolve } from '$app/paths';
	import { GithubSolid } from 'flowbite-svelte-icons';
</script>

<Footer footerType="sitemap">
	<div
		class="flex flex-col items-center gap-2 border-t border-gray-200 bg-gray-100 px-4 py-6 text-center text-gray-700 md:flex-row md:justify-between md:gap-4 md:text-left dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300"
	>
		<FooterCopyright class="text-sm text-gray-900 dark:text-gray-100" href="/" by="Merilairon™" />
		<span class="text-sm">{$_('footer')}</span>

		<div class="flex flex-col items-center gap-2 text-sm md:flex-row md:gap-4">
			<a href={resolve('privacy-policy')} class="hover:underline">
				{$_('legal.privacyPolicy.title')}
			</a>

			<a href={resolve('cookie-policy')} class="hover:underline">
				{$_('legal.cookiePolicy.title')}
			</a>

			<a href={resolve('terms-of-service')} class="hover:underline">
				{$_('legal.termsOfService.title')}
			</a>
		</div>
		<div class="flex space-x-6 rtl:space-x-reverse">
			<FooterIcon href="https://github.com/Merilairon/colruyt-ui">
				<GithubSolid
					class="h-5 w-5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
				/>
			</FooterIcon>
		</div>
	</div>
</Footer>
