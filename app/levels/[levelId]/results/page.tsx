import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ResultsView } from '@/components/results/results-view';
import { getLevelResultsContext } from '@/lib/data/review-repository';

async function LevelResultsLoader({ params }: { params: Promise<{ levelId: string }> }) {
	const { levelId } = await params;
	const data = getLevelResultsContext(levelId);

	if (!data) {
		notFound();
	}

	return <ResultsView track={data.track} level={data.level} files={data.files} />;
}

export default function LevelResultsPage({ params }: { params: Promise<{ levelId: string }> }) {
	return (
		<Suspense
			fallback={
				<div className="flex h-screen items-center justify-center bg-background text-xs text-muted-foreground">
					Loading review results...
				</div>
			}
		>
			<LevelResultsLoader params={params} />
		</Suspense>
	);
}
