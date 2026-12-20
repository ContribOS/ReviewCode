import { cn } from '@/lib/utils';

interface DifficultyMeterProps {
	value: number;
	max?: number;
	className?: string;
}

const BAR_HEIGHT_CLASSES = ['h-2.5', 'h-3', 'h-3.5', 'h-4', 'h-4.5'] as const;

export function DifficultyMeter({
	value,
	max = 5,
	className,
}: DifficultyMeterProps) {
	const activeColor =
		value <= 2 ? 'bg-emerald-500' : value === 3 ? 'bg-amber-500' : 'bg-rose-500';

	return (
		<div
			className={cn('inline-flex items-end gap-1', className)}
			aria-label={`Difficulty ${value} out of ${max}`}
			title={`Difficulty ${value} / ${max}`}
		>
			{Array.from({ length: max }, (_, index) => {
				const isFilled = index < value;
				const heightClass = BAR_HEIGHT_CLASSES[index] ?? 'h-4.5';
				return (
					<span
						key={index}
						className={cn(
							'w-1.5 rounded-xs transition-colors',
							heightClass,
							isFilled ? activeColor : 'bg-zinc-200 dark:bg-zinc-800',
						)}
					/>
				);
			})}
		</div>
	);
}
