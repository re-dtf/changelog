<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Timeline from '#lib/Timeline.svelte';
	import { releases } from '#lib/releases';

	const WORDS: Record<string, string> = { one: 'версия', few: 'версии', many: 'версий', other: 'версии' };
	const count = `${releases.length} ${WORDS[new Intl.PluralRules('ru').select(releases.length)]}`;
</script>

<Seo title="Все версии re:DTF" description="Список всех версий re:DTF с датами выхода и кратким описанием." />

<div class="page">
	<header class="head">
		<p class="caption rise" style:--i={0}>{count}</p>
		<h1 class="head__title rise" style:--i={1}>Все версии</h1>
		<p class="head__text rise" style:--i={2}>Каждый выпуск re:DTF: что появилось, что стало лучше и что исправлено.</p>
	</header>
	<Timeline {releases} />
</div>

<style>
	.page {
		width: 100%;
		max-width: var(--text-width);
		margin: 0 auto;
	}

	.head {
		padding: clamp(40px, 8vh, 88px) 0 36px;
	}

	.head__title {
		margin: 10px 0 0;
		font-size: clamp(44px, 6vw, 72px);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.04em;
	}

	.head__text {
		margin: 16px 0 0;
		color: var(--muted);
		font-size: 18px;
		line-height: 1.5;
	}
</style>
