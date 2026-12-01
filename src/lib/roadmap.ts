import { marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { compareVersions } from './version.ts';

/*
 * Родмап — content/roadmap.yml: список пунктов, каждый с `id`, `title` и `status`.
 * Необязательные поля: `description` (Markdown), `area` (подпись над названием), `themes` и `platforms`
 * (метки как у пунктов релиза), `issue` (ссылка на задачу), `feature` (slug витрины), `release` (только у released),
 * `draft: true` — пункт виден только в dev-сервере, пока владелец его не одобрил.
 * Формат и смысл статусов — в docs/stages/4-roadmap.md
 */

export type Status = 'in-progress' | 'in-dev' | 'planned' | 'idea' | 'released';

/** Разделы страницы планов сверху вниз: от ближайшего к далёкому, вышедшее — в конце */
const STATUSES: { id: Status; label: string; hint: string }[] = [
	{ id: 'in-dev', label: 'Готово к выходу', hint: 'Уже сделано и войдёт в следующую версию' },
	{ id: 'in-progress', label: 'Сейчас в работе', hint: 'Делаем прямо сейчас' },
	{ id: 'planned', label: 'Запланировано', hint: 'Решили сделать, но ещё не начали' },
	{ id: 'idea', label: 'Когда-нибудь', hint: 'Хотим, но ещё не решили как' },
	{ id: 'released', label: 'Недавно вышло', hint: 'Уже можно попробовать' }
];

/** Сколько вышедших пунктов показывать: остальные остаются в истории версий */
const RECENT_RELEASED = 6;

export interface RoadmapItem {
	id: string;
	title: string;
	/** HTML описания, пустая строка — описания нет */
	description: string;
	status: Status;
	area?: string;
	/** Темы и платформы вместе: по ним работают метки и фильтры */
	tags: string[];
	issue?: string;
	feature?: string;
	release?: string;
	draft: boolean;
}

interface RoadmapGroup {
	status: (typeof STATUSES)[number];
	items: RoadmapItem[];
}

/** Что известно сайту: с этим сверяются ссылки пунктов */
export interface Known {
	versions: Set<string>;
	features: Set<string>;
	tags: Set<string>;
}

export function parseRoadmap(source: string): RoadmapItem[] {
	const raw = parseYaml(source) ?? [];
	if (!Array.isArray(raw)) throw new Error('content/roadmap.yml: ожидается список пунктов');
	return raw.map((r) => ({
		id: String(r?.id ?? ''),
		title: String(r?.title ?? ''),
		description: r?.description ? marked.parse(String(r.description), { async: false }) : '',
		status: r?.status,
		area: r?.area,
		tags: [...(r?.themes ?? []), ...(r?.platforms ?? [])],
		issue: r?.issue,
		feature: r?.feature,
		release: r?.release === undefined ? undefined : String(r.release),
		draft: r?.draft === true
	}));
}

/** Всё, что не так с пунктами: сборка падает с этим списком */
export function roadmapProblems(items: RoadmapItem[], known: Known): string[] {
	const problems: string[] = [];
	const seen = new Set<string>();
	items.forEach((item, i) => {
		const at = item.id || `пункт ${i + 1}`;
		if (!item.id) problems.push(`${at}: нет id`);
		else if (seen.has(item.id)) problems.push(`${at}: id повторяется`);
		seen.add(item.id);
		if (!item.title) problems.push(`${at}: нет title`);
		if (!STATUSES.some((s) => s.id === item.status)) problems.push(`${at}: неизвестный статус «${item.status}»`);
		if (item.status === 'released' && !item.release) problems.push(`${at}: у released нужна release`);
		if (item.status !== 'released' && item.release) problems.push(`${at}: release бывает только у released`);
		if (item.release && !known.versions.has(item.release)) problems.push(`${at}: нет версии ${item.release}`);
		if (item.feature && !known.features.has(item.feature)) problems.push(`${at}: нет функции ${item.feature}`);
		for (const tag of item.tags) if (!known.tags.has(tag)) problems.push(`${at}: неизвестная метка ${tag}`);
	});
	return problems;
}

/** Пункты по разделам: пустые разделы пропускаются, вышедшие — новые первыми и только последние `recent` */
export function groupRoadmap(items: RoadmapItem[], recent = RECENT_RELEASED): RoadmapGroup[] {
	return STATUSES.map((status) => {
		let list = items.filter((i) => i.status === status.id);
		if (status.id === 'released') list = list.sort((a, b) => compareVersions(b.release!, a.release!)).slice(0, recent);
		return { status, items: list };
	}).filter((g) => g.items.length);
}
