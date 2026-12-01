import { dev } from '$app/env';
import source from '../../content/roadmap.yml?raw';
import { featureBySlug } from './features.ts';
import { TAG_LABELS } from './release.ts';
import { releases } from './releases.ts';
import { groupRoadmap, parseRoadmap, roadmapProblems, type RoadmapItem } from './roadmap.ts';

/** Пункты родмапа в порядке файла. Черновики — только в dev-сервере */
const plans = parseRoadmap(source).filter((i) => dev || !i.draft);

const problems = roadmapProblems(plans, {
	versions: new Set(releases.map((r) => r.version)),
	features: new Set(featureBySlug.keys()),
	tags: new Set(Object.keys(TAG_LABELS))
});
if (problems.length) throw new Error(`Ошибки в content/roadmap.yml:\n${problems.join('\n')}`);

export const planGroups = groupRoadmap(plans);

/** Пункты, вышедшие в этой версии: блок «Из планов» на её странице */
export function plansOf(version: string): RoadmapItem[] {
	return plans.filter((i) => i.release === version);
}
