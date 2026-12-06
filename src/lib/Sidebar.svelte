<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import { APP_URL, formatDate, latestRelease, releases } from './releases.ts';
	import { splitVersion } from './version.ts';

	// Боковая панель как navigation-sidebar libadwaita: разделы сверху, лента версий, внизу тема и выход в клиент.
	// trailingSlash: 'always', а resolve() слеш не добавляет — без него Pages отвечал бы редиректом
	const current = $derived(page.route.id === '/' ? latestRelease?.version : page.params.version);
</script>

<aside class="sidebar">
	<a class="brand" href={resolve('/')}>
		<span class="brand__logo"><Logo /></span>
		<span class="brand__title">Что нового</span>
	</a>

	<nav class="nav" aria-label="Разделы">
		<a class="nav__item" href={resolve('/')} aria-current={page.route.id === '/' ? 'page' : undefined}>
			<Icon name="sparkles" />Последняя версия
		</a>
		<a class="nav__item" href="{resolve('/features')}/" aria-current={page.route.id?.startsWith('/features') ? 'page' : undefined}>
			<Icon name="features" />Функции
		</a>
		<a class="nav__item" href="{resolve('/releases')}/" aria-current={page.route.id === '/releases' ? 'page' : undefined}>
			<Icon name="list" />Все версии
		</a>
		<a class="nav__item" href="{resolve('/roadmap')}/" aria-current={page.route.id === '/roadmap' ? 'page' : undefined}>
			<Icon name="roadmap" />Планы
		</a>
	</nav>

	<p class="caption versions__caption">Версии</p>
	<ol class="versions">
		{#each releases as release, i (release.version)}
			{@const { core, pre } = splitVersion(release.version)}
			<li class="versions__item entrance" style:--i={i}>
				<a class="versions__link" href="{resolve('/v/[version]', { version: release.version })}/" aria-current={release.version === current ? 'true' : undefined}>
					<span class="versions__dot" data-channel={release.channel}></span>
					<span class="versions__name">{core}{#if pre}<span class="versions__pre">{pre}</span>{/if}</span>
					<time class="versions__date" datetime={release.date}>{formatDate(release.date, true)}</time>
				</a>
			</li>
		{/each}
	</ol>

	<div class="footer">
		<div class="switcher" role="group" aria-label="Тема">
			<!-- Обработчик клика — в app.html: других скриптов на сайте нет -->
			<button type="button" data-theme-set="auto" aria-label="Как в системе" title="Как в системе"><Icon name="auto" /></button>
			<button type="button" data-theme-set="light" aria-label="Светлая" title="Светлая"><Icon name="light" /></button>
			<button type="button" data-theme-set="dark" aria-label="Тёмная" title="Тёмная"><Icon name="dark" /></button>
		</div>
		<a class="pill-button suggested open" href={APP_URL}>Открыть re:DTF<Icon name="open" /></a>
	</div>
</aside>

<style>
	.sidebar {
		position: sticky;
		top: 0;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		padding: 20px 12px 16px;
		background: var(--side);
		border-right: 1px solid var(--side-border);
		view-transition-name: sidebar;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 8px 22px;
		color: var(--text);
	}

	.brand:hover {
		text-decoration: none;
	}

	.brand__logo {
		height: 36px;
	}

	.brand__title {
		padding-left: 12px;
		border-left: 1px solid var(--separator);
		font-size: 15px;
		font-weight: 700;
	}

	.nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.nav__item,
	.versions__link {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 40px;
		padding: 0 12px;
		border-radius: 8px;
		color: var(--text);
		transition:
			background-color 150ms var(--ease),
			box-shadow 150ms var(--ease);
	}

	.nav__item {
		font-weight: 600;
	}

	.nav__item:hover,
	.versions__link:hover {
		background: var(--hover);
		text-decoration: none;
	}

	/* Активный пункт — приподнятая карточка, как в окне настроек клиента */
	.nav__item[aria-current],
	.versions__link[aria-current] {
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
	}

	.nav__item :global(.icon) {
		color: var(--muted);
	}

	.nav__item[aria-current] :global(.icon) {
		color: var(--accent);
	}

	.versions__caption {
		margin: 26px 12px 8px;
	}

	/* Лента версий: точки на вертикальной линии */
	.versions {
		position: relative;
		flex: 1;
		min-height: 0;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
		scrollbar-width: thin;
	}

	.versions__item {
		position: relative;
		animation: slide-in 500ms var(--ease-out) calc(var(--i) * 40ms + 150ms) both;
	}

	.versions__item + .versions__item::before {
		content: '';
		position: absolute;
		top: -14px;
		left: 15.5px;
		width: 1px;
		height: 28px;
		background: var(--separator);
	}

	@keyframes slide-in {
		from {
			opacity: 0;
			transform: translateX(-10px);
		}
	}

	.versions__link {
		position: relative;
		gap: 10px;
		min-height: 38px;
		padding: 0 12px 0 11px;
	}

	.versions__dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--side);
		box-shadow: inset 0 0 0 2px var(--muted);
	}

	.versions__dot[data-channel='stable'] {
		box-shadow: inset 0 0 0 2px var(--accent);
	}

	.versions__link[aria-current] .versions__dot {
		background: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-tint);
	}

	.versions__name {
		flex: 1;
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.versions__pre {
		margin-left: 5px;
		color: var(--muted);
		font-weight: 500;
	}

	.versions__date {
		color: var(--muted);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}

	.footer {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px 4px 0;
		border-top: 1px solid var(--separator);
	}

	/* Переключатель темы — связанные кнопки; выбранную подсвечивает CSS по data-theme на <html> */
	.switcher {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		padding: 3px;
		border-radius: 10px;
		background: var(--button);
	}

	.switcher button {
		display: grid;
		place-items: center;
		height: 30px;
		padding: 0;
		border: 0;
		border-radius: 7px;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
		transition:
			background-color 200ms var(--ease),
			color 200ms var(--ease);
	}

	.switcher button:hover {
		color: var(--text);
	}

	:global(:root:not([data-theme])) .switcher [data-theme-set='auto'],
	:global(:root[data-theme='light']) .switcher [data-theme-set='light'],
	:global(:root[data-theme='dark']) .switcher [data-theme-set='dark'] {
		background: var(--card);
		box-shadow: var(--card-shadow-soft);
		color: var(--text);
	}

	.open {
		width: 100%;
	}
</style>
