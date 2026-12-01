<script lang="ts">
	import type { Media, Rect } from '../feature.ts';
	import type { Feature } from '../feature.ts';
	import { anchorOf, sizeOf } from '../features.ts';
	import { focusLayout, pointIn } from './layout.ts';
	import ThemedImage from './ThemedImage.svelte';

	// Фрагмент крупно: весь снимок приглушён и уменьшен, область якоря увеличена в карточке поверх.
	// Подсказки — номера на карточке и список под ней; наведение на строку списка подсвечивает номер (:has)
	let { feature, item }: { feature: Feature; item: Extract<Media, { kind: 'focus' }> } = $props();

	const PLATE = 16 / 10;
	const size = $derived(sizeOf(feature, item.shot, item.device));
	const layout = $derived(
		focusLayout(
			anchorOf(feature, item.shot, item.anchor),
			size,
			PLATE,
			item.callouts.map((c) => anchorOf(feature, item.shot, c.anchor))
		)
	);
	const box = (r: Rect) => `left: ${r.x}%; top: ${r.y}%; width: ${r.w}%; height: ${r.h}%`;
	// Снимок внутри карточки сдвинут и увеличен так, что область якоря заполняет карточку
	const zoom = $derived(
		`left: ${(-layout.region.x / layout.region.w) * 100}%; top: ${(-layout.region.y / layout.region.h) * 100}%; width: ${(100 / layout.region.w) * 100}%`
	);
</script>

<div class="focus">
	<div class="plate focus__plate" style:aspect-ratio={PLATE}>
		<div class="focus__backdrop" style={box(layout.backdrop)}>
			<ThemedImage {feature} shot={item.shot} device={item.device} alt="" />
		</div>
		<div class="focus__lens" style={box(layout.lens)}>
			<div class="focus__zoom" style={zoom}>
				<ThemedImage {feature} shot={item.shot} device={item.device} alt={item.alt} />
			</div>
			{#each item.callouts as callout, i (i)}
				{@const point = pointIn(layout.region, anchorOf(feature, item.shot, callout.anchor))}
				<span class="focus__marker" data-n={i + 1} style:left="{point.x}%" style:top="{point.y}%" aria-hidden="true">{i + 1}</span>
			{/each}
		</div>
	</div>

	{#if item.callouts.length}
		<ol class="callouts">
			{#each item.callouts as callout, i (i)}
				<li data-n={i + 1}><span class="callouts__n" aria-hidden="true">{i + 1}</span>{callout.text}</li>
			{/each}
		</ol>
	{/if}
</div>

<style>
	.focus__plate {
		position: relative;
	}

	.focus__backdrop,
	.focus__lens {
		position: absolute;
	}

	.focus__backdrop {
		overflow: hidden;
		border-radius: 10px;
		opacity: 0.6;
		filter: saturate(0.6);
	}

	.focus__lens {
		overflow: hidden;
		border-radius: 14px;
		background: var(--card);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--accent) 45%, transparent),
			var(--lift-shadow);
	}

	.focus__zoom {
		position: absolute;
	}

	/* Карточка вырастает из своего места, когда фрагмент показывается на экране */
	@supports (animation-timeline: view()) {
		.focus__lens {
			animation: lens linear both;
			animation-timeline: view();
			animation-range: entry 40% cover 45%;
		}

		.focus__backdrop {
			animation: dim linear both;
			animation-timeline: view();
			animation-range: entry 40% cover 45%;
		}

		@keyframes lens {
			from {
				opacity: 0;
				transform: scale(0.8);
			}
		}

		@keyframes dim {
			from {
				opacity: 1;
				filter: none;
			}
		}
	}

	.focus__marker,
	.callouts__n {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--accent-bg);
		color: #fff;
		font-size: 13px;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.focus__marker {
		position: absolute;
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--card) 80%, transparent);
		transform: translate(-50%, -50%);
		transition: transform 200ms var(--ease-out);
	}

	.callouts {
		display: grid;
		gap: 10px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}

	.callouts li {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		color: var(--muted);
		line-height: 24px;
		cursor: default;
		transition: color 150ms var(--ease);
	}

	.callouts__n {
		flex: none;
	}

	.callouts li:hover {
		color: var(--text);
	}

	/* Наведение на подсказку в списке увеличивает её номер на снимке */
	.focus:has(.callouts li[data-n='1']:hover) .focus__marker[data-n='1'],
	.focus:has(.callouts li[data-n='2']:hover) .focus__marker[data-n='2'],
	.focus:has(.callouts li[data-n='3']:hover) .focus__marker[data-n='3'],
	.focus:has(.callouts li[data-n='4']:hover) .focus__marker[data-n='4'],
	.focus:has(.callouts li[data-n='5']:hover) .focus__marker[data-n='5'],
	.focus:has(.callouts li[data-n='6']:hover) .focus__marker[data-n='6'] {
		transform: translate(-50%, -50%) scale(1.35);
	}
</style>
