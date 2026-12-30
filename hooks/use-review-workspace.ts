'use client';

import { useCallback, useMemo, useReducer } from 'react';
import { buildFileTree } from '@/lib/domain/file-tree';
import {
	createInitialWorkspaceState,
	reviewWorkspaceReducer,
	type ReviewWorkspaceAction,
	type ReviewWorkspaceState,
} from '@/lib/domain/review-state';
import type { CodeFile, ExpectedBug, FileLineRange, LevelWorkspaceData } from '@/types';

export function useReviewWorkspace(workspace: LevelWorkspaceData, expectedBugs: readonly ExpectedBug[]) {
	const { level, files, existingComments } = workspace;

	const [state, dispatch] = useReducer(
		(currentState: ReviewWorkspaceState, action: ReviewWorkspaceAction) =>
			reviewWorkspaceReducer(currentState, action, {
				levelId: level.id,
				expectedBugs,
			}),
		undefined,
		() => createInitialWorkspaceState(files, existingComments),
	);

	const fileTree = useMemo(() => buildFileTree(files), [files]);

	const openFiles = useMemo(() => {
		const byId = new Map(files.map((file) => [file.id, file]));
		return state.openFileIds.map((id) => byId.get(id)).filter((file): file is CodeFile => file !== undefined);
	}, [files, state.openFileIds]);

	const activeFile = useMemo(
		() => files.find((file) => file.id === state.activeFileId) ?? null,
		[files, state.activeFileId],
	);

	const activeFileComments = useMemo(
		() => state.comments.filter((comment) => comment.fileId === state.activeFileId),
		[state.comments, state.activeFileId],
	);

	const selectFile = useCallback((fileId: string) => {
		dispatch({ type: 'SELECT_FILE', fileId });
	}, []);

	const closeTab = useCallback((fileId: string) => {
		dispatch({ type: 'CLOSE_TAB', fileId });
	}, []);

	const addComment = useCallback((range: FileLineRange, body: string) => {
		dispatch({
			type: 'ADD_COMMENT',
			range,
			body,
			id: `comment-${crypto.randomUUID()}`,
			createdAt: new Date(),
		});
	}, []);

	const deleteComment = useCallback((commentId: string) => {
		dispatch({ type: 'DELETE_COMMENT', commentId });
	}, []);

	const jumpToRange = useCallback((range: FileLineRange) => {
		dispatch({ type: 'JUMP_TO_RANGE', range });
	}, []);

	const startReview = useCallback(() => {
		dispatch({ type: 'START_REVIEW', nowMs: Date.now() });
	}, []);

	const submitReview = useCallback(() => {
		dispatch({ type: 'SUBMIT_REVIEW', nowMs: Date.now() });
	}, []);

	const resetReview = useCallback(() => {
		dispatch({ type: 'RESET_REVIEW', nowMs: Date.now() });
	}, []);

	const clearReview = useCallback(() => {
		dispatch({ type: 'CLEAR_REVIEW' });
	}, []);

	return {
		fileTree,
		openFiles,
		activeFile,
		activeFileId: state.activeFileId,
		activeFileComments,
		comments: state.comments,
		submissionResult: state.submissionResult,
		jumpTarget: state.jumpTarget,
		selectFile,
		closeTab,
		addComment,
		deleteComment,
		jumpToRange,
		hasStarted: state.startedAtMs !== null,
		startedAtMs: state.startedAtMs,
		startReview,
		submitReview,
		resetReview,
		clearReview,
	};
}
