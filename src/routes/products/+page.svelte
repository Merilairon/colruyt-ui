<script lang="ts">
	import ProductsBrowser from '#lib/components/ProductsBrowser.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ProductsBrowser initial={data} />
