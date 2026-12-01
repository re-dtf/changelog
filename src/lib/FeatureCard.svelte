<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Feature } from './feature.ts';
	import { featureTitleTransition } from './features.ts';
	import Icon from './Icon.svelte';
	import Stage from './media/Stage.svelte';
	import { splitVersion } from './version.ts';

	// Карточка функции: главный кадр, название, строка о ней и версия. Кадр и название перелетают в заголовок
	// страницы функции. `compact` — строка для «Главного в версии»: кадр-миниатюра слева, текст справа, версия не нужна
	let { feature, compact = false }: { feature: Feature; compact?: boolean } = $props();

	const since = $derived(splitVersion(feature.since));
</script>

<a class="card" class:card--compact={compact} href="{resolve('/features/[slug]', { slug: feature.slug })}/">
	<span class="card__media"><Stage {feature} decorative /></span>
	<span class="card__body">
		<span class="card__title" style:view-transition-name={featureTitleTransition(feature)}>{feature.title}</span>
		<span class="card__tagline">{feature.tagline}</span>
		{#if compact}
			<span class="card__more">Подробнее<Icon name="next" /></span>
		{:else}
			<span class="card__since">{since.core}{#if since.pre}&nbsp;{since.pre}{/if}</span>
		{/if}
	</span>
</a>

<style>
	.card {
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: 8px;
		border-radius: 32px;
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

	.card:active {
		transform: translateY(-1px) scale(0.995);
		transition-duration: 150ms;
	}

	.card__media {
		display: block;
	}

	.card__body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6px;
		padding: 16px 14px 12px;
	}

	.card__title {
		width: fit-content;
		font-size: 17px;
		font-weight: 800;
		line-height: 23px;
		letter-spacing: -0.01em;
	}

	.card__tagline {
		flex: 1;
		color: var(--muted);
		line-height: 21px;
	}

	.card__since {
		margin-top: 6px;
		color: var(--muted);
		font-size: 13px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	/* Строка «Главного в версии»: миниатюра кадра слева, справа название, строка о функции и «Подробнее» */
	.card--compact {
		display: grid;
		grid-template-columns: 216px minmax(0, 1fr);
		align-items: center;
		gap: 4px;
		padding: 6px;
		border-radius: 22px;
	}

	.card--compact .card__media :global(.stage) {
		border-radius: 16px;
	}

	.card--compact .card__body {
		gap: 4px;
		padding: 10px 14px 10px 16px;
	}

	.card--compact .card__tagline {
		flex: 0 1 auto;
	}

	.card__more {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		width: fit-content;
		margin-top: 8px;
		color: var(--accent);
		font-size: 13px;
		font-weight: 700;
	}

	.card__more :global(.icon) {
		transition: transform 300ms var(--ease-out);
	}

	.card:hover .card__more :global(.icon) {
		transform: translateX(3px);
	}

	/* На телефоне кадр сам становится квадратным с одним телефоном: миниатюра узкая, текст рядом */
	@media (max-width: 599px) {
		.card--compact {
			grid-template-columns: 96px minmax(0, 1fr);
		}

		.card--compact .card__media :global(.stage) {
			border-radius: 14px;
		}

		.card--compact .card__body {
			padding: 6px 8px 6px 12px;
		}

		.card--compact .card__title {
			font-size: 16px;
			line-height: 21px;
		}

		.card--compact .card__tagline {
			font-size: 14px;
			line-height: 19px;
		}

		.card__more {
			margin-top: 4px;
		}
	}
</style>
