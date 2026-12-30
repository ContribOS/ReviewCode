import { evaluateReview } from './evaluator.ts';
import { normalizeLineRange } from './range.ts';
import type {
	CodeFile,
	CodeJumpTarget,
	ExpectedBug,
	FileLineRange,
	TimedSubmissionResult,
	ReviewComment,
} from '@/types';

export interface ReviewWorkspaceState {
	openFileIds: string[];
	activeFileId: string | null;
	comments: ReviewComment[];
	submissionResult: TimedSubmissionResult | null;
	jumpTarget: CodeJumpTarget | null;
	startedAtMs: number | null;
}

export type ReviewWorkspaceAction =
	| { type: 'SELECT_FILE'; fileId: string }
	| { type: 'CLOSE_TAB'; fileId: string }
	| {
			type: 'ADD_COMMENT';
			range: FileLineRange;
			body: string;
			id: string;
			createdAt: Date;
	  }
	| { type: 'DELETE_COMMENT'; commentId: string }
	| { type: 'JUMP_TO_RANGE'; range: FileLineRange }
	| { type: 'START_REVIEW'; nowMs: number }
	| { type: 'SUBMIT_REVIEW'; nowMs: number }
	| { type: 'RESET_REVIEW'; nowMs: number }
	| { type: 'CLEAR_REVIEW' };

export interface ReviewWorkspaceContext {
	levelId: string;
	expectedBugs: readonly ExpectedBug[];
}

export function createInitialWorkspaceState(
	files: readonly CodeFile[],
	existingComments: readonly ReviewComment[],
): ReviewWorkspaceState {
	const firstFile = files[0];
	return {
		openFileIds: firstFile ? [firstFile.id] : [],
		activeFileId: firstFile ? firstFile.id : null,
		comments: [...existingComments],
		submissionResult: null,
		jumpTarget: null,
		startedAtMs: null,
	};
}

function openFile(state: ReviewWorkspaceState, fileId: string): ReviewWorkspaceState {
	const openFileIds = state.openFileIds.includes(fileId) ? state.openFileIds : [...state.openFileIds, fileId];

	return {
		...state,
		openFileIds,
		activeFileId: fileId,
	};
}

function closeFileTab(state: ReviewWorkspaceState, fileId: string): ReviewWorkspaceState {
	const closedIndex = state.openFileIds.indexOf(fileId);
	if (closedIndex === -1) return state;

	const openFileIds = state.openFileIds.filter((id) => id !== fileId);
	let activeFileId = state.activeFileId;

	if (state.activeFileId === fileId) {
		activeFileId = openFileIds[closedIndex] ?? openFileIds[closedIndex - 1] ?? null;
	}

	return {
		...state,
		openFileIds,
		activeFileId,
	};
}

export function reviewWorkspaceReducer(
	state: ReviewWorkspaceState,
	action: ReviewWorkspaceAction,
	context: ReviewWorkspaceContext,
): ReviewWorkspaceState {
	switch (action.type) {
		case 'SELECT_FILE':
			return openFile(state, action.fileId);

		case 'CLOSE_TAB':
			return closeFileTab(state, action.fileId);

		case 'ADD_COMMENT': {
			if (state.submissionResult) return state;
			const normalized = normalizeLineRange(action.range.startLine, action.range.endLine);
			const comment: ReviewComment = {
				id: action.id,
				levelId: context.levelId,
				fileId: action.range.fileId,
				startLine: normalized.startLine,
				endLine: normalized.endLine,
				body: action.body,
				createdAt: action.createdAt,
			};
			return {
				...state,
				comments: [...state.comments, comment],
				submissionResult: null,
			};
		}

		case 'DELETE_COMMENT':
			if (state.submissionResult) return state;
			return {
				...state,
				comments: state.comments.filter((comment) => comment.id !== action.commentId),
				submissionResult: null,
			};

		case 'JUMP_TO_RANGE': {
			const withFileOpen = openFile(state, action.range.fileId);
			const normalized = normalizeLineRange(action.range.startLine, action.range.endLine);
			return {
				...withFileOpen,
				jumpTarget: {
					fileId: action.range.fileId,
					startLine: normalized.startLine,
					endLine: normalized.endLine,
					seq: (state.jumpTarget?.seq ?? 0) + 1,
				},
			};
		}

		case 'START_REVIEW':
			return {
				...state,
				startedAtMs: action.nowMs,
			};

		case 'SUBMIT_REVIEW':
			return {
				...state,
				submissionResult: {
					...evaluateReview(state.comments, context.expectedBugs),
					durationMs: state.startedAtMs === null ? null : action.nowMs - state.startedAtMs,
				},
			};

		case 'RESET_REVIEW':
			return {
				...state,
				comments: [],
				submissionResult: null,
				startedAtMs: action.nowMs,
			};

		case 'CLEAR_REVIEW':
			return {
				...state,
				comments: [],
				submissionResult: null,
				jumpTarget: null,
				startedAtMs: null,
			};
	}
}
