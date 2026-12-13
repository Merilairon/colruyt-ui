<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { ShareNodesOutline } from 'flowbite-svelte-icons';

	let { url, title } = $props();

	function share() {
		if (navigator.share) {
			navigator.share({
				title,
				url
			});
		}
	}
</script>

<Button onclick={share}>
	<ShareNodesOutline class="h-6 w-6" />
</Button>
