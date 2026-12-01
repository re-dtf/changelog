import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mediaProblems, parseFeature, type Capture } from './feature.ts';

const SOURCE = `---
title: Заметки о пользователях
tagline: Личные пометки рядом с именем.
since: 1.0.0-beta.5
themes: [redtf]
media:
  - kind: stage
    desktop: page
    mobile: page
    alt: Комментарии с заметками
  - kind: focus
    shot: menu
    device: mobile
    anchor: item
    alt: Пункт меню
    callouts:
      - anchor: dot
        text: Цвет точки
  - kind: video
    shot: add
    alt: Как добавить
---

Как **пользоваться**.
`;

const size = { width: 2, height: 1 };
const rect = { x: 1, y: 1, w: 1, h: 1 };
const CAPTURE: Capture = {
	shots: {
		page: { variants: { 'light.desktop': size, 'dark.desktop': size, 'light.mobile': size, 'dark.mobile': size } },
		menu: { variants: { 'light.mobile': size, 'dark.mobile': size }, anchors: { item: rect, dot: rect } },
		add: { variants: { 'light.any': size, 'dark.any': size } }
	}
};

const FILES = [
	...['page.light.desktop', 'page.dark.desktop', 'page.light.mobile', 'page.dark.mobile', 'menu.light.mobile', 'menu.dark.mobile'].flatMap(
		(name) => [`media/remarks/${name}.avif`, `media/remarks/${name}.webp`]
	),
	...['add.light.any', 'add.dark.any'].flatMap((name) => ['mp4', 'webm', 'poster.webp'].map((ext) => `media/remarks/${name}.${ext}`))
];

test('функция разбирается: поля, медиа по видам, умолчания и описание', () => {
	const feature = parseFeature('remarks', SOURCE);
	assert.equal(feature.title, 'Заметки о пользователях');
	assert.deepEqual(feature.themes, ['redtf']);
	assert.deepEqual(feature.platforms, []);
	assert.equal(feature.order, 100);
	assert.deepEqual(
		feature.media.map((m) => [m.kind, 'device' in m ? m.device : '-']),
		[['stage', '-'], ['focus', 'mobile'], ['video', 'any']]
	);
	assert.equal(feature.body, '<p>Как <strong>пользоваться</strong>.</p>\n');
	assert.throws(() => parseFeature('x', SOURCE.replace('title: Заметки о пользователях\n', '')), /нет поля «title»/);
	assert.throws(() => parseFeature('x', SOURCE.replace('kind: video', 'kind: gif')), /media\[2\]\.kind: gif/);
});

test('медиа проверяются по capture.json и файлам', () => {
	const feature = parseFeature('remarks', SOURCE);
	assert.deepEqual(mediaProblems(feature, CAPTURE, new Set(FILES)), []);
	assert.match(mediaProblems(feature, undefined, new Set(FILES))[0], /нет static\/media\/remarks\/capture\.json/);
	assert.deepEqual(mediaProblems(feature, CAPTURE, new Set(FILES.filter((f) => !f.endsWith('add.dark.any.webm')))), [
		'content/features/remarks: нет файла static/media/remarks/add.dark.any.webm'
	]);
	const noAnchor = structuredClone(CAPTURE);
	delete noAnchor.shots.menu.anchors!.dot;
	assert.deepEqual(mediaProblems(feature, noAnchor, new Set(FILES)), ['content/features/remarks: у снимка «menu» нет якоря «dot»']);
});
