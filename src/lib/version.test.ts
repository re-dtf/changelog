import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, isHotfix, nextVersion } from './version.ts';

test('версии сортируются по semver', () => {
	const sorted = ['1.0.0', '1.0.0-beta.10', '0.9.0', '1.0.0-alpha.14', '1.0.0-beta.2', '1.0.1-beta.1'].sort(compareVersions);
	assert.deepEqual(sorted, ['0.9.0', '1.0.0-alpha.14', '1.0.0-beta.2', '1.0.0-beta.10', '1.0.0', '1.0.1-beta.1']);
});

test('следующая версия: номер суффикса или патча на единицу больше', () => {
	assert.equal(nextVersion('1.0.0-beta.5'), '1.0.0-beta.6');
	assert.equal(nextVersion('1.0.0-beta.9'), '1.0.0-beta.10');
	assert.equal(nextVersion('1.2.3'), '1.2.4');
});

test('хотфиксы определяются по номеру версии', () => {
	assert.equal(isHotfix('1.0.0-beta.6.hotfix.1'), true);
	assert.equal(isHotfix('1.0.0-hotfix.2'), true);
	assert.equal(isHotfix('1.0.0-beta.6'), false);
	assert.equal(isHotfix('1.0.0'), false);
});
