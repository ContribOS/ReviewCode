import type {
	BugMatchResult,
	CodeFile,
	LevelSubmissionResult,
	ReviewComment,
	SubmissionCommentSnapshot,
	SubmissionRecord,
} from '@/types';

export interface BuildSubmissionRecordInput {
	id: string;
	levelId: string;
	submittedAt: Date;
	durationMs: number | null;
	result: LevelSubmissionResult;
	comments: readonly ReviewComment[];
	files: readonly Pick<CodeFile, 'id' | 'filePath'>[];
}

export function buildSubmissionRecord(input: BuildSubmissionRecordInput): SubmissionRecord {
	const filePathById = new Map(input.files.map((file) => [file.id, file.filePath]));
	const comments: SubmissionCommentSnapshot[] = input.comments.map((comment) => ({
		id: comment.id,
		fileId: comment.fileId,
		filePath: filePathById.get(comment.fileId) ?? 'unknown',
		startLine: comment.startLine,
		endLine: comment.endLine,
		body: comment.body,
	}));

	return {
		id: input.id,
		levelId: input.levelId,
		submittedAt: input.submittedAt.toISOString(),
		durationMs: input.durationMs === null ? null : Math.max(0, Math.floor(input.durationMs)),
		result: input.result,
		comments,
	};
}

export function splitBugResults(result: LevelSubmissionResult): {
	caught: BugMatchResult[];
	missed: BugMatchResult[];
} {
	const caught: BugMatchResult[] = [];
	const missed: BugMatchResult[] = [];

	for (const bugResult of result.bugResults) {
		if (bugResult.found) {
			caught.push(bugResult);
		} else {
			missed.push(bugResult);
		}
	}

	return { caught, missed };
}

export function sortSubmissionsNewestFirst(records: readonly SubmissionRecord[]): SubmissionRecord[] {
	return [...records].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isValidCommentEvaluation(value: unknown): boolean {
	return (
		isRecord(value) &&
		typeof value.commentId === 'string' &&
		typeof value.fileId === 'string' &&
		isFiniteNumber(value.startLine) &&
		isFiniteNumber(value.endLine) &&
		isStringArray(value.matchedBugIds) &&
		typeof value.isHit === 'boolean'
	);
}

function isValidBugMatch(value: unknown): boolean {
	if (!isRecord(value) || typeof value.found !== 'boolean' || !isStringArray(value.matchedCommentIds)) {
		return false;
	}
	const bug = value.bug;
	return (
		isRecord(bug) &&
		typeof bug.id === 'string' &&
		typeof bug.fileId === 'string' &&
		isFiniteNumber(bug.startLine) &&
		isFiniteNumber(bug.endLine) &&
		typeof bug.bugCategory === 'string' &&
		typeof bug.explanation === 'string'
	);
}

function isValidCommentSnapshot(value: unknown): boolean {
	return (
		isRecord(value) &&
		typeof value.id === 'string' &&
		typeof value.fileId === 'string' &&
		typeof value.filePath === 'string' &&
		isFiniteNumber(value.startLine) &&
		isFiniteNumber(value.endLine) &&
		typeof value.body === 'string'
	);
}

/**
 * Runtime guard for validating submission records deserialized from browser storage.
 */
export function isValidSubmissionRecord(value: unknown): value is SubmissionRecord {
	if (!isRecord(value)) return false;

	const { id, levelId, submittedAt, durationMs, result, comments } = value;
	const validDuration = durationMs === null || (isFiniteNumber(durationMs) && durationMs >= 0);
	if (
		typeof id !== 'string' ||
		typeof levelId !== 'string' ||
		typeof submittedAt !== 'string' ||
		Number.isNaN(Date.parse(submittedAt)) ||
		!validDuration ||
		!isRecord(result) ||
		!Array.isArray(comments)
	) {
		return false;
	}

	const validResult =
		isFiniteNumber(result.score) &&
		isFiniteNumber(result.totalBugs) &&
		isFiniteNumber(result.foundCount) &&
		isFiniteNumber(result.missedCount) &&
		Array.isArray(result.commentResults) &&
		result.commentResults.every(isValidCommentEvaluation) &&
		Array.isArray(result.bugResults) &&
		result.bugResults.every(isValidBugMatch);

	return validResult && comments.every(isValidCommentSnapshot);
}
