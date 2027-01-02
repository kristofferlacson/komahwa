import { Link } from 'react-router';
import { Play } from 'lucide-react';
import type { TitleSummary } from '@shared/contract.ts';
import { chapterNumber, MATURITY_LABEL, pageOf, plural, SHELF_LABEL } from '@/lib/format.ts';
import { Cover } from './Cover.tsx';
import { PageStrip } from './PageStrip.tsx';
import { Skeleton } from './States.tsx';

/** A library title as a row that says where the reader stopped in it. Pressing it goes on from there. */
export function ContinueRow({ title }: { title: TitleSummary }) {
  const { position, chapterCount, chaptersRead } = title;
  const left = chaptersRead < chapterCount;
  // Why a title with something left is not among those to continue.
  const aside = title.shelf === 'COMPLETED' || title.shelf === 'DROPPED' ? SHELF_LABEL[title.shelf] : null;
  const where =
    chapterCount === 0
      ? ['No chapters yet']
      : !left
        ? ['All caught up', `${plural(chaptersRead, 'chapter')} read`]
        : position
          ? [aside, `Chapter ${chapterNumber(position.chapterNumber)}`, pageOf(position)]
          : ['Not started', plural(chapterCount, 'chapter')];
  return (
    <Link
      // With nothing left to go on to, the row opens the title's own record.
      to={left && title.nextChapterId ? `/read/${title.nextChapterId}` : `/library?title=${title.id}`}
      className="group pressable grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 rounded-control p-2 hover:bg-raised/60"
    >
      <Cover src={title.coverUrl} name={title.name} isSample={false} />
      <div className="min-w-0">
        <p className="truncate text-md font-semibold">{title.name}</p>
        <p className="tabular truncate text-base text-ink-2">{[MATURITY_LABEL[title.maturity], ...where].filter(Boolean).join(' · ')}</p>
        {left && position && <PageStrip className="mt-2.5" max={24} total={position.pageCount} done={position.pageIndex + 1} label={pageOf(position) ?? 'Just started'} />}
      </div>
      {left && (
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-raised text-ink transition-colors duration-150 group-hover:bg-raised-hover">
          <Play className="size-3.5 translate-x-px fill-current" />
        </span>
      )}
    </Link>
  );
}

/** Placeholder with the row's exact footprint. */
export function ContinueRowSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 p-2">
      <Skeleton className="aspect-[2/3]" />
      <div>
        <Skeleton className="h-4 w-3/5 rounded-md" />
        <Skeleton className="mt-2.5 h-3.5 w-4/5 rounded-md" />
      </div>
    </div>
  );
}
