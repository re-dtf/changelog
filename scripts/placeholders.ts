/*
 * Заглушки медиа для витрины, пока нет настоящих рендеров (этап 3): `npm run placeholders -- [slug…]`.
 * Читает media из content/features/<slug>/index.md и рисует для каждого снимка схематичный «скелет» интерфейса:
 * серые полосы вместо текста, кружки вместо аватарок, акцентные плашки на местах якорей. Кладёт файлы с теми же
 * именами и размерами, что даст съёмка, и capture.json с `placeholder: true`. Снимки, у которых capture.json уже
 * без этой метки (настоящая съёмка), не трогает.
 * Нужны системные ImageMagick (`magick`, SVG → AVIF/WebP) и ffmpeg (ролики)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { anchorsOf, mediaPath, parseFeature, shotsOf, type Capture, type Device, type Rect, type Scheme } from '../src/lib/feature.ts';

type Box = [x: number, y: number, w: number, h: number];

/** Логический размер кадра; файлы — вдвое больше (DPR 2) */
const SIZES: Record<Device, [number, number]> = { desktop: [1440, 900], mobile: [390, 844], any: [600, 400] };
const SCALE = 2;

/** Места, куда встают якоря снимка по порядку: рядом друг с другом, чтобы «фокус» и подсказки смотрелись как настоящие */
const SLOTS: Record<Device, Box[]> = {
	desktop: [[344, 44, 320, 52], [536, 55, 86, 20], [344, 48, 32, 32], [356, 414, 110, 28], [1050, 92, 300, 36]],
	mobile: [[20, 84, 290, 44], [218, 95, 72, 18], [22, 92, 28, 28], [28, 384, 90, 24], [70, 766, 250, 52]],
	any: [[40, 312, 520, 48], [52, 320, 120, 32], [196, 320, 120, 32], [340, 320, 200, 32], [40, 40, 300, 40]]
};

const PALETTE = {
	light: { bg: '#f3f3f5', card: '#ffffff', bar: '#e3e3e8', soft: '#ececf0', accent: '#1c71d8', tint: '#dbe8f8', edge: '#e6e6ea' },
	dark: { bg: '#1e1e20', card: '#2c2c2e', bar: '#3c3c40', soft: '#343437', accent: '#78aeed', tint: '#2c3d52', edge: '#38383b' }
};

function skeleton(device: Device, scheme: Scheme, variant: 'a' | 'b', seed: number, slots: Box[]): string {
	const c = PALETTE[scheme];
	const [W, H] = SIZES[device];
	const out: string[] = [];
	const rnd = (i: number) => ((Math.sin(seed * 97 + i * 13.7) + 1) / 2) * 0.35 + 0.65;
	const rect = (x: number, y: number, w: number, h: number, fill: string, r = Math.min(h / 2, 10)) =>
		out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`);
	const circle = (x: number, y: number, r: number, fill: string) => out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`);

	// Карточка поста: шапка с аватаркой, заголовок, строки текста, картинка, строка действий
	const post = (x: number, y: number, w: number, k: number, media: number) => {
		rect(x, y, w, 120 + media + 96, c.card, 16);
		circle(x + 32, y + 32, 16, c.bar);
		rect(x + 58, y + 20, 140 * rnd(k), 13, c.bar);
		rect(x + 58, y + 40, 80, 9, c.soft);
		rect(x + 24, y + 68, (w - 48) * rnd(k + 1), 18, c.bar);
		rect(x + 24, y + 94, (w - 48) * 0.6 * rnd(k + 2), 18, c.bar);
		for (let i = 0; i < 3; i++) rect(x + 24, y + 126 + i * 18, (w - 48) * (i === 2 ? 0.55 : 0.95) * rnd(k + 3 + i), 9, c.soft);
		if (media) rect(x + 24, y + 186, w - 48, media - 20, variant === 'b' ? c.tint : c.soft, 12);
		const ay = y + 120 + media + 60;
		for (let i = 0; i < 4; i++) rect(x + 24 + i * 76, ay, 60, 22, c.soft, 11);
	};

	if (device === 'desktop') {
		rect(0, 0, W, H, c.bg, 0);
		rect(32, 32, 116, 22, c.accent, 6);
		for (let i = 0; i < 7; i++) {
			circle(44, 104 + i * 44, 9, i === 0 ? c.accent : c.bar);
			rect(64, 98 + i * 44, 130 * rnd(i + 20), 12, i === 0 ? c.bar : c.soft);
		}
		post(330, 32, 660, 1, 200);
		post(330, 468, 660, 9, 240);
		rect(1030, 32, 350, 300, c.card, 16);
		rect(1054, 56, 120, 14, c.bar);
		for (let i = 0; i < 5; i++) rect(1054, 98 + i * 44, 280 * rnd(i + 30), 11, c.soft);
	} else if (device === 'mobile') {
		rect(0, 0, W, H, c.bg, 0);
		rect(16, 18, 84, 20, c.accent, 6);
		circle(W - 32, 28, 14, c.bar);
		post(12, 72, W - 24, 1, 150);
		post(12, 470, W - 24, 9, 180);
		rect(70, 766, 250, 52, c.card, 26);
		for (let i = 0; i < 5; i++) circle(104 + i * 46, 792, 11, i === 0 ? c.accent : c.bar);
	} else {
		// Компонент снимается на прозрачном фоне
		rect(20, 20, W - 40, H - 40, c.card, 16);
		post(20, 20, W - 40, 1, 0);
	}

	// Акцентные плашки на местах якорей; первое место — область вокруг остальных, его не закрашиваем
	if (variant === 'b')
		for (const [i, [x, y, w, h]] of slots.entries()) {
			if (i === 0 && slots.length > 1) continue;
			rect(x, y, w, h, c.tint, Math.min(h / 2, 12));
			rect(x + 10, y + h / 2 - 3, Math.max(8, w - 20) * 0.7, 6, c.accent, 3);
		}

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W} ${H}">${out.join('')}</svg>`;
}

const percent = ([x, y, w, h]: Box, [W, H]: [number, number]): Rect => {
	const round = (n: number) => Math.round(n * 10) / 10;
	return { x: round((x / W) * 100), y: round((y / H) * 100), w: round((w / W) * 100), h: round((h / H) * 100) };
};

const hash = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7);
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });

const root = join(import.meta.dirname, '..');
const wanted = process.argv.slice(2);
const slugs = wanted.length ? wanted : readdirSync(join(root, 'content/features'));
const temp = mkdtempSync(join(tmpdir(), 'redtf-placeholders-'));

try {
	for (const slug of slugs) {
		const feature = parseFeature(slug, readFileSync(join(root, 'content/features', slug, 'index.md'), 'utf8'));
		const dir = join(root, 'static/media', slug);
		const capturePath = join(dir, 'capture.json');
		if (existsSync(capturePath) && !JSON.parse(readFileSync(capturePath, 'utf8')).placeholder) {
			console.log(`${slug}: настоящая съёмка, пропускаю`);
			continue;
		}
		mkdirSync(dir, { recursive: true });
		const capture: Capture = { placeholder: true, shots: {} };

		// Снимок → устройства, ролик ли, якоря по порядку и вид: «до» в сравнении — без акцентов
		const plan = new Map<string, { devices: Set<Device>; video: boolean; anchors: string[]; anchorDevice?: Device; variant: 'a' | 'b' }>();
		for (const item of feature.media)
			for (const { shot, device, video } of shotsOf(item)) {
				const entry = plan.get(shot) ?? { devices: new Set(), video: false, anchors: [], variant: 'b' as const };
				entry.devices.add(device);
				entry.video ||= !!video;
				if (item.kind === 'compare' && shot === item.before) entry.variant = 'a';
				for (const anchor of anchorsOf(item)) {
					if (!entry.anchors.includes(anchor)) entry.anchors.push(anchor);
					entry.anchorDevice = device;
				}
				plan.set(shot, entry);
			}

		for (const [shot, { devices, video, anchors, anchorDevice, variant }] of plan) {
			const seed = hash(shot);
			const info: Capture['shots'][string] = { variants: {} };
			for (const device of devices) {
				const slots = SLOTS[device].slice(0, Math.max(anchors.length, 2));
				for (const scheme of ['light', 'dark'] as Scheme[]) {
					const [W, H] = SIZES[device];
					info.variants[`${scheme}.${device}`] = { width: W * SCALE, height: H * SCALE };
					const out = (ext: string) => join(root, 'static', mediaPath(slug, shot, scheme, device, ext));
					const svg = (v: 'a' | 'b') => {
						const file = join(temp, `${shot}.${scheme}.${device}.${v}.svg`);
						writeFileSync(file, skeleton(device, scheme, v, seed, slots));
						return file;
					};
					// Кадр ролика — непрозрачный, на цвете фона
					const png = (v: 'a' | 'b') => {
						const file = svg(v).replace(/svg$/, 'png');
						run('magick', ['-background', PALETTE[scheme].bg, file.replace(/png$/, 'svg'), '-flatten', file]);
						return file;
					};
					if (video) {
						// Ролик: кадр без акцентов → с акцентами → обратно, плавной сменой; 30 кадров в секунду
						const a = png('a');
						const b = png('b');
						const inputs = ['-loop', '1', '-t', '2', '-i', a, '-loop', '1', '-t', '2', '-i', b, '-loop', '1', '-t', '1', '-i', a];
						const filter = '[0][1]xfade=fade:duration=0.4:offset=1.6[x];[x][2]xfade=fade:duration=0.4:offset=3.2,fps=30,format=yuv420p';
						run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-an', '-c:v', 'libx264', '-crf', '28', '-movflags', '+faststart', out('mp4')]);
						run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-an', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', out('webm')]);
						run('magick', [a, '-quality', '80', out('poster.webp')]);
					} else {
						const file = svg(variant);
						run('magick', ['-background', 'none', file, '-quality', '80', out('webp')]);
						run('magick', ['-background', 'none', file, '-quality', '50', out('avif')]);
					}
				}
				if (device === anchorDevice)
					info.anchors = Object.fromEntries(anchors.map((name, i) => [name, percent(SLOTS[device][i], SIZES[device])]));
			}
			capture.shots[shot] = info;
		}

		writeFileSync(capturePath, JSON.stringify(capture, null, '\t') + '\n');
		console.log(`${slug}: ${plan.size} снимков`);
	}
} finally {
	rmSync(temp, { recursive: true, force: true });
}
