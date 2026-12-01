<script lang="ts">
	import ChannelTag from './ChannelTag.svelte';
	import Icon from './Icon.svelte';
	import type { Release } from './release.ts';
	import { APP_URL, CLIENT_REPO, compareUrl, formatDate, sectionStats } from './releases.ts';
	import { splitVersion, transitionName } from './version.ts';

	// Заголовок релиза: крупный номер версии, о чём релиз, счётчики разделов и ссылки.
	// `latest` — на главной: метка «Последняя версия» и кнопка открыть клиент
	let { release, latest = false }: { release: Release; latest?: boolean } = $props();

	const version = $derived(splitVersion(release.version));
	const stats = $derived(sectionStats(release));
</script>

<header class="hero">
	<div class="hero__glow" aria-hidden="true"></div>

	<p class="hero__eyebrow rise" style:--i={0}>
		{#if latest}
			<span class="caption latest">Последняя версия</span>
		{/if}
		<time datetime={release.date}>{formatDate(release.date)}</time>
		<ChannelTag {release} />
	</p>

	<h1 class="hero__version rise" style:--i={1}>
		<span class="sr-only">re:DTF</span>
		<span class="hero__morph" style:view-transition-name={transitionName(release.version)}>
			{version.core}{#if version.pre}<span class="hero__pre">{version.pre}</span>{/if}
		</span>
	</h1>

	{#if release.title}
		<p class="hero__headline rise" style:--i={2}>{release.title}</p>
	{/if}
	{#if release.summary}
		<p class="hero__summary rise" style:--i={3}>{release.summary}</p>
	{/if}

	{#if stats.length}
		<ul class="stats">
			{#each stats as stat, i (stat.id)}
				<li class="rise" style:--i={4 + i}>
					<a class="stat" href="#{stat.id}" data-kind={stat.kind}>
						<span class="stat__icon"><Icon name={stat.kind} /></span>
						<!-- Число набегает от нуля (CSS-счётчик), читалке экрана отдаём его текстом -->
						<span class="stat__num entrance" style:--target={stat.count} aria-hidden="true"></span>
						<span class="sr-only">{stat.count}</span>
						<span class="stat__label">{stat.title}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	{#if latest || release.github}
		<p class="hero__actions rise" style:--i={5 + stats.length}>
			{#if latest}
				<a class="pill-button suggested" href={APP_URL}>Открыть re:DTF<Icon name="open" /></a>
			{/if}
			{#if release.github}
				<a class="pill-button" href={compareUrl(release)}><Icon name="commits" />Все коммиты</a>
				<a class="pill-button" href="{CLIENT_REPO}/releases/tag/v{release.version}"><Icon name="download" />Файлы релиза</a>
			{/if}
		</p>
	{/if}
</header>

<style>
	.hero {
		position: relative;
		padding: clamp(40px, 8vh, 88px) 0 8px;
	}

	/* Свечение за заголовком: два размытых пятна медленно дрейфуют и гаснут, когда страницу прокручивают */
	.hero__glow {
		position: absolute;
		z-index: -1;
		inset: -120px -25% auto -15%;
		height: 520px;
		pointer-events: none;
		background:
			radial-gradient(40% 50% at 30% 40%, color-mix(in srgb, var(--brand) 30%, transparent), transparent 70%),
			radial-gradient(35% 45% at 70% 30%, color-mix(in srgb, var(--purple) 18%, transparent), transparent 70%);
		filter: blur(30px);
		animation: drift 18s ease-in-out infinite alternate;
	}

	@keyframes drift {
		to {
			transform: translate(6%, 4%) rotate(6deg) scale(1.08);
		}
	}

	@supports (animation-timeline: scroll()) {
		.hero__glow {
			animation:
				drift 18s ease-in-out infinite alternate,
				glow-fade linear both;
			animation-timeline: auto, scroll();
			animation-range: normal, 0 480px;
		}

		@keyframes glow-fade {
			to {
				opacity: 0;
			}
		}
	}

	.hero__eyebrow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		margin: 0 0 18px;
		color: var(--muted);
		font-size: 14px;
	}

	/* Просто подпись акцентным цветом, дата за ней через разделитель */
	.latest {
		color: var(--accent);
	}

	.latest + time::before {
		content: '·';
		margin-right: 12px;
		color: var(--muted);
	}

	.hero__version {
		margin: 0;
		font-size: clamp(52px, 7.5vw, 96px);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.045em;
		font-variant-numeric: tabular-nums;
	}

	.hero__morph {
		display: inline-flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 0.22em;
	}

	.hero__pre {
		background: linear-gradient(100deg, var(--brand), color-mix(in srgb, var(--brand) 45%, var(--purple)));
		background-clip: text;
		color: transparent;
		font-size: 0.52em;
		letter-spacing: -0.02em;
	}

	.hero__headline {
		margin: 18px 0 0;
		font-size: clamp(20px, 2vw, 26px);
		font-weight: 700;
		line-height: 1.25;
	}

	.hero__summary {
		max-width: 640px;
		margin: 14px 0 0;
		color: var(--muted);
		font-size: clamp(16px, 1.4vw, 19px);
		line-height: 1.5;
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
	}

	.stat {
		display: grid;
		grid-template-columns: auto auto;
		grid-template-rows: auto auto;
		align-items: center;
		gap: 2px 10px;
		min-width: 132px;
		padding: 12px 18px 12px 14px;
		border-radius: 14px;
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
		color: var(--text);
		transition:
			transform 250ms var(--ease-out),
			box-shadow 250ms var(--ease-out);
	}

	.stat:hover {
		box-shadow: var(--lift-shadow);
		text-decoration: none;
		transform: translateY(-2px);
	}

	.stat__icon {
		grid-row: span 2;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--kind) 14%, transparent);
		color: var(--kind);
	}

	@property --n {
		syntax: '<integer>';
		inherits: false;
		initial-value: 0;
	}

	/* Без анимации (или если её нет) --n сразу равен цели; с ней — набегает от нуля */
	.stat__num {
		--n: var(--target);
		counter-reset: n var(--n);
		font-size: 24px;
		font-weight: 800;
		line-height: 26px;
		font-variant-numeric: tabular-nums;
		animation: count 1100ms var(--ease-out) 350ms both;
	}

	.stat__num::after {
		content: counter(n);
	}

	@keyframes count {
		from {
			--n: 0;
		}
	}

	.stat__label {
		color: var(--muted);
		font-size: 13px;
		line-height: 16px;
	}

	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 28px 0 0;
	}

	/* На телефоне плитки в ряд и в столбик: значок, число, подпись */
	@media (max-width: 599px) {
		.stats {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
			gap: 8px;
		}

		.stat {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 0;
			min-width: 0;
			padding: 12px;
		}

		.stat__icon {
			width: 30px;
			height: 30px;
			margin-bottom: 8px;
			border-radius: 8px;
		}
	}
</style>
