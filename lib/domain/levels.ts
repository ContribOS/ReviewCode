import type { DifficultyScore, LevelSummary } from '@/types';

export function isDifficultyScore(value: number): value is DifficultyScore {
	return Number.isInteger(value) && value >= 1 && value <= 5;
}

export function toDifficultyScore(value: number): DifficultyScore {
	if (!isDifficultyScore(value)) {
		throw new RangeError(`Difficulty score must be an integer between 1 and 5, received ${value}`);
	}
	return value;
}

export function filterLevelsByQuery(
	levels: readonly LevelSummary[],
	query: string,
): LevelSummary[] {
	const normalized = query.trim().toLowerCase();
	if (!normalized) return [...levels];
	return levels.filter((level) => level.title.toLowerCase().includes(normalized));
}
