/** Канал версии по её имени: `1.0.0-beta.5` → beta, `1.0.0` → stable */
export type Channel = 'stable' | 'beta' | 'alpha';

export function channelOf(version: string): Channel {
	if (version.includes('alpha')) return 'alpha';
	if (version.includes('-')) return 'beta';
	return 'stable';
}

/** Хотфиксы (`1.0.0-beta.6.hotfix.1`) не считаются основной версией на главной */
export function isHotfix(version: string): boolean {
	return /(?:^|[.-])hotfix(?:[.\d-]|$)/i.test(version);
}

/** Сравнение по semver: числа по порядку, версия без суффикса старше любой своей предварительной */
export function compareVersions(a: string, b: string): number {
	const [coreA, preA] = split(a);
	const [coreB, preB] = split(b);
	for (let i = 0; i < 3; i++) if (coreA[i] !== coreB[i]) return coreA[i] - coreB[i];
	if (!preA || !preB) return preA ? -1 : preB ? 1 : 0;
	const partsA = preA.split('.');
	const partsB = preB.split('.');
	for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
		const x = partsA[i];
		const y = partsB[i];
		if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
		if (x === y) continue;
		const nx = Number(x);
		const ny = Number(y);
		return Number.isNaN(nx) || Number.isNaN(ny) ? x.localeCompare(y) : nx - ny;
	}
	return 0;
}

/**
 * Какая версия выйдет следующей, если всё пойдёт по порядку: `1.0.0-beta.5` → `1.0.0-beta.6`, `1.0.0` → `1.0.1`.
 * Это догадка для страницы планов, а не обещание: стабильная версия может выйти и раньше
 */
export function nextVersion(version: string): string {
	const [core, pre] = split(version);
	if (pre) return `${core.join('.')}-${pre.replace(/\d+$/, (n) => String(Number(n) + 1))}`;
	return `${core[0]}.${core[1]}.${core[2] + 1}`;
}

/** Для крупного вывода: `1.0.0-beta.5` → основная часть и суффикс */
export function splitVersion(version: string): { core: string; pre?: string } {
	const [core, pre] = split(version);
	return { core: core.join('.'), pre };
}

/** Имя для перехода между страницами: номер версии перетекает из списка в заголовок. Точки в имени недопустимы */
export function transitionName(version: string): string {
	return `v-${version.replace(/[^a-z0-9-]/gi, '-')}`;
}

function split(version: string): [number[], string | undefined] {
	const dash = version.indexOf('-');
	const core = dash === -1 ? version : version.slice(0, dash);
	return [core.split('.').map(Number), dash === -1 ? undefined : version.slice(dash + 1)];
}
