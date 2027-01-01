import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { BatchDetail, CompactLesson, CompactModule, UserState } from '../types';
import { cleanBatchTitle, fetchBatch, formatNumber, formatSeconds } from '../lib/data';
import { StudioSkeleton } from './Skeletons';

interface FlatLessonRef {
  moduleIdx: number;
  module: CompactModule;
  lesson: CompactLesson;
  flatIdx: number;
}

interface StudioViewProps {
  batchId: string;
  initialLessonId?: string;
  userState: UserState;
  onBack: () => void;
  onToggleComplete: (lessonId: string, force?: boolean) => void;
  onResetBatchProgress: (batchId: string) => void;
  onToggleBookmark: (entry: {
    batchId: string;
    batchName: string;
    lessonId: string;
    lessonTitle: string;
    lessonType: 'video' | 'pdf';
    moduleIdx: number;
    moduleName: string;
    savedAt: number;
  }) => void;
  onRecordHistory: (entry: {
    batchId: string;
    batchName: string;
    lessonId: string;
    lessonTitle: string;
    lessonType: 'video' | 'pdf';
    moduleIdx: number;
    moduleName: string;
    timestamp: number;
  }) => void;
  onSaveNote: (lessonId: string, text: string) => void;
  onSavePlaybackPos: (lessonId: string, seconds: number) => void;
  onSetSpeed: (speed: number) => void;
  onToggleAutoAdvance: () => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

export function StudioView({
  batchId,
  initialLessonId,
  userState,
  onBack,
  onToggleComplete,
  onResetBatchProgress,
  onToggleBookmark,
  onRecordHistory,
  onSaveNote,
  onSavePlaybackPos,
  onSetSpeed,
  onToggleAutoAdvance,
}: StudioViewProps) {
  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({ 0: true });
  const [moduleLimits, setModuleLimits] = useState<Record<number, number>>({});
  const [mediaLoading, setMediaLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState<'all' | 'video' | 'pdf' | 'done' | 'saved'>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'resources'>('overview');
  const [resumeBanner, setResumeBanner] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedPosRef = useRef<number>(0);

  // Load batch JSON
  useEffect(() => {
    let cancelled = false;
    setBatch(null);
    setError(null);
    fetchBatch(batchId)
      .then((data) => {
        if (cancelled) return;
        setBatch(data);
        const targetId =
          initialLessonId ||
          userState.lastLessonByBatch[batchId] ||
          data.modules?.[0]?.lessons?.[0]?.id ||
          null;
        setActiveLessonId(targetId);

        if (targetId) {
          const mIdx = data.modules.findIndex((m) => m.lessons.some((l) => l.id === targetId));
          if (mIdx >= 0) {
            setExpandedModules({ [mIdx]: true });
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to load batch');
      });
    return () => {
      cancelled = true;
    };
  }, [batchId, initialLessonId]);

  const flatLessons = useMemo<FlatLessonRef[]>(() => {
    if (!batch) return [];
    const list: FlatLessonRef[] = [];
    batch.modules.forEach((mod, mIdx) => {
      mod.lessons.forEach((lesson) => {
        list.push({ moduleIdx: mIdx, module: mod, lesson, flatIdx: list.length });
      });
    });
    return list;
  }, [batch]);

  const activeRef = useMemo(
    () => flatLessons.find((f) => f.lesson.id === activeLessonId) || flatLessons[0] || null,
    [flatLessons, activeLessonId]
  );

  useEffect(() => {
    if (!batch || !activeRef) return;
    onRecordHistory({
      batchId: batch.batchId,
      batchName: batch.batchName,
      lessonId: activeRef.lesson.id,
      lessonTitle: activeRef.lesson.t,
      lessonType: activeRef.lesson.k,
      moduleIdx: activeRef.moduleIdx,
      moduleName: activeRef.module.name,
      timestamp: Date.now(),
    });
    const savedPos = userState.playbackPositions[activeRef.lesson.id];
    setResumeBanner(savedPos && savedPos > 10 ? savedPos : null);
    setMediaLoading(true);
    lastSavedPosRef.current = 0;
  }, [activeRef?.lesson.id, batch?.batchId]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = userState.playbackSpeed;
    }
  }, [userState.playbackSpeed, activeRef?.lesson.id]);

  const selectLesson = (lessonId: string, moduleIdx?: number) => {
    setActiveLessonId(lessonId);
    if (moduleIdx !== undefined) {
      setExpandedModules((prev) => ({ ...prev, [moduleIdx]: true }));
    }
  };

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !activeRef) return;
    const now = vid.currentTime;
    if (Math.abs(now - lastSavedPosRef.current) >= 5) {
      lastSavedPosRef.current = now;
      onSavePlaybackPos(activeRef.lesson.id, now);
    }
  };

  const handleVideoEnded = () => {
    if (!activeRef) return;
    onToggleComplete(activeRef.lesson.id, true);
    if (userState.autoAdvance && activeRef.flatIdx < flatLessons.length - 1) {
      const next = flatLessons[activeRef.flatIdx + 1];
      selectLesson(next.lesson.id, next.moduleIdx);
    }
  };

  const skipVideo = (delta: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + delta));
  };

  const batchCompletedCount = useMemo(() => {
    if (!batch) return 0;
    let c = 0;
    for (const ref of flatLessons) {
      if (userState.completed[ref.lesson.id]) c++;
    }
    return c;
  }, [batch, flatLessons, userState.completed]);

  const modulePdfs = useMemo(() => {
    if (!activeRef) return [];
    return activeRef.module.lessons.filter((l) => l.k === 'pdf');
  }, [activeRef]);

  const filteredModules = useMemo(() => {
    if (!batch) return [];
    const q = sidebarQuery.trim().toLowerCase();
    return batch.modules
      .map((mod, mIdx) => {
        const lessons = mod.lessons.filter((l) => {
          if (sidebarFilter === 'video' && l.k !== 'video') return false;
          if (sidebarFilter === 'pdf' && l.k !== 'pdf') return false;
          if (sidebarFilter === 'done' && !userState.completed[l.id]) return false;
          if (sidebarFilter === 'saved' && !userState.bookmarks[l.id]) return false;
          if (q && !l.t.toLowerCase().includes(q) && !mod.name.toLowerCase().includes(q)) {
            return false;
          }
          return true;
        });
        return { mod, mIdx, lessons };
      })
      .filter((entry) => entry.lessons.length > 0);
  }, [batch, sidebarQuery, sidebarFilter, userState.completed, userState.bookmarks]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{error}</h2>
        <button
          onClick={onBack}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-[#2ee6b9]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </button>
      </div>
    );
  }

  if (!batch || !activeRef) {
    return <StudioSkeleton />;
  }

  const lesson = activeRef.lesson;
  const isCompleted = Boolean(userState.completed[lesson.id]);
  const isBookmarked = Boolean(userState.bookmarks[lesson.id]);
  const noteValue = userState.notes[lesson.id] || '';
  const prevRef = activeRef.flatIdx > 0 ? flatLessons[activeRef.flatIdx - 1] : null;
  const nextRef =
    activeRef.flatIdx < flatLessons.length - 1 ? flatLessons[activeRef.flatIdx + 1] : null;
  const batchProgressPct =
    batch.totalLessons > 0 ? (batchCompletedCount / batch.totalLessons) * 100 : 0;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50 dark:bg-black">
      {/* Studio Sub-Header */}
      <div className="border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-black/90 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={onBack}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">All Batches</span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {cleanBatchTitle(batch.batchName)}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                <span>{batch.category}</span>
                <span>·</span>
                <span className="font-semibold text-[#0f9b78] dark:text-[#24cfa6]">
                  {batchCompletedCount}/{batch.totalLessons} completed (
                  {Math.round(batchProgressPct)}%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 md:flex">
              <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#24cfa6] to-[#2ee6b9] transition-all"
                  style={{ width: `${batchProgressPct}%` }}
                />
              </div>
              {batchCompletedCount > 0 && (
                <button
                  onClick={() => onResetBatchProgress(batch.batchId)}
                  title="Reset batch progress"
                  aria-label="Reset batch progress"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-500 dark:border-zinc-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {sidebarOpen ? (
                <>
                  <PanelRightClose className="h-4 w-4" />
                  <span className="hidden sm:inline">Hide Curriculum</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-4 w-4" />
                  <span className="hidden sm:inline">Curriculum</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
        {/* Left Theater Column */}
        <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
          {/* Video or PDF Player */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-2xl dark:border-zinc-800">
            {lesson.k === 'video' ? (
              lesson.vid?.src ? (
                <div className="relative">
                  <video
                    ref={videoRef}
                    key={lesson.id}
                    src={lesson.vid.src}
                    controls
                    controlsList="nodownload"
                    disablePictureInPicture
                    playsInline
                    preload="metadata"
                    onContextMenu={(e) => e.preventDefault()}
                    onLoadStart={() => setMediaLoading(true)}
                    onCanPlay={() => setMediaLoading(false)}
                    onWaiting={() => setMediaLoading(true)}
                    onPlaying={() => setMediaLoading(false)}
                    onTimeUpdate={handleVideoTimeUpdate}
                    onEnded={handleVideoEnded}
                    onLoadedMetadata={() => {
                      setMediaLoading(false);
                      if (videoRef.current) {
                        videoRef.current.playbackRate = userState.playbackSpeed;
                      }
                    }}
                    className="aspect-video w-full bg-black"
                  />
                  {mediaLoading && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
                      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/80 px-3.5 py-2 text-xs font-semibold text-white">
                        <Loader2 className="h-4 w-4 animate-spin text-[#24cfa6]" />
                        Loading video...
                      </div>
                    </div>
                  )}
                  {resumeBanner && (
                    <div className="absolute left-3 top-3 flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/90 px-3 py-1.5 text-xs text-white shadow-lg backdrop-blur-md">
                      <span>Resume from {formatSeconds(resumeBanner)}?</span>
                      <button
                        onClick={() => {
                          if (videoRef.current) {
                            videoRef.current.currentTime = resumeBanner;
                            videoRef.current.play().catch(() => {});
                          }
                          setResumeBanner(null);
                        }}
                        className="rounded-md bg-indigo-600 px-2 py-0.5 font-semibold hover:bg-[#2ee6b9]"
                      >
                        Resume
                      </button>
                      <button
                        onClick={() => setResumeBanner(null)}
                        aria-label="Dismiss resume prompt"
                        className="rounded p-0.5 text-zinc-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-6 text-center text-zinc-300">
                  <AlertCircle className="h-10 w-10 text-amber-400" />
                  <h3 className="mt-3 text-base font-bold text-white">Video Unavailable</h3>
                  <p className="mt-1 max-w-md text-xs text-zinc-400">
                    {lesson.vid?.reason || 'No video source URL is available for this lesson.'}
                  </p>
                </div>
              )
            ) : lesson.doc?.preview ? (
              <div className="flex flex-col bg-black">
                <div className="flex items-center gap-2 border-b border-white/10 bg-neutral-950 px-4 py-2.5 text-xs text-zinc-300">
                  <FileText className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="truncate font-semibold">
                    {lesson.doc.file || `${lesson.t}.pdf`}
                  </span>
                </div>
                <div className="relative">
                  {mediaLoading && (
                    <div className="shimmer pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60">
                      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/85 px-3.5 py-2 text-xs font-semibold text-white">
                        <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                        Loading PDF preview...
                      </div>
                    </div>
                  )}
                  <iframe
                    key={lesson.id}
                    src={lesson.doc.preview}
                    title={lesson.t}
                    onLoad={() => setMediaLoading(false)}
                    className="h-[50vh] w-full bg-white sm:h-[62vh]"
                    allow="autoplay"
                  />
                </div>
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-6 text-center text-zinc-300">
                <AlertCircle className="h-10 w-10 text-amber-400" />
                <h3 className="mt-3 text-base font-bold text-white">Document Unavailable</h3>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  {lesson.doc?.reason || 'No preview URL was found for this document.'}
                </p>
              </div>
            )}
          </div>

          {/* Video Quick Controls Strip */}
          {lesson.k === 'video' && lesson.vid?.src && (
            <div className="mt-3 flex flex-col gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-sm dark:border-white/10 dark:bg-[#0e0e0e] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-3.5 sm:py-2">
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                <button
                  onClick={() => skipVideo(-10)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> -10s
                </button>
                <button
                  onClick={() => skipVideo(10)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/10"
                >
                  +10s <RotateCw className="h-3.5 w-3.5" />
                </button>
                <div className="mx-1 h-4 w-px shrink-0 bg-slate-200 dark:bg-white/10" />
                <div className="flex shrink-0 items-center gap-1">
                  {SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      onClick={() => onSetSpeed(spd)}
                      className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-bold transition sm:py-0.5 ${
                        userState.playbackSpeed === spd
                          ? 'bg-[#24cfa6] text-black shadow-sm'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={onToggleAutoAdvance}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:w-auto sm:py-1 ${
                  userState.autoAdvance
                    ? 'bg-[#24cfa6]/15 text-[#0f9b78] dark:text-[#24cfa6]'
                    : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-zinc-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-next: {userState.autoAdvance ? 'ON' : 'OFF'}
              </button>
            </div>
          )}

          {/* Lesson Header & Action Bar */}
          <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0e0e0e] sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      lesson.k === 'pdf'
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'bg-[#24cfa6]/15 text-[#0f9b78] dark:text-[#24cfa6]'
                    }`}
                  >
                    {lesson.k}
                  </span>
                  <span className="truncate font-medium text-slate-500 dark:text-zinc-400">
                    Module {activeRef.module.order}: {activeRef.module.name}
                  </span>
                  <span className="text-slate-400 dark:text-zinc-500">
                    ({activeRef.flatIdx + 1} / {formatNumber(flatLessons.length)})
                  </span>
                </div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  {lesson.t}
                </h2>
              </div>

              <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                <button
                  onClick={() =>
                    onToggleBookmark({
                      batchId: batch.batchId,
                      batchName: batch.batchName,
                      lessonId: lesson.id,
                      lessonTitle: lesson.t,
                      lessonType: lesson.k,
                      moduleIdx: activeRef.moduleIdx,
                      moduleName: activeRef.module.name,
                      savedAt: Date.now(),
                    })
                  }
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:py-2 ${
                    isBookmarked
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                  {isBookmarked ? 'Saved' : 'Save'}
                </button>

                <button
                  onClick={() => onToggleComplete(lesson.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold shadow-sm transition sm:py-2 ${
                    isCompleted
                      ? 'bg-[#24cfa6] text-black hover:bg-[#2ee6b9]'
                      : 'bg-[#24cfa6] text-black hover:bg-[#2ee6b9]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isCompleted ? 'Completed' : 'Mark Complete'}
                </button>
              </div>
            </div>

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-white/10">
              <button
                disabled={!prevRef}
                onClick={() => prevRef && selectLesson(prevRef.lesson.id, prevRef.moduleIdx)}
                className="inline-flex max-w-[46%] items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-white/10 sm:gap-1.5 sm:px-2.5 sm:py-1.5"
              >
                <ChevronLeft className="h-4 w-4 shrink-0" />
                <span className="truncate">{prevRef ? prevRef.lesson.t : 'Start'}</span>
              </button>

              <button
                disabled={!nextRef}
                onClick={() => {
                  if (!isCompleted) onToggleComplete(lesson.id, true);
                  if (nextRef) selectLesson(nextRef.lesson.id, nextRef.moduleIdx);
                }}
                className="inline-flex max-w-[48%] items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-[#24cfa6] hover:text-black disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-[#24cfa6] dark:hover:text-black sm:gap-1.5 sm:py-1.5"
              >
                <span className="truncate">
                  {nextRef ? `Next: ${nextRef.lesson.t}` : 'End'}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Bottom Tabs: Overview / Notes / Module PDFs */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-white/10 dark:bg-[#0e0e0e]">
            <div className="no-scrollbar flex overflow-x-auto border-b border-slate-200 px-2 dark:border-white/10 sm:px-4">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'notes', label: `My Notes${noteValue ? ' •' : ''}` },
                { id: 'resources', label: `Module PDFs (${modulePdfs.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-3 text-xs font-semibold transition sm:px-4 ${
                    activeTab === tab.id
                      ? 'border-[#24cfa6] text-[#0f9b78] dark:text-[#24cfa6]'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 gap-3.5 text-xs sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="font-medium text-slate-400">Batch</div>
                    <div className="mt-1 truncate font-bold text-slate-800 dark:text-zinc-100">
                      {cleanBatchTitle(batch.batchName)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="font-medium text-slate-400">Learning Track</div>
                    <div className="mt-1 truncate font-bold text-slate-800 dark:text-zinc-100">
                      {batch.learningTrack}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="font-medium text-slate-400">Status</div>
                    <div
                      className={`mt-1 font-bold capitalize ${
                        lesson.s === 'unavailable'
                          ? 'text-rose-500'
                          : 'text-[#0f9b78] dark:text-[#24cfa6]'
                      }`}
                    >
                      {lesson.s}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'notes' && (
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 font-medium">
                      <NotebookPen className="h-3.5 w-3.5 text-[#24cfa6]" />
                      Personal notes (auto-saved locally)
                    </span>
                    <div className="flex items-center gap-2">
                      <span>{noteValue.length} chars</span>
                      {noteValue && (
                        <button
                          onClick={() => onSaveNote(lesson.id, '')}
                          title="Delete note"
                          className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                        >
                          <X className="h-3 w-3" /> Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    value={noteValue}
                    onChange={(e) => onSaveNote(lesson.id, e.target.value)}
                    rows={6}
                    placeholder="Write timestamps, key takeaways, code snippets, or doubts to revisit..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#24cfa6] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              )}

              {activeTab === 'resources' && (
                <div>
                  {modulePdfs.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No PDF resources are listed in this module.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {modulePdfs.map((pdf) => (
                        <button
                          key={pdf.id}
                          onClick={() => selectLesson(pdf.id, activeRef.moduleIdx)}
                          className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-left transition hover:border-[#24cfa6]/60 dark:border-white/10 dark:hover:bg-neutral-900"
                        >
                          <FileText className="h-4 w-4 shrink-0 text-amber-500" />
                          <span className="truncate text-sm font-medium text-slate-800 hover:text-[#24cfa6] dark:text-zinc-200">
                            {pdf.t}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Curriculum Sidebar */}
        {sidebarOpen && (
          <aside className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white dark:border-white/10 dark:bg-black lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-[376px] lg:border-l lg:border-t-0">
            <div className="border-b border-slate-200 p-3.5 dark:border-zinc-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={sidebarQuery}
                  onChange={(e) => setSidebarQuery(e.target.value)}
                  placeholder="Search lessons in this batch..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#24cfa6] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {sidebarQuery && (
                  <button
                    onClick={() => setSidebarQuery('')}
                    aria-label="Clear lesson search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-1">
                {(['all', 'video', 'pdf', 'done', 'saved'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setSidebarFilter(f)}
                    className={`flex-1 rounded-lg py-1.5 text-[10px] font-bold capitalize transition ${
                      sidebarFilter === f
                        ? 'bg-[#24cfa6] text-black shadow-sm'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5">
              {filteredModules.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No lessons match your filter.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredModules.map(({ mod, mIdx, lessons }) => {
                    const isOpen =
                      sidebarQuery.trim().length > 0 ||
                      sidebarFilter !== 'all' ||
                      Boolean(expandedModules[mIdx]);
                    const modDone = mod.lessons.filter((l) => userState.completed[l.id]).length;

                    return (
                      <div
                        key={mod.id}
                        className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/60 dark:border-zinc-800/80 dark:bg-zinc-950/35"
                      >
                        <button
                          onClick={() =>
                            setExpandedModules((prev) => ({ ...prev, [mIdx]: !isOpen }))
                          }
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-zinc-800/60"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-slate-800 dark:text-zinc-100">
                              {mod.order}. {mod.name}
                            </div>
                            <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                              {modDone}/{mod.total} done
                              {mod.pdfs > 0 ? ` · ${mod.pdfs} PDF` : ''}
                            </div>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="border-t border-slate-200/60 bg-white dark:border-zinc-800/60 dark:bg-zinc-900/40">
                            {(() => {
                              const limit = moduleLimits[mIdx] || 30;
                              const visibleLessons = lessons.slice(0, limit);
                              const remaining = lessons.length - visibleLessons.length;
                              return (
                                <>
                                  {visibleLessons.map((l) => {
                              const active = l.id === activeRef.lesson.id;
                              const done = Boolean(userState.completed[l.id]);
                              const saved = Boolean(userState.bookmarks[l.id]);
                              const hasNote = Boolean(userState.notes[l.id]);

                              return (
                                <div
                                  key={l.id}
                                  className={`flex items-start gap-2.5 border-b border-slate-100 px-3 py-2.5 last:border-b-0 dark:border-zinc-800/50 ${
                                    active
                                      ? 'border-l-2 border-l-[#24cfa6] bg-[#24cfa6]/10 dark:bg-[#24cfa6]/15'
                                      : 'hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                                  }`}
                                >
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleComplete(l.id);
                                    }}
                                    aria-label={done ? 'Remove completed status' : 'Mark complete'}
                                    title={done ? 'Uncheck to delete progress' : 'Mark complete'}
                                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                      done
                                        ? 'border-[#24cfa6] bg-[#24cfa6] text-white hover:border-rose-500 hover:bg-rose-500'
                                        : 'border-slate-300 hover:border-[#24cfa6] dark:border-zinc-600'
                                    }`}
                                  >
                                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                                  </button>

                                  <button
                                    onClick={() => selectLesson(l.id, mIdx)}
                                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                                  >
                                    {l.k === 'pdf' ? (
                                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                                    ) : (
                                      <PlayCircle
                                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                          active ? 'text-[#24cfa6]' : 'text-slate-400'
                                        }`}
                                      />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div
                                        className={`text-xs leading-snug ${
                                          active
                                            ? 'font-bold text-[#0f9b78] dark:text-[#24cfa6]'
                                            : done
                                            ? 'text-slate-500 dark:text-zinc-400'
                                            : 'font-medium text-slate-800 dark:text-zinc-200'
                                        }`}
                                      >
                                        {l.t}
                                      </div>
                                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                                        <span className="uppercase">{l.k}</span>
                                        {saved && <span className="text-amber-500">· Saved</span>}
                                        {hasNote && <span className="text-[#24cfa6]">· Note</span>}
                                        {l.s === 'unavailable' && (
                                          <span className="text-rose-400">· Unavailable</span>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                </div>
                              );
                            })}
                                  {remaining > 0 && (
                                    <button
                                      onClick={() =>
                                        setModuleLimits((prev) => ({
                                          ...prev,
                                          [mIdx]: limit + 30,
                                        }))
                                      }
                                      className="flex w-full items-center justify-center border-t border-slate-100 py-2.5 text-xs font-semibold text-[#0f9b78] transition hover:bg-slate-50 dark:border-white/5 dark:text-[#24cfa6] dark:hover:bg-neutral-900"
                                    >
                                      Show {Math.min(30, remaining)} more ({remaining} left)
                                    </button>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
