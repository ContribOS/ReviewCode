'use client';

import { type RefObject, useRef } from 'react';
import Link from 'next/link';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowLeft, ArrowRight, Check, Clock, FileCode, GitPullRequest, X } from 'lucide-react';
import { DifficultyMeter } from '@/components/shared/difficulty-meter';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { CodeFile, Level, Track } from '@/types';

interface PrContextDetailsProps {
	level: Level;
	files: readonly CodeFile[];
}

function PrContextDetails({ level, files }: PrContextDetailsProps) {
	const requirements = level.requirements ?? [];

	return (
		<div className="flex flex-col gap-6">
			<section className="flex flex-col gap-2">
				<h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</h2>
				<p className="text-sm leading-relaxed text-foreground">{level.context}</p>
			</section>

			{requirements.length > 0 && (
				<section className="flex flex-col gap-2.5">
					<h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						Requirements
					</h2>
					<ul className="flex flex-col gap-2">
						{requirements.map((requirement) => (
							<li
								key={requirement}
								className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 px-3 py-2 text-sm leading-relaxed text-foreground"
							>
								<Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
								<span>{requirement}</span>
							</li>
						))}
					</ul>
				</section>
			)}

			<section className="flex flex-col gap-2.5">
				<div className="flex items-center justify-between gap-2">
					<h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						Files Changed
					</h2>
					<Badge variant="outline" className="text-[11px]">
						{files.length} {files.length === 1 ? 'file' : 'files'}
					</Badge>
				</div>
				<ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background">
					{files.map((file) => (
						<li key={file.id} className="flex items-center gap-2.5 px-3 py-2 text-xs text-foreground">
							<FileCode className="size-3.5 shrink-0 text-muted-foreground" />
							<span className="truncate font-mono">{file.filePath}</span>
						</li>
					))}
				</ul>
			</section>
		</div>
	);
}

interface PrContextScreenProps {
	track: Track;
	level: Level;
	files: readonly CodeFile[];
	onStartReview: () => void;
}

export function PrContextScreen({ track, level, files, onStartReview }: PrContextScreenProps) {
	return (
		<main className="flex min-h-screen flex-col bg-background text-foreground">
			<div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-5 px-6 py-10">
				<div>
					<Link
						href="/"
						className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<ArrowLeft className="size-3.5" />
						Levels
					</Link>
				</div>

				<Card>
					<CardHeader className="gap-3 border-b border-border">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<Badge variant="outline" className="gap-1 text-xs">
									<GitPullRequest className="size-3" />
									PR #{level.orderIndex}
								</Badge>
								<Badge variant="secondary" className="text-xs lowercase">
									{track.slug}
								</Badge>
							</div>
							<div className="flex items-center gap-2.5">
								<span className="text-xs text-muted-foreground">Difficulty</span>
								<DifficultyMeter value={level.difficulty} />
							</div>
						</div>
						<CardTitle className="text-xl font-semibold tracking-tight">{level.title}</CardTitle>
					</CardHeader>

					<CardContent>
						<PrContextDetails level={level} files={files} />
					</CardContent>

					<CardFooter className="flex flex-wrap items-center justify-between gap-3">
						<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
							<Clock className="size-3.5" />
							Timer starts when you click Start Review
						</span>
						<Button size="lg" onClick={onStartReview}>
							Start Review
							<ArrowRight className="size-4" />
						</Button>
					</CardFooter>
				</Card>
			</div>
		</main>
	);
}

interface PrContextModalProps {
	open: boolean;
	track: Track;
	level: Level;
	files: readonly CodeFile[];
	onClose: () => void;
	returnFocusRef?: RefObject<HTMLElement | null>;
}

export function PrContextModal({ open, track, level, files, onClose, returnFocusRef }: PrContextModalProps) {
	const closeButtonRef = useRef<HTMLButtonElement | null>(null);

	return (
		<Dialog.Root
			open={open}
			modal
			onOpenChange={(nextOpen) => {
				if (!nextOpen) {
					onClose();
				}
			}}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px]" />
				<Dialog.Popup
					initialFocus={closeButtonRef}
					{...(returnFocusRef ? { finalFocus: returnFocusRef } : {})}
					className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 outline-none"
				>
					<Card className="flex max-h-[85vh] flex-col">
						<CardHeader className="gap-2 border-b border-border">
							<div className="flex items-start justify-between gap-3">
								<div className="flex min-w-0 flex-col gap-2">
									<div className="flex flex-wrap items-center gap-2">
										<Badge variant="outline" className="gap-1 text-xs">
											<GitPullRequest className="size-3" />
											PR #{level.orderIndex}
										</Badge>
										<Badge variant="secondary" className="text-xs lowercase">
											{track.slug}
										</Badge>
									</div>
									<Dialog.Title className="font-heading text-lg leading-snug font-semibold tracking-tight">
										{level.title}
									</Dialog.Title>
								</div>
								<Dialog.Close
									ref={closeButtonRef}
									aria-label="Close PR context"
									className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
								>
									<X className="size-4" />
								</Dialog.Close>
							</div>
						</CardHeader>

						<CardContent className="overflow-y-auto">
							<PrContextDetails level={level} files={files} />
						</CardContent>

						<CardFooter className="justify-end">
							<Dialog.Close className={buttonVariants({ variant: 'outline' })}>
								Back to Review
							</Dialog.Close>
						</CardFooter>
					</Card>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
