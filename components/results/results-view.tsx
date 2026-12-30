'use client';

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, ChevronRight, Clock, FileSearch, Play, RotateCcw } from 'lucide-react';
import { SubmissionBreakdown } from '@/components/results/submission-breakdown';
import { DifficultyMeter } from '@/components/shared/difficulty-meter';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EMPTY_SUBMISSIONS, getSubmissionsForLevel, subscribeSubmissions } from '@/lib/data/submission-storage';
import { formatDuration } from '@/lib/domain/duration';
import { cn } from '@/lib/utils';
import type { CodeFile, Level, Track } from '@/types';

interface ResultsViewProps {
	track: Track;
	level: Level;
	files: readonly CodeFile[];
}

function formatTimestamp(isoString: string): string {
	const date = new Date(isoString);
	if (Number.isNaN(date.getTime())) return isoString;
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(date);
}

export function ResultsView({ track, level, files }: ResultsViewProps) {
	const subscribe = useCallback((onChange: () => void) => subscribeSubmissions(level.id, onChange), [level.id]);
	const getSnapshot = useCallback(() => getSubmissionsForLevel(level.id), [level.id]);
	const submissions = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SUBMISSIONS);

	const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);

	const filePathById = useMemo(() => new Map(files.map((file) => [file.id, file.filePath])), [files]);

	// Expand the latest submission by default; track user toggles by ID ('' means all collapsed).
	const expandedId = selectedSubmissionId !== null ? selectedSubmissionId : (submissions[0]?.id ?? null);

	const handleToggle = (submissionId: string) => {
		setSelectedSubmissionId(expandedId === submissionId ? '' : submissionId);
	};

	const hasSubmissions = submissions.length > 0;

	return (
		<main className="min-h-screen bg-background text-foreground">
			<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
				<header className="flex flex-col gap-4 border-b border-border pb-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Link href="/" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
							<ArrowLeft className="size-3.5" />
							Back to Levels
						</Link>
						<div className="flex items-center gap-3">
							<span className="text-xs text-muted-foreground">Difficulty</span>
							<DifficultyMeter value={level.difficulty} />
						</div>
					</div>

					<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
						<div className="flex min-w-0 flex-col gap-2">
							<div className="flex flex-wrap items-center gap-2.5">
								<Badge variant="secondary" className="text-xs lowercase">
									{track.slug}
								</Badge>
								<span className="text-xs text-muted-foreground">
									Level {level.orderIndex} · Review Results
								</span>
							</div>
							<h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{level.title}</h1>
						</div>

						<Link
							href={`/levels/${level.id}`}
							className={cn(buttonVariants({ size: 'default' }), 'shrink-0')}
						>
							{hasSubmissions ? (
								<>
									<RotateCcw className="size-3.5" />
									Retry Level
								</>
							) : (
								<>
									<Play className="size-3.5" />
									Start Level
								</>
							)}
						</Link>
					</div>
				</header>

				{!hasSubmissions ? (
					<Card className="py-10 text-center">
						<CardHeader className="flex flex-col items-center gap-2">
							<div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40">
								<FileSearch className="size-5 text-muted-foreground" />
							</div>
							<CardTitle className="text-base font-semibold">No submissions yet</CardTitle>
							<CardDescription className="max-w-md text-xs leading-relaxed">
								You haven&apos;t submitted a code review for this level yet. Start the level, leave your
								line-anchored comments, and submit to see your results and submission history here.
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-wrap items-center justify-center gap-3 pt-2">
							<Link href={`/levels/${level.id}`} className={cn(buttonVariants({ size: 'default' }))}>
								<Play className="size-3.5" />
								Start Level
							</Link>
							<Link href="/" className={cn(buttonVariants({ variant: 'outline', size: 'default' }))}>
								Back to Levels
							</Link>
						</CardContent>
					</Card>
				) : (
					<section className="flex flex-col gap-3" aria-label="Submission history">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								Submissions ({submissions.length})
							</h2>
							<span className="text-[11px] text-muted-foreground">Stored locally in this browser</span>
						</div>

						<ul className="flex flex-col gap-3">
							{submissions.map((submission, index) => {
								const attemptNumber = submissions.length - index;
								const isLatest = index === 0;
								const isExpanded = expandedId === submission.id;

								return (
									<li
										key={submission.id}
										className="overflow-hidden rounded-xl border border-border bg-card"
									>
										<button
											type="button"
											onClick={() => handleToggle(submission.id)}
											aria-expanded={isExpanded}
											className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
										>
											<div className="flex min-w-0 items-center gap-2.5">
												{isExpanded ? (
													<ChevronDown className="size-4 shrink-0 text-muted-foreground" />
												) : (
													<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
												)}
												<div className="flex min-w-0 flex-col gap-0.5">
													<div className="flex flex-wrap items-center gap-2">
														<span className="text-sm font-medium text-foreground">
															Attempt #{attemptNumber}
														</span>
														{isLatest && (
															<Badge variant="secondary" className="text-[10px]">
																Latest
															</Badge>
														)}
													</div>
													<span className="text-xs text-muted-foreground">
														{formatTimestamp(submission.submittedAt)}
													</span>
												</div>
											</div>

											<div className="flex flex-wrap items-center gap-3 pl-6 sm:pl-0">
												<span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
													<Clock className="size-3.5" />
													{submission.durationMs === null
														? '—'
														: formatDuration(submission.durationMs)}
												</span>
												<span className="text-xs tabular-nums text-muted-foreground">
													{submission.result.foundCount}/{submission.result.totalBugs} caught
												</span>
												<Badge
													variant={submission.result.score === 100 ? 'default' : 'outline'}
													className="tabular-nums"
												>
													{submission.result.score}%
												</Badge>
											</div>
										</button>

										{isExpanded && (
											<div className="border-t border-border bg-muted/15 p-4">
												<SubmissionBreakdown
													submission={submission}
													filePathById={filePathById}
												/>
											</div>
										)}
									</li>
								);
							})}
						</ul>
					</section>
				)}
			</div>
		</main>
	);
}
