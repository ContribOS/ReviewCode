'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CommentComposer } from '@/components/review/comment-composer';
import { ReviewDrawer } from '@/components/review/review-drawer';
import { CodeViewer } from '@/components/shared/code-viewer';
import { DifficultyMeter } from '@/components/shared/difficulty-meter';
import { FileTree } from '@/components/shared/file-tree';
import { TabBar } from '@/components/shared/tab-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useReviewWorkspace } from '@/hooks/use-review-workspace';
import { saveSubmission } from '@/lib/data/submission-storage';
import { evaluateReview } from '@/lib/domain/evaluator';
import { buildSubmissionRecord } from '@/lib/domain/submissions';
import type {
	CodeHighlightDecoration,
	CodeSelection,
	EditorTabItem,
	ExpectedBug,
	FileLineRange,
	LevelWorkspaceData,
} from '@/types';

interface ReviewWorkspaceProps {
	workspace: LevelWorkspaceData;
	expectedBugs: readonly ExpectedBug[];
}

export function ReviewWorkspace({ workspace, expectedBugs }: ReviewWorkspaceProps) {
	const { track, level, files } = workspace;
	const router = useRouter();

	const {
		fileTree,
		openFiles,
		activeFile,
		activeFileId,
		activeFileComments,
		comments,
		submissionResult,
		jumpTarget,
		selectFile,
		closeTab,
		addComment,
		deleteComment,
		jumpToRange,
		hasStarted,
		startedAtMs,
		startReview,
		resetReview,
		clearReview,
	} = useReviewWorkspace(workspace, expectedBugs);

	const [selection, setSelection] = useState<FileLineRange | null>(null);

	const handleSubmitReview = useCallback(() => {
		const result = evaluateReview(comments, expectedBugs);
		const durationMs = startedAtMs === null ? null : Math.max(0, Date.now() - startedAtMs);
		const record = buildSubmissionRecord({
			id: `submission-${crypto.randomUUID()}`,
			levelId: level.id,
			submittedAt: new Date(),
			durationMs,
			result,
			comments,
			files,
		});
		saveSubmission(record);
		clearReview();
		setSelection(null);
		router.push(`/levels/${level.id}/results`);
	}, [clearReview, comments, expectedBugs, files, level.id, router, startedAtMs]);

	const handleSelectionChange = useCallback(
		(nextSelection: CodeSelection | null) => {
			if (!nextSelection || !activeFileId) {
				setSelection(null);
				return;
			}
			setSelection({
				fileId: activeFileId,
				startLine: nextSelection.startLine,
				endLine: nextSelection.endLine,
			});
		},
		[activeFileId],
	);

	const tabs = useMemo<EditorTabItem[]>(
		() => openFiles.map((file) => ({ id: file.id, label: file.filePath })),
		[openFiles],
	);

	const highlights = useMemo<CodeHighlightDecoration[]>(
		() =>
			activeFileComments.map((comment) => ({
				startLine: comment.startLine,
				endLine: comment.endLine,
				hoverText: `**Review Comment**: ${comment.body}`,
			})),
		[activeFileComments],
	);

	const visibleSelection = selection && activeFile && selection.fileId === activeFile.id ? selection : null;

	// Temporary start screen until the PR context page (#2) is ready.
	if (!hasStarted) {
		return (
			<main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
				<h1 className="text-lg font-semibold">{level.title}</h1>
				<p className="max-w-xl text-sm text-muted-foreground">{level.context}</p>
				<Button onClick={startReview}>Start Review</Button>
			</main>
		);
	}

	return (
		<div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
			<header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
				<div className="flex min-w-0 items-center gap-3">
					<Link
						href="/"
						className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<ArrowLeft className="size-3.5" />
						Levels
					</Link>
					<Badge variant="secondary" className="text-xs lowercase">
						{track.slug}
					</Badge>
					<h1 className="truncate text-sm font-semibold">{level.title}</h1>
				</div>

				<div className="flex items-center gap-3">
					<span className="text-xs text-muted-foreground">Difficulty</span>
					<DifficultyMeter value={level.difficulty} />
				</div>
			</header>

			<div className="border-b border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
				{level.context}
			</div>

			<div className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="flex min-h-0 flex-1 overflow-hidden">
					<FileTree nodes={fileTree} activeId={activeFileId} onSelect={selectFile} />
					<div className="flex min-w-0 flex-1 flex-col">
						<TabBar tabs={tabs} activeTabId={activeFileId} onSelectTab={selectFile} onCloseTab={closeTab} />
						<CodeViewer
							file={activeFile}
							highlights={highlights}
							jumpTarget={jumpTarget}
							onSelectionChange={handleSelectionChange}
							footer={
								activeFile && visibleSelection && !submissionResult ? (
									<CommentComposer
										key={activeFile.id}
										filePath={activeFile.filePath}
										selectedRange={visibleSelection}
										onSubmit={addComment}
										onClearSelection={() => setSelection(null)}
									/>
								) : null
							}
						/>
					</div>
				</div>

				<ReviewDrawer
					files={files}
					comments={comments}
					submissionResult={submissionResult}
					onJumpToRange={jumpToRange}
					onDeleteComment={deleteComment}
					onSubmitReview={handleSubmitReview}
					onResetReview={resetReview}
				/>
			</div>
		</div>
	);
}
