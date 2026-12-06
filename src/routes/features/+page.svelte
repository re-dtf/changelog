<script lang="ts">
	import FeatureCard from '#lib/FeatureCard.svelte';
	import Seo from '#lib/Seo.svelte';
	import { listedFeatures } from '#lib/features';
</script>

<Seo title="Функции re:DTF" description="Что умеет re:DTF — неофициальный клиент DTF: заметные функции с примерами, где их найти и с какой версии они есть." />

<div class="page">
	<header class="head">
		<p class="caption rise" style:--i={0}>Функции</p>
		<h1 class="head__title rise" style:--i={1}>Что умеет re:DTF</h1>
		<p class="head__text rise" style:--i={2}>Заметные функции клиента: как выглядят, где найти и с какой версии есть.</p>
	</header>

	<ul class="grid">
		{#each listedFeatures as feature, i (feature.slug)}
			<li class="rise" style:--i={3 + i}><FeatureCard {feature} /></li>
		{/each}
	</ul>
</div>

<style>
	.page {
		width: 100%;
		max-width: var(--page-width);
		margin: 0 auto;
	}

	.head {
		max-width: var(--text-width);
		padding: clamp(40px, 8vh, 88px) 0 36px;
	}

	.head__title {
		margin: 10px 0 0;
		font-size: clamp(44px, 6vw, 72px);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.04em;
	}

	.head__text {
		margin: 16px 0 0;
		color: var(--muted);
		font-size: clamp(16px, 1.4vw, 19px);
		line-height: 1.5;
	}

	/* На 16:9 три колонки, уже — две, на телефоне одна */
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	@media (max-width: 1439px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 699px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
