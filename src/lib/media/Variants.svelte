<script lang="ts">
	import type { Feature, Media, Rect } from '../feature.ts';
	import { anchorOf, sizeOf } from '../features.ts';
	import ThemedImage from './ThemedImage.svelte';

	// Варианты одной настройки: склеенный снимок режется по якорям частей, у каждой части — название, как в настройках
	// клиента, и пояснение. Части сравниваются глазами сверху вниз, поэтому они в одну колонку и одной ширины
	let { feature, item }: { feature: Feature; item: Extract<Media, { kind: 'variants' }> } = $props();

	const size = $derived(sizeOf(feature, item.shot, item.device));
	// Окно показывает только свою часть: снимок увеличен до ширины части и сдвинут к её началу
	const crop = (r: Rect) =>
		`aspect-ratio: ${(r.w * size.width) / (r.h * size.height)}; --zw: ${(100 / r.w) * 100}%; --zx: ${(-r.x / r.w) * 100}%; --zy: ${(-r.y / r.h) * 100}%`;
</script>

<div class="plate variants" role="group" aria-label={item.alt}>
	<ol class="variants__list">
		{#each item.options as option, i (option.anchor)}
			<li class="variant" style:--i={i}>
				<div class="variant__label">
					<span class="variant__title">{option.title}</span>
					{#if option.text}<span class="variant__text">{option.text}</span>{/if}
				</div>
				<div class="variant__crop" style={crop(anchorOf(feature, item.shot, option.anchor))}>
					<div class="variant__zoom">
						<ThemedImage {feature} shot={item.shot} device={item.device} alt="" />
					</div>
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	.variants__list {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: clamp(14px, 4%, 32px);
		list-style: none;
	}

	.variant {
		display: grid;
		grid-template-columns: minmax(0, 210px) minmax(0, 1fr);
		gap: 20px;
		align-items: center;
		padding: 14px 16px 14px 20px;
		border-radius: 14px;
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
	}

	.variant__label {
		display: grid;
		gap: 4px;
	}

	.variant__title {
		font-weight: 700;
	}

	.variant__text {
		color: var(--muted);
		font-size: 13px;
		line-height: 1.4;
	}

	.variant__crop {
		position: relative;
		overflow: hidden;
		border-radius: 8px;
	}

	.variant__zoom {
		position: absolute;
		top: var(--zy);
		left: var(--zx);
		width: var(--zw);
	}

	/* Части проявляются по очереди, когда блок показывается на экране */
	@supports (animation-timeline: view()) {
		.variant {
			animation: variant linear both;
			animation-timeline: view();
			animation-range: entry calc(20% + var(--i) * 12%) cover calc(30% + var(--i) * 6%);
		}

		@keyframes variant {
			from {
				opacity: 0;
				transform: translateY(12px);
			}
		}
	}

	@media (max-width: 699px) {
		.variant {
			grid-template-columns: 1fr;
			gap: 10px;
			padding: 12px;
		}
	}
</style>
