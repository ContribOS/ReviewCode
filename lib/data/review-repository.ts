import { MOCK_LEVELS, MOCK_TRACK } from './mock-data';
import type { ExpectedBug, LevelSummary, LevelWorkspaceData, Track } from '@/types';

export interface TrackLevelsResult {
	track: Track;
	levels: LevelSummary[];
}

export interface LevelWorkspaceResult {
	workspace: LevelWorkspaceData;
	expectedBugs: ExpectedBug[];
}

export function getTrackLevels(): TrackLevelsResult {
	return {
		track: MOCK_TRACK,
		levels: MOCK_LEVELS.map((bundle) => ({
			...bundle.level,
			fileCount: bundle.files.length,
		})),
	};
}

export function getLevelWorkspace(levelId: string): LevelWorkspaceResult | null {
	const bundle = MOCK_LEVELS.find((item) => item.level.id === levelId);
	if (!bundle) return null;

	return {
		workspace: {
			track: MOCK_TRACK,
			level: bundle.level,
			files: bundle.files,
			existingComments: [],
		},
		expectedBugs: bundle.expectedBugs,
	};
}
