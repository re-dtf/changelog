import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestOf, parseRelease } from './release.ts';

test('релиз разбирается на вступление, разделы, метки и описания', () => {
	const release = parseRelease(
		'1.0.0-beta.5',
		`---
date: 2026-11-23
summary: Заметки о пользователях
highlights: [remarks]
---

Вступление.

## Новое

- Заметки о пользователях {redtf, android}
  Описание **пункта**.

  Второй абзац.
- Без описания

## Исправлено

Текст раздела.

- Фикс
`
	);
	assert.equal(release.date, '2026-11-23');
	assert.equal(release.channel, 'beta');
	assert.equal(release.github, true);
	assert.deepEqual(release.highlights, ['remarks']);
	assert.equal(release.intro, '<p>Вступление.</p>\n');
	assert.deepEqual(
		release.sections.map((s) => [s.kind, s.items.length]),
		[['new', 2], ['fixed', 1]]
	);
	const [first, second] = release.sections[0].items;
	assert.equal(first.title, 'Заметки о пользователях');
	assert.deepEqual(first.tags, ['redtf', 'android']);
	assert.equal(first.description, '<p>Описание <strong>пункта</strong>.</p>\n<p>Второй абзац.</p>\n');
	assert.equal(second.description, '');
	assert.equal(release.sections[1].note, '<p>Текст раздела.</p>\n');
});

test('иллюстрации пункта уходят из описания в список снимков', () => {
	const release = parseRelease(
		'1.0.0-beta.5',
		`---
date: 2026-11-23
---

## Улучшено

- Меню по группам
  Описание.

  ![Меню поста](shot:post-menu-groups@desktop)
- Только картинка
  ![Значок](shot:os-badge)
`
	);
	const [first, second] = release.sections[0].items;
	assert.equal(first.description, '<p>Описание.</p>\n');
	assert.deepEqual(first.shots, [{ shot: 'post-menu-groups', device: 'desktop', alt: 'Меню поста' }]);
	assert.equal(second.description, '');
	assert.deepEqual(second.shots, [{ shot: 'os-badge', device: 'any', alt: 'Значок' }]);
});

test('пункт-ссылка на функцию даёт простой заголовок и slug функции', () => {
	const release = parseRelease(
		'1.0.0-beta.5',
		`---
date: 2026-11-23
github: false
---

## Новое

- [Заметки о пользователях](/features/remarks/) {redtf}
  Описание.
- Про [ссылку](/features/remarks/) внутри
`
	);
	assert.equal(release.github, false);
	const [first, second] = release.sections[0].items;
	assert.equal(first.title, 'Заметки о пользователях');
	assert.equal(first.feature, 'remarks');
	assert.deepEqual(first.tags, ['redtf']);
	assert.equal(second.feature, undefined);
});

test('последняя версия пропускает хотфиксы и берёт последнюю основную', () => {
	const hotfix = parseRelease('1.0.0-beta.6.hotfix.1', '---\ndate: 2026-12-01\n---\n');
	const beta6 = parseRelease('1.0.0-beta.6', '---\ndate: 2026-12-01\n---\n');
	const beta5 = parseRelease('1.0.0-beta.5', '---\ndate: 2026-11-23\n---\n');
	assert.equal(latestOf([hotfix, beta6, beta5])?.version, '1.0.0-beta.6');
	assert.equal(latestOf([hotfix])?.version, '1.0.0-beta.6.hotfix.1');
	assert.equal(latestOf([]), undefined);
});
