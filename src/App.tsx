import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import type { CatalogData, UserState } from './types';
import { fetchCatalog } from './lib/data';
import { initClientProtection, watchDevToolsState } from './lib/protection';
import { CatalogSkeleton } from './components/Skeletons';
import {
  clearAllProgress,
  clearHistory,
  loadUserState,
  recordHistory,
  removeBookmark,
  removeHistoryItem,
  removeNote,
  resetBatchProgress,
  saveUserState,
  setLessonNote,
  toggleBookmark,
  toggleLessonComplete,
} from './lib/storage';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { CatalogView } from './components/CatalogView';
import { StudioView } from './components/StudioView';
import { LibraryView } from './components/LibraryView';

function parseHashRoute(): ActiveRoute {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw || raw === '/') return { view: 'catalog' };
  if (raw === 'library') return { view: 'library' };
  if (raw.startsWith('batch/')) {
    const rest = raw.slice('batch/'.length);
    const [batchPart, queryPart] = rest.split('?');
    const params = new URLSearchParams(queryPart || '');
    const lessonId = params.get('lesson') || undefined;
    return { view: 'batch', batchId: decodeURIComponent(batchPart), lessonId };
  }
  return { view: 'catalog' };
}

function buildHash(route: ActiveRoute): string {
  if (route.view === 'library') return '#/library';
  if (route.view === 'batch') {
    const q = route.lessonId ? `?lesson=${encodeURIComponent(route.lessonId)}` : '';
    return `#/batch/${encodeURIComponent(route.batchId)}${q}`;
  }
  return '#/';
}

export function App() {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<ActiveRoute>(() => parseHashRoute());
  const [searchOpen, setSearchOpen] = useState(false);
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [userState, setUserState] = useState<UserState>(() => loadUserState());

  useEffect(() => {
    const cleanupProtection = initClientProtection();
    const cleanupWatch = watchDevToolsState(setDevToolsOpen);
    return () => {
      cleanupProtection();
      cleanupWatch();
    };
  }, []);

  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', userState.theme === 'dark');
  }, [userState.theme]);

  useEffect(() => {
    fetchCatalog()
      .then((data) => setCatalog(data))
      .catch((err) => setError(err?.message || 'Failed to load catalog.json'));
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = useCallback((next: ActiveRoute) => {
    window.location.hash = buildHash(next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleToggleComplete = useCallback((lessonId: string, force?: boolean) => {
    setUserState((prev) => toggleLessonComplete(prev, lessonId, force));
  }, []);

  const handleToggleBookmark = useCallback(
    (entry: Parameters<typeof toggleBookmark>[1]) => {
      setUserState((prev) => toggleBookmark(prev, entry));
    },
    []
  );

  const handleRecordHistory = useCallback(
    (entry: Parameters<typeof recordHistory>[1]) => {
      setUserState((prev) => recordHistory(prev, entry));
    },
    []
  );

  const handleSaveNote = useCallback((lessonId: string, text: string) => {
    setUserState((prev) => setLessonNote(prev, lessonId, text));
  }, []);

  const handleSavePlaybackPos = useCallback((lessonId: string, seconds: number) => {
    setUserState((prev) => ({
      ...prev,
      playbackPositions: { ...prev.playbackPositions, [lessonId]: seconds },
    }));
  }, []);

  const handleRemoveHistoryItem = useCallback((lessonId: string) => {
    setUserState((prev) => removeHistoryItem(prev, lessonId));
  }, []);

  const handleClearHistory = useCallback(() => {
    setUserState((prev) => clearHistory(prev));
  }, []);

  const handleResetBatchProgress = useCallback((batchId: string) => {
    setUserState((prev) => resetBatchProgress(prev, batchId));
  }, []);

  const handleClearAllProgress = useCallback(() => {
    setUserState((prev) => clearAllProgress(prev));
  }, []);

  const handleRemoveBookmark = useCallback((lessonId: string) => {
    setUserState((prev) => removeBookmark(prev, lessonId));
  }, []);

  const handleRemoveNote = useCallback((lessonId: string) => {
    setUserState((prev) => removeNote(prev, lessonId));
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center text-zinc-200">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-lg font-bold">Could not load Learning Studio data</h1>
        <p className="mt-1 text-sm text-zinc-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-black dark:text-zinc-100">
      <Navbar
        route={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        theme={userState.theme}
        onToggleTheme={() =>
          setUserState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        completedCount={Object.keys(userState.completed).length}
        bookmarkCount={Object.keys(userState.bookmarks).length}
        totalLessons={catalog?.summary.totalLessons || 0}
      />

      {!catalog ? (
        <CatalogSkeleton />
      ) : route.view === 'catalog' ? (
        <CatalogView
          catalog={catalog}
          completed={userState.completed}
          history={userState.history}
          onOpenBatch={(batchId, lessonId) => navigate({ view: 'batch', batchId, lessonId })}
          onRemoveHistoryItem={handleRemoveHistoryItem}
          onResetBatchProgress={handleResetBatchProgress}
          onClearAllProgress={handleClearAllProgress}
        />
      ) : route.view === 'library' ? (
        <LibraryView
          catalog={catalog}
          userState={userState}
          onOpenBatch={(batchId, lessonId) => navigate({ view: 'batch', batchId, lessonId })}
          onRemoveBookmark={handleRemoveBookmark}
          onRemoveHistoryItem={handleRemoveHistoryItem}
          onClearHistory={handleClearHistory}
          onResetBatchProgress={handleResetBatchProgress}
          onClearAllProgress={handleClearAllProgress}
          onRemoveNote={handleRemoveNote}
          onImportState={(next) => setUserState(next)}
        />
      ) : (
        <StudioView
          batchId={route.batchId}
          initialLessonId={route.lessonId}
          userState={userState}
          onBack={() => navigate({ view: 'catalog' })}
          onToggleComplete={handleToggleComplete}
          onResetBatchProgress={handleResetBatchProgress}
          onToggleBookmark={handleToggleBookmark}
          onRecordHistory={handleRecordHistory}
          onSaveNote={handleSaveNote}
          onSavePlaybackPos={handleSavePlaybackPos}
          onSetSpeed={(speed) => setUserState((prev) => ({ ...prev, playbackSpeed: speed }))}
          onToggleAutoAdvance={() =>
            setUserState((prev) => ({ ...prev, autoAdvance: !prev.autoAdvance }))
          }
        />
      )}

      {catalog && (
        <GlobalSearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          batches={catalog.batches}
          onSelectBatch={(batchId) => navigate({ view: 'batch', batchId })}
          onSelectLesson={(batchId, lessonId) => navigate({ view: 'batch', batchId, lessonId })}
        />
      )}

      {devToolsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-6 text-center backdrop-blur-xl">
          <div className="max-w-md rounded-2xl border border-white/10 bg-neutral-950 p-7 shadow-2xl">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-3 text-lg font-extrabold text-white">Developer Tools Detected</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Please close browser developer tools to continue using Learning Studio.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
