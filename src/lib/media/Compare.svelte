<script lang="ts">
	import type { Feature, Media } from '../feature.ts';
	import { chromeOf } from '../features.ts';
	import DeviceFrame from './DeviceFrame.svelte';
	import ThemedImage from './ThemedImage.svelte';

	// «Было и стало»: два снимка друг на друге, верхний («до») обрезан по --pos. Без скрипта граница посередине,
	// а переключатели показывают один из снимков целиком; static/site.js добавляет перетаскивание границы
	let { feature, item }: { feature: Feature; item: Extract<Media, { kind: 'compare' }> } = $props();

	const name = $derived(`compare-${feature.slug}-${item.before}`);
</script>

{#snippet stack()}
	<div class="compare__area" data-compare-area>
		<ThemedImage {feature} shot={item.after} device={item.device} alt="" />
		<div class="compare__before">
			<ThemedImage {feature} shot={item.before} device={item.device} alt="" />
		</div>
		<div class="compare__handle" data-compare-handle aria-label="Граница: слева «{item.labels[0]}», справа «{item.labels[1]}»" aria-valuemin={0} aria-valuemax={100} aria-valuenow={50}></div>
		<span class="compare__label compare__label--before" aria-hidden="true">{item.labels[0]}</span>
		<span class="compare__label compare__label--after" aria-hidden="true">{item.labels[1]}</span>
	</div>
{/snippet}

<div class="compare" data-compare role="group" aria-label={item.alt}>
	<div class="plate plate--{item.device}">
		<div class="plate__content">
			{#if item.device === 'any'}
				{@render stack()}
			{:else}
				<DeviceFrame kind={item.device === 'mobile' ? 'phone' : 'window'} chrome={chromeOf(feature, item.after)}>{@render stack()}</DeviceFrame>
			{/if}
		</div>
	</div>

	<div class="compare__switch">
		<label><input type="radio" {name} value="before" />{item.labels[0]}</label>
		<label><input type="radio" {name} value="after" />{item.labels[1]}</label>
	</div>
</div>

<style>
	@property --pos {
		syntax: '<percentage>';
		inherits: true;
		initial-value: 50%;
	}

	.compare {
		--pos: 50%;
		transition: --pos 500ms var(--ease-out);
	}

	.compare:has(input[value='before']:checked) {
		--pos: 100%;
	}

	.compare:has(input[value='after']:checked) {
		--pos: 0%;
	}

	/* Пока границу тянут, она идёт за пальцем без задержки */
	.compare:global([data-dragging]) {
		transition: none;
	}

	.compare__area {
		position: relative;
		touch-action: pan-y;
		user-select: none;
	}

	.compare__before {
		position: absolute;
		inset: 0;
		clip-path: inset(0 calc(100% - var(--pos)) 0 0);
	}

	.compare__handle {
		position: absolute;
		top: 0;
		bottom: 0;
		left: var(--pos);
		width: 2px;
		margin-left: -1px;
		background: #fff;
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.15);
	}

	/* Ручка появляется, когда скрипт делает границу ползунком */
	.compare__handle:global([role='slider']) {
		cursor: ew-resize;
	}

	.compare__handle:global([role='slider'])::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23555' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 4.5 2.5 8 6 11.5M10 4.5l3.5 3.5-3.5 3.5'/%3E%3C/svg%3E") center / 18px no-repeat,
			#fff;
		box-shadow: var(--lift-shadow);
		transform: translate(-50%, -50%);
	}

	.compare__label {
		position: absolute;
		top: 12px;
		padding: 4px 10px;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.55);
		color: #fff;
		font-size: 12px;
		font-weight: 700;
		backdrop-filter: blur(8px);
		transition: opacity 200ms var(--ease);
	}

	.compare__label--before {
		left: 12px;
	}

	.compare__label--after {
		right: 12px;
	}

	/* Метка гаснет, когда её снимок почти скрыт */
	.compare:has(input[value='after']:checked) .compare__label--before,
	.compare:has(input[value='before']:checked) .compare__label--after {
		opacity: 0;
	}

	/* Переключатели как связанные кнопки Adwaita */
	.compare__switch {
		display: inline-grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		margin-top: 14px;
		padding: 3px;
		border-radius: 10px;
		background: var(--button);
	}

	.compare__switch label {
		display: grid;
		place-items: center;
		height: 32px;
		padding: 0 16px;
		border-radius: 7px;
		color: var(--muted);
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 200ms var(--ease),
			color 200ms var(--ease);
	}

	.compare__switch input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.compare__switch label:has(:checked) {
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
		color: var(--text);
	}

	.compare__switch label:has(:focus-visible) {
		outline: 2px solid color-mix(in srgb, var(--accent) 60%, transparent);
		outline-offset: 2px;
	}
</style>
