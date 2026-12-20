import type { LineRange } from '@/types';

/** Ensures startLine <= endLine. */
export function normalizeLineRange(startLine: number, endLine: number): LineRange {
	return {
		startLine: Math.min(startLine, endLine),
		endLine: Math.max(startLine, endLine),
	};
}

/** Returns true when two inclusive line ranges share at least one line. */
export function rangesOverlap(a: LineRange, b: LineRange): boolean {
	const normA = normalizeLineRange(a.startLine, a.endLine);
	const normB = normalizeLineRange(b.startLine, b.endLine);
	return Math.max(normA.startLine, normB.startLine) <= Math.min(normA.endLine, normB.endLine);
}

/** Formats a line range for compact UI display (`L5` or `L5–L12`). */
export function formatLineRange(range: LineRange): string {
	const { startLine, endLine } = normalizeLineRange(range.startLine, range.endLine);
	return startLine === endLine ? `L${startLine}` : `L${startLine}–L${endLine}`;
}
