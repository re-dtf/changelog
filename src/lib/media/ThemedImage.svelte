<script lang="ts">
	import { asset } from '$app/paths';
	import { mediaPath, type Device, type Scheme } from '../feature.ts';
	import { sizeOf, type MediaOwner } from '../features.ts';

	// Снимок в двух вариантах, светлом и тёмном; видимый выбирает CSS по теме сайта (.only-light и .only-dark в app.css).
	// <picture media="(prefers-color-scheme)"> не подходит: он не видит ручной переключатель темы
	let {
		feature,
		shot,
		device,
		alt,
		eager = false
	}: { feature: MediaOwner; shot: string; device: Device; alt: string; eager?: boolean } = $props();

	const size = $derived(sizeOf(feature, shot, device));
	const src = (scheme: Scheme, ext: string) => asset(`/${mediaPath(feature.slug, shot, scheme, device, ext)}` as Parameters<typeof asset>[0]);
</script>

{#each ['light', 'dark'] as const as scheme (scheme)}
	<picture class="themed only-{scheme}">
		<source type="image/avif" srcset={src(scheme, 'avif')} />
		<img
			src={src(scheme, 'webp')}
			{alt}
			width={size.width}
			height={size.height}
			loading={eager ? 'eager' : 'lazy'}
			fetchpriority={eager ? 'high' : undefined}
			decoding="async"
		/>
	</picture>
{/each}

<style>
	.themed,
	.themed img {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
