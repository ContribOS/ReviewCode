import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateReview } from '../evaluator.ts';
import { formatDuration } from '../duration.ts';
import { buildFileTree } from '../file-tree.ts';
import { filterLevelsByQuery, toDifficultyScore } from '../levels.ts';
import { formatLineRange, normalizeLineRange, rangesOverlap } from '../range.ts';
import { createInitialWorkspaceState, reviewWorkspaceReducer } from '../review-state.ts';
import {
	buildSubmissionRecord,
	isValidSubmissionRecord,
	sortSubmissionsNewestFirst,
	splitBugResults,
} from '../submissions.ts';
import type { CodeFile, ExpectedBug, LevelSummary, ReviewComment } from '../../../types/index.ts';

test('range helpers normalize, detect overlap, and format labels', () => {
	assert.deepEqual(normalizeLineRange(12, 5), { startLine: 5, endLine: 12 });
	assert.equal(rangesOverlap({ startLine: 5, endLine: 10 }, { startLine: 10, endLine: 14 }), true);
	assert.equal(rangesOverlap({ startLine: 1, endLine: 4 }, { startLine: 5, endLine: 8 }), false);
	assert.equal(formatLineRange({ startLine: 7, endLine: 7 }), 'L7');
	assert.equal(formatLineRange({ startLine: 9, endLine: 3 }), 'L3–L9');
});

test('toDifficultyScore validates 1..5 bounds and filterLevelsByQuery filters case-insensitively', () => {
	assert.equal(toDifficultyScore(3), 3);
	assert.throws(() => toDifficultyScore(0), RangeError);
	assert.throws(() => toDifficultyScore(6), RangeError);

	const levels: LevelSummary[] = [
		{
			id: 'l1',
			trackId: 't1',
			orderIndex: 1,
			title: 'SQL Injection Audit',
			difficulty: 2,
			context: 'ctx',
			createdAt: new Date(0),
			fileCount: 2,
		},
		{
			id: 'l2',
			trackId: 't1',
			orderIndex: 2,
			title: 'Rate Limiter',
			difficulty: 3,
			context: 'ctx',
			createdAt: new Date(0),
			fileCount: 1,
		},
	];

	assert.equal(filterLevelsByQuery(levels, '  sql ').length, 1);
	assert.equal(filterLevelsByQuery(levels, '').length, 2);
});

test('buildFileTree sorts folders first and files alphabetically', () => {
	const tree = buildFileTree([
		{ id: 'f1', filePath: 'z.py' },
		{ id: 'f2', filePath: 'utils/b.py' },
		{ id: 'f3', filePath: 'utils/a.py' },
		{ id: 'f4', filePath: 'a.py' },
	]);

	assert.equal(tree[0]?.type, 'folder');
	assert.equal(tree[0]?.name, 'utils');
	if (tree[0]?.type === 'folder') {
		assert.deepEqual(
			tree[0].children.map((child) => child.name),
			['a.py', 'b.py'],
		);
	}
	assert.equal(tree[1]?.name, 'a.py');
	assert.equal(tree[2]?.name, 'z.py');
});

test('evaluateReview matches overlapping ranges per file and computes score', () => {
	const bugs: ExpectedBug[] = [
		{
			id: 'b1',
			fileId: 'f1',
			startLine: 10,
			endLine: 12,
			bugCategory: 'sqli',
			explanation: 'Use params',
		},
		{
			id: 'b2',
			fileId: 'f2',
			startLine: 5,
			endLine: 8,
			bugCategory: 'race',
			explanation: 'Add lock',
		},
	];

	const comments: ReviewComment[] = [
		{
			id: 'c1',
			levelId: 'l1',
			fileId: 'f1',
			startLine: 11,
			endLine: 15,
			body: 'Unsafe query',
			createdAt: new Date(0),
		},
		{
			id: 'c2',
			levelId: 'l1',
			fileId: 'f1',
			startLine: 5,
			endLine: 6,
			body: 'Wrong file for b2',
			createdAt: new Date(0),
		},
	];

	const result = evaluateReview(comments, bugs);
	assert.equal(result.score, 50);
	assert.equal(result.foundCount, 1);
	assert.equal(result.missedCount, 1);
	assert.equal(result.commentResults[0]?.isHit, true);
	assert.equal(result.commentResults[1]?.isHit, false);
});

test('reviewWorkspaceReducer handles tabs, comments, jump, and submission purely', () => {
	const files: CodeFile[] = [
		{ id: 'f1', levelId: 'l1', filePath: 'main.py', language: 'python', code: '', orderIndex: 1 },
		{ id: 'f2', levelId: 'l1', filePath: 'db.py', language: 'python', code: '', orderIndex: 2 },
	];
	const context = { levelId: 'l1', expectedBugs: [] };

	let state = createInitialWorkspaceState(files, []);
	assert.deepEqual(state.openFileIds, ['f1']);
	assert.equal(state.activeFileId, 'f1');

	state = reviewWorkspaceReducer(state, { type: 'SELECT_FILE', fileId: 'f2' }, context);
	assert.deepEqual(state.openFileIds, ['f1', 'f2']);
	assert.equal(state.activeFileId, 'f2');

	state = reviewWorkspaceReducer(state, { type: 'CLOSE_TAB', fileId: 'f2' }, context);
	assert.deepEqual(state.openFileIds, ['f1']);
	assert.equal(state.activeFileId, 'f1');

	state = reviewWorkspaceReducer(
		state,
		{
			type: 'ADD_COMMENT',
			id: 'c1',
			range: { fileId: 'f2', startLine: 9, endLine: 4 },
			body: 'Check query',
			createdAt: new Date(0),
		},
		context,
	);
	assert.equal(state.comments[0]?.startLine, 4);
	assert.equal(state.comments[0]?.endLine, 9);

	state = reviewWorkspaceReducer(
		state,
		{ type: 'JUMP_TO_RANGE', range: { fileId: 'f2', startLine: 4, endLine: 9 } },
		context,
	);
	assert.equal(state.activeFileId, 'f2');
	assert.equal(state.jumpTarget?.seq, 1);

	state = reviewWorkspaceReducer(state, { type: 'SUBMIT_REVIEW', nowMs: 1000 }, context);
	assert.equal(state.submissionResult?.score, 100);
});

test('formatDuration shows minutes and seconds as mm:ss', () => {
	assert.equal(formatDuration(5000), '00:05');
	assert.equal(formatDuration(0), '00:00');
	assert.equal(formatDuration(332000), '05:32');
	assert.equal(formatDuration(4500000), '75:00');
});

test('START_REVIEW saves the start time and switching files keeps it ', () => {
	const files: CodeFile[] = [
		{ id: 'f1', levelId: 'l1', filePath: 'main.py', language: 'python', code: '', orderIndex: 1 },
		{ id: 'f2', levelId: 'l1', filePath: 'db.py', language: 'python', code: '', orderIndex: 2 },
	];
	const context = { levelId: 'l1', expectedBugs: [] };

	let state = createInitialWorkspaceState(files, []);
	assert.equal(state.startedAtMs, null);

	state = reviewWorkspaceReducer(state, { type: 'START_REVIEW', nowMs: 1000 }, context);
	assert.equal(state.startedAtMs, 1000);

	state = reviewWorkspaceReducer(state, { type: 'SELECT_FILE', fileId: 'f2' }, context);
	assert.equal(state.startedAtMs, 1000);
});

test('SUBMIT_REVIEW saves the time taken with the result', () => {
	const context = { levelId: 'l1', expectedBugs: [] };

	let state = createInitialWorkspaceState([], []);
	state = reviewWorkspaceReducer(state, { type: 'START_REVIEW', nowMs: 1000 }, context);
	state = reviewWorkspaceReducer(state, { type: 'SUBMIT_REVIEW', nowMs: 333000 }, context);

	assert.equal(state.submissionResult?.score, 100);
	assert.equal(state.submissionResult?.durationMs, 332000);
});

test('RESET_REVIEW clears the attempt and restarts the timer', () => {
	const context = { levelId: 'l1', expectedBugs: [] };
	const range = { fileId: 'f1', startLine: 1, endLine: 1 };

	let state = createInitialWorkspaceState([], []);
	state = reviewWorkspaceReducer(state, { type: 'START_REVIEW', nowMs: 1000 }, context);
	state = reviewWorkspaceReducer(
		state,
		{ type: 'ADD_COMMENT', id: 'c1', range, body: 'Check this', createdAt: new Date(0) },
		context,
	);
	state = reviewWorkspaceReducer(state, { type: 'SUBMIT_REVIEW', nowMs: 5000 }, context);
	state = reviewWorkspaceReducer(state, { type: 'RESET_REVIEW', nowMs: 9000 }, context);

	assert.equal(state.comments.length, 0);
	assert.equal(state.submissionResult, null);
	assert.equal(state.startedAtMs, 9000);
});

test('CLEAR_REVIEW clears comments, result, jump target, and stops the timer', () => {
	const context = { levelId: 'l1', expectedBugs: [] };
	const range = { fileId: 'f1', startLine: 1, endLine: 1 };

	let state = createInitialWorkspaceState([], []);
	state = reviewWorkspaceReducer(state, { type: 'START_REVIEW', nowMs: 1000 }, context);
	state = reviewWorkspaceReducer(
		state,
		{ type: 'ADD_COMMENT', id: 'c1', range, body: 'Check this', createdAt: new Date(0) },
		context,
	);
	state = reviewWorkspaceReducer(state, { type: 'JUMP_TO_RANGE', range }, context);
	state = reviewWorkspaceReducer(state, { type: 'SUBMIT_REVIEW', nowMs: 5000 }, context);
	state = reviewWorkspaceReducer(state, { type: 'CLEAR_REVIEW' }, context);

	assert.equal(state.comments.length, 0);
	assert.equal(state.submissionResult, null);
	assert.equal(state.jumpTarget, null);
	assert.equal(state.startedAtMs, null);
});

test('comments cannot be added or deleted after submitting', () => {
	const context = { levelId: 'l1', expectedBugs: [] };
	const range = { fileId: 'f1', startLine: 1, endLine: 1 };
	const comment = { range, body: 'Check this', createdAt: new Date(0) };

	let state = createInitialWorkspaceState([], []);
	state = reviewWorkspaceReducer(state, { type: 'ADD_COMMENT', id: 'c1', ...comment }, context);
	state = reviewWorkspaceReducer(state, { type: 'SUBMIT_REVIEW', nowMs: 5000 }, context);

	state = reviewWorkspaceReducer(state, { type: 'ADD_COMMENT', id: 'c2', ...comment }, context);
	assert.equal(state.comments.length, 1);

	state = reviewWorkspaceReducer(state, { type: 'DELETE_COMMENT', commentId: 'c1' }, context);
	assert.equal(state.comments.length, 1);
});

test('submission helpers split results, sort newest first, and validate records with durationMs', () => {
	const bugs: ExpectedBug[] = [
		{
			id: 'b1',
			fileId: 'f1',
			startLine: 10,
			endLine: 12,
			bugCategory: 'sqli',
			explanation: 'Use params',
		},
		{
			id: 'b2',
			fileId: 'f2',
			startLine: 5,
			endLine: 6,
			bugCategory: 'race',
			explanation: 'Add lock',
		},
	];
	const comments: ReviewComment[] = [
		{
			id: 'c1',
			levelId: 'l1',
			fileId: 'f1',
			startLine: 10,
			endLine: 10,
			body: 'Parameterize query',
			createdAt: new Date('2026-01-15T12:00:00Z'),
		},
	];
	const files: Pick<CodeFile, 'id' | 'filePath'>[] = [
		{ id: 'f1', filePath: 'db.py' },
		{ id: 'f2', filePath: 'worker.py' },
	];

	const result = evaluateReview(comments, bugs);
	const { caught, missed } = splitBugResults(result);
	assert.equal(caught.length, 1);
	assert.equal(missed.length, 1);
	assert.equal(caught[0]?.bug.id, 'b1');
	assert.equal(missed[0]?.bug.id, 'b2');

	const older = buildSubmissionRecord({
		id: 'sub-1',
		levelId: 'l1',
		submittedAt: new Date('2026-01-15T12:00:00Z'),
		durationMs: 120000,
		result,
		comments,
		files,
	});
	const newer = buildSubmissionRecord({
		id: 'sub-2',
		levelId: 'l1',
		submittedAt: new Date('2026-01-15T12:10:00Z'),
		durationMs: null,
		result,
		comments,
		files,
	});

	assert.equal(older.comments[0]?.filePath, 'db.py');
	assert.equal(older.durationMs, 120000);
	assert.equal(newer.durationMs, null);
	assert.deepEqual(
		sortSubmissionsNewestFirst([older, newer]).map((item) => item.id),
		['sub-2', 'sub-1'],
	);

	assert.equal(isValidSubmissionRecord(older), true);
	assert.equal(isValidSubmissionRecord(newer), true);
	assert.equal(isValidSubmissionRecord(null), false);
	assert.equal(isValidSubmissionRecord({ id: 'x', levelId: 'l1' }), false);
	assert.equal(isValidSubmissionRecord({ ...older, durationMs: -5 }), false);
	assert.equal(isValidSubmissionRecord({ ...older, submittedAt: 'not-a-date' }), false);
});
