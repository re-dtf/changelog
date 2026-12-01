<script lang="ts" module>
	// Значки 16×16 в духе symbolic-иконок GNOME: контурные — обводкой, сплошные — заливкой.
	// Цвет — currentColor
	const S = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
	const F = 'fill="currentColor" fill-rule="evenodd"';

	const ICONS = {
		new: `<path ${F} d="M8 1.5l1.6 4.1 4.4.4-3.4 2.9 1 4.3L8 10.9l-3.6 2.3 1-4.3L2 6l4.4-.4z"/>`,
		improved: `<path ${F} d="M8 2.5l5 5.2H9.8V13.5H6.2V7.7H3z"/>`,
		fixed: `<path ${F} d="M11.6 1.6a3.6 3.6 0 0 0-3.4 4.8L2.3 12.3a1.2 1.2 0 0 0 1.7 1.7l5.9-5.9a3.6 3.6 0 0 0 4.8-3.4l-2 2-2-.5-.5-2z"/>`,
		internal: `<path ${F} d="M7 1h2l.4 1.9 1.3.6 1.7-1 1.4 1.4-1 1.7.6 1.3L15 7v2l-1.9.4-.6 1.3 1 1.7-1.4 1.4-1.7-1-1.3.6L9 15H7l-.4-1.9-1.3-.6-1.7 1-1.4-1.4 1-1.7-.6-1.3L1 9V7l1.9-.4.6-1.3-1-1.7 1.4-1.4 1.7 1 1.3-.6zM8 5.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z"/>`,
		other: `<circle ${F} cx="8" cy="8" r="3"/>`,
		sparkles: `<path ${F} d="M6.5 1.5l1.3 3.7 3.7 1.3-3.7 1.3-1.3 3.7-1.3-3.7L1.5 6.5l3.7-1.3zM12.5 9.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>`,
		features: `<rect ${S} x="2" y="2" width="5" height="5" rx="1.4"/><rect ${S} x="9" y="2" width="5" height="5" rx="1.4"/><rect ${S} x="2" y="9" width="5" height="5" rx="1.4"/><rect ${S} x="9" y="9" width="5" height="5" rx="1.4"/>`,
		roadmap: `<path ${S} d="M3.5 14.5V2.5M3.5 2.5h8.5l-2 3 2 3H3.5"/>`,
		list: `<path ${S} d="M6 4h8M6 8h8M6 12h8"/><circle ${F} cx="2.6" cy="4" r="1.1"/><circle ${F} cx="2.6" cy="8" r="1.1"/><circle ${F} cx="2.6" cy="12" r="1.1"/>`,
		auto: `<circle ${S} cx="8" cy="8" r="6"/><path ${F} d="M8 2a6 6 0 0 1 0 12z"/>`,
		light: `<circle ${F} cx="8" cy="8" r="3"/><path ${S} d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06"/>`,
		dark: `<path ${F} d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7z"/>`,
		commits: `<circle ${S} cx="8" cy="8" r="2.6"/><path ${S} d="M1 8h4.4M10.6 8H15"/>`,
		download: `<path ${S} d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13.5h10"/>`,
		open: `<path ${S} d="M6.5 3H3v10h10V9.5M9.5 3H13v3.5M13 3L7.5 8.5"/>`,
		code: `<path ${S} d="M5.5 4l-4 4 4 4M10.5 4l4 4-4 4"/>`,
		prev: `<path ${S} d="M10 3L5 8l5 5"/>`,
		next: `<path ${S} d="M6 3l5 5-5 5"/>`,
		chevron: `<path ${S} d="M4 6l4 4 4-4"/>`,
		up: `<path ${S} d="M3.5 10L8 5.5l4.5 4.5"/>`
	};

	export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
	let { name, size = 16 }: { name: IconName; size?: number } = $props();
</script>

<svg class="icon" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">{@html ICONS[name]}</svg>

<style>
	.icon {
		display: block;
		flex: none;
	}
</style>
