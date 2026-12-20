'use client';

import { FileCode2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EditorTabItem } from '@/types';

interface TabBarProps {
	tabs: readonly EditorTabItem[];
	activeTabId: string | null;
	onSelectTab: (tabId: string) => void;
	onCloseTab: (tabId: string) => void;
	emptyLabel?: string;
}

export function TabBar({
	tabs,
	activeTabId,
	onSelectTab,
	onCloseTab,
	emptyLabel = 'No files open',
}: TabBarProps) {
	if (tabs.length === 0) {
		return (
			<div className="flex h-10 items-center border-b border-border bg-muted/20 px-3 text-xs text-muted-foreground">
				{emptyLabel}
			</div>
		);
	}

	return (
		<div
			role="tablist"
			aria-label="Open files"
			className="flex h-10 items-center overflow-x-auto border-b border-border bg-muted/20"
		>
			{tabs.map((tab) => {
				const isActive = tab.id === activeTabId;
				return (
					<div
						key={tab.id}
						role="tab"
						aria-selected={isActive}
						className={cn(
							'group flex h-full shrink-0 items-center gap-2 border-r border-border px-3 text-xs transition-colors',
							isActive
								? 'bg-background font-medium text-foreground'
								: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
						)}
					>
						<button
							type="button"
							onClick={() => onSelectTab(tab.id)}
							className="flex items-center gap-1.5 outline-none"
						>
							<FileCode2 className="size-3.5 shrink-0" />
							<span>{tab.label}</span>
						</button>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								onCloseTab(tab.id);
							}}
							aria-label={`Close ${tab.label}`}
							className="rounded p-0.5 text-muted-foreground opacity-70 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
						>
							<X className="size-3" />
						</button>
					</div>
				);
			})}
		</div>
	);
}
