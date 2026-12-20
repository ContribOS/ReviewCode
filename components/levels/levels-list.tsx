'use client';

import { useMemo, useState } from 'react';
import { LevelRow } from '@/components/levels/level-row';
import { SearchInput } from '@/components/shared/search-input';
import { Badge } from '@/components/ui/badge';
import { filterLevelsByQuery } from '@/lib/domain/levels';
import type { LevelSummary } from '@/types';

interface LevelsListProps {
	trackSlug: string;
	trackDescription: string;
	levels: readonly LevelSummary[];
}

export function LevelsList({
	trackSlug,
	trackDescription,
	levels,
}: LevelsListProps) {
	const [query, setQuery] = useState('');

	const filteredLevels = useMemo(
		() => filterLevelsByQuery(levels, query),
		[levels, query],
	);

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-12">
			<header className="flex flex-col gap-2 border-b border-border pb-6">
				<div className="flex items-center gap-3">
					<h1 className="text-2xl font-semibold tracking-tight">Levels</h1>
					<Badge variant="secondary" className="font-mono text-xs lowercase">
						{trackSlug}
					</Badge>
				</div>
				<p className="text-sm text-muted-foreground">{trackDescription}</p>
			</header>

			<SearchInput
				value={query}
				onValueChange={setQuery}
				placeholder="Search Problems"
				aria-label="Search Problems"
			/>

			<div className="overflow-hidden rounded-xl border border-border bg-card">
				<div className="grid grid-cols-[64px_1fr_120px] items-center border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground">
					<span>#</span>
					<span>Problem</span>
					<span className="text-right">Difficulty</span>
				</div>

				{filteredLevels.length === 0 ? (
					<div className="px-4 py-10 text-center text-sm text-muted-foreground">
						No problems match &ldquo;{query}&rdquo;.
					</div>
				) : (
					<ul className="divide-y divide-border">
						{filteredLevels.map((level) => (
							<li key={level.id}>
								<LevelRow level={level} />
							</li>
						))}
					</ul>
				)}
			</div>
		</div>
	);
}
