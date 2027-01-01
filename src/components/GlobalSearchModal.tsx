import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FileText, Loader2, PlayCircle, Search, X } from 'lucide-react';
import type { BatchSummary, SearchIndexEntry } from '../types';
import { cleanBatchTitle, fetchSearchIndex, formatNumber } from '../lib/data';
import { SearchResultsSkeleton } from './Skeletons';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  batches: BatchSummary[];
  onSelectBatch: (batchId: string) => void;
  onSelectLesson: (batchId: string, lessonId: string) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  batches,
  onSelectBatch,
  onSelectLesson,
}: GlobalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'video' | 'pdf'>('all');
  const [index, setIndex] = useState<SearchIndexEntry[] | null>(null);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(20);

  useEffect(() => {
    setVisibleLimit(20);
  }, [query, typeFilter]);

  const batchMap = useMemo(() => {
    const map = new Map<string, BatchSummary>();
    for (const b of batches) map.set(b.batchId, b);
    return map;
  }, [batches]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 30);

    if (!index && !loadingIndex) {
      setLoadingIndex(true);
      fetchSearchIndex()
        .then((data) => setIndex(data))
        .catch(() => {})
        .finally(() => setLoadingIndex(false));
    }
  }, [open, index, loadingIndex]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const trimmed = query.trim().toLowerCase();

  const matchingBatches = useMemo(() => {
    if (!trimmed) return batches.slice(0, 6);
    return batches
      .filter(
        (b) =>
          b.batchName.toLowerCase().includes(trimmed) ||
          b.category.toLowerCase().includes(trimmed) ||
          b.learningTrack.toLowerCase().includes(trimmed)
      )
      .slice(0, 6);
  }, [batches, trimmed]);

  const matchingLessons = useMemo(() => {
    if (!index || trimmed.length < 2) return [];
    const results: SearchIndexEntry[] = [];
    for (let i = 0; i < index.length; i++) {
      const entry = index[i];
      if (typeFilter === 'video' && entry[4] !== 0) continue;
      if (typeFilter === 'pdf' && entry[4] !== 1) continue;
      if (entry[3].toLowerCase().includes(trimmed)) {
        results.push(entry);
        if (results.length >= 100) break;
      }
    }
    return results;
  }, [index, trimmed, typeFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 p-4 pt-[8vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-[#24cfa6]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any batch, topic, or lesson (e.g. Binary Search, React, MongoDB)..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {loadingIndex && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#24cfa6]" />}
          {query && (
            <button
              onClick={() => setQuery('')}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-md border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            ESC
          </button>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-white/10/70 dark:bg-slate-950/40">
          <div className="flex items-center gap-1.5">
            {(['all', 'video', 'pdf'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                  typeFilter === t
                    ? 'bg-[#24cfa6] text-black'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {t === 'all' ? 'All Lessons' : t === 'pdf' ? 'PDFs Only' : 'Videos Only'}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-500">
            {index
              ? `${formatNumber(index.length)} lessons indexed`
              : loadingIndex
              ? 'Loading lesson index...'
              : 'Ready'}
          </span>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-3">
          {matchingBatches.length > 0 && (
            <div className="mb-4">
              <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {trimmed ? 'Matching Batches' : 'Featured Batches'}
              </div>
              <div className="space-y-1">
                {matchingBatches.map((b) => (
                  <button
                    key={b.batchId}
                    onClick={() => {
                      onSelectBatch(b.batchId);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/80"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#24cfa6]/15 text-[#24cfa6]">
                        <BookOpen className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {cleanBatchTitle(b.batchName)}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {b.category} · {b.learningTrack}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-400">
                      {formatNumber(b.totalLessons)} lessons
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {trimmed.length >= 2 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Lessons</span>
                {matchingLessons.length > 0 && (
                  <span className="text-[10px] font-normal lowercase">
                    showing {Math.min(visibleLimit, matchingLessons.length)} of{' '}
                    {matchingLessons.length}
                    {matchingLessons.length === 100 ? '+' : ''}
                  </span>
                )}
              </div>
              {loadingIndex && !index ? (
                <SearchResultsSkeleton />
              ) : matchingLessons.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  No lessons matched "{query}".
                </div>
              ) : (
                <div className="space-y-1">
                  {matchingLessons.slice(0, visibleLimit).map((entry) => {
                    const [batchId, , lessonId, title, isPdf] = entry;
                    const batch = batchMap.get(batchId);
                    return (
                      <button
                        key={lessonId}
                        onClick={() => {
                          onSelectLesson(batchId, lessonId);
                          onClose();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      >
                        {isPdf ? (
                          <FileText className="h-4 w-4 shrink-0 text-amber-500" />
                        ) : (
                          <PlayCircle className="h-4 w-4 shrink-0 text-[#24cfa6]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {title}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {batch ? cleanBatchTitle(batch.batchName) : batchId}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            isPdf
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                              : 'bg-[#24cfa6]/15 text-[#0f9b78] dark:text-[#24cfa6]'
                          }`}
                        >
                          {isPdf ? 'PDF' : 'Video'}
                        </span>
                      </button>
                    );
                  })}
                  {matchingLessons.length > visibleLimit && (
                    <button
                      onClick={() => setVisibleLimit((v) => v + 20)}
                      className="mt-2 flex w-full items-center justify-center rounded-xl border border-slate-200 py-2 text-xs font-semibold text-[#0f9b78] transition hover:bg-slate-50 dark:border-white/10 dark:text-[#24cfa6] dark:hover:bg-neutral-900"
                    >
                      Load more ({matchingLessons.length - visibleLimit} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {trimmed.length > 0 && trimmed.length < 2 && (
            <div className="py-6 text-center text-xs text-slate-500">
              Type at least 2 characters to search across all 36,161 lessons.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
