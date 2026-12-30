export type DifficultyScore = 1 | 2 | 3 | 4 | 5;

export interface Track {
	id: string;
	slug: string;
	name: string;
	description: string;
	createdAt: Date;
}

export interface Level {
	id: string;
	trackId: string;
	orderIndex: number;
	title: string;
	difficulty: DifficultyScore;
	context: string;
	requirements?: readonly string[];
	createdAt: Date;
}

export interface LevelSummary extends Level {
	fileCount: number;
}

export interface CodeFile {
	id: string;
	levelId: string;
	filePath: string;
	language: string;
	code: string;
	orderIndex: number;
}

export interface ExpectedBug {
	id: string;
	fileId: string;
	startLine: number;
	endLine: number;
	bugCategory: string;
	explanation: string;
}

export interface ReviewComment {
	id: string;
	levelId: string;
	fileId: string;
	startLine: number;
	endLine: number;
	body: string;
	createdAt: Date;
}

export interface LineRange {
	startLine: number;
	endLine: number;
}

export interface FileLineRange extends LineRange {
	fileId: string;
}

export type FileTreeNode =
	| {
			type: 'folder';
			name: string;
			path: string;
			children: FileTreeNode[];
	  }
	| {
			type: 'file';
			name: string;
			filePath: string;
			fileId: string;
	  };

export interface LevelWorkspaceData {
	track: Track;
	level: Level;
	files: CodeFile[];
	existingComments: ReviewComment[];
}
