import type { Rect } from '../feature.ts';

/*
 * Раскладка «фокуса»: весь снимок уменьшен по центру подложки, а область вокруг якоря увеличена в карточке поверх.
 * Всё в процентах, поэтому рисуется чистым CSS и тянется вместе с подложкой.
 * `backdrop` и `lens` — в процентах подложки, `region` — в процентах кадра (что показывает карточка)
 */
export interface FocusLayout {
	backdrop: Rect;
	lens: Rect;
	region: Rect;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * `frame` — размер снимка, `plate` — соотношение сторон подложки (ширина / высота). `marks` — якоря подсказок:
 * область растягивается так, чтобы все номера попали в карточку, а не прижимались к её краю
 */
export function focusLayout(main: Rect, frame: { width: number; height: number }, plate: number, marks: Rect[] = []): FocusLayout {
	const all = [main, ...marks];
	const left = Math.min(...all.map((r) => r.x));
	const top = Math.min(...all.map((r) => r.y));
	const anchor = { x: left, y: top, w: Math.max(...all.map((r) => r.x + r.w)) - left, h: Math.max(...all.map((r) => r.y + r.h)) - top };
	const shot = frame.width / frame.height;
	const fit = 86;
	const backdrop =
		shot >= plate
			? { w: fit, h: (fit * plate) / shot }
			: { w: (fit * shot) / plate, h: fit };

	// Поля вокруг якоря — 6% кадра с каждой стороны
	const x = clamp(anchor.x - 6, 0, 100);
	const y = clamp(anchor.y - 6, 0, 100);
	const region = { x, y, w: clamp(anchor.x + anchor.w + 6, 0, 100) - x, h: clamp(anchor.y + anchor.h + 6, 0, 100) - y };

	// Карточка сохраняет пропорции области: не шире 62% и не выше 80% подложки
	const aspect = (region.w * frame.width) / (region.h * frame.height);
	let w = 62;
	let h = (w * plate) / aspect;
	if (h > 80) [w, h] = [(80 * aspect) / plate, 80];

	// Стоит над якорем на уменьшенном снимке, но не вылезает за края
	const bx = (100 - backdrop.w) / 2;
	const by = (100 - backdrop.h) / 2;
	const cx = bx + ((anchor.x + anchor.w / 2) / 100) * backdrop.w;
	const cy = by + ((anchor.y + anchor.h / 2) / 100) * backdrop.h;

	return {
		backdrop: { x: bx, y: by, ...backdrop },
		lens: { x: clamp(cx - w / 2, 3, 97 - w), y: clamp(cy - h / 2, 3, 97 - h), w, h },
		region
	};
}

/** Где стоит номер подсказки, в процентах области карточки: сразу справа от якоря, чтобы не закрывать текст */
export function pointIn(region: Rect, anchor: Rect): { x: number; y: number } {
	return {
		x: clamp(((anchor.x + anchor.w + 3 - region.x) / region.w) * 100, 4, 96),
		y: clamp(((anchor.y + anchor.h / 2 - region.y) / region.h) * 100, 4, 96)
	};
}
