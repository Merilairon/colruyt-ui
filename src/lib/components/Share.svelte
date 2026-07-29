<script lang="ts">
    import { Button } from "flowbite-svelte";
    import { ShareNodesOutline } from "flowbite-svelte-icons";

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
    <ShareNodesOutline class="w-6 h-6" />
</Button>
