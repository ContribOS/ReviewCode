import { LevelsList } from '@/components/levels/levels-list';
import { getTrackLevels } from '@/lib/data/review-repository';

export default function HomePage() {
	const { track, levels } = getTrackLevels();

	return (
		<main className="min-h-screen bg-background text-foreground">
			<LevelsList
				trackSlug={track.slug}
				trackDescription={track.description}
				levels={levels}
			/>
		</main>
	);
}
