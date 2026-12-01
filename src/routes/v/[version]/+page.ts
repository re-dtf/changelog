import { error } from '@sveltejs/kit';
import { releases } from '#lib/releases';

export const entries = () => releases.map((r) => ({ version: r.version }));

export function load({ params }) {
	const release = releases.find((r) => r.version === params.version);
	if (!release) error(404, 'Такой версии нет');
	return { release };
}
