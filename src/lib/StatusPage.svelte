<script lang="ts">
	import { resolve } from '$app/paths';

	let { code, title, text }: { code: number; title: string; text: string } = $props();
</script>

<svelte:head>
	<title>{title} — Что нового в re:DTF</title>
</svelte:head>

<!-- Заглушка как AdwStatusPage -->
<div class="clamp status">
	<p class="status__code">{code}</p>
	<h1 class="status__title">{title}</h1>
	<p class="status__text">{text}</p>
	<p><a class="pill-button suggested" href={resolve('/')}>На главную</a></p>
</div>

<style>
	.status {
		padding-top: 96px;
		text-align: center;
	}

	.status__code {
		margin: 0;
		color: var(--muted);
		font-size: 64px;
		font-weight: 800;
		line-height: 1;
		opacity: 0.4;
	}

	.status__title {
		margin: 16px 0 0;
		font-size: 26px;
		font-weight: 800;
	}

	.status__text {
		margin: 8px 0 24px;
		color: var(--muted);
	}
</style>
