<script lang="ts">
	import { Toast } from 'flowbite-svelte';
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	import { toastList, dismiss } from '../../../stores/notification.svelte';
</script>

<div class="fixed inset-e-5 top-20 z-50 flex flex-col gap-2">
	{#each toastList.toasts as toast (toast.id)}
		<div animate:flip={{ duration: 200 }} transition:fly={{ y: 20, duration: 200 }}>
			<Toast color="orange" onclose={() => dismiss(toast.id)}>
				{toast.message}
			</Toast>
		</div>
	{/each}
</div>
