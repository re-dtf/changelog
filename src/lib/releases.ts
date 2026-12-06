import { dev } from '$app/env';
import { latestOf, parseRelease, type Release, type ReleaseSection, type SectionKind } from './release.ts';
import { captureOf, existing, featureBySlug } from './features.ts';
import { mediaPath } from './feature.ts';
import { compareVersions } from './version.ts';

const files = import.meta.glob<string>('/content/releases/*.md', { query: '?raw', import: 'default', eager: true });

/** Все релизы, новые первыми. Черновики — только в dev-сервере */
export const releases: Release[] = Object.entries(files)
	.map(([path, source]) => parseRelease(path.slice(path.lastIndexOf('/') + 1, -3), source))
	.filter((r) => dev || !r.draft)
	.sort((a, b) => compareVersions(b.version, a.version));

/** Последняя основная версия (без hotfix) — для главной и расчёта следующей версии */
export const latestRelease = latestOf(releases);

const unknown = releases.flatMap((r) =>
	[...r.highlights, ...r.sections.flatMap((s) => s.items.flatMap((item) => item.feature ?? []))]
		.filter((slug) => !featureBySlug.has(slug))
		.map((slug) => `${r.version}: ${slug}`)
);
if (unknown.length) throw new Error(`В highlights и ссылках пунктов нет таких функций (content/features):\n${unknown.join('\n')}`);

/** Иллюстрации к пунктам версий лежат в static/media/releases/ рядом со своим capture.json */
export const RELEASE_MEDIA = { slug: 'releases' };

const missing = releases.flatMap((r) =>
	r.sections.flatMap((s) =>
		s.items.flatMap((item) =>
			item.shots.flatMap(({ shot, device }) => {
				if (!captureOf(RELEASE_MEDIA)?.shots[shot]?.variants[`light.${device}`]) return [`${r.version}: снимка «${shot}» (${device}) нет в capture.json`];
				return (['light', 'dark'] as const).flatMap((scheme) =>
					['avif', 'webp'].map((ext) => mediaPath('releases', shot, scheme, device, ext)).filter((p) => !existing.has(p)).map((p) => `${r.version}: нет файла static/${p}`)
				);
			})
		)
	)
);
if (missing.length) throw new Error(`Иллюстрации пунктов версий (npm run capture -- --releases):\n${missing.join('\n')}`);

export const releaseByVersion = new Map(releases.map((r) => [r.version, r]));

export const CLIENT_REPO = 'https://github.com/re-dtf/client';
export const APP_URL = 'https://redtf.org';
export const SITE_URL = 'https://changelog.redtf.org';

/** Соседи по списку: более новая и более старая версии */
export function neighbors(release: Release): { newer?: Release; older?: Release } {
	const i = releases.indexOf(release);
	return { newer: releases[i - 1], older: releases[i + 1] };
}

/** Ссылка на все коммиты релиза: от предыдущей версии в списке */
export function compareUrl(release: Release): string {
	const { older } = neighbors(release);
	const tag = `v${release.version}`;
	return older ? `${CLIENT_REPO}/compare/v${older.version}...${tag}` : `${CLIENT_REPO}/releases/tag/${tag}`;
}

/** Якорь раздела на странице релиза */
export function sectionId(section: ReleaseSection, index: number): string {
	return section.kind === 'other' ? `section-${index + 1}` : section.kind;
}

export interface SectionStat {
	id: string;
	kind: SectionKind;
	title: string;
	count: number;
}

/** Сколько пунктов в каждом разделе: счётчики в заголовке и оглавление */
export function sectionStats(release: Release): SectionStat[] {
	return release.sections
		.map((s, i) => ({ id: sectionId(s, i), kind: s.kind, title: s.title, count: s.items.length }))
		.filter((s) => s.count > 0);
}

const DATE = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SHORT_DATE = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function formatDate(date: string, short = false): string {
	if (!date) return '';
	return (short ? SHORT_DATE : DATE).format(new Date(date)).replace(/\s*г\.$/, '');
}
