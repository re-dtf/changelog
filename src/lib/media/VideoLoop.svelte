<script lang="ts">
	import { asset } from '$app/paths';
	import { mediaPath, type Feature, type Media, type Scheme } from '../feature.ts';
	import { chromeOf, sizeOf } from '../features.ts';
	import DeviceFrame from './DeviceFrame.svelte';

	// Ролик без звука по кругу, светлый и тёмный. Без скрипта сам не запускается: кадр-заставка и кнопка воспроизведения.
	// static/site.js убирает кнопки и включает ролик, только пока он на экране (и не при prefers-reduced-motion)
	let { feature, item }: { feature: Feature; item: Extract<Media, { kind: 'video' }> } = $props();

	const size = $derived(sizeOf(feature, item.shot, item.device));
	const src = (scheme: Scheme, ext: string) => asset(`/${mediaPath(feature.slug, item.shot, scheme, item.device, ext)}` as Parameters<typeof asset>[0]);
</script>

{#snippet videos()}
	{#each ['light', 'dark'] as const as scheme (scheme)}
		<video
			class="video only-{scheme}"
			data-loop
			muted
			loop
			playsinline
			controls
			preload="none"
			poster={src(scheme, 'poster.webp')}
			width={size.width}
			height={size.height}
			aria-label={item.alt}
		>
			<source src={src(scheme, 'webm')} type="video/webm" />
			<source src={src(scheme, 'mp4')} type="video/mp4" />
		</video>
	{/each}
{/snippet}

<div class="plate plate--{item.device}">
	<div class="plate__content">
		{#if item.device === 'any'}
			{@render videos()}
		{:else}
			<DeviceFrame kind={item.device === 'mobile' ? 'phone' : 'window'} chrome={chromeOf(feature, item.shot)}>{@render videos()}</DeviceFrame>
		{/if}
	</div>
</div>

<style>
	.video {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
