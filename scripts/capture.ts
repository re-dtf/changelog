/*
 * Съёмка витрины (этап 3): `npm run capture -- [снимок…] [--feature <slug>…] [--releases] [--all] [--app ../reDTF] [--url http://localhost:5191]`.
 *
 * Клиент рисует сцены по адресу /showcase/<снимок> (src/showcase в клиенте, только в сборке с VITE_SHOWCASE=1).
 * Скрипт собирает клиент с этим флагом и поднимает его на порту 5190 (или берёт уже запущенный по --url), открывает
 * каждую сцену в Playwright во всех нужных вариантах — свет и тьма, телефон и десктоп — и кладёт кадры и ролики
 * в static/media/<slug>/ вместе с capture.json. Какие снимки, устройства и якоря нужны, берётся из поля media функций.
 *
 * Кадры: PNG из браузера → AVIF и WebP (ImageMagick). Ролики снимаются покадрово: часы страницы и все анимации
 * стоят, скрипт сам двигает время на 1/FPS и делает снимок, поэтому ролик ровный на любой машине. Кадры → MP4 и WebM (ffmpeg).
 * Наружу пускаются только картинки с CDN DTF (стандартные аватарки и иконки тем), остальные запросы обрываются
 * и перечисляются в конце
 */
import { execFileSync, execSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { anchorsOf, mediaPath, parseFeature, shotsOf, type Capture, type Device, type Rect, type Scheme } from '../src/lib/feature.ts';

/** Шаг и сцена — как в src/showcase/types.ts клиента (то, что скрипт из них читает) */
type Step =
	| { do: 'click' | 'rightclick' | 'hover' | 'longpress'; target: string }
	| { do: 'attach'; target: string; files: string[] }
	| { do: 'type'; text: string }
	| { do: 'press'; key: string }
	| { do: 'scroll'; px?: number; target?: string }
	| { do: 'wait'; ms: number };
interface Scene {
	anchors?: Record<string, string>;
	setup?: Step[];
	video?: Step[];
	clip?: string;
	pad?: number;
	stack?: { anchor: string }[];
}
type Shot = { width: number; height: number; anchors: Record<string, Rect>; chrome?: string };

const VIEWPORTS: Record<Device, { width: number; height: number }> = {
	// Широкий монитор 16:9: в рамке браузера на сайте окно занимает почти весь кадр
	desktop: { width: 1600, height: 900 },
	// Pixel 5: 1080 × 2340 при плотности 2,75
	mobile: { width: 393, height: 851 },
	any: { width: 600, height: 900 }
};
const SCALE = 2;
/**
 * Системные панели Android 16 на Pixel 5: строка состояния высотой до низа выреза камеры и полоска жестов. Клиент
 * получает их как безопасные зоны (env(safe-area-inset-*)), как в приложении, а сами панели скрипт рисует поверх кадра
 */
const SYSTEM_BARS = { top: 52, bottom: 24 };
const FPS = 30;
/** Часы страницы во всех кадрах: «2 часа назад» одинаково */
const NOW = new Date('2026-11-20T12:00:00+03:00');
const BUDGET = { still: 300 * 1024, video: 3 * 1024 * 1024 };
const SCHEMES: Scheme[] = ['light', 'dark'];

const root = join(import.meta.dirname, '..');

// Аргументы
const argv = process.argv.slice(2);
const option = (name: string) => {
	const values: string[] = [];
	for (let i = argv.indexOf(name); i >= 0; i = argv.indexOf(name, i + 1)) values.push(argv[i + 1]);
	return values;
};
const app = resolve(root, option('--app')[0] ?? '../reDTF');
const external = option('--url')[0];
const onlyFeatures = option('--feature');
const onlyShots = argv.filter((arg, i) => !arg.startsWith('--') && !argv[i - 1]?.startsWith('--'));
const releasesToo = argv.includes('--releases');
if (!argv.includes('--all') && !onlyFeatures.length && !onlyShots.length && !releasesToo) {
	console.error('Что снимать: имена снимков, --feature <slug>, --releases или --all');
	process.exit(1);
}

// План: функция → снимок → устройства, ролик ли, якоря
interface Plan {
	devices: Set<Device>;
	video: boolean;
	anchors: string[];
	anchorDevice?: Device;
}
const plans = new Map<string, Map<string, Plan>>();
/** Все снимки папки, даже не выбранные сейчас: по ним видно, остались ли заглушки */
const allShots = new Map<string, Set<string>>();
// Иллюстрации пунктов версий: строки `![подпись](shot:<снимок>@<устройство>)` в content/releases — папка media/releases
const RELEASE_SHOT = /^\s*!\[[^\]]*\]\(shot:([\w-]+)(?:@(desktop|mobile|any))?\)\s*$/gm;
const releaseShots = readdirSync(join(root, 'content/releases')).flatMap((file) =>
	[...readFileSync(join(root, 'content/releases', file), 'utf8').matchAll(RELEASE_SHOT)].map((m) => ({ shot: m[1], device: (m[2] ?? 'any') as Device }))
);
const sources: { slug: string; shots: { shot: string; device: Device; video?: boolean; anchors?: string[] }[] }[] = [
	...readdirSync(join(root, 'content/features'))
		.filter((slug) => existsSync(join(root, 'content/features', slug, 'index.md')))
		.map((slug) => ({
			slug,
			shots: parseFeature(slug, readFileSync(join(root, 'content/features', slug, 'index.md'), 'utf8')).media.flatMap((item) =>
				shotsOf(item).map((s) => ({ ...s, anchors: anchorsOf(item) }))
			)
		})),
	{ slug: 'releases', shots: releaseShots }
];
for (const { slug, shots: wanted } of sources) {
	allShots.set(slug, new Set(wanted.map((s) => s.shot)));
	const picked = argv.includes('--all') || onlyShots.length > 0 || (slug === 'releases' ? releasesToo : onlyFeatures.includes(slug));
	if (!picked) continue;
	const shots = new Map<string, Plan>();
	for (const { shot, device, video, anchors = [] } of wanted) {
		if (onlyShots.length && !onlyShots.includes(shot)) continue;
		const plan = shots.get(shot) ?? { devices: new Set(), video: false, anchors: [] };
		plan.devices.add(device);
		plan.video ||= !!video;
		for (const anchor of anchors) {
			if (!plan.anchors.includes(anchor)) plan.anchors.push(anchor);
			plan.anchorDevice = device;
		}
		shots.set(shot, plan);
	}
	if (shots.size) plans.set(slug, shots);
}
if (!plans.size) {
	console.error('Таких снимков нет ни у одной функции и ни в одной версии');
	process.exit(1);
}

const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });
const temp = mkdtempSync(join(tmpdir(), 'redtf-capture-'));
let server: ChildProcess | undefined;
let browser: Browser | undefined;
const blocked = new Set<string>();

/** Клиент с витриной: своя сборка и её просмотр, если не дан адрес запущенного */
async function startApp(): Promise<string> {
	if (external) return external.replace(/\/$/, '');
	console.log(`Сборка клиента с витриной: ${app}`);
	execSync('npm run build', { cwd: app, stdio: 'inherit', env: { ...process.env, VITE_SHOWCASE: '1' } });
	const port = 5190;
	server = spawn(`npx vite preview --port ${port} --strictPort`, { cwd: app, shell: true, stdio: 'ignore' });
	const url = `http://localhost:${port}`;
	for (let i = 0; i < 100; i++) {
		try {
			if ((await fetch(url)).ok) return url;
		} catch {}
		await new Promise((done) => setTimeout(done, 300));
	}
	throw new Error('Клиент не поднялся на порту 5190');
}

function stopApp() {
	if (!server?.pid) return;
	// npx под Windows запускает дерево процессов: обычный kill оставил бы сервер висеть на порту
	if (process.platform === 'win32') execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
	else server.kill();
}

const CDN = 'https://leonardo.osnova.io/';
/**
 * Образец редактора настроек клиент берёт не из фасада, а там видео-аватарка настоящего пользователя и картинка
 * настоящего поста: вместо них — стандартная аватарка DTF (без видео) и своя картинка из сцен. Заглушку «нет аватарки»
 * у автора без аватарки CDN в размере 64×64 не отдаёт: её тоже заменяет стандартная аватарка
 */
const AVATAR_SWAPS: Record<string, string> = {
	'2c0f22a9-aad0-5a5d-92f0-d743a9931e14': '2b1829fb-5f49-494f-b193-7a4257bde6f0',
	'04ee6149-5c89-5a20-846d-be172c424736': '13558db6-4c45-4923-85c3-559210cebd59'
};
const SAMPLE_IMAGE = '1161d1cf-d4de-5d1b-9aef-84adbd77d04b';

async function newContext(device: Device, scheme: Scheme): Promise<BrowserContext> {
	const mobile = device === 'mobile';
	const context = await browser!.newContext({
		viewport: VIEWPORTS[device],
		deviceScaleFactor: SCALE,
		isMobile: mobile,
		hasTouch: mobile,
		colorScheme: scheme,
		reducedMotion: 'no-preference',
		locale: 'ru-RU',
		timezoneId: 'Europe/Moscow'
	});
	// Чистый браузер: приветствие первого входа считается пройденным, остальное сцена ставит предпросмотром
	await context.addInitScript(() => localStorage.setItem('redtf:setup:completed', JSON.stringify({ v: 1, d: true })));
	// Наружу — только картинки с CDN DTF: стандартные аватарки людей и иконки тем. Остальное обрывается и попадает в отчёт
	await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => {
		const url = route.request().url();
		if (!url.startsWith(CDN)) {
			blocked.add(url);
			return route.abort();
		}
		const uuid = url.slice(CDN.length).split('/')[0];
		if (AVATAR_SWAPS[uuid])
			return /format\/(mp4|webm)/.test(url) ? route.fulfill({ status: 404 }) : route.continue({ url: url.replace(uuid, AVATAR_SWAPS[uuid]) });
		if (url.includes(SAMPLE_IMAGE)) return route.fulfill({ body: readFileSync(join(app, 'src/showcase/assets/cave.webp')), contentType: 'image/webp' });
		return route.continue();
	});
	await context.clock.install({ time: NOW });
	return context;
}

// Полосы прокрутки, курсор ввода и подсветка нажатия в кадре не нужны. Палец и указатель в роликах рисует сам скрипт
const STYLE = `
	*, *::before, *::after { caret-color: transparent !important; scrollbar-width: none !important; -webkit-tap-highlight-color: transparent !important; }
	::-webkit-scrollbar { display: none !important; }
	#showcase-pointer { position: fixed; z-index: 2147483647; pointer-events: none; left: 0; top: 0; transition: none; }
	#showcase-pointer[data-showcase-touch] { width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
		background: rgb(255 255 255 / .35); border: 2px solid rgb(255 255 255 / .9); box-shadow: 0 2px 10px rgb(0 0 0 / .3); }
	#showcase-pointer svg { display: block; filter: drop-shadow(0 1px 2px rgb(0 0 0 / .35)); }
`;

async function open(page: Page, base: string, shot: string, device: Device, scheme: Scheme, variant = 0): Promise<Scene> {
	if (shot === 'push-notifications') {
		// В headless Chromium разрешение может читаться как denied даже после grantPermissions.
		await page.addInitScript(() => Object.defineProperty(Notification, 'permission', { value: 'default' }));
	}
	if (device === 'mobile') {
		const cdp = await page.context().newCDPSession(page);
		await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SYSTEM_BARS });
	}
	await page.goto(`${base}/showcase/${shot}?variant=${variant}`);
	await page.waitForSelector('html[data-showcase-ready]', { state: 'attached', timeout: 30_000 });
	await page.addStyleTag({ content: STYLE });
	if (device === 'mobile') await page.evaluate(systemBars, scheme);
	return page.evaluate(() => (window as unknown as { showcase: { scene: Scene } }).showcase.scene);
}

/**
 * Строка состояния и полоска жестов Android 16 поверх страницы. Приложение рисует себя под ними (edge-to-edge),
 * поэтому знаки тёмные на светлой схеме и светлые на тёмной. Часы — время сцены. Слева в строке место под вырез
 * камеры: его рисует рамка телефона на сайте
 */
function systemBars(scheme: Scheme) {
	const ink = scheme === 'light' ? '#1b1b1f' : '#f2f2f6';
	const el = document.createElement('div');
	el.id = 'showcase-system';
	el.innerHTML = `
		<div class="sb">
			<span class="sb__clock">12:00</span>
			<span class="sb__icons">
				<svg viewBox="0 0 24 24" width="17" height="17"><path d="M12 20.5.6 8.7a16.3 16.3 0 0 1 22.8 0z"/></svg>
				<svg viewBox="0 0 24 24" width="16" height="16"><path d="M2.5 21.5h19v-19z"/></svg>
				<svg viewBox="0 0 26 14" width="25" height="13"><rect x=".5" y=".5" width="22" height="13" rx="4.5" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="2.5" y="2.5" width="14" height="9" rx="2.5"/><path d="M24 4.5h.5a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5H24z" fill-opacity=".4"/></svg>
			</span>
		</div>
		<div class="gh"></div>`;
	const style = document.createElement('style');
	style.textContent = `
		#showcase-system { position: fixed; inset: 0; z-index: 2147483646; pointer-events: none; color: ${ink}; }
		#showcase-system svg { display: block; fill: currentColor; }
		#showcase-system .sb { position: absolute; top: 12px; left: 0; right: 0; height: 30px; display: flex; align-items: center;
			padding: 0 20px 0 58px; font: 500 15px/1 Roboto, system-ui, sans-serif; letter-spacing: .01em; }
		#showcase-system .sb__icons { display: flex; align-items: center; gap: 5px; margin-left: auto; }
		#showcase-system .gh { position: absolute; bottom: 8px; left: 50%; width: 108px; height: 4px; margin-left: -54px;
			border-radius: 2px; background: currentColor; opacity: .85; }`;
	el.prepend(style);
	document.documentElement.append(el);
}

/** Цвет шапки сайта на снимке компьютера: в него красится рамка браузера на сайте, как с Adaptive Tab Color */
function chromeColor(png: string): string {
	const hex = execFileSync('magick', [png, '-format', `%[hex:u.p{${(VIEWPORTS.desktop.width * SCALE) / 2},${3 * SCALE}}]`, 'info:'], { encoding: 'utf8' }).trim();
	return `#${hex.slice(0, 6).toLowerCase()}`;
}

/** Ждёт, пока анимации доиграют и загрузятся картинки (бесконечные анимации — спиннеры — не в счёт) */
async function settle(page: Page) {
	for (let i = 0; i < 40; i++) {
		const busy = await page.evaluate(
			() =>
				document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity) ||
				[...document.images].some((img) => !img.complete && img.loading !== 'lazy')
		);
		if (!busy) break;
		// CSS-анимации идут по настоящему времени, таймеры — по часам страницы: двигаем и то и другое
		await page.clock.runFor(100);
		await page.waitForTimeout(100);
	}
	await page.clock.runFor(300);
	await page.waitForTimeout(300);
}

/** `селектор >> текст` — элемент по селектору, в тексте которого есть строка (так же читает сцена в клиенте) */
function locate(page: Page, selector: string) {
	const [css, text] = selector.split(' >> ');
	const all = page.locator(css);
	return (text ? all.filter({ hasText: text }) : all).first();
}

async function center(page: Page, selector: string) {
	const box = await locate(page, selector).boundingBox();
	if (!box) throw new Error(`Нет элемента ${selector}`);
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Удержание пальцем: touchstart, время, touchend. Время двигает `wait` — часами или кадрами ролика */
async function longpress(page: Page, at: { x: number; y: number }, wait: (ms: number) => Promise<void>) {
	const cdp = await page.context().newCDPSession(page);
	const point = [{ x: at.x, y: at.y }];
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point });
	await wait(650);
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await cdp.detach();
}

/** Шаги подготовки кадра: без указателя, время идёт часами страницы */
async function prepare(page: Page, steps: Step[] = []) {
	for (const step of steps) {
		switch (step.do) {
			case 'click':
				await locate(page, step.target).click();
				break;
			case 'rightclick':
				await locate(page, step.target).click({ button: 'right' });
				break;
			case 'hover':
				await locate(page, step.target).hover();
				break;
			case 'longpress':
				await longpress(page, await center(page, step.target), (ms) => page.clock.runFor(ms));
				break;
			case 'attach':
				await locate(page, step.target).setInputFiles(step.files.map((f) => join(app, 'src/showcase', f)));
				break;
			case 'type':
				await page.keyboard.type(step.text);
				break;
			case 'press':
				await page.keyboard.press(step.key);
				break;
			case 'scroll':
				await scroll(page, step);
				break;
			case 'wait':
				await page.clock.runFor(step.ms);
				break;
		}
		await settle(page);
	}
	await blur(page);
}

/** Меню и окна ставят фокус на первую кнопку, и браузер рисует рамку как от клавиатуры. Поле ввода фокус сохраняет */
function blur(page: Page) {
	return page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		if (el && !el.matches('input, textarea, [contenteditable]:not([contenteditable="false"])')) el.blur();
	});
}

function scroll(page: Page, step: { px?: number; target?: string }) {
	return page.evaluate(({ px, target }) => {
		if (target) document.querySelector(target)?.scrollIntoView({ block: 'start', behavior: 'instant' });
		if (px) scrollBy({ top: px, behavior: 'instant' });
	}, step);
}

/** Якоря в процентах от кадра; `frame` — прямоугольник кадра в координатах окна */
async function anchorsIn(page: Page, frame: { x: number; y: number; width: number; height: number }): Promise<Record<string, Rect>> {
	const boxes = await page.evaluate(() => {
		(window as unknown as { showcase: { mark(): void } }).showcase.mark();
		return [...document.querySelectorAll<HTMLElement>('[data-showcase-anchor]')].map((el) => {
			const r = el.getBoundingClientRect();
			return { name: el.dataset.showcaseAnchor!, x: r.x, y: r.y, w: r.width, h: r.height };
		});
	});
	const round = (n: number) => Math.round(n * 10) / 10;
	return Object.fromEntries(
		boxes.map((b) => [
			b.name,
			{ x: round(((b.x - frame.x) / frame.width) * 100), y: round(((b.y - frame.y) / frame.height) * 100), w: round((b.w / frame.width) * 100), h: round((b.h / frame.height) * 100) }
		])
	);
}

/** Кадр: окно целиком или элемент `clip` на прозрачном фоне */
async function still(page: Page, scene: Scene, file: string): Promise<Shot> {
	await prepare(page, scene.setup);
	const frame = scene.clip ? await clipBox(page, scene.clip, scene.pad) : { x: 0, y: 0, ...page.viewportSize()! };
	await page.screenshot({ path: file, ...(scene.clip ? { clip: frame, omitBackground: true } : {}) });
	const anchors = await anchorsIn(page, frame);
	// Якорь с тем же селектором, что и clip, — весь кадр
	for (const [name, selector] of Object.entries(scene.anchors ?? {})) if (selector === scene.clip) anchors[name] = { x: 0, y: 0, w: 100, h: 100 };
	return { width: Math.round(frame.width * SCALE), height: Math.round(frame.height * SCALE), anchors };
}

/**
 * Область `clip`: объединение первых совпадений каждой части списка селекторов (части, которых нет на странице, пропускаются).
 * `pad` — поля вокруг в CSS-пикселях; отрицательные срезают край, чтобы у меню со скруглением не просвечивала страница
 */
async function clipBox(page: Page, selector: string, pad = 0) {
	const boxes = [];
	for (const part of selector.split(',')) {
		const box = (await locate(page, part.trim()).count()) ? await locate(page, part.trim()).boundingBox() : null;
		if (box) boxes.push(box);
	}
	if (!boxes.length) throw new Error(`Нет элемента ${selector}`);
	const view = page.viewportSize()!;
	const x = Math.max(0, Math.ceil(Math.min(...boxes.map((b) => b.x)) - pad));
	const y = Math.max(0, Math.ceil(Math.min(...boxes.map((b) => b.y)) - pad));
	const right = Math.min(view.width, Math.floor(Math.max(...boxes.map((b) => b.x + b.width)) + pad));
	const bottom = Math.min(view.height, Math.floor(Math.max(...boxes.map((b) => b.y + b.height)) + pad));
	return { x, y, width: right - x, height: bottom - y };
}

/**
 * Ролик покадрово. Часы страницы на паузе, все анимации тоже: перед каждым кадром скрипт ставит им время сам
 * (от момента, когда анимация появилась) и доигрывает закончившиеся, затем двигает часы на 1/FPS. Указатель — свой
 * элемент поверх страницы: стрелка на компьютере, кружок пальца на телефоне
 */
async function video(page: Page, scene: Scene, device: Device, dir: string): Promise<Shot> {
	await prepare(page, scene.setup);
	const touch = device === 'mobile';
	await page.clock.pauseAt(await page.evaluate(() => Date.now()));
	await page.evaluate((touch) => {
		const el = document.createElement('div');
		el.id = 'showcase-pointer';
		if (touch) {
			el.dataset.showcaseTouch = '';
			el.style.opacity = '0';
		} else
			el.innerHTML = '<svg width="22" height="28" viewBox="0 0 22 28"><path d="M2 2v21l5.5-5.2 3.6 8.2 3.7-1.6-3.5-8H19z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>';
		document.body.append(el);
	}, touch);

	let n = 0;
	let now = 0;
	let pointer = touch ? { x: VIEWPORTS.mobile.width / 2, y: VIEWPORTS.mobile.height * 0.7 } : { x: VIEWPORTS.desktop.width * 0.62, y: VIEWPORTS.desktop.height * 0.6 };
	const frame = async () => {
		await page.evaluate(
			({ now, pointer }) => {
				const w = window as unknown as { showcaseClock?: Map<Animation, number> };
				const starts = (w.showcaseClock ??= new Map());
				for (const a of document.getAnimations()) {
					if (a.playState === 'finished' || a.playState === 'idle') continue;
					if (!starts.has(a)) {
						starts.set(a, now - Number(a.currentTime ?? 0));
						a.pause();
					}
					const t = now - starts.get(a)!;
					const end = a.effect?.getComputedTiming().endTime;
					if (typeof end === 'number' && end !== Infinity && t >= end) a.finish();
					else a.currentTime = end === Infinity ? t % Number(a.effect?.getComputedTiming().duration || 1000) : t;
				}
				const el = document.getElementById('showcase-pointer')!;
				el.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
			},
			{ now, pointer }
		);
		await page.screenshot({ path: join(dir, `${String(n++).padStart(4, '0')}.png`) });
		await page.clock.runFor(1000 / FPS);
		now += 1000 / FPS;
	};
	const frames = async (ms: number) => {
		for (let i = 0; i < Math.round((ms * FPS) / 1000); i++) await frame();
	};
	const touchVisible = (on: boolean) => page.evaluate((on) => (document.getElementById('showcase-pointer')!.style.opacity = on ? '1' : '0'), on);
	// Указатель плавно едет к цели (ease-in-out), мышь браузера — вместе с ним: наведение срабатывает как у человека
	const moveTo = async (target: string) => {
		const to = await center(page, target);
		const from = pointer;
		const steps = Math.round(0.45 * FPS);
		if (touch) {
			pointer = to;
			await touchVisible(true);
			return;
		}
		for (let i = 1; i <= steps; i++) {
			const k = i / steps;
			const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
			pointer = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
			await page.mouse.move(pointer.x, pointer.y);
			await frame();
		}
	};

	await frames(500);
	for (const step of scene.video ?? []) {
		switch (step.do) {
			case 'hover':
				await moveTo(step.target);
				break;
			case 'click':
				await moveTo(step.target);
				if (touch) {
					await frames(150);
					await page.touchscreen.tap(pointer.x, pointer.y);
					await touchVisible(false);
				} else await page.mouse.click(pointer.x, pointer.y);
				break;
			case 'rightclick':
				await moveTo(step.target);
				await page.mouse.click(pointer.x, pointer.y, { button: 'right' });
				break;
			case 'longpress':
				await moveTo(step.target);
				await longpress(page, pointer, frames);
				await touchVisible(false);
				break;
			case 'type':
				for (const ch of step.text) {
					await page.keyboard.type(ch);
					await frames(70);
				}
				break;
			case 'press':
				await page.keyboard.press(step.key);
				break;
			case 'scroll':
				await scroll(page, step);
				break;
			case 'wait':
				await frames(step.ms);
				break;
		}
		await blur(page);
		await frame();
	}
	await frames(700);
	const viewport = page.viewportSize()!;
	return { width: viewport.width * SCALE, height: viewport.height * SCALE, anchors: {} };
}

/** Склейка по вертикали: части одной сцены с разными настройками темы. Якоря частей сдвигаются, одноимённые объединяются */
async function stacked(context: BrowserContext, base: string, shot: string, first: Scene, file: string, device: Device, scheme: Scheme): Promise<Shot> {
	const parts: { file: string; shot: Shot }[] = [];
	for (let i = 0; i < first.stack!.length; i++) {
		const page = await context.newPage();
		const scene = await open(page, base, shot, device, scheme, i);
		const part = join(temp, `${shot}.part${i}.png`);
		const result = await still(page, scene, part);
		result.anchors[first.stack![i].anchor] = { x: 0, y: 0, w: 100, h: 100 };
		parts.push({ file: part, shot: result });
		await page.close();
	}
	const width = Math.max(...parts.map((p) => p.shot.width));
	const height = parts.reduce((sum, p) => sum + p.shot.height, 0);
	run('magick', ['-background', 'none', ...parts.map((p) => p.file), '-gravity', 'west', '-append', file]);
	const anchors: Record<string, Rect> = {};
	const round = (n: number) => Math.round(n * 10) / 10;
	let top = 0;
	for (const { shot: part } of parts) {
		for (const [name, r] of Object.entries(part.anchors)) {
			const rect = {
				x: (r.x * part.width) / width,
				y: (top + (r.y * part.height) / 100) / height * 100,
				w: (r.w * part.width) / width,
				h: ((r.h * part.height) / 100 / height) * 100
			};
			const prev = anchors[name];
			if (!prev) anchors[name] = rect;
			else {
				const x = Math.min(prev.x, rect.x);
				const y = Math.min(prev.y, rect.y);
				anchors[name] = { x, y, w: Math.max(prev.x + prev.w, rect.x + rect.w) - x, h: Math.max(prev.y + prev.h, rect.y + rect.h) - y };
			}
		}
		top += part.height;
	}
	for (const r of Object.values(anchors)) for (const key of ['x', 'y', 'w', 'h'] as const) r[key] = round(r[key]);
	return { width, height, anchors };
}

function encodeStill(png: string, out: (ext: string) => string) {
	run('magick', [png, '-quality', '80', out('webp')]);
	run('magick', [png, '-quality', '55', out('avif')]);
}

function encodeVideo(dir: string, out: (ext: string) => string) {
	const input = ['-framerate', String(FPS), '-i', join(dir, '%04d.png')];
	// Чётные размеры для yuv420p
	const vf = 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p';
	run('ffmpeg', ['-y', '-v', 'error', ...input, '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', out('mp4')]);
	run('ffmpeg', ['-y', '-v', 'error', ...input, '-vf', vf, '-an', '-c:v', 'libvpx-vp9', '-crf', '38', '-b:v', '0', '-row-mt', '1', out('webm')]);
	run('magick', [join(dir, '0000.png'), '-quality', '80', out('poster.webp')]);
}

function appInfo() {
	const git = (args: string) => {
		try {
			return execSync(`git ${args}`, { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
		} catch {
			return undefined;
		}
	};
	return { commit: git('rev-parse --short HEAD'), version: git('describe --tags --abbrev=0')?.replace(/^v/, '') };
}

try {
	const base = await startApp();
	browser = await chromium.launch();
	const oversize: string[] = [];

	for (const [slug, shots] of plans) {
		const dir = join(root, 'static/media', slug);
		mkdirSync(dir, { recursive: true });
		const capturePath = join(dir, 'capture.json');
		const previous: Capture | undefined = existsSync(capturePath) ? JSON.parse(readFileSync(capturePath, 'utf8')) : undefined;
		const complete = [...allShots.get(slug)!].every((shot) => shots.has(shot));
		const capture: Capture & { app?: unknown; capturedAt?: string } = {
			...(previous?.placeholder && !complete ? { placeholder: true } : {}),
			app: appInfo(),
			capturedAt: new Date().toISOString().slice(0, 10),
			shots: { ...previous?.shots }
		};

		for (const [shot, plan] of shots) {
			const info: Capture['shots'][string] = { variants: {} };
			for (const device of plan.devices)
				for (const scheme of SCHEMES) {
					const label = `${slug}/${shot}.${scheme}.${device}`;
					const out = (ext: string) => join(root, 'static', mediaPath(slug, shot, scheme, device, ext));
					const context = await newContext(device, scheme);
					try {
						const page = await context.newPage();
						page.on('pageerror', (e) => console.warn(`  ${label}: ошибка страницы: ${e.message}`));
						const scene = await open(page, base, shot, device, scheme);
						let result: Shot;
						if (plan.video) {
							const frames = mkdtempSync(join(temp, `${shot}-`));
							result = await video(page, scene, device, frames);
							if (device === 'desktop') result.chrome = chromeColor(join(frames, '0000.png'));
							encodeVideo(frames, out);
							rmSync(frames, { recursive: true, force: true });
						} else {
							const png = join(temp, `${shot}.${scheme}.${device}.png`);
							result = scene.stack ? await stacked(context, base, shot, scene, png, device, scheme) : await still(page, scene, png);
							if (device === 'desktop' && !scene.clip) result.chrome = chromeColor(png);
							encodeStill(png, out);
						}
						info.variants[`${scheme}.${device}`] = { width: result.width, height: result.height, ...(result.chrome ? { chrome: result.chrome } : {}) };
						if (device === plan.anchorDevice && scheme === 'light') {
							const missing = plan.anchors.filter((name) => !result.anchors[name]);
							if (missing.length) throw new Error(`нет якорей ${missing.join(', ')}`);
							info.anchors = Object.fromEntries(plan.anchors.map((name) => [name, result.anchors[name]]));
						}
						for (const ext of plan.video ? ['mp4', 'webm'] : ['avif', 'webp']) {
							const size = statSync(out(ext)).size;
							if (size > (plan.video ? BUDGET.video : BUDGET.still)) oversize.push(`${mediaPath(slug, shot, scheme, device, ext)} — ${Math.round(size / 1024)} КБ`);
						}
						console.log(`  ${label}`);
					} finally {
						await context.close();
					}
				}
			capture.shots[shot] = info;
		}

		writeFileSync(capturePath, JSON.stringify(capture, null, '\t') + '\n');
		console.log(`${slug}: ${shots.size} снимков`);
	}

	if (oversize.length) console.warn(`\nБольше бюджета (кадр ${BUDGET.still / 1024} КБ, ролик ${BUDGET.video / 1024 / 1024} МБ):\n  ${oversize.join('\n  ')}`);
	if (blocked.size) console.warn(`\nОборваны внешние запросы:\n  ${[...blocked].join('\n  ')}`);
} finally {
	await browser?.close();
	stopApp();
	rmSync(temp, { recursive: true, force: true });
}
