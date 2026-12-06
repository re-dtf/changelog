import { compareFeatures, mediaProblems, parseFeature, type Capture, type Device, type Feature, type Rect, type Scheme } from './feature.ts';

const files = import.meta.glob<string>('/content/features/*/index.md', { query: '?raw', import: 'default', eager: true });
const captures = import.meta.glob<Capture>('/static/media/*/capture.json', { import: 'default', eager: true });
// Нужны только имена файлов: сборка оставляет от этого импорта список ключей, сами файлы в бандл не попадают
export const existing = new Set(
	Object.keys(import.meta.glob('/static/media/**/*.{avif,webp,mp4,webm}', { query: '?url', import: 'default', eager: true })).map((p) =>
		p.slice('/static/'.length)
	)
);

const slugOf = (path: string) => path.split('/').at(-2)!;
const captureBySlug = new Map(Object.entries(captures).map(([path, capture]) => [slugOf(path), capture]));

/** Все функции по весу, затем новые выше */
export const features: Feature[] = Object.entries(files)
	.map(([path, source]) => parseFeature(slugOf(path), source))
	.sort(compareFeatures);

/** Функции для глобального раздела «Функции» */
export const listedFeatures: Feature[] = features.filter((f) => f.listed);

// Нет файла или якоря — сборка падает со списком, а не рисует пустое место
const problems = features.flatMap((f) => mediaProblems(f, captureBySlug.get(f.slug), existing));
if (problems.length) throw new Error(`Медиа функций не на месте:\n${problems.join('\n')}`);

export const featureBySlug = new Map(features.map((f) => [f.slug, f]));

/** Где лежат снимки: папка функции или `releases` — иллюстрации к пунктам версий */
export type MediaOwner = Pick<Feature, 'slug'>;

export function captureOf(feature: MediaOwner): Capture | undefined {
	return captureBySlug.get(feature.slug);
}

/** Размер варианта снимка: светлый и тёмный совпадают по раскладке, берётся светлый */
export function sizeOf(feature: MediaOwner, shot: string, device: Device): { width: number; height: number } {
	return captureOf(feature)!.shots[shot].variants[`light.${device}`];
}

export function anchorOf(feature: MediaOwner, shot: string, anchor: string): Rect {
	return captureOf(feature)!.shots[shot].anchors![anchor];
}

/** Цвета рамки браузера для светлого и тёмного варианта: панель и знаки на ней */
export type Chrome = Record<Scheme, { bar: string; ink: string }>;

/** Тёмные знаки на светлой панели и светлые на тёмной, как у Firefox с темой под цвет сайта */
function inkOn(hex: string): string {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25 ? '#15141a' : '#fbfbfe';
}

export function chromeOf(feature: Feature, shot: string): Chrome | undefined {
	const variants = captureOf(feature)?.shots[shot]?.variants;
	const light = variants?.['light.desktop']?.chrome;
	const dark = variants?.['dark.desktop']?.chrome;
	if (!light || !dark) return undefined;
	return { light: { bar: light, ink: inkOn(light) }, dark: { bar: dark, ink: inkOn(dark) } };
}

/** Имя для перехода между страницами: кадр перелетает из карточки в заголовок функции */
export function featureTransition(feature: Feature): string {
	return `feature-${feature.slug}`;
}

/** Название функции перелетает из карточки в заголовок её страницы */
export function featureTitleTransition(feature: Feature): string {
	return `feature-title-${feature.slug}`;
}
