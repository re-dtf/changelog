import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupRoadmap, parseRoadmap, roadmapProblems } from './roadmap.ts';

const known = {
	versions: new Set(['1.0.0-beta.4', '1.0.0-beta.5', '1.0.0-beta.10']),
	features: new Set(['remarks']),
	tags: new Set(['redtf', 'android'])
};

test('пункты разбираются, проверяются и раскладываются по колонкам', () => {
	const items = parseRoadmap(`
- id: a
  title: Идея
  status: idea
- id: b
  title: Делаем
  description: Подробно **так**.
  status: in-progress
  themes: [redtf]
  platforms: [android]
- id: c
  title: Вышло давно
  status: released
  release: 1.0.0-beta.4
- id: d
  title: Вышло недавно
  status: released
  release: 1.0.0-beta.10
  feature: remarks
`);
	assert.deepEqual(roadmapProblems(items, known), []);
	assert.deepEqual(items[1].tags, ['redtf', 'android']);
	assert.match(items[1].description, /<strong>так<\/strong>/);

	// Порядок разделов фиксирован, пустые пропускаются, вышедшие — по версии и не больше recent
	const groups = groupRoadmap(items, 1);
	assert.deepEqual(groups.map((g) => g.status.id), ['in-progress', 'idea', 'released']);
	assert.deepEqual(groups[2].items.map((i) => i.id), ['d']);
});

test('ошибки формата перечисляются понятным текстом', () => {
	const items = parseRoadmap(`
- id: a
  title: Раз
  status: maybe
- id: a
  title: Два
  status: released
- id: b
  title: Три
  status: planned
  release: 1.0.0-beta.5
- id: c
  status: released
  release: 9.9.9
  feature: nope
  themes: [dtf1999]
`);
	assert.deepEqual(roadmapProblems(items, known), [
		'a: неизвестный статус «maybe»',
		'a: id повторяется',
		'a: у released нужна release',
		'b: release бывает только у released',
		'c: нет title',
		'c: нет версии 9.9.9',
		'c: нет функции nope',
		'c: неизвестная метка dtf1999'
	]);
});
