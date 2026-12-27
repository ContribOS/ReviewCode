import type { ExpectedBug } from './domain';

export interface CommentEvaluationResult {
	commentId: string;
	fileId: string;
	startLine: number;
	endLine: number;
	matchedBugIds: string[];
	isHit: boolean;
}

export interface BugMatchResult {
	bug: ExpectedBug;
	found: boolean;
	matchedCommentIds: string[];
}

export interface LevelSubmissionResult {
	score: number;
	totalBugs: number;
	foundCount: number;
	missedCount: number;
	commentResults: CommentEvaluationResult[];
	bugResults: BugMatchResult[];
}

export interface TimedSubmissionResult extends LevelSubmissionResult {
	durationMs: number | null;
}
