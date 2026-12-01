<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/Icon.svelte';
	import Seo from '#lib/Seo.svelte';
	import { TAG_LABELS } from '#lib/release';
	import { APP_URL, releaseByVersion } from '#lib/releases';
	import { captureOf, featureTitleTransition } from '#lib/features';
	import Compare from '#lib/media/Compare.svelte';
	import Focus from '#lib/media/Focus.svelte';
	import Stage from '#lib/media/Stage.svelte';
	import Variants from '#lib/media/Variants.svelte';
	import VideoLoop from '#lib/media/VideoLoop.svelte';
	import { splitVersion } from '#lib/version';

	// Страница функции: заголовок и главный кадр на всю ширину, ниже остальные медиа и описание,
	// справа (на 16:9) — оглавление и «Попробовать», как у страницы версии
	let { data } = $props();
	const feature = $derived(data.feature);

	const since = $derived(splitVersion(feature.since));
	const release = $derived(releaseByVersion.get(feature.since));
	const placeholder = $derived(captureOf(feature)?.placeholder === true);
	const rest = $derived(feature.media.slice(1));
	const tags = $derived([...feature.themes, ...feature.platforms]);
	const KIND_TITLES = { stage: 'Общий вид', focus: 'Крупно', video: 'В движении', compare: 'Сравнение', variants: 'Варианты' };
</script>

<Seo title="{feature.title} — re:DTF" description={feature.tagline} />

<article class="page">
	<header class="head">
		<p class="head__eyebrow rise" style:--i={0}>
			{#if release}
				<a href="{resolve('/v/[version]', { version: release.version })}/">Появилось в {since.core}&nbsp;{since.pre ?? ''}</a>
			{:else}
				<span>Появится в {since.core}&nbsp;{since.pre ?? ''}</span>
			{/if}
			{#each tags as tag (tag)}
				<span class="tag">{TAG_LABELS[tag] ?? tag}</span>
			{/each}
		</p>
		<h1 class="head__title rise" style:--i={1} style:view-transition-name={featureTitleTransition(feature)}>{feature.title}</h1>
		<p class="head__tagline rise" style:--i={2}>{feature.tagline}</p>
		{#if feature.try}
			<p class="head__actions rise" style:--i={3}>
				<a class="pill-button suggested" href="{APP_URL}{feature.try}">Попробовать<Icon name="open" /></a>
			</p>
		{/if}
	</header>

	<figure class="figure figure--stage rise" style:--i={4}>
		<Stage {feature} eager />
		{#if placeholder}
			<figcaption class="figure__caption">{@render note()}</figcaption>
		{/if}
	</figure>

	<div class="page__body">
		{#each rest as item, i (i)}
			<figure class="figure reveal" id="media-{i + 1}">
				{#if item.kind === 'focus'}
					<Focus {feature} {item} />
				{:else if item.kind === 'video'}
					<VideoLoop {feature} {item} />
				{:else if item.kind === 'compare'}
					<Compare {feature} {item} />
				{:else if item.kind === 'variants'}
					<Variants {feature} {item} />
				{/if}
				{#if ('caption' in item && item.caption) || placeholder}
					<figcaption class="figure__caption">{@render note('caption' in item ? item.caption : undefined)}</figcaption>
				{/if}
			</figure>
		{/each}

		{#if feature.body}
			<section class="about" id="about">
				<h2 class="about__title reveal">Как пользоваться</h2>
				<div class="prose about__text reveal">{@html feature.body}</div>
			</section>
		{/if}

		<a class="all reveal" href="{resolve('/features')}/"><Icon name="prev" />Все функции</a>
	</div>

	<aside class="page__aside">
		<nav class="toc rise" style:--i={5} aria-label="На этой странице">
			<p class="caption">На этой странице</p>
			<ul>
				{#each rest as item, i (i)}
					<li><a class="toc__link" href="#media-{i + 1}">{KIND_TITLES[item.kind]}</a></li>
				{/each}
				{#if feature.body}
					<li><a class="toc__link" href="#about">Как пользоваться</a></li>
				{/if}
			</ul>
			{#if feature.try}
				<a class="pill-button suggested toc__try" href="{APP_URL}{feature.try}">Попробовать<Icon name="open" /></a>
			{/if}
		</nav>
	</aside>
</article>

<!-- Подпись под медиа; у заглушек до настоящей съёмки — пометка -->
{#snippet note(caption?: string)}
	{#if caption}<span>{caption}</span>{/if}
	{#if placeholder}<span class="tag">Рендер скоро</span>{/if}
{/snippet}

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, var(--text-width)) 240px;
		column-gap: 72px;
		width: 100%;
		max-width: var(--page-width);
		margin: 0 auto;
	}

	.head,
	.figure--stage {
		grid-column: 1 / -1;
	}

	.head {
		max-width: var(--text-width);
		padding: clamp(40px, 8vh, 88px) 0 32px;
	}

	.head__eyebrow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 10px;
		margin: 0 0 18px;
		color: var(--muted);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}

	.head__eyebrow > :first-child {
		margin-right: 4px;
		font-weight: 600;
	}

	/* По ширине текста: название перелетает сюда из карточки, и рамка перехода не должна быть шире слов */
	.head__title {
		width: fit-content;
		margin: 0;
		font-size: clamp(40px, 5.4vw, 72px);
		font-weight: 800;
		line-height: 1.02;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}

	.head__tagline {
		max-width: 640px;
		margin: 18px 0 0;
		color: var(--muted);
		font-size: clamp(17px, 1.5vw, 20px);
		line-height: 1.5;
	}

	.head__actions {
		margin: 26px 0 0;
	}

	.figure {
		margin: 0;
	}

	.page__body .figure {
		margin-top: 48px;
		scroll-margin-top: 24px;
	}

	.figure__caption {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: 12px;
		color: var(--muted);
		font-size: 14px;
	}

	.figure__caption .tag {
		margin-left: auto;
	}

	.page__body {
		min-width: 0;
	}

	.about {
		margin-top: 56px;
		scroll-margin-top: 24px;
	}

	.about__title {
		margin: 0 0 14px;
		font-size: 24px;
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.about__text {
		font-size: 16px;
		line-height: 1.6;
	}

	.about__text :global(li + li) {
		margin-top: 6px;
	}

	.all {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-top: 48px;
		font-weight: 600;
	}

	.page__aside {
		padding-top: 48px;
	}

	.toc {
		position: sticky;
		top: 40px;
	}

	.toc ul {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.toc__link {
		display: flex;
		align-items: center;
		height: 38px;
		margin: 0 -10px;
		padding: 0 10px;
		border-radius: 8px;
		color: var(--text);
		transition: background-color 150ms var(--ease);
	}

	.toc__link:hover {
		background: var(--hover);
		text-decoration: none;
	}

	.toc__try {
		margin-top: 18px;
	}

	@media (max-width: 1439px) {
		.page {
			grid-template-columns: minmax(0, var(--text-width));
			justify-content: center;
		}

		.page__aside {
			display: none;
		}
	}
</style>
