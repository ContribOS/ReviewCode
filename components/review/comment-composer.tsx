'use client';

import { useState } from 'react';
import { MessageSquarePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { formatLineRange } from '@/lib/domain/range';
import type { FileLineRange } from '@/types';

interface CommentComposerProps {
	filePath: string;
	selectedRange: FileLineRange;
	onSubmit: (range: FileLineRange, body: string) => void;
	onClearSelection?: () => void;
}

export function CommentComposer({
	filePath,
	selectedRange,
	onSubmit,
	onClearSelection,
}: CommentComposerProps) {
	const [isComposing, setIsComposing] = useState(false);
	const [draftBody, setDraftBody] = useState('');

	const rangeLabel = formatLineRange(selectedRange);

	const handleClose = () => {
		setIsComposing(false);
		setDraftBody('');
	};

	const handleSave = () => {
		const trimmed = draftBody.trim();
		if (!trimmed) return;
		onSubmit(selectedRange, trimmed);
		handleClose();
		onClearSelection?.();
	};

	if (!isComposing) {
		return (
			<div className="flex items-center justify-between border-t border-border bg-card px-4 py-2">
				<span className="text-xs text-muted-foreground">
					Selected <span className="font-semibold text-foreground">{rangeLabel}</span> in{' '}
					<span className="font-mono text-foreground">{filePath}</span>
				</span>
				<Button
					size="sm"
					onClick={() => {
						setDraftBody('');
						setIsComposing(true);
					}}
				>
					<MessageSquarePlus className="size-3.5" />
					Comment on {rangeLabel}
				</Button>
			</div>
		);
	}

	return (
		<div className="border-t border-border bg-background/95 p-3">
			<Card size="sm">
				<CardHeader className="flex flex-row items-center justify-between pb-1">
					<CardTitle className="text-xs font-medium">
						Add review comment on {filePath} ({rangeLabel})
					</CardTitle>
					<Button
						variant="ghost"
						size="icon-xs"
						onClick={handleClose}
						aria-label="Cancel comment"
					>
						<X className="size-3.5" />
					</Button>
				</CardHeader>
				<CardContent>
					<Textarea
						value={draftBody}
						onChange={(e) => setDraftBody(e.target.value)}
						placeholder="Describe the bug, security issue, or edge case..."
						rows={3}
						autoFocus
					/>
				</CardContent>
				<CardFooter className="justify-end gap-2 pb-3">
					<Button variant="outline" size="sm" onClick={handleClose}>
						Cancel
					</Button>
					<Button size="sm" disabled={!draftBody.trim()} onClick={handleSave}>
						Save Comment
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
}
