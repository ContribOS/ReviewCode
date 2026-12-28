'use client';

import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { normalizeLineRange } from '@/lib/domain/range';
import type { CodeHighlightDecoration, CodeJumpTarget, CodeSelection, CodeViewerFile } from '@/types';

type MonacoEditorInstance = Parameters<OnMount>[0];
type MonacoApi = Parameters<OnMount>[1];
type DecorationsCollection = ReturnType<MonacoEditorInstance['createDecorationsCollection']>;

interface CodeViewerProps {
	file: CodeViewerFile | null;
	highlights: readonly CodeHighlightDecoration[];
	jumpTarget: CodeJumpTarget | null;
	onSelectionChange?: (selection: CodeSelection | null) => void;
	footer?: React.ReactNode;
	emptyMessage?: string;
}

export function CodeViewer({
	file,
	highlights,
	jumpTarget,
	onSelectionChange,
	footer,
	emptyMessage = 'Select a file from the explorer to begin reviewing.',
}: CodeViewerProps) {
	const [editorKey, setEditorKey] = useState(0);
	const [mountCount, setMountCount] = useState(0);
	const editorRef = useRef<MonacoEditorInstance | null>(null);
	const monacoRef = useRef<MonacoApi | null>(null);
	const decorationsRef = useRef<DecorationsCollection | null>(null);
	const selectionDisposableRef = useRef<{ dispose: () => void } | null>(null);
	const onSelectionChangeRef = useRef(onSelectionChange);

	useEffect(() => {
		onSelectionChangeRef.current = onSelectionChange;
	}, [onSelectionChange]);

	useEffect(() => {
		return () => {
			selectionDisposableRef.current?.dispose();
			editorRef.current = null;
			decorationsRef.current = null;
			setEditorKey((key) => key + 1);
		};
	}, []);

	useEffect(() => {
		const editor = editorRef.current;
		const monaco = monacoRef.current;
		if (!editor || !monaco || !file) return;

		if (!decorationsRef.current) {
			decorationsRef.current = editor.createDecorationsCollection([]);
		}

		const nextDecorations = highlights.map((highlight) => ({
			range: new monaco.Range(highlight.startLine, 1, highlight.endLine, 1),
			options: {
				isWholeLine: true,
				className: 'review-comment-line',
				linesDecorationsClassName: 'review-comment-gutter',
				...(highlight.hoverText ? { hoverMessage: { value: highlight.hoverText } } : {}),
			},
		}));

		decorationsRef.current.set(nextDecorations);
	}, [file, highlights, mountCount]);

	useEffect(() => {
		const editor = editorRef.current;
		const monaco = monacoRef.current;
		if (!editor || !monaco || !jumpTarget || !file) return;
		if (jumpTarget.fileId !== file.id) return;

		editor.revealLineInCenter(jumpTarget.startLine);
		editor.setSelection(new monaco.Range(jumpTarget.startLine, 1, jumpTarget.endLine, 1));
	}, [jumpTarget, file]);

	const handleMount: OnMount = (editor, monaco) => {
		editorRef.current = editor;
		monacoRef.current = monaco;
		decorationsRef.current = editor.createDecorationsCollection([]);
		setMountCount((count) => count + 1);

		selectionDisposableRef.current?.dispose();
		selectionDisposableRef.current = editor.onDidChangeCursorSelection((event) => {
			const { startLineNumber, endLineNumber, startColumn, endColumn } = event.selection;
			const isSingleEmptyClick = startLineNumber === endLineNumber && startColumn === endColumn;

			if (isSingleEmptyClick) {
				onSelectionChangeRef.current?.({
					startLine: startLineNumber,
					endLine: startLineNumber,
				});
				return;
			}

			onSelectionChangeRef.current?.(normalizeLineRange(startLineNumber, endLineNumber));
		});
	};

	if (!file) {
		return (
			<div className="flex flex-1 items-center justify-center bg-background text-sm text-muted-foreground">
				{emptyMessage}
			</div>
		);
	}

	return (
		<div className="review-readonly-editor relative flex min-h-0 flex-1 flex-col bg-background">
			<div className="relative z-0 min-h-0 flex-1 overflow-hidden bg-[#1e1e1e]">
				<Editor
					key={editorKey}
					height="100%"
					theme="vs-dark"
					path={file.filePath}
					language={file.language}
					value={file.code}
					onMount={handleMount}
					options={{
						readOnly: true,
						domReadOnly: true,
						contextmenu: false,
						minimap: { enabled: false },
						renderLineHighlight: 'gutter',
						scrollBeyondLastLine: false,
						fontFamily: 'var(--font-jetbrains-nerd-mono), monospace',
						fontSize: 13,
						lineNumbersMinChars: 3,
						padding: { top: 12, bottom: 12 },
					}}
				/>
			</div>
			{footer ? <div className="relative z-10 shrink-0">{footer}</div> : null}
		</div>
	);
}
