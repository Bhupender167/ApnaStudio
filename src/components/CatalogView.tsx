import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  PlayCircle,
  Search,
  Video,
  X,
} from 'lucide-react';
import type { CatalogData, HistoryEntry } from '../types';
import {
  cleanBatchTitle,
  formatNumber,
  getBatchCompletionCount,
} from '../lib/data';
import { BatchThumbnail } from './BatchThumbnail';

interface CatalogViewProps {
  catalog: CatalogData;
  completed: Record<string, boolean>;
  history: HistoryEntry[];
  onOpenBatch: (batchId: string, lessonId?: string) => void;
  onRemoveHistoryItem: (lessonId: string) => void;
  onResetBatchProgress: (batchId: string) => void;
  onClearAllProgress: () => void;
}

type SortOption = 'order' | 'lessons' | 'videos' | 'pdfs' | 'alpha';
const PAGE_SIZE = 12;

export function CatalogView({
  catalog,
  completed,
  history,
  onOpenBatch,
  onRemoveHistoryItem,
  onResetBatchProgress,
  onClearAllProgress,
}: CatalogViewProps) {
  const coursesRef = useRef<HTMLElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('order');
  const [localQuery, setLocalQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedTrack, sortBy, localQuery]);

  const totalCompleted = useMemo(() => Object.keys(completed).length, [completed]);
  const completionPercent =
    catalog.summary.totalLessons > 0
      ? Math.min(100, (totalCompleted / catalog.summary.totalLessons) * 100)
      : 0;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { All: catalog.batches.length };
    for (const b of catalog.batches) {
      map[b.category] = (map[b.category] || 0) + 1;
    }
    return map;
  }, [catalog.batches]);

  const filteredBatches = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const list = catalog.batches.filter((b) => {
      if (selectedCategory !== 'All' && b.category !== selectedCategory) return false;
      if (selectedTrack !== 'All' && b.learningTrack !== selectedTrack) return false;
      if (
        q &&
        !b.batchName.toLowerCase().includes(q) &&
        !b.learningTrack.toLowerCase().includes(q) &&
        !b.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'lessons') return [...list].sort((a, b) => b.totalLessons - a.totalLessons);
    if (sortBy === 'videos') return [...list].sort((a, b) => b.totalVideos - a.totalVideos);
    if (sortBy === 'pdfs') return [...list].sort((a, b) => b.totalPDFs - a.totalPDFs);
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) =>
        cleanBatchTitle(a.batchName).localeCompare(cleanBatchTitle(b.batchName))
      );
    }
    return list;
  }, [catalog.batches, selectedCategory, selectedTrack, sortBy, localQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedBatches = filteredBatches.slice(startIdx, startIdx + PAGE_SIZE);
  const continueItems = history.slice(0, 4);

  const scrollToCourses = () => {
    coursesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-7xl px-3.5 pb-14 pt-4 sm:px-6 sm:pb-16 sm:pt-10">
      {/* Sheryians-inspired Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-4 py-10 text-center dark:border-white/[0.08] dark:bg-black sm:rounded-3xl sm:px-10 sm:py-20">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-0 dark:opacity-100" />
        {/* Signature Mint Ambient Glow */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-[260px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#24cfa6]/20 blur-[90px] sm:h-[360px] sm:w-[620px] sm:blur-[120px]" />

        <div className="relative mx-auto max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#24cfa6]/30 bg-[#24cfa6]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f9b78] dark:text-[#24cfa6] sm:mb-5 sm:px-3.5 sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#24cfa6]" />
            Structured Coding Studio
          </div>

          <h1 className="font-display text-[30px] font-bold leading-[1.12] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[58px] lg:leading-[1.08]">
            We help you <span className="text-[#24cfa6]">master</span> what actually gets you
            hired.
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-zinc-400 sm:mt-5 sm:text-base">
            Focused, distraction-free courses covering DSA, Full-Stack Web, AI, and production
            projects — with instant search, inline previews, notes, and local progress tracking.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <button
              onClick={scrollToCourses}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24cfa6] px-5 py-3 text-sm font-bold text-black shadow-lg shadow-[#24cfa6]/20 transition hover:bg-[#2ee6b9] hover:shadow-[#24cfa6]/30 sm:w-auto sm:px-6"
            >
              Check Courses — Start Learning
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
            {history.length > 0 && (
              <button
                onClick={() => onOpenBatch(history[0].batchId, history[0].lessonId)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-[#24cfa6]/60 dark:border-white/15 dark:bg-[#0e0e0e] dark:text-white dark:hover:border-[#24cfa6]/50 sm:w-auto"
              >
                <PlayCircle className="h-4 w-4 shrink-0 text-[#24cfa6]" />
                Resume Last Lesson
              </button>
            )}
          </div>
        </div>

        {/* Clean Stats Strip */}
        <div className="relative mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-x-4 gap-y-5 border-t border-slate-200 pt-6 dark:border-white/[0.08] sm:mt-14 sm:grid-cols-4 sm:gap-6 sm:pt-8">
          {[
            { label: 'Batches', value: catalog.summary.totalBatches },
            { label: 'Modules', value: catalog.summary.totalModules },
            { label: 'Video Lessons', value: catalog.summary.totalVideos },
            { label: 'PDF Resources', value: catalog.summary.totalPDFs },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {formatNumber(stat.value)}
                <span className="text-[#24cfa6]">+</span>
              </div>
              <div className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-500">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Global Local Progress Strip */}
        {totalCompleted > 0 && (
          <div className="relative mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl border border-[#24cfa6]/25 bg-[#24cfa6]/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0f9b78] dark:text-[#24cfa6]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {formatNumber(totalCompleted)} of {formatNumber(catalog.summary.totalLessons)}{' '}
                lessons completed ({completionPercent.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 sm:w-44 sm:flex-initial">
                <div
                  className="h-full rounded-full bg-[#24cfa6] transition-all duration-300"
                  style={{ width: `${Math.max(1.5, completionPercent)}%` }}
                />
              </div>
              <button
                onClick={onClearAllProgress}
                title="Delete all local progress"
                aria-label="Delete all local progress"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-500 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-400 dark:border-white/15 dark:text-zinc-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Continue Learning Rail */}
      {continueItems.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-[#24cfa6]" />
              Continue Learning
            </h2>
            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
              Saved locally
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {continueItems.map((item) => (
              <div
                key={item.lessonId}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#24cfa6]/50 dark:border-white/[0.08] dark:bg-[#0e0e0e] dark:hover:border-[#24cfa6]/45"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveHistoryItem(item.lessonId);
                  }}
                  aria-label="Remove from continue learning"
                  title="Remove from continue learning"
                  className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                <button
                  onClick={() => onOpenBatch(item.batchId, item.lessonId)}
                  className="flex flex-1 flex-col justify-between pr-6 text-left"
                >
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5">
                      {item.lessonType === 'pdf' ? (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <PlayCircle className="h-3.5 w-3.5 shrink-0 text-[#24cfa6]" />
                      )}
                      <span className="truncate text-[11px] font-semibold text-[#0f9b78] dark:text-[#24cfa6]">
                        {cleanBatchTitle(item.batchName)}
                      </span>
                    </div>
                    <div className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-zinc-100">
                      {item.lessonTitle}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-slate-500 transition group-hover:text-[#24cfa6]">
                    <span>Resume</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Courses Section Header + Filters Toolbar */}
      <section ref={coursesRef} className="mt-14 scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Courses <span className="text-[#24cfa6]">Offered</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Choose a track and start building real skills at your own pace.
          </p>
        </div>

        {/* Row 1: Category Pills (horizontal swipe on phone, wrapped on sm+) */}
        <div className="no-scrollbar -mx-3.5 flex flex-nowrap items-center gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {['All', ...catalog.categories].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#24cfa6] bg-[#24cfa6] text-black shadow-md shadow-[#24cfa6]/20'
                    : 'border-slate-200/90 bg-white text-slate-600 hover:border-[#24cfa6]/50 dark:border-white/[0.08] dark:bg-[#0e0e0e] dark:text-zinc-300 dark:hover:border-white/20'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-black/15 text-black'
                      : 'bg-slate-100 text-slate-500 dark:bg-white/[0.07] dark:text-zinc-400'
                  }`}
                >
                  {categoryCounts[cat] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Range Summary (left) + Search / Track / Sort Controls (right) */}
        <div className="flex flex-col gap-3 border-t border-slate-200/70 pt-4 dark:border-white/[0.08] md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              Showing{' '}
              <strong className="font-bold text-slate-900 dark:text-white">
                {filteredBatches.length === 0 ? 0 : startIdx + 1}–
                {Math.min(startIdx + PAGE_SIZE, filteredBatches.length)}
              </strong>{' '}
              of {filteredBatches.length} batches
            </span>
            {(selectedCategory !== 'All' || selectedTrack !== 'All' || localQuery) && (
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedTrack('All');
                  setLocalQuery('');
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#0f9b78] hover:underline dark:text-[#24cfa6]"
              >
                <X className="h-3 w-3" /> Clear filters
              </button>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-nowrap sm:items-center">
            <div className="relative col-span-2 min-w-0 sm:col-span-1 sm:w-52 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Filter batches..."
                className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#24cfa6] focus:outline-none dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-100 sm:py-2"
              />
              {localQuery && (
                <button
                  onClick={() => setLocalQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={selectedTrack}
              onChange={(e) => setSelectedTrack(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#24cfa6] focus:outline-none dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-200 sm:w-auto sm:max-w-[210px] sm:shrink-0 sm:px-3 sm:py-2"
            >
              <option value="All">All Tracks</option>
              {catalog.tracks.map((track) => (
                <option key={track} value={track}>
                  {track}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full min-w-0 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#24cfa6] focus:outline-none dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-200 sm:w-auto sm:shrink-0 sm:px-3 sm:py-2"
            >
              <option value="order">Default Order</option>
              <option value="lessons">Most Lessons</option>
              <option value="videos">Most Videos</option>
              <option value="pdfs">Most PDFs</option>
              <option value="alpha">A – Z</option>
            </select>
          </div>
        </div>
      </section>

      {/* Course Cards Grid */}
      <section className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pagedBatches.map((batch) => {
          const done = getBatchCompletionCount(batch.batchId, completed);
          const pct = batch.totalLessons > 0 ? Math.min(100, (done / batch.totalLessons) * 100) : 0;

          return (
            <article
              key={batch.batchId}
              onClick={() => onOpenBatch(batch.batchId)}
              className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-1 hover:border-[#24cfa6]/60 dark:border-white/[0.08] dark:bg-[#0e0e0e] dark:hover:border-[#24cfa6]/50"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                <BatchThumbnail
                  src={batch.thumbnail}
                  title={batch.batchName}
                  category={batch.category}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <span className="absolute left-3 top-3 rounded-lg border border-white/15 bg-black/75 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                  {batch.category}
                </span>
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-lg border border-white/10 bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
                  <PlayCircle className="h-3 w-3 text-[#24cfa6]" />
                  {formatNumber(batch.totalLessons)}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#0f9b78] dark:text-[#24cfa6]">
                  {batch.learningTrack}
                </div>
                <h3 className="mt-1.5 line-clamp-2 font-display text-[15px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#0f9b78] dark:text-white dark:group-hover:text-[#24cfa6]">
                  {cleanBatchTitle(batch.batchName)}
                </h3>

                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500 dark:border-white/[0.06] dark:text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {batch.totalModules} mod
                    </span>
                    <span className="flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      {formatNumber(batch.totalVideos)}
                    </span>
                    {batch.totalPDFs > 0 && (
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {formatNumber(batch.totalPDFs)}
                      </span>
                    )}
                  </div>

                  {done > 0 ? (
                    <div className="mt-3 rounded-xl bg-slate-50 p-2.5 dark:bg-black">
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-bold">
                        <span className="text-[#0f9b78] dark:text-[#24cfa6]">
                          {done}/{batch.totalLessons} done ({Math.round(pct)}%)
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onResetBatchProgress(batch.batchId);
                          }}
                          title="Reset progress for this batch"
                          aria-label="Reset progress for this batch"
                          className="flex h-4 w-4 items-center justify-center rounded text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#24cfa6] transition-all"
                          style={{ width: `${Math.max(2, pct)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-100/80 px-3 py-2 text-xs font-semibold text-slate-700 transition group-hover:bg-[#24cfa6] group-hover:text-black dark:bg-white/[0.04] dark:text-zinc-300 dark:group-hover:bg-[#24cfa6] dark:group-hover:text-black">
                      <span>View Batch</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {filteredBatches.length === 0 && (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-white/15">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-zinc-300">
            No batches match your current filters.
          </p>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <nav
          aria-label="Catalog pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-1.5 sm:mt-12 sm:gap-2"
        >
          <button
            disabled={safePage <= 1}
            onClick={() => {
              setPage(Math.max(1, safePage - 1));
              scrollToCourses();
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#24cfa6]/60 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-200 sm:px-3.5"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {Array.from({ length: totalPages }).map((_, i) => {
            const p = i + 1;
            const active = p === safePage;
            return (
              <button
                key={p}
                onClick={() => {
                  setPage(p);
                  scrollToCourses();
                }}
                className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#24cfa6] bg-[#24cfa6] text-black shadow-md shadow-[#24cfa6]/20'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#24cfa6]/60 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-300'
                }`}
              >
                {p}
              </button>
            );
          })}

          <button
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage(Math.min(totalPages, safePage + 1));
              scrollToCourses();
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#24cfa6]/60 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-200 sm:px-3.5"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </main>
  );
}
