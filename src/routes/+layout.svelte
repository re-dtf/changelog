<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import Dock from '#lib/Dock.svelte';
	import Logo from '#lib/Logo.svelte';
	import Sidebar from '#lib/Sidebar.svelte';
	import { APP_URL, CLIENT_REPO } from '#lib/releases';

	let { children } = $props();
</script>

<div class="shell">
	<div class="shell__side"><Sidebar /></div>

	<div class="shell__main">
		<!-- На телефоне вместо боковой панели: логотип вверху и плавающая панель снизу -->
		<a class="mobile-brand rise" href={resolve('/')}>
			<span class="mobile-brand__logo"><Logo /></span>
			<span class="mobile-brand__title">Что нового</span>
		</a>

		{@render children()}

		<footer class="footer">
			<p>re:DTF — неофициальный клиент <a href="https://dtf.ru">DTF</a> с открытым кодом. Проект не связан с DTF и его редакцией.</p>
			<p class="footer__links">
				<a href={APP_URL}>Открыть re:DTF</a>
				<a href={CLIENT_REPO}>Код клиента</a>
				<a href="https://github.com/re-dtf/changelog">Код этого сайта</a>
			</p>
		</footer>
	</div>

	<Dock />
</div>

<style>
	/* Сетка как AdwNavigationSplitView: боковая панель во всю высоту и содержимое. Ширина страниц — у самих страниц */
	.shell {
		display: grid;
		grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
		min-height: 100dvh;
	}

	.shell__main {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 0 clamp(20px, 4vw, 64px);
		/* Свечение заголовка выходит за колонку, но не должно давать горизонтальной прокрутки */
		overflow-x: clip;
	}

	.mobile-brand {
		display: none;
	}

	.footer {
		width: 100%;
		max-width: var(--page-width, 1100px);
		margin: auto auto 0;
		padding: 56px 0 32px;
		color: var(--muted);
		font-size: 13px;
		line-height: 20px;
	}

	.footer p {
		margin: 0 0 6px;
	}

	.footer__links {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
	}

	@media (max-width: 899px) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
		}

		.shell__side {
			display: none;
		}

		.shell__main {
			padding: 0 16px;
		}

		.mobile-brand {
			display: flex;
			align-items: center;
			gap: 10px;
			padding: 18px 0 4px;
			color: var(--text);
		}

		.mobile-brand:hover {
			text-decoration: none;
		}

		.mobile-brand__logo {
			height: 30px;
		}

		.mobile-brand__title {
			padding-left: 10px;
			border-left: 1px solid var(--separator);
			font-weight: 700;
		}

		/* Плавающая панель не должна закрывать конец страницы */
		.footer {
			padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px));
		}
	}
</style>
