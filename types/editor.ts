export interface EditorTabItem {
	id: string;
	label: string;
}

export interface CodeHighlightDecoration {
	startLine: number;
	endLine: number;
	hoverText?: string | undefined;
}

export interface CodeSelection {
	startLine: number;
	endLine: number;
}

export interface CodeJumpTarget extends CodeSelection {
	fileId: string;
	seq: number;
}

export interface CodeViewerFile {
	id: string;
	filePath: string;
	language: string;
	code: string;
}
