<script lang="ts">
	import { asset } from '$app/paths';
	import type { Snippet } from 'svelte';
	import type { Chrome } from '../features.ts';

	// Рамка кодом. Все размеры — доли ширины рамки (cqw), поэтому в карточке и в заголовке она одинаково пропорциональна.
	// - phone — Pixel 5: пропорции корпуса и экрана, скругления, вырез камеры слева сверху, кнопки справа. Строку
	//   состояния и полоску жестов Android рисует сама съёмка: они есть и в кадрах, и в роликах, и в «крупно».
	// - window — окно браузера в духе нового Firefox с одной вкладкой. Панели красятся в цвет шапки сайта на снимке,
	//   как с расширением Adaptive Tab Color; цвет снимает съёмка (`chrome` у варианта в capture.json)
	let { kind, chrome, children }: { kind: 'phone' | 'window'; chrome?: Chrome; children: Snippet } = $props();
</script>

<div
	class="frame frame--{kind}"
	style:--bar-l={chrome?.light.bar}
	style:--bar-d={chrome?.dark.bar}
	style:--ink-l={chrome?.light.ink}
	style:--ink-d={chrome?.dark.ink}
>
	<div class="frame__body">
		{#if kind === 'window'}
			<div class="browser" aria-hidden="true">
				<div class="browser__tabs">
					<svg class="browser__icon" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="2.5" /><path d="M2 6.5h12" /></svg>
					<span class="browser__tab">
						<img class="browser__favicon" src={asset('favicon.svg')} alt="" />
						<span class="browser__title">reDTF — неофициальный клиент DTF</span>
						<svg class="browser__close" viewBox="0 0 16 16"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
					</span>
					<span class="browser__window">
						<svg viewBox="0 0 16 16"><path d="M3.5 8h9" /></svg>
						<svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1" /></svg>
						<svg viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8" /></svg>
					</span>
				</div>
				<div class="browser__nav">
					<svg class="browser__icon" viewBox="0 0 16 16"><path d="M13 8H3.5m4-4.5L3 8l4.5 4.5" /></svg>
					<svg class="browser__icon browser__icon--off" viewBox="0 0 16 16"><path d="M3 8h9.5m-4-4.5L13 8l-4.5 4.5" /></svg>
					<svg class="browser__icon" viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3" /></svg>
					<span class="browser__url">
						<svg class="browser__icon" viewBox="0 0 16 16"><path d="M8 2 3 3.8v3.7c0 3 2.2 5.4 5 6.5 2.8-1.1 5-3.5 5-6.5V3.8z" /></svg>
						<span class="browser__address">redtf.org</span>
						<svg class="browser__icon" viewBox="0 0 16 16"><path d="m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z" /></svg>
					</span>
					<svg class="browser__icon" viewBox="0 0 16 16"><path d="M2.25 6.45a1.2 1.2 0 0 1 1.2-1.2H5.3a1.75 1.75 0 1 1 2.4 0h1.85a1.2 1.2 0 0 1 1.2 1.2V8.3a1.75 1.75 0 1 1 0 2.4v1.85a1.2 1.2 0 0 1-1.2 1.2h-6.1a1.2 1.2 0 0 1-1.2-1.2Z" /></svg>
					<svg class="browser__icon" viewBox="0 0 16 16"><path d="M2.5 4h11m-11 4h11m-11 4h11" /></svg>
				</div>
			</div>
		{:else}
			<span class="phone__camera" aria-hidden="true"></span>
		{/if}
		<div class="frame__screen">{@render children()}</div>
	</div>
</div>

<style>
	.frame {
		position: relative;
		container-type: inline-size;
	}

	.frame__body {
		position: relative;
		overflow: hidden;
	}

	.frame__screen {
		overflow: hidden;
	}

	/* Окно браузера. Без цвета со съёмки — родные цвета Firefox */
	.frame--window {
		--bar: light-dark(var(--bar-l, #f0f0f4), var(--bar-d, #1c1b22));
		--ink: light-dark(var(--ink-l, #15141a), var(--ink-d, #fbfbfe));
	}

	.frame--window .frame__body {
		border-radius: clamp(6px, 0.9cqw, 12px);
		background: var(--bar);
		box-shadow:
			0 0 0 1px light-dark(rgba(0, 0, 0, 0.1), rgba(255, 255, 255, 0.1)),
			0 2px 6px light-dark(rgba(0, 0, 0, 0.06), rgba(0, 0, 0, 0.3)),
			0 18px 48px light-dark(rgba(0, 0, 0, 0.14), rgba(0, 0, 0, 0.5));
	}

	.browser {
		color: var(--ink);
		font-family: 'Segoe UI', system-ui, sans-serif;
		font-size: 0.92cqw;
		line-height: 1;
		white-space: nowrap;
	}

	.browser svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.browser__tabs,
	.browser__nav {
		display: flex;
		align-items: center;
	}

	.browser__tabs {
		height: 2.95cqw;
		padding-left: 0.75cqw;
	}

	.browser__nav {
		gap: 1.25cqw;
		height: 2.85cqw;
		padding: 0 1.05cqw;
	}

	.browser__icon {
		width: 1.15cqw;
		height: 1.15cqw;
		opacity: 0.85;
	}

	.browser__icon--off {
		opacity: 0.35;
	}

	/* Выбранная вкладка — приподнятая плашка чуть светлее или темнее панели */
	.browser__tab {
		display: flex;
		align-items: center;
		gap: 0.6cqw;
		width: 16.5cqw;
		height: 2.25cqw;
		margin: 0.35cqw 0 0 0.75cqw;
		padding: 0 0.7cqw;
		border-radius: 0.55cqw;
		background: color-mix(in srgb, var(--ink) 11%, var(--bar));
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.12);
	}

	.browser__favicon {
		display: block;
		flex: none;
		width: 1.1cqw;
		height: 1.1cqw;
	}

	.browser__title {
		flex: 1;
		overflow: hidden;
		mask-image: linear-gradient(90deg, #000 80%, transparent);
	}

	.browser__close {
		width: 1cqw;
		height: 1cqw;
		opacity: 0.8;
	}

	/* Кнопки окна Windows: свернуть, развернуть, закрыть */
	.browser__window {
		display: flex;
		align-self: stretch;
		margin-left: auto;
	}

	.browser__window svg {
		box-sizing: content-box;
		width: 0.75cqw;
		height: 0.75cqw;
		padding: 0 1.3cqw;
		align-self: center;
		stroke-width: 1;
	}

	.browser__url {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.65cqw;
		height: 2.15cqw;
		padding: 0 0.8cqw;
		border-radius: 0.6cqw;
		background: color-mix(in srgb, var(--ink) 9%, var(--bar));
	}

	.browser__address {
		flex: 1;
		font-size: 1cqw;
	}

	/* Pixel 5: корпус 70,4 × 144,7 мм, экран 6″ 1080 × 2340 с тонкой ровной рамкой со всех сторон. Чёрная полоса
	   вокруг экрана визуально тоньше, чем расстояние до края корпуса: часть его занимает грань цвета корпуса.
	   Экран снят в 393 × 851 CSS-пикселей, как у самого Pixel 5 */
	.frame--phone {
		--bezel: 3.4cqw;
		--px: calc((100cqw - 2 * var(--bezel)) / 393);
	}

	.frame--phone .frame__body {
		padding: var(--bezel);
		border-radius: 13cqw;
		background: #050506;
		box-shadow:
			inset 0 0 0 0.6cqw #2a2b2e,
			0 0 0 1px light-dark(rgba(0, 0, 0, 0.14), rgba(255, 255, 255, 0.12)),
			0 22px 50px light-dark(rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0.55));
	}

	.frame--phone .frame__screen {
		border-radius: calc(13cqw - var(--bezel));
	}

	/* Кнопки на правой грани: питание выше, громкость ниже, как у Pixel 5 */
	.frame--phone::before,
	.frame--phone::after {
		content: '';
		position: absolute;
		right: -0.7cqw;
		width: 0.9cqw;
		border-radius: 0 0.5cqw 0.5cqw 0;
		background: #2a2b2e;
	}

	.frame--phone::before {
		top: 25%;
		height: 6.5%;
	}

	.frame--phone::after {
		top: 35%;
		height: 13%;
	}

	/* Вырез камеры слева сверху, внутри строки состояния */
	.phone__camera {
		position: absolute;
		z-index: 1;
		top: calc(var(--bezel) + 28 * var(--px));
		left: calc(var(--bezel) + 28 * var(--px));
		width: calc(23 * var(--px));
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle at 40% 35%, #23252b 0 18%, #050506 45%);
		box-shadow: 0 0 0 calc(1.5 * var(--px)) #000;
		transform: translate(-50%, -50%);
	}
</style>
