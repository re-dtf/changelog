<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';

	// Плавающая панель снизу на телефоне, как в теме re:DTF клиента: вместо боковой панели.
	// На узком экране подпись есть только у текущего раздела, остальные — значками
</script>

<nav class="dock entrance" aria-label="Разделы">
	<a class="dock__item" href={resolve('/')} aria-current={page.route.id === '/' ? 'page' : undefined}>
		<Icon name="sparkles" size={18} /><span class="dock__label">Новое</span>
	</a>
	<a class="dock__item" href="{resolve('/features')}/" aria-current={page.route.id?.startsWith('/features') ? 'page' : undefined}>
		<Icon name="features" size={18} /><span class="dock__label">Функции</span>
	</a>
	<a class="dock__item" href="{resolve('/releases')}/" aria-current={page.route.id === '/releases' ? 'page' : undefined}>
		<Icon name="list" size={18} /><span class="dock__label">Версии</span>
	</a>
	<a class="dock__item" href="{resolve('/roadmap')}/" aria-current={page.route.id === '/roadmap' ? 'page' : undefined}>
		<Icon name="roadmap" size={18} /><span class="dock__label">Планы</span>
	</a>
	<!-- Перебирает темы по кругу, обработчик — в app.html -->
	<button class="dock__item" type="button" data-theme-toggle aria-label="Сменить тему: как в системе, светлая, тёмная">
		<span class="theme theme--auto"><Icon name="auto" size={18} /></span>
		<span class="theme theme--light"><Icon name="light" size={18} /></span>
		<span class="theme theme--dark"><Icon name="dark" size={18} /></span>
		<span class="dock__label">Тема</span>
	</button>
</nav>

<style>
	.dock {
		position: fixed;
		left: 50%;
		bottom: calc(14px + env(safe-area-inset-bottom, 0px));
		z-index: 20;
		display: flex;
		gap: 4px;
		padding: 5px;
		border-radius: 999px;
		background: var(--glass);
		box-shadow: var(--lift-shadow);
		backdrop-filter: blur(24px) saturate(180%);
		transform: translateX(-50%);
		view-transition-name: dock;
		animation: dock-in 600ms var(--ease-out) 300ms both;
	}

	@keyframes dock-in {
		from {
			opacity: 0;
			transform: translate(-50%, 24px);
		}
	}

	.dock__item {
		display: flex;
		align-items: center;
		gap: 7px;
		height: 44px;
		padding: 0 16px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 200ms var(--ease),
			color 200ms var(--ease);
	}

	.dock__item:hover {
		color: var(--text);
		text-decoration: none;
	}

	.dock__item[aria-current] {
		background: var(--accent-tint);
		color: var(--accent);
	}

	.theme {
		display: none;
	}

	:global(:root:not([data-theme])) .theme--auto,
	:global(:root[data-theme='light']) .theme--light,
	:global(:root[data-theme='dark']) .theme--dark {
		display: block;
	}

	@media (max-width: 479px) {
		.dock__item:not([aria-current]) {
			padding: 0 13px;
		}

		.dock__item:not([aria-current]) .dock__label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	@media (min-width: 900px) {
		.dock {
			display: none;
		}
	}
</style>
