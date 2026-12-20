'use client';

import type * as React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchInputProps
	extends Omit<React.ComponentProps<'input'>, 'type' | 'onChange'> {
	value: string;
	onValueChange: (value: string) => void;
}

export function SearchInput({
	value,
	onValueChange,
	className,
	...props
}: SearchInputProps) {
	return (
		<div className={cn('relative', className)}>
			<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
			<input
				type="search"
				value={value}
				onChange={(e) => onValueChange(e.target.value)}
				className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
				{...props}
			/>
		</div>
	);
}
