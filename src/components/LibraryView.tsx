import { useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  NotebookPen,
  PlayCircle,
  Upload,
  X,
} from 'lucide-react';
import type { CatalogData, UserState } from '../types';
import { cleanBatchTitle, formatNumber, getBatchCompletionCount } from '../lib/data';

interface LibraryViewProps {
  catalog: CatalogData;
  userState: UserState;
  onOpenBatch: (batchId: string, lessonId?: string) => void;
  onRemoveBookmark: (lessonId: string) => void;
  onRemoveHistoryItem: (lessonId: string) => void;
  onClearHistory: () => void;
  onResetBatchProgress: (batchId: string) => void;
  onClearAllProgress: () => void;
  onRemoveNote: (lessonId: string) => void;
  onImportState: (next: UserState) => void;
}

export function LibraryView({
  catalog,
  userState,
  onOpenBatch,
  onRemoveBookmark,
  onRemoveHistoryItem,
  onClearHistory,
  onResetBatchProgress,
  onClearAllProgress,
  onRemoveNote,
  onImportState,
}: LibraryViewProps) {
  const [tab, setTab] = useState<'progress' | 'bookmarks' | 'history' | 'notes'>('progress');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const bookmarks = Object.values(userState.bookmarks).sort((a, b) => b.savedAt - a.savedAt);
  const noteEntries = Object.entries(userState.notes);

  const inProgressBatches = catalog.batches
    .map((b) => ({
      batch: b,
      done: getBatchCompletionCount(b.batchId, userState.completed),
    }))
    .filter((item) => item.done > 0)
    .sort((a, b) => b.done - a.done);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learning-studio-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as UserState;
        if (parsed && typeof parsed === 'object' && parsed.completed) {
          onImportState(parsed);
          setImportMsg('Progress imported successfully!');
        } else {
          setImportMsg('Invalid backup JSON file.');
        }
      } catch {
        setImportMsg('Could not parse JSON file.');
      }
      setTimeout(() => setImportMsg(null), 3500);
    };
    reader.readAsText(file);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My Library & Progress
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Everything is tracked in browser local storage. Click the{' '}
            <X className="inline h-3.5 w-3.5 text-rose-500" /> icon anytime to remove an item.
          </p>
        </div>

        <div className="grid grid-cols-2 items-center gap-2 sm:flex">
          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#24cfa6]/50 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-200 dark:hover:bg-white/5 sm:py-2"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#24cfa6] px-3.5 py-2.5 text-xs font-bold text-black shadow-sm transition hover:bg-[#2ee6b9] sm:py-2"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => handleImport(e.target.files?.[0])}
          />
        </div>
      </div>

      {importMsg && (
        <div className="mt-4 rounded-xl border border-[#24cfa6]/30 bg-[#24cfa6]/10 px-4 py-2 text-xs font-semibold text-[#0f9b78] dark:text-[#24cfa6]">
          {importMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-white/10 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {[
            { id: 'progress', label: `Progress (${inProgressBatches.length})`, icon: CheckCircle2 },
            { id: 'bookmarks', label: `Saved (${bookmarks.length})`, icon: Bookmark },
            { id: 'history', label: `History (${userState.history.length})`, icon: Clock },
            { id: 'notes', label: `Notes (${noteEntries.length})`, icon: NotebookPen },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-[#24cfa6] text-black shadow-sm shadow-[#24cfa6]/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0e0e0e] dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'progress' && inProgressBatches.length > 0 && (
          <button
            onClick={onClearAllProgress}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
          >
            <X className="h-3.5 w-3.5" /> Reset All Progress
          </button>
        )}

        {tab === 'history' && userState.history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
          >
            <X className="h-3.5 w-3.5" /> Clear History
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'progress' &&
          (inProgressBatches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-zinc-700">
              Complete any lesson to track your batch progress here.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {inProgressBatches.map(({ batch, done }) => {
                const pct = Math.min(100, (done / batch.totalLessons) * 100);
                return (
                  <div
                    key={batch.batchId}
                    className="group relative rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-[#24cfa6]/60 dark:border-white/10 dark:bg-[#0e0e0e]"
                  >
                    <button
                      onClick={() => onResetBatchProgress(batch.batchId)}
                      aria-label="Delete batch progress"
                      title="Delete progress for this batch"
                      className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-500"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => onOpenBatch(batch.batchId)}
                      className="w-full pr-8 text-left"
                    >
                      <div className="truncate text-sm font-bold text-slate-900 group-hover:text-[#24cfa6] dark:text-white">
                        {cleanBatchTitle(batch.batchName)}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                        <span>
                          {formatNumber(done)} / {formatNumber(batch.totalLessons)} lessons
                        </span>
                        <span className="font-bold text-[#0f9b78] dark:text-[#24cfa6]">
                          {Math.round(pct)}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#24cfa6] to-[#2ee6b9] transition-all"
                          style={{ width: `${Math.max(2, pct)}%` }}
                        />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}

        {tab === 'bookmarks' &&
          (bookmarks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-zinc-700">
              No saved lessons yet. Click <strong>Save</strong> inside any lesson to bookmark it.
            </div>
          ) : (
            <div className="space-y-2.5">
              {bookmarks.map((bm) => (
                <div
                  key={bm.lessonId}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm dark:border-white/10 dark:bg-[#0e0e0e]"
                >
                  <button
                    onClick={() => onOpenBatch(bm.batchId, bm.lessonId)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {bm.lessonType === 'pdf' ? (
                      <FileText className="h-5 w-5 shrink-0 text-amber-500" />
                    ) : (
                      <PlayCircle className="h-5 w-5 shrink-0 text-[#24cfa6]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 hover:text-[#24cfa6] dark:text-white">
                        {bm.lessonTitle}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-zinc-400">
                        {cleanBatchTitle(bm.batchName)} · {bm.moduleName}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => onRemoveBookmark(bm.lessonId)}
                    aria-label="Remove saved lesson"
                    title="Remove saved lesson"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ))}

        {tab === 'history' &&
          (userState.history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-zinc-700">
              Your recently opened lessons will appear here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {userState.history.map((h) => (
                <div
                  key={`${h.lessonId}-${h.timestamp}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm transition hover:border-[#24cfa6]/50 dark:border-white/10 dark:bg-[#0e0e0e]"
                >
                  <button
                    onClick={() => onOpenBatch(h.batchId, h.lessonId)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {h.lessonType === 'pdf' ? (
                      <FileText className="h-5 w-5 shrink-0 text-amber-500" />
                    ) : (
                      <PlayCircle className="h-5 w-5 shrink-0 text-[#24cfa6]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {h.lessonTitle}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-zinc-400">
                        {cleanBatchTitle(h.batchName)} · {h.moduleName}
                      </div>
                    </div>
                  </button>
                  <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">
                    {new Date(h.timestamp).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => onRemoveHistoryItem(h.lessonId)}
                    aria-label="Delete history item"
                    title="Delete from history"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ))}

        {tab === 'notes' &&
          (noteEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-zinc-700">
              No personal notes saved yet. Add notes in the <strong>My Notes</strong> tab inside any
              lesson.
            </div>
          ) : (
            <div className="space-y-3">
              {noteEntries.map(([lessonId, text]) => {
                const batchId = lessonId.split(':')[0];
                const batch = catalog.batches.find((b) => b.batchId === batchId);
                return (
                  <div
                    key={lessonId}
                    className="relative rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0e0e0e]"
                  >
                    <button
                      onClick={() => onRemoveNote(lessonId)}
                      aria-label="Delete note"
                      title="Delete note"
                      className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onOpenBatch(batchId, lessonId)}
                      className="pr-8 text-xs font-bold text-[#0f9b78] hover:underline dark:text-[#24cfa6]"
                    >
                      {batch ? cleanBatchTitle(batch.batchName) : batchId}
                    </button>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-zinc-200">
                      {text}
                    </p>
                  </div>
                );
              })}
            </div>
          ))}
      </div>
    </main>
  );
}
