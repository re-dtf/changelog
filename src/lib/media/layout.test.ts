import { test } from 'node:test';
import assert from 'node:assert/strict';
import { focusLayout, pointIn } from './layout.ts';

test('карточка «фокуса» держит пропорции области и не выходит за подложку', () => {
	const frame = { width: 780, height: 1688 };
	for (const anchor of [
		{ x: 5, y: 10, w: 74, h: 5 },
		{ x: 90, y: 92, w: 8, h: 6 },
		{ x: 40, y: 40, w: 20, h: 40 }
	]) {
		const { lens, region } = focusLayout(anchor, frame, 16 / 10);
		assert.ok(lens.x >= 3 && lens.y >= 3 && lens.x + lens.w <= 97 && lens.y + lens.h <= 97, JSON.stringify(lens));
		const regionAspect = (region.w * frame.width) / (region.h * frame.height);
		assert.ok(Math.abs((lens.w * 16) / (lens.h * 10) - regionAspect) < 1e-9);
		assert.ok(region.x <= anchor.x && region.x + region.w >= Math.min(100, anchor.x + anchor.w));
	}
});

test('номера подсказок попадают в карточку, даже если их якоря далеко от главного', () => {
	const main = { x: 4, y: 85, w: 92, h: 5 };
	const mark = { x: 52, y: 29, w: 27, h: 2 };
	const { region } = focusLayout(main, { width: 780, height: 1688 }, 16 / 10, [mark]);
	const p = pointIn(region, mark);
	assert.ok(p.y > 4 && p.y < 96 && p.x > 4 && p.x < 96, JSON.stringify(p));
});
