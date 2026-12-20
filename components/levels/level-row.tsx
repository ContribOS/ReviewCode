import Link from 'next/link';
import { DifficultyMeter } from '@/components/shared/difficulty-meter';
import type { LevelSummary } from '@/types';

interface LevelRowProps {
	level: LevelSummary;
}

export function LevelRow({ level }: LevelRowProps) {
	return (
		<Link
			href={`/levels/${level.id}`}
			className="grid grid-cols-[64px_1fr_120px] items-center px-4 py-3.5 transition-colors hover:bg-muted/50"
		>
			<span className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold">
				{level.orderIndex}
			</span>
			<div className="flex min-w-0 flex-col gap-0.5 pr-4">
				<span className="truncate text-sm font-medium text-foreground">
					{level.title}
				</span>
				<span className="text-xs text-muted-foreground">
					{level.fileCount} {level.fileCount === 1 ? 'file' : 'files'}
				</span>
			</div>
			<div className="flex justify-end">
				<DifficultyMeter value={level.difficulty} />
			</div>
		</Link>
	);
}
