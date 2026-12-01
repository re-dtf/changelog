import { error } from '@sveltejs/kit';
import { featureBySlug, features } from '#lib/features';

export const entries = () => features.map((f) => ({ slug: f.slug }));

export function load({ params }) {
	const feature = featureBySlug.get(params.slug);
	if (!feature) error(404, 'Такой функции нет');
	return { feature };
}
