<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { CaretUpSolid } from 'flowbite-svelte-icons';

	// Scroll listener lives in an $effect with cleanup so it is removed when
	// the component unmounts, instead of leaking for the app's lifetime.
	let hidden = $state(true);

	$effect(() => {
		const onScroll = () => {
			hidden = window.scrollY <= 200;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
		};
	});

	const scrollToTop = () => {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};
</script>

{#if !hidden}
	<Button
		color="red"
		onclick={scrollToTop}
		pill={true}
		class="fixed inset-e-6 bottom-6 cursor-pointer p-3!"
	>
		<CaretUpSolid class="h-8 w-8" />
	</Button>
{/if}
