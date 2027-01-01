import { Bookmark, CheckCircle2, Moon, Search, Sun } from 'lucide-react';
import { formatNumber } from '../lib/data';

export type ActiveRoute =
  | { view: 'catalog' }
  | { view: 'library' }
  | { view: 'batch'; batchId: string; lessonId?: string };

interface NavbarProps {
  route: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onOpenSearch: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  completedCount: number;
  bookmarkCount: number;
  totalLessons: number;
}

function BrandLogo() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="#0c0c0c"
        stroke="rgba(36,207,166,0.4)"
        strokeWidth="1.5"
      />
      <path
        d="M11 13L17.5 9.5L25 13.8V19.5"
        stroke="#24cfa6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25 22.5L18.5 26.2L11 22V16.2"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="2.2" fill="#24cfa6" />
    </svg>
  );
}

export function Navbar({
  route,
  onNavigate,
  onOpenSearch,
  theme,
  onToggleTheme,
  completedCount,
  bookmarkCount,
  totalLessons,
}: NavbarProps) {
  const isCatalog = route.view === 'catalog';
  const isLibrary = route.view === 'library';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-2xl dark:border-white/[0.08] dark:bg-black/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => onNavigate({ view: 'catalog' })}
          className="group flex shrink-0 items-center gap-2 text-left sm:gap-2.5"
        >
          <BrandLogo />
          <div className="leading-none">
            <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-[15px]">
              Code<span className="text-[#24cfa6]">Studio</span>
            </div>
            <div className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-500 sm:block">
              Learn · Build
            </div>
          </div>
        </button>

        {/* Global Search Trigger (full bar on sm+, compact button on phone) */}
        <button
          onClick={onOpenSearch}
          aria-label="Search lessons"
          className="group hidden max-w-md flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-100/70 px-3.5 py-2 text-sm text-slate-500 transition hover:border-[#24cfa6]/60 hover:bg-white dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-400 dark:hover:border-[#24cfa6]/50 dark:hover:bg-[#141414] sm:flex"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#24cfa6]" />
            <span className="truncate">
              Search {totalLessons > 0 ? formatNumber(totalLessons) : '36k+'} lessons...
            </span>
          </span>
          <kbd className="hidden shrink-0 rounded-md border border-slate-300/80 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-white/10 dark:bg-black dark:text-zinc-400 md:inline-block">
            Ctrl K
          </kbd>
        </button>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Compact Search Icon on Mobile */}
          <button
            onClick={onOpenSearch}
            aria-label="Search lessons"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition active:scale-95 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-300 sm:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <nav className="hidden items-center gap-1 sm:flex">
            <button
              onClick={() => onNavigate({ view: 'catalog' })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isCatalog
                  ? 'bg-[#24cfa6]/15 text-[#0f9b78] dark:text-[#24cfa6]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              Courses
            </button>
            <button
              onClick={() => onNavigate({ view: 'library' })}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isLibrary
                  ? 'bg-[#24cfa6]/15 text-[#0f9b78] dark:text-[#24cfa6]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Library</span>
              {bookmarkCount > 0 && (
                <span className="rounded-full bg-[#24cfa6]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#0f9b78] dark:text-[#24cfa6]">
                  {bookmarkCount}
                </span>
              )}
            </button>
          </nav>

          {completedCount > 0 && (
            <button
              onClick={() => onNavigate({ view: 'library' })}
              title="View progress & completed lessons"
              className="hidden items-center gap-1.5 rounded-xl border border-[#24cfa6]/30 bg-[#24cfa6]/10 px-2.5 py-1.5 text-xs font-bold text-[#0f9b78] transition hover:bg-[#24cfa6]/20 dark:text-[#24cfa6] md:flex"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {formatNumber(completedCount)}
            </button>
          )}

          <button
            onClick={() => onNavigate({ view: 'library' })}
            aria-label="Open Library"
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 sm:hidden ${
              isLibrary
                ? 'border-[#24cfa6]/50 bg-[#24cfa6]/15 text-[#24cfa6]'
                : 'border-slate-200 text-slate-600 dark:border-white/10 dark:bg-[#0e0e0e] dark:text-zinc-300'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            {(bookmarkCount > 0 || completedCount > 0) && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#24cfa6] px-1 text-[9px] font-bold text-black">
                {bookmarkCount > 0 ? bookmarkCount : completedCount}
              </span>
            )}
          </button>

          <button
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-[#24cfa6]/50 hover:text-[#0f9b78] dark:border-white/10 dark:text-zinc-300 dark:hover:border-[#24cfa6]/40 dark:hover:text-[#24cfa6]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
