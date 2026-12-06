<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon, { type IconName } from '#lib/Icon.svelte';
	import Seo from '#lib/Seo.svelte';
	import { planGroups } from '#lib/plans';
	import { TAG_LABELS } from '#lib/release';
	import { latestRelease } from '#lib/releases';
	import type { RoadmapItem, Status } from '#lib/roadmap';
	import { nextVersion, splitVersion } from '#lib/version';

	const next = latestRelease && planGroups.some(({ status }) => status.id === 'in-dev')
		? splitVersion(nextVersion(latestRelease.version))
		: undefined;
	const ICONS: Record<Status, IconName> = { 'in-dev': 'sparkles', 'in-progress': 'code', planned: 'roadmap', idea: 'other', released: 'commits' };
</script>

<Seo title="Планы re:DTF" description="Планы развития и недавно вышедшие функции re:DTF." />

<article class="page">
	<header class="hero">
		{#if next}
			<p class="caption rise" style:--i={0}>Планы · готовится</p>
			<h1 class="hero__version rise" style:--i={1}>
				<span class="sr-only">Планы re:DTF: следующая версия</span>
				{next.core}{#if next.pre}<span class="hero__pre">{next.pre}</span>{/if}
			</h1>
		{:else}
			<h1 class="hero__version rise" style:--i={0}>Планы</h1>
		{/if}
	</header>

	<div class="page__body">
		{#each planGroups as group (group.status.id)}
			<section class="group" id={group.status.id} data-status={group.status.id}>
				<h2 class="group__title reveal">
					<span class="group__icon"><Icon name={ICONS[group.status.id]} /></span>
					{group.status.label}
					<span class="group__count">{group.items.length}</span>
				</h2>
				<p class="group__hint reveal">{group.status.hint}</p>

				{#if group.status.id === 'idea'}
					<ul class="ideas">
						{#each group.items as item (item.id)}
							<li class="idea reveal">
								<p class="idea__title">{item.title}</p>
								{#if item.description}<div class="prose idea__text">{@html item.description}</div>{/if}
							</li>
						{/each}
					</ul>
				{:else}
					<ul class="boxed-list">
						{#each group.items as item (item.id)}
							<li class="reveal">{@render row(item)}</li>
						{/each}
					</ul>
				{/if}
			</section>
		{:else}
			<p class="empty rise" style:--i={3}>Планы скоро появятся.</p>
		{/each}
	</div>

	{#if planGroups.length}
		<aside class="page__aside">
			<nav class="toc rise" style:--i={3} aria-label="Разделы планов">
				<p class="caption">На этой странице</p>
				<ul>
					{#each planGroups as group (group.status.id)}
						<li>
							<a class="toc__link" href="#{group.status.id}" data-status={group.status.id}>
								<span class="toc__icon"><Icon name={ICONS[group.status.id]} /></span>
								<span class="toc__title">{group.status.label}</span>
								<span class="toc__count">{group.items.length}</span>
							</a>
						</li>
					{/each}
				</ul>
				<a class="toc__more" href="{resolve('/releases')}/">Все версии<Icon name="next" /></a>
			</nav>
		</aside>
	{/if}
</article>

<!-- Пункт как в версии: с описанием или ссылками раскрывается, вышедший сразу ведёт на свою версию -->
{#snippet row(item: RoadmapItem)}
	{#if item.description || item.feature || item.issue}
		<details class="row row--expander" data-expander>
			<summary class="row__head">
				{@render head(item)}
				<span class="row__chevron"><Icon name="chevron" /></span>
			</summary>
			<div class="prose row__body">
				{@html item.description}
				{#if item.feature || item.issue}
					<p class="links">
						{#if item.feature}<a href="{resolve('/features/[slug]', { slug: item.feature })}/">О функции<Icon name="next" /></a>{/if}
						{#if item.issue}<a href={item.issue}>Обсуждение<Icon name="open" /></a>{/if}
					</p>
				{/if}
			</div>
		</details>
	{:else}
		<div class="row"><div class="row__head">{@render head(item)}</div></div>
	{/if}
{/snippet}

{#snippet head(item: RoadmapItem)}
	<span class="row__title">
		{#if item.area}<span class="row__area">{item.area}</span>{/if}
		{item.title}
	</span>
	{#if item.tags.length || item.release}
		<span class="row__tags">
			{#each item.tags as tag (tag)}<span class="tag">{TAG_LABELS[tag]}</span>{/each}
			{#if item.release}
				{@const v = splitVersion(item.release)}
				<a class="tag tag--version" href="{resolve('/v/[version]', { version: item.release })}/">{v.core}&nbsp;{v.pre ?? ''}</a>
			{/if}
		</span>
	{/if}
{/snippet}

<style>
	/* Сетка как у страницы версии: колонка текста и оглавление справа на 16:9 */
	.page {
		display: grid;
		grid-template-columns: minmax(0, var(--text-width)) 240px;
		column-gap: 72px;
		width: 100%;
		max-width: var(--page-width);
		margin: 0 auto;
	}

	.hero {
		grid-column: 1 / -1;
		padding: clamp(40px, 8vh, 88px) 0 8px;
	}

	/* Номер следующей версии — тот же акцент, что номер на странице версии */
	.hero__version {
		margin: 12px 0 0;
		font-size: clamp(52px, 7.5vw, 96px);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.045em;
		font-variant-numeric: tabular-nums;
	}

	.hero__pre {
		margin-left: 0.22em;
		background: linear-gradient(100deg, var(--brand), color-mix(in srgb, var(--brand) 45%, var(--purple)));
		background-clip: text;
		color: transparent;
		font-size: 0.52em;
		letter-spacing: -0.02em;
	}

	.page__body {
		min-width: 0;
		padding-top: 8px;
	}

	.page__aside {
		padding-top: 48px;
	}

	[data-status] {
		--kind: var(--muted);
	}

	[data-status='in-dev'] {
		--kind: var(--green);
	}

	[data-status='in-progress'] {
		--kind: var(--accent);
	}

	[data-status='planned'] {
		--kind: var(--orange);
	}

	[data-status='released'] {
		--kind: var(--purple);
	}

	.group {
		margin-top: 40px;
		scroll-margin-top: 24px;
	}

	.group__title {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0;
		font-size: 19px;
		font-weight: 800;
		line-height: 26px;
		letter-spacing: -0.01em;
	}

	.group__icon {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 9px;
		background: color-mix(in srgb, var(--kind) 14%, transparent);
		color: var(--kind);
	}

	.group__count {
		padding: 0 8px;
		border-radius: 999px;
		background: var(--pill);
		color: var(--muted);
		font-size: 12px;
		font-weight: 700;
		line-height: 22px;
		letter-spacing: 0;
		font-variant-numeric: tabular-nums;
	}

	.group__hint {
		margin: 4px 0 14px 44px;
		color: var(--muted);
		font-size: 14px;
	}

	.row__area {
		margin-right: 6px;
		color: var(--muted);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.tag--version {
		color: var(--kind);
		font-variant-numeric: tabular-nums;
	}

	.tag--version:hover {
		text-decoration: none;
		background: color-mix(in srgb, var(--kind) 14%, transparent);
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
	}

	.links a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		font-weight: 600;
	}

	/* «Когда-нибудь» — тише остального: плитки без раскрытия, по две в ряд */
	.ideas {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.idea {
		padding: 14px 16px;
		border-radius: var(--radius);
		box-shadow: inset 0 0 0 1px var(--separator);
	}

	.idea__title {
		margin: 0;
		font-weight: 700;
	}

	.idea__text {
		margin-top: 4px;
		color: var(--muted);
		font-size: 14px;
		line-height: 1.5;
	}

	.empty {
		padding: 48px 0;
		color: var(--muted);
		font-size: 17px;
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

	.toc__more {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: 16px;
		font-size: 13px;
		font-weight: 600;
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
