<script lang="ts">
	import { resolve } from '$app/paths';
	import FeatureCard from './FeatureCard.svelte';
	import { featureBySlug } from './features.ts';
	import Icon from './Icon.svelte';
	import ReleaseBody from './ReleaseBody.svelte';
	import ReleaseHero from './ReleaseHero.svelte';
	import type { Release } from './release.ts';
	import { neighbors, sectionStats } from './releases.ts';
	import { plansOf } from './plans.ts';

	// Страница релиза: заголовок на всю ширину, ниже текст и (на широком экране) оглавление справа
	let { release, latest = false }: { release: Release; latest?: boolean } = $props();

	const stats = $derived(sectionStats(release));
	const near = $derived(neighbors(release));
	const highlights = $derived(release.highlights.map((slug) => featureBySlug.get(slug)!));
	const fromPlans = $derived(plansOf(release.version));
</script>

<article class="page">
	<div class="page__hero"><ReleaseHero {release} {latest} /></div>

	<div class="page__body">
		{#if highlights.length}
			<section class="highlights" aria-labelledby="highlights-title">
				<h2 class="caption reveal" id="highlights-title">Главное в версии</h2>
				<ul class="highlights__grid">
					{#each highlights as feature (feature.slug)}
						<li class="reveal"><FeatureCard {feature} compact /></li>
					{/each}
				</ul>
			</section>
		{/if}

		<ReleaseBody {release} />

		{#if fromPlans.length}
			<section class="plans" aria-labelledby="plans-title">
				<h2 class="caption reveal" id="plans-title">Из планов</h2>
				<ul class="boxed-list">
					{#each fromPlans as item (item.id)}
						<li class="plans__row reveal">
							<span class="plans__title">{item.title}</span>
							{#if item.feature}
								<a class="plans__link" href="{resolve('/features/[slug]', { slug: item.feature })}/">О функции<Icon name="next" /></a>
							{/if}
						</li>
					{/each}
				</ul>
				<a class="plans__all reveal" href="{resolve('/roadmap')}/">Все планы<Icon name="next" /></a>
			</section>
		{/if}

		{#if near.older || near.newer}
			<nav class="pager" aria-label="Соседние версии">
				{#if near.older}
					<a class="pager__link reveal" href="{resolve('/v/[version]', { version: near.older.version })}/">
						<Icon name="prev" />
						<span><span class="caption">Предыдущая</span>{near.older.version}</span>
					</a>
				{/if}
				{#if near.newer}
					<a class="pager__link pager__link--next reveal" href="{resolve('/v/[version]', { version: near.newer.version })}/">
						<span><span class="caption">Следующая</span>{near.newer.version}</span>
						<Icon name="next" />
					</a>
				{/if}
			</nav>
		{/if}
	</div>

	{#if stats.length}
		<aside class="page__aside">
			<nav class="toc rise" style:--i={6} aria-label="Разделы версии">
				<p class="caption">В этой версии</p>
				<ul>
					{#each stats as stat (stat.id)}
						<li>
							<a class="toc__link" href="#{stat.id}" data-kind={stat.kind}>
								<span class="toc__icon"><Icon name={stat.kind} /></span>
								<span class="toc__title">{stat.title}</span>
								<span class="toc__count">{stat.count}</span>
							</a>
						</li>
					{/each}
				</ul>
				<a class="toc__top" href="#top"><Icon name="up" />Наверх</a>
			</nav>
		</aside>
	{/if}
</article>

<style>
	/* Колонка текста и оглавление; на 16:9 вся страница стоит по центру справа от боковой панели */
	.page {
		display: grid;
		grid-template-columns: minmax(0, var(--text-width)) 240px;
		column-gap: 72px;
		width: 100%;
		max-width: var(--page-width);
		margin: 0 auto;
	}

	.page__hero {
		grid-column: 1 / -1;
	}

	.page__body {
		min-width: 0;
		padding-top: 24px;
	}

	.page__aside {
		padding-top: 52px;
	}

	.highlights {
		margin-top: 16px;
	}

	/* Функции — строками-карточками одна под другой: кадр-миниатюра, а полный кадр — на странице функции */
	.highlights__grid {
		display: grid;
		gap: 10px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}

	/* Пункты родмапа, вышедшие в этой версии */
	.plans {
		margin-top: 40px;
	}

	.plans .boxed-list {
		margin-top: 14px;
	}

	.plans__row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 16px;
		min-height: 54px;
		padding: 15px 18px;
		line-height: 23px;
	}

	.plans__title {
		flex: 1 1 280px;
		min-width: 0;
	}

	.plans__link,
	.plans__all {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		font-weight: 600;
	}

	.plans__all {
		margin-top: 12px;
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
		gap: 10px;
		height: 38px;
		padding: 0 10px;
		margin: 0 -10px;
		border-radius: 8px;
		color: var(--text);
		transition: background-color 150ms var(--ease);
	}

	.toc__link:hover {
		background: var(--hover);
		text-decoration: none;
	}

	.toc__icon {
		color: var(--kind);
	}

	.toc__title {
		flex: 1;
	}

	.toc__count {
		min-width: 24px;
		padding: 0 7px;
		border-radius: 999px;
		background: var(--pill);
		color: var(--muted);
		font-size: 12px;
		font-weight: 700;
		line-height: 20px;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.toc__top {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin-top: 16px;
		color: var(--muted);
		font-size: 13px;
	}

	.pager {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-top: 48px;
	}

	.pager__link {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 18px;
		border-radius: var(--radius);
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
		color: var(--text);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		transition:
			transform 250ms var(--ease-out),
			box-shadow 250ms var(--ease-out);
	}

	.pager__link:hover {
		box-shadow: var(--lift-shadow);
		text-decoration: none;
		transform: translateY(-2px);
	}

	.pager__link > span {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.pager__link--next {
		grid-column: 2;
		justify-content: flex-end;
		text-align: right;
	}

	.pager__link :global(.icon) {
		color: var(--muted);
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
