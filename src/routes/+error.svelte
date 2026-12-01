<script lang="ts">
	import { page } from '$app/state';
	import StatusPage from '#lib/StatusPage.svelte';
</script>

<StatusPage code={page.status} title={page.status === 404 ? 'Страница не найдена' : 'Что-то пошло не так'} text={page.error?.message ?? ''} />
