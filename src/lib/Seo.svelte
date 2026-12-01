<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from './releases.ts';

	let { title, description }: { title: string; description: string } = $props();

	const url = $derived(SITE_URL + page.url.pathname);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Что нового в re:DTF" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
</svelte:head>
