import { marked, type Token, type Tokens } from 'marked';
import { parse as parseYaml } from 'yaml';
import { channelOf, isHotfix, type Channel } from './version.ts';

/*
 * Файл релиза — content/releases/<версия>.md: метаданные в начале, затем Markdown.
 * Текст до первого `##` — вступление. Каждый `##` — раздел, пункты списка в нём — изменения.
 * Первая строка пункта — само изменение, метки в конце строки в фигурных скобках: `{redtf, android}`.
 * Всё, что ниже первой строки (с отступом пункта), — необязательное описание, на сайте оно раскрывается по клику.
 * `highlights: [remarks]` в метаданных — функции витрины для блока «Главное в версии».
 */

export interface ReleaseItem {
	/** HTML одной строки */
	title: string;
	/** HTML описания, пустая строка — описания нет */
	description: string;
	tags: string[];
	/** Иллюстрации пункта: строки `![подпись](shot:<снимок>)` или `![подпись](shot:<снимок>@desktop)` в описании */
	shots: ReleaseShot[];
	/** Функция витрины: строка пункта целиком — ссылка `[Название](/features/<slug>/)`. Заголовок тогда простой текст,
	    а ссылку сайт рисует кнопкой «Подробнее» */
	feature?: string;
}

/** Снимок к пункту версии: лежит в static/media/releases/, снимается той же съёмкой, что и функции */
export interface ReleaseShot {
	shot: string;
	device: 'desktop' | 'mobile' | 'any';
	alt: string;
}

const SHOT = /^!\[([^\]]*)\]\(shot:([\w-]+)(?:@(desktop|mobile|any))?\)\s*$/gm;
const FEATURE_LINK = /^\s*\[([^\]]+)\]\(\/features\/([\w-]+)\/?\)\s*$/;

export type SectionKind = 'new' | 'improved' | 'fixed' | 'internal' | 'other';

export interface ReleaseSection {
	title: string;
	kind: SectionKind;
	/** HTML текста раздела помимо списка */
	note: string;
	items: ReleaseItem[];
}

export interface Release {
	version: string;
	channel: Channel;
	/** ГГГГ-ММ-ДД */
	date: string;
	/** Короткий заголовок релиза, необязательный */
	title?: string;
	/** Одна-две фразы: о чём релиз. Идёт в ленту и в превью ссылки */
	summary?: string;
	/** HTML вступления */
	intro: string;
	sections: ReleaseSection[];
	/** Функции витрины для блока «Главное в версии»: slug из content/features */
	highlights: string[];
	/** Черновик виден только в dev-сервере */
	draft: boolean;
	/** Показывать ссылки на коммиты и файлы релиза */
	github: boolean;
}

const KINDS: [SectionKind, RegExp][] = [
	['new', /^(нов|добав)/i],
	['improved', /^(улучш|измен)/i],
	['fixed', /^(исправ|фикс)/i],
	['internal', /^под капотом/i]
];

export const TAG_LABELS: Record<string, string> = {
	redtf: 'Тема re:DTF',
	dtf2022: 'Тема DTF 2022',
	dtf2025: 'Тема DTF 2025',
	android: 'Android',
	web: 'Веб',
	experimental: 'Эксперимент'
};

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const TAGS = /\s*\{([^}]*)\}\s*$/;

export function parseRelease(version: string, source: string): Release {
	const match = FRONTMATTER.exec(source);
	const meta = (match ? parseYaml(match[1]) : {}) ?? {};
	const body = match ? source.slice(match[0].length) : source;

	const intro: Token[] = [];
	const sections: ReleaseSection[] = [];
	let notes: Token[] = [];
	const flush = () => {
		const last = sections.at(-1);
		if (last) last.note = render(notes);
		notes = [];
	};

	for (const token of marked.lexer(body)) {
		if (token.type === 'heading' && token.depth === 2) {
			flush();
			const title = token.text.trim();
			sections.push({ title, kind: KINDS.find(([, re]) => re.test(title))?.[0] ?? 'other', note: '', items: [] });
		} else if (!sections.length) {
			intro.push(token);
		} else if (token.type === 'list') {
			sections.at(-1)!.items.push(...(token as Tokens.List).items.map(parseItem));
		} else if (token.type !== 'space') {
			notes.push(token);
		}
	}
	flush();

	return {
		version,
		channel: channelOf(version),
		date: meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : String(meta.date ?? ''),
		title: meta.title,
		summary: meta.summary,
		intro: render(intro),
		sections,
		highlights: meta.highlights ?? [],
		draft: meta.draft === true,
		github: meta.github !== false
	};
}

function parseItem(item: Tokens.ListItem): ReleaseItem {
	const newline = item.text.indexOf('\n');
	let line = newline === -1 ? item.text : item.text.slice(0, newline);
	const shots: ReleaseShot[] = [];
	const rest = (newline === -1 ? '' : item.text.slice(newline + 1)).replace(SHOT, (_, alt: string, shot: string, device?: ReleaseShot['device']) => {
		shots.push({ shot, device: device ?? 'any', alt });
		return '';
	});
	let tags: string[] = [];
	const found = TAGS.exec(line);
	if (found) {
		tags = found[1].split(',').map((t) => t.trim()).filter(Boolean);
		line = line.slice(0, found.index);
	}
	const link = FEATURE_LINK.exec(line);
	return {
		title: marked.parseInline(link ? link[1] : line, { async: false }),
		description: rest.trim() ? marked.parse(rest, { async: false }) : '',
		tags,
		shots,
		...(link && { feature: link[2] })
	};
}

function render(tokens: Token[]): string {
	return tokens.length ? marked.parser(tokens) : '';
}

/** Последняя основная версия (без hotfix) из отсортированного по новизне списка */
export function latestOf(releases: readonly Release[]): Release | undefined {
	return releases.find((r) => !isHotfix(r.version)) ?? releases[0];
}
