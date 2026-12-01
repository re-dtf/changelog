<script lang="ts">
	import type { Release } from './release.ts';

	// Предварительные версии и так видны по суффиксу (beta.5), поэтому метка нужна только стабильной и черновику
	let { release }: { release: Release } = $props();
</script>

{#if release.channel === 'stable'}
	<span class="tag accent">Стабильная</span>
{/if}
{#if release.draft}
	<span class="tag draft">Черновик</span>
{/if}

<style>
	.draft {
		background: color-mix(in srgb, var(--orange) 16%, transparent);
		color: var(--orange);
	}
</style>
