// Черновик релиза из коммитов клиента: npm run draft -- <версия> [--repo ../reDTF] [--from <тег>]
// Берёт коммиты от предыдущего тега до тега версии (если тега ещё нет — до HEAD) и раскладывает их
// по разделам по первому слову. Файл получает `draft: true`: на сайте он виден только в dev-сервере,
// пока пункты не переписаны языком пользователя и флаг не снят
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { positionals, values } = parseArgs({
	allowPositionals: true,
	options: { repo: { type: 'string', default: '../reDTF' }, from: { type: 'string' } }
});
const version = positionals[0]?.replace(/^v/, '');
if (!version) {
	console.error('Укажите версию: npm run draft -- 1.0.0-beta.6');
	process.exit(1);
}

const git = (...args: string[]) => execFileSync('git', ['-C', values.repo!, ...args], { encoding: 'utf8' }).trim();
const tryGit = (...args: string[]) => {
	try {
		return git(...args);
	} catch {
		return '';
	}
};

const tag = `v${version}`;
const to = tryGit('rev-parse', '--verify', '--quiet', `refs/tags/${tag}`) ? tag : 'HEAD';
const from = values.from ?? tryGit('describe', '--tags', '--abbrev=0', `${to}^`);
const range = from ? `${from}..${to}` : to;
const date = to === tag ? git('log', '-1', '--format=%as', tag) : new Date().toISOString().slice(0, 10);

const SECTIONS: [string, RegExp][] = [
	['Новое', /^Add\b/],
	['Исправлено', /^Fix\b/],
	['Под капотом', /^(Refactor|Move|Rename|Extract|Split|Test|Document|Docs|Bump|Update deps|Clean)/i],
	['Улучшено', /./]
];
const groups = new Map<string, string[]>(SECTIONS.map(([title]) => [title, []]));
for (const line of git('log', '--no-merges', '--reverse', '--format=%h%x09%s', range).split('\n').filter(Boolean)) {
	const [hash, subject] = line.split('\t');
	groups.get(SECTIONS.find(([, re]) => re.test(subject))![0])!.push(`- ${subject} · ${hash}`);
}

const file = new URL(`../content/releases/${version}.md`, import.meta.url);
if (existsSync(file)) {
	console.error(`Файл уже есть: content/releases/${version}.md`);
	process.exit(1);
}
const body = [...groups].filter(([, items]) => items.length).map(([title, items]) => `## ${title}\n\n${items.join('\n')}`);
writeFileSync(file, `---\ndate: ${date}\nsummary: \ndraft: true\n---\n\n<!-- Коммиты ${range}. Перепишите пункты языком пользователя, внутренние правки уберите -->\n\n${body.join('\n\n')}\n`);
console.log(`Готово: content/releases/${version}.md (${range})`);
