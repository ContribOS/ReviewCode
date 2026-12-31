import { isValidSubmissionRecord, sortSubmissionsNewestFirst } from '@/lib/domain/submissions';
import type { SubmissionRecord } from '@/types';

const STORAGE_KEY_PREFIX = 'review-table:submissions:';

export const EMPTY_SUBMISSIONS: readonly SubmissionRecord[] = [];

type CacheEntry = {
	raw: string | null;
	records: readonly SubmissionRecord[];
};

const snapshotCache = new Map<string, CacheEntry>();
const listenersByLevel = new Map<string, Set<() => void>>();

function getStorageKey(levelId: string): string {
	return `${STORAGE_KEY_PREFIX}${levelId}`;
}

function parseSubmissions(levelId: string, raw: string | null): readonly SubmissionRecord[] {
	if (!raw) return EMPTY_SUBMISSIONS;

	try {
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return EMPTY_SUBMISSIONS;

		const valid = parsed.filter(
			(item): item is SubmissionRecord => isValidSubmissionRecord(item) && item.levelId === levelId,
		);
		if (valid.length === 0) return EMPTY_SUBMISSIONS;

		return sortSubmissionsNewestFirst(valid);
	} catch {
		return EMPTY_SUBMISSIONS;
	}
}

function notifyListeners(levelId: string): void {
	const listeners = listenersByLevel.get(levelId);
	if (!listeners) return;
	for (const listener of listeners) {
		listener();
	}
}

/**
 * Reads cached submissions for a level from `localStorage`.
 * Returns a referentially stable array when the underlying stored JSON is unchanged.
 */
export function getSubmissionsForLevel(levelId: string): readonly SubmissionRecord[] {
	if (typeof window === 'undefined') return EMPTY_SUBMISSIONS;

	let raw: string | null = null;
	try {
		raw = window.localStorage.getItem(getStorageKey(levelId));
	} catch {
		return EMPTY_SUBMISSIONS;
	}

	const cached = snapshotCache.get(levelId);
	if (cached && cached.raw === raw) {
		return cached.records;
	}

	const records = parseSubmissions(levelId, raw);
	snapshotCache.set(levelId, { raw, records });
	return records;
}

/**
 * Persists a submission record for its level in `localStorage` (newest first).
 * Temporary client-side storage until F6 wires Neon + Drizzle persistence.
 */
export function saveSubmission(record: SubmissionRecord): readonly SubmissionRecord[] {
	if (typeof window === 'undefined') return [record];

	const existing = getSubmissionsForLevel(record.levelId);
	const next = sortSubmissionsNewestFirst([record, ...existing.filter((item) => item.id !== record.id)]);

	try {
		const raw = JSON.stringify(next);
		window.localStorage.setItem(getStorageKey(record.levelId), raw);
		snapshotCache.set(record.levelId, { raw, records: next });
	} catch {
		snapshotCache.set(record.levelId, { raw: null, records: next });
	}

	notifyListeners(record.levelId);
	return next;
}

/**
 * Subscribes to submission changes for a level across both the current tab and other tabs.
 */
export function subscribeSubmissions(levelId: string, onChange: () => void): () => void {
	let listeners = listenersByLevel.get(levelId);
	if (!listeners) {
		listeners = new Set();
		listenersByLevel.set(levelId, listeners);
	}
	listeners.add(onChange);

	const handleStorageEvent = (event: StorageEvent) => {
		if (event.key === null || event.key === getStorageKey(levelId)) {
			snapshotCache.delete(levelId);
			onChange();
		}
	};

	if (typeof window !== 'undefined') {
		window.addEventListener('storage', handleStorageEvent);
	}

	return () => {
		listeners?.delete(onChange);
		if (listeners && listeners.size === 0) {
			listenersByLevel.delete(levelId);
		}
		if (typeof window !== 'undefined') {
			window.removeEventListener('storage', handleStorageEvent);
		}
	};
}
