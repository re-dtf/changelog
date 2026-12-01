<script lang="ts">
	import type { Feature, Media } from '../feature.ts';
	import { chromeOf, featureTransition } from '../features.ts';
	import DeviceFrame from './DeviceFrame.svelte';
	import ThemedImage from './ThemedImage.svelte';

	// Главный кадр функции: окно слева сзади, телефон справа спереди внахлёст. При прокрутке слои расходятся
	// на разную глубину. На телефоне — только телефон по центру, поэтому подпись у всего кадра, а не у снимков.
	// `decorative` — в карточке-ссылке: подпись даёт сама карточка
	let { feature, eager = false, decorative = false }: { feature: Feature; eager?: boolean; decorative?: boolean } = $props();

	const stage = $derived(feature.media[0] as Extract<Media, { kind: 'stage' }>);
</script>

<div
	class="stage"
	role={decorative ? undefined : 'img'}
	aria-label={decorative ? undefined : stage.alt}
	style:view-transition-name={featureTransition(feature)}
>
	<div class="stage__layer stage__window">
		<DeviceFrame kind="window" chrome={chromeOf(feature, stage.desktop)}><ThemedImage {feature} shot={stage.desktop} device="desktop" alt="" {eager} /></DeviceFrame>
	</div>
	<div class="stage__layer stage__phone">
		<DeviceFrame kind="phone"><ThemedImage {feature} shot={stage.mobile} device="mobile" alt="" {eager} /></DeviceFrame>
	</div>
</div>

<style>
	.stage {
		position: relative;
		overflow: hidden;
		aspect-ratio: 16 / 9;
		border-radius: 24px;
		background:
			radial-gradient(70% 90% at 15% 0%, color-mix(in srgb, var(--accent) 20%, transparent), transparent 70%),
			radial-gradient(60% 80% at 100% 100%, color-mix(in srgb, var(--purple) 10%, transparent), transparent 70%),
			color-mix(in srgb, var(--accent) 6%, var(--side));
		box-shadow: inset 0 0 0 1px var(--side-border);
		container-type: inline-size;
	}

	.stage__layer {
		position: absolute;
	}

	/* Окно — широкий снимок 16:9 почти во весь кадр, телефон заходит на него справа на две пятых своей ширины */
	.stage__window {
		--depth: 1;
		top: 3.2cqw;
		left: 2.5cqw;
		width: 82cqw;
	}

	.stage__phone {
		--depth: 2.4;
		right: 4cqw;
		bottom: 3.2cqw;
		width: 19.5cqw;
	}

	/* Слои расходятся при прокрутке: телефон ближе, поэтому сдвигается сильнее окна */
	@supports (animation-timeline: view()) {
		.stage__layer {
			animation: depth linear both;
			animation-timeline: view();
			animation-range: cover;
		}

		@keyframes depth {
			from {
				transform: translateY(calc(var(--depth) * 7px));
			}

			to {
				transform: translateY(calc(var(--depth) * -7px));
			}
		}
	}

	@media (max-width: 599px) {
		.stage {
			aspect-ratio: 1 / 1;
		}

		.stage__window {
			display: none;
		}

		.stage__phone {
			top: 9cqw;
			right: 0;
			bottom: auto;
			left: 0;
			width: 58cqw;
			margin: 0 auto;
		}
	}
</style>
