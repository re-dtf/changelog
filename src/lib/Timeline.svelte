<script lang="ts">
	import { resolve } from '$app/paths';
	import ChannelTag from './ChannelTag.svelte';
	import Icon from './Icon.svelte';
	import type { Release } from './release.ts';
	import { formatDate, sectionStats } from './releases.ts';
	import { splitVersion, transitionName } from './version.ts';

	// Лента версий карточками на вертикальной линии. Номер версии перетекает в заголовок страницы релиза
	let { releases }: { releases: Release[] } = $props();
</script>

<ol class="timeline">
	{#each releases as release (release.version)}
		{@const version = splitVersion(release.version)}
		<li class="timeline__item reveal">
			<span class="timeline__dot" data-channel={release.channel}></span>
			<a class="card" href="{resolve('/v/[version]', { version: release.version })}/">
				<span class="card__head">
					<span class="card__version" style:view-transition-name={transitionName(release.version)}>
						{version.core}{#if version.pre}<span class="card__pre">{version.pre}</span>{/if}
					</span>
					<ChannelTag {release} />
					<time class="card__date" datetime={release.date}>{formatDate(release.date)}</time>
				</span>
				{#if release.title}
					<span class="card__headline">{release.title}</span>
				{/if}
				{#if release.summary}
					<span class="card__summary">{release.summary}</span>
				{/if}
				<span class="card__stats">
					{#each sectionStats(release) as stat (stat.id)}
						<span class="chip" data-kind={stat.kind}><Icon name={stat.kind} size={14} />{stat.count} · {stat.title}</span>
					{/each}
				</span>
				<span class="card__arrow"><Icon name="next" /></span>
			</a>
		</li>
	{/each}
</ol>

<style>
	.timeline {
		position: relative;
		margin: 0;
		padding: 0 0 0 32px;
		list-style: none;
	}

	/* Линия гаснет к концу ленты */
	.timeline::before {
		content: '';
		position: absolute;
		top: 24px;
		bottom: 24px;
		left: 7px;
		width: 2px;
		border-radius: 2px;
		background: linear-gradient(var(--separator) 70%, transparent);
	}

	.timeline__item {
		position: relative;
	}

	.timeline__item + .timeline__item {
		margin-top: 14px;
	}

	.timeline__dot {
		position: absolute;
		top: 25px;
		left: -31px;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--window);
		box-shadow: inset 0 0 0 3px var(--muted);
		transition: box-shadow 250ms var(--ease-out);
	}

	.timeline__dot[data-channel='stable'],
	.timeline__item:hover .timeline__dot {
		box-shadow:
			inset 0 0 0 3px var(--accent),
			0 0 0 5px var(--accent-tint);
	}

	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px 56px 18px 20px;
		border-radius: 16px;
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
		color: var(--text);
		transition:
			transform 300ms var(--ease-out),
			box-shadow 300ms var(--ease-out);
	}

	.card:hover {
		box-shadow: var(--lift-shadow);
		text-decoration: none;
		transform: translateY(-3px);
	}

	.card__head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 12px;
	}

	.card__version {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
		font-size: 24px;
		font-weight: 800;
		line-height: 30px;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.card__pre {
		color: var(--brand);
		font-size: 0.62em;
	}

	.card__date {
		color: var(--muted);
		font-size: 13px;
	}

	.card__headline {
		font-weight: 700;
	}

	.card__summary {
		color: var(--muted);
		line-height: 1.5;
	}

	.card__stats {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 6px;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 26px;
		padding: 0 10px 0 8px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--kind) 10%, transparent);
		color: var(--kind);
		font-size: 12px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.card__arrow {
		position: absolute;
		top: 50%;
		right: 20px;
		color: var(--muted);
		transform: translateY(-50%);
		transition:
			transform 300ms var(--ease-out),
			color 200ms var(--ease);
	}

	.card:hover .card__arrow {
		color: var(--accent);
		transform: translate(4px, -50%);
	}

	@media (max-width: 599px) {
		.timeline {
			padding-left: 24px;
		}

		.timeline::before {
			left: 4px;
		}

		.timeline__dot {
			left: -25px;
		}

		.card {
			padding-right: 20px;
		}

		.card__arrow {
			display: none;
		}
	}
</style>
