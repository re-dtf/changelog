<script lang="ts">
	import ReleaseView from '#lib/ReleaseView.svelte';
	import Seo from '#lib/Seo.svelte';

	let { data } = $props();
	const release = $derived(data.release);
</script>

<Seo title="re:DTF {release.version} — что нового" description={release.summary ?? release.title ?? `Изменения в версии ${release.version}`} />

<ReleaseView {release} />
