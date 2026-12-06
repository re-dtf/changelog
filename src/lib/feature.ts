import { marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { compareVersions } from './version.ts';

/*
 * Функция витрины — content/features/<slug>/index.md: метаданные в начале, ниже необязательный длинный текст в Markdown.
 * Медиа лежат в static/media/<slug>/ и называются `<снимок>.<схема>.<устройство>.<расширение>`:
 * remarks-page.light.desktop.avif, remarks-add.dark.mobile.mp4, remarks-add.dark.mobile.poster.webp.
 * Размеры кадров и якоря для подсказок — в static/media/<slug>/capture.json (его пишет съёмка, этап 3).
 * Формат полей — в docs/stages/2-features.md
 */

export type Scheme = 'light' | 'dark';
export type Device = 'desktop' | 'mobile' | 'any';

/** Прямоугольник в процентах от кадра */
export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface Callout {
	anchor: string;
	text: string;
}

export type Media =
	| { kind: 'stage'; desktop: string; mobile: string; alt: string }
	| { kind: 'focus'; shot: string; device: Device; anchor: string; alt: string; caption?: string; callouts: Callout[] }
	| { kind: 'video'; shot: string; device: Device; alt: string; caption?: string }
	| { kind: 'compare'; before: string; after: string; device: Device; alt: string; caption?: string; labels: [string, string] }
	| { kind: 'variants'; shot: string; device: Device; alt: string; caption?: string; options: Variant[] };

/** Вариант настройки: часть склеенного снимка (якорь) с названием, как в настройках клиента, и пояснением */
export interface Variant {
	anchor: string;
	title: string;
	text?: string;
}

export interface Feature {
	slug: string;
	title: string;
	/** Одна строка для карточки */
	tagline: string;
	/** Версия, где функция появилась */
	since: string;
	themes: string[];
	platforms: string[];
	/** Путь в клиенте для кнопки «Попробовать» */
	try?: string;
	/** Вес для ранжирования в разделе «Функции»: больше — выше */
	weight: number;
	/** Показывать ли в разделе «Функции» (false — доступна только по ссылкам из версий) */
	listed: boolean;
	/** Первый элемент — всегда `stage`: он идёт в карточку и в заголовок страницы */
	media: Media[];
	/** HTML длинного описания, пустая строка — описания нет */
	body: string;
}

export interface Capture {
	placeholder?: boolean;
	/** `chrome` у вариантов компьютера — цвет шапки сайта на снимке (#rrggbb): в него красится рамка браузера */
	shots: Record<string, { variants: Record<string, { width: number; height: number; chrome?: string }>; anchors?: Record<string, Rect> }>;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const SCHEMES: Scheme[] = ['light', 'dark'];
const DEVICES: Device[] = ['desktop', 'mobile', 'any'];

export function parseFeature(slug: string, source: string): Feature {
	const match = FRONTMATTER.exec(source);
	const meta = (match ? parseYaml(match[1]) : {}) ?? {};
	const body = match ? source.slice(match[0].length) : source;
	const fail = (message: string): never => {
		throw new Error(`content/features/${slug}/index.md: ${message}`);
	};
	const text = (value: unknown, name: string) => (typeof value === 'string' && value.trim() ? value.trim() : fail(`нет поля «${name}»`));

	const media = ((meta.media ?? []) as Record<string, unknown>[]).map((item, i): Media => {
		const field = (name: string) => text(item[name], `media[${i}].${name}`);
		const device = (item.device ?? 'any') as Device;
		if (!DEVICES.includes(device)) fail(`media[${i}].device: ${device}, а нужно ${DEVICES.join(', ')}`);
		const caption = typeof item.caption === 'string' ? item.caption : undefined;
		switch (item.kind) {
			case 'stage':
				return { kind: 'stage', desktop: field('desktop'), mobile: field('mobile'), alt: field('alt') };
			case 'focus':
				return {
					kind: 'focus',
					shot: field('shot'),
					device,
					anchor: field('anchor'),
					alt: field('alt'),
					caption,
					callouts: ((item.callouts ?? []) as Record<string, unknown>[]).map((c, j) => ({
						anchor: text(c.anchor, `media[${i}].callouts[${j}].anchor`),
						text: text(c.text, `media[${i}].callouts[${j}].text`)
					}))
				};
			case 'video':
				return { kind: 'video', shot: field('shot'), device, alt: field('alt'), caption };
			case 'compare': {
				const labels = (item.labels ?? ['До', 'После']) as [string, string];
				return { kind: 'compare', before: field('before'), after: field('after'), device, alt: field('alt'), caption, labels };
			}
			case 'variants':
				return {
					kind: 'variants',
					shot: field('shot'),
					device,
					alt: field('alt'),
					caption,
					options: ((item.options ?? []) as Record<string, unknown>[]).map((o, j) => ({
						anchor: text(o.anchor, `media[${i}].options[${j}].anchor`),
						title: text(o.title, `media[${i}].options[${j}].title`),
						text: typeof o.text === 'string' ? o.text : undefined
					}))
				};
			default:
				return fail(`media[${i}].kind: ${String(item.kind)}, а нужно stage, focus, video, compare или variants`);
		}
	});
	if (media[0]?.kind !== 'stage') fail('первым в media должен идти кадр stage');

	if (meta.weight !== undefined && (typeof meta.weight !== 'number' || Number.isNaN(meta.weight))) fail('weight должен быть числом');
	if (meta.listed !== undefined && typeof meta.listed !== 'boolean') fail('listed должен быть true или false');

	return {
		slug,
		title: text(meta.title, 'title'),
		tagline: text(meta.tagline, 'tagline'),
		since: text(meta.since, 'since'),
		themes: meta.themes ?? [],
		platforms: meta.platforms ?? [],
		try: meta.try,
		weight: meta.weight ?? 0,
		listed: meta.listed !== false,
		media,
		body: body.trim() ? marked.parse(body, { async: false }) : ''
	};
}

/** Сортировка витрины: больший вес выше, при равном — новее версия, затем по slug */
export function compareFeatures(a: Feature, b: Feature): number {
	return b.weight - a.weight || compareVersions(b.since, a.since) || a.slug.localeCompare(b.slug);
}

/** Какие снимки нужны элементу медиа: имя, устройство и ролик ли это */
export function shotsOf(item: Media): { shot: string; device: Device; video?: boolean }[] {
	switch (item.kind) {
		case 'stage':
			return [
				{ shot: item.desktop, device: 'desktop' },
				{ shot: item.mobile, device: 'mobile' }
			];
		case 'focus':
		case 'variants':
			return [{ shot: item.shot, device: item.device }];
		case 'video':
			return [{ shot: item.shot, device: item.device, video: true }];
		case 'compare':
			return [
				{ shot: item.before, device: item.device },
				{ shot: item.after, device: item.device }
			];
	}
}

/** Файл снимка относительно static/: `media/<slug>/<shot>.<scheme>.<device>.<ext>` */
export function mediaPath(slug: string, shot: string, scheme: Scheme, device: Device, ext: string): string {
	return `media/${slug}/${shot}.${scheme}.${device}.${ext}`;
}

/** Якоря, на которые ссылается элемент медиа */
export function anchorsOf(item: Media): string[] {
	if (item.kind === 'focus') return [item.anchor, ...item.callouts.map((c) => c.anchor)];
	if (item.kind === 'variants') return item.options.map((o) => o.anchor);
	return [];
}

/**
 * Что не так с медиа функции: нет capture.json, снимка или варианта в нём, якоря или самого файла.
 * `files` — пути относительно static/. Пустой список — всё на месте
 */
export function mediaProblems(feature: Feature, capture: Capture | undefined, files: Set<string>): string[] {
	const where = `content/features/${feature.slug}`;
	if (!capture) return [`${where}: нет static/media/${feature.slug}/capture.json`];
	const problems: string[] = [];
	for (const item of feature.media) {
		for (const { shot, device, video } of shotsOf(item)) {
			const info = capture.shots[shot];
			if (!info) {
				problems.push(`${where}: снимка «${shot}» нет в capture.json`);
				continue;
			}
			for (const scheme of SCHEMES) {
				if (!info.variants[`${scheme}.${device}`]) problems.push(`${where}: у снимка «${shot}» нет варианта ${scheme}.${device}`);
				for (const ext of video ? ['mp4', 'webm', 'poster.webp'] : ['avif', 'webp']) {
					const path = mediaPath(feature.slug, shot, scheme, device, ext);
					if (!files.has(path)) problems.push(`${where}: нет файла static/${path}`);
				}
			}
			for (const anchor of anchorsOf(item))
				if (!info.anchors?.[anchor]) problems.push(`${where}: у снимка «${shot}» нет якоря «${anchor}»`);
		}
	}
	return problems;
}
