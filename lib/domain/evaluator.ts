import { normalizeLineRange, rangesOverlap } from './range.ts';
import type {
	BugMatchResult,
	CommentEvaluationResult,
	ExpectedBug,
	LevelSubmissionResult,
	ReviewComment,
} from '@/types';

/**
 * Evaluates user review comments against expected ground-truth bugs by checking
 * line-range overlap within the same file.
 */
export function evaluateReview(
	comments: readonly ReviewComment[],
	bugs: readonly ExpectedBug[],
): LevelSubmissionResult {
	const commentResults: CommentEvaluationResult[] = comments.map((comment) => {
		const normalized = normalizeLineRange(comment.startLine, comment.endLine);
		const matchedBugIds = bugs
			.filter(
				(bug) =>
					bug.fileId === comment.fileId &&
					rangesOverlap(normalized, {
						startLine: bug.startLine,
						endLine: bug.endLine,
					}),
			)
			.map((bug) => bug.id);

		return {
			commentId: comment.id,
			fileId: comment.fileId,
			startLine: normalized.startLine,
			endLine: normalized.endLine,
			matchedBugIds,
			isHit: matchedBugIds.length > 0,
		};
	});

	const bugResults: BugMatchResult[] = bugs.map((bug) => {
		const matchedCommentIds = commentResults
			.filter((cr) => cr.matchedBugIds.includes(bug.id))
			.map((cr) => cr.commentId);

		return {
			bug,
			found: matchedCommentIds.length > 0,
			matchedCommentIds,
		};
	});

	const totalBugs = bugs.length;
	const foundCount = bugResults.filter((br) => br.found).length;
	const missedCount = totalBugs - foundCount;
	const score = totalBugs === 0 ? 100 : Math.round((foundCount / totalBugs) * 100);

	return {
		score,
		totalBugs,
		foundCount,
		missedCount,
		commentResults,
		bugResults,
	};
}
