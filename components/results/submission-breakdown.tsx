import { CheckCircle2, Clock, MessageSquare, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDuration } from '@/lib/domain/duration';
import { formatLineRange } from '@/lib/domain/range';
import { splitBugResults } from '@/lib/domain/submissions';
import type { BugMatchResult, SubmissionCommentSnapshot, SubmissionRecord } from '@/types';

interface SubmissionBreakdownProps {
	submission: SubmissionRecord;
	filePathById: ReadonlyMap<string, string>;
}

export function SubmissionBreakdown({ submission, filePathById }: SubmissionBreakdownProps) {
	const { caught, missed } = splitBugResults(submission.result);
	const commentById = new Map<string, SubmissionCommentSnapshot>(
		submission.comments.map((comment) => [comment.id, comment]),
	);
	const unmatchedComments = submission.result.commentResults
		.filter((commentResult) => !commentResult.isHit)
		.map((commentResult) => commentById.get(commentResult.commentId))
		.filter((comment): comment is SubmissionCommentSnapshot => comment !== undefined);

	return (
		<div className="flex flex-col gap-5">
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<MetricTile label="Score" value={`${submission.result.score}%`} />
				<MetricTile
					label="Caught"
					value={`${submission.result.foundCount}/${submission.result.totalBugs}`}
					tone="positive"
				/>
				<MetricTile
					label="Missed"
					value={`${submission.result.missedCount}/${submission.result.totalBugs}`}
					tone={submission.result.missedCount > 0 ? 'negative' : 'neutral'}
				/>
				<MetricTile
					label="Time Taken"
					value={submission.durationMs === null ? '—' : formatDuration(submission.durationMs)}
					icon={<Clock className="size-3.5 text-muted-foreground" />}
				/>
			</div>

			<FindingSection
				title={`Bugs Caught (${caught.length})`}
				emptyText="No planted bugs were caught in this attempt."
				variant="caught"
				items={caught}
				filePathById={filePathById}
				commentById={commentById}
			/>

			<FindingSection
				title={`Bugs Missed (${missed.length})`}
				emptyText="You caught every planted bug in this level."
				variant="missed"
				items={missed}
				filePathById={filePathById}
				commentById={commentById}
			/>

			{unmatchedComments.length > 0 && (
				<section className="flex flex-col gap-2">
					<h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						<MessageSquare className="size-3.5" />
						Unmatched Comments ({unmatchedComments.length})
					</h4>
					<ul className="flex flex-col gap-2">
						{unmatchedComments.map((comment) => (
							<li key={comment.id} className="rounded-lg border border-border bg-background p-3">
								<div className="mb-1 flex items-center gap-2">
									<Badge variant="outline" className="text-[11px]">
										{comment.filePath}:{formatLineRange(comment)}
									</Badge>
									<span className="text-[11px] text-muted-foreground">
										Did not match a planted bug
									</span>
								</div>
								<p className="text-xs leading-relaxed text-foreground">{comment.body}</p>
							</li>
						))}
					</ul>
				</section>
			)}
		</div>
	);
}

function MetricTile({
	label,
	value,
	tone = 'neutral',
	icon,
}: {
	label: string;
	value: string;
	tone?: 'neutral' | 'positive' | 'negative';
	icon?: React.ReactNode;
}) {
	const valueClass =
		tone === 'positive'
			? 'text-emerald-600 dark:text-emerald-400'
			: tone === 'negative'
				? 'text-destructive'
				: 'text-foreground';

	return (
		<div className="flex flex-col gap-1 rounded-lg border border-border bg-background px-3 py-2.5">
			<span className="flex items-center gap-1 text-[11px] text-muted-foreground">
				{icon}
				{label}
			</span>
			<span className={`text-lg font-semibold tabular-nums ${valueClass}`}>{value}</span>
		</div>
	);
}

function FindingSection({
	title,
	emptyText,
	variant,
	items,
	filePathById,
	commentById,
}: {
	title: string;
	emptyText: string;
	variant: 'caught' | 'missed';
	items: readonly BugMatchResult[];
	filePathById: ReadonlyMap<string, string>;
	commentById: ReadonlyMap<string, SubmissionCommentSnapshot>;
}) {
	const isCaught = variant === 'caught';
	const Icon = isCaught ? CheckCircle2 : XCircle;
	const iconColor = isCaught ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive';

	return (
		<section className="flex flex-col gap-2">
			<h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
				<Icon className={`size-3.5 ${iconColor}`} />
				{title}
			</h4>
			{items.length === 0 ? (
				<div className="rounded-lg border border-dashed border-border bg-background px-3 py-4 text-xs text-muted-foreground">
					{emptyText}
				</div>
			) : (
				<ul className="flex flex-col gap-2.5">
					{items.map(({ bug, matchedCommentIds }) => {
						const filePath = filePathById.get(bug.fileId) ?? 'unknown';
						const matchedComments = matchedCommentIds
							.map((commentId) => commentById.get(commentId))
							.filter((comment): comment is SubmissionCommentSnapshot => comment !== undefined);

						return (
							<li key={bug.id} className="rounded-lg border border-border bg-background p-3.5">
								<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
									<div className="flex flex-wrap items-center gap-2">
										<Icon className={`size-4 shrink-0 ${iconColor}`} />
										<span className="text-xs font-semibold text-foreground">
											{filePath}:{formatLineRange(bug)}
										</span>
									</div>
									<Badge variant={isCaught ? 'default' : 'destructive'} className="text-[11px]">
										{isCaught ? 'Caught' : 'Missed'} · {bug.bugCategory}
									</Badge>
								</div>
								<p className="text-xs leading-relaxed text-muted-foreground">{bug.explanation}</p>
								{isCaught && matchedComments.length > 0 && (
									<div className="mt-2.5 flex flex-col gap-1.5 border-t border-border pt-2.5">
										<span className="text-[11px] font-medium text-muted-foreground">
											Your matching {matchedComments.length === 1 ? 'comment' : 'comments'}:
										</span>
										{matchedComments.map((comment) => (
											<div
												key={comment.id}
												className="rounded-md bg-muted/50 px-2.5 py-1.5 text-xs text-foreground"
											>
												<span className="mr-2 font-medium text-muted-foreground">
													{formatLineRange(comment)}:
												</span>
												{comment.body}
											</div>
										))}
									</div>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
