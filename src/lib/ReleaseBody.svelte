<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import { TAG_LABELS, type Release, type ReleaseItem } from './release.ts';
	import { RELEASE_MEDIA, sectionId } from './releases.ts';
	import { sizeOf } from './features.ts';
	import ThemedImage from './media/ThemedImage.svelte';

	let { release }: { release: Release } = $props();
</script>

{#if release.intro}
	<div class="prose intro reveal">{@html release.intro}</div>
{/if}

{#each release.sections as section, i (i)}
	<section class="group" id={sectionId(section, i)} data-kind={section.kind}>
		<h2 class="group__title reveal">
			<span class="group__icon"><Icon name={section.kind} /></span>
			{section.title}
			{#if section.items.length}<span class="group__count">{section.items.length}</span>{/if}
		</h2>
		{#if section.note}
			<div class="prose group__note reveal">{@html section.note}</div>
		{/if}
		{#if section.items.length}
			<ul class="boxed-list">
				{#each section.items as item, j (j)}
					<li class="reveal">
						{#if item.description || item.shots.length}
							<details class="row row--expander" data-expander>
								<summary class="row__head">
									{@render head(item)}
									<span class="row__chevron"><Icon name="chevron" /></span>
								</summary>
								<div class="prose row__body">
									{@html item.description}
									{#each item.shots as s (s.shot)}
										<figure class="row__shot" style:--w="{sizeOf(RELEASE_MEDIA, s.shot, s.device).width / 2}px">
											<ThemedImage feature={RELEASE_MEDIA} shot={s.shot} device={s.device} alt={s.alt} />
										</figure>
									{/each}
								</div>
							</details>
						{:else}
							<div class="row"><div class="row__head">{@render head(item)}</div></div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/each}

{#snippet head({ title, tags, feature }: ReleaseItem)}
	<span class="row__title">{@html title}</span>
	{#if tags.length}
		<span class="row__tags">
			{#each tags as tag (tag)}
				<span class="tag">{TAG_LABELS[tag] ?? tag}</span>
			{/each}
		</span>
	{/if}
	<!-- У функции витрины своя страница: ссылка кнопкой рядом с шевроном, а не синим заголовком -->
	{#if feature}
		<a class="row__more" href="{resolve('/features/[slug]', { slug: feature })}/">Подробнее<Icon name="next" /></a>
	{/if}
{/snippet}

<style>
	.intro {
		margin: 16px 0 8px;
		font-size: 16px;
		line-height: 1.6;
	}

	.group {
		margin-top: 40px;
		scroll-margin-top: 24px;
	}

	.group__title {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 0 14px;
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

	.group__note {
		margin-bottom: 14px;
		color: var(--muted);
	}

	/* Иллюстрация пункта — снятый кусок интерфейса в своём настоящем размере на мягкой подложке */
	.row__shot {
		display: grid;
		place-items: center;
		margin: 14px 0 0;
		padding: clamp(14px, 4%, 28px);
		border-radius: 14px;
		background:
			radial-gradient(70% 90% at 15% 0%, color-mix(in srgb, var(--kind) 12%, transparent), transparent 70%),
			color-mix(in srgb, var(--kind) 4%, var(--side));
		box-shadow: inset 0 0 0 1px var(--side-border);
	}

	.row__more {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		height: 28px;
		padding: 0 8px 0 12px;
		border-radius: 999px;
		background: var(--accent-tint);
		color: var(--accent);
		font-size: 13px;
		font-weight: 700;
		white-space: nowrap;
		transition:
			background-color 200ms var(--ease),
			transform 150ms var(--ease);
	}

	.row__more:hover {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
		text-decoration: none;
	}

	.row__more:active {
		transform: scale(0.96);
	}

	.row__more :global(.icon) {
		transition: transform 300ms var(--ease-out);
	}

	.row__more:hover :global(.icon) {
		transform: translateX(2px);
	}

	.row__shot > :global(.themed) {
		width: min(100%, var(--w));
		border-radius: 10px;
		overflow: hidden;
		box-shadow: var(--card-shadow-soft);
	}

</style>
