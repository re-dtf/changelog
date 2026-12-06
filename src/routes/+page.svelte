<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/Icon.svelte';
	import ReleaseView from '#lib/ReleaseView.svelte';
	import Seo from '#lib/Seo.svelte';
	import Timeline from '#lib/Timeline.svelte';
	import { latestRelease, releases } from '#lib/releases';

	const latest = latestRelease;
	const earlier = latest ? releases.slice(releases.indexOf(latest) + 1) : [];
	const EARLIER_SHOWN = 3;
</script>

<Seo title="Что нового в re:DTF" description="История изменений re:DTF — неофициального клиента DTF с открытым кодом: новые функции, улучшения и исправления каждой версии." />

{#if latest}
	<ReleaseView release={latest} latest />
{/if}

{#if earlier.length}
	<section class="earlier">
		<div class="earlier__head reveal">
			<h2 class="earlier__title">Ранее</h2>
			<a class="earlier__all" href="{resolve('/releases')}/">Все версии<Icon name="next" /></a>
		</div>
		<Timeline releases={earlier.slice(0, EARLIER_SHOWN)} />
	</section>
{/if}

<style>
	/* Под колонкой текста, оглавление справа не повторяется */
	.earlier {
		width: 100%;
		max-width: var(--page-width);
		margin: 72px auto 0;
		padding-right: calc(var(--page-width) - var(--text-width));
	}

	.earlier__head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 18px;
	}

	.earlier__title {
		margin: 0;
		font-size: 28px;
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.earlier__all {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-weight: 600;
	}

	@media (max-width: 1439px) {
		.earlier {
			max-width: var(--text-width);
			padding-right: 0;
		}
	}
</style>
