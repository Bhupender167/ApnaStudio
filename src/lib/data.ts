import type { BatchDetail, CatalogData, SearchIndexEntry } from '../types';

let catalogPromise: Promise<CatalogData> | null = null;
const batchCache = new Map<string, Promise<BatchDetail>>();
let searchIndexPromise: Promise<SearchIndexEntry[]> | null = null;

export function fetchCatalog(): Promise<CatalogData> {
  if (!catalogPromise) {
    catalogPromise = fetch('./data/catalog.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load course catalog');
      return res.json();
    });
  }
  return catalogPromise;
}

export function fetchBatch(batchId: string): Promise<BatchDetail> {
  let cached = batchCache.get(batchId);
  if (!cached) {
    cached = fetch(`./data/batches/${encodeURIComponent(batchId)}.json`).then((res) => {
      if (!res.ok) throw new Error(`Failed to load batch "${batchId}"`);
      return res.json();
    });
    batchCache.set(batchId, cached);
  }
  return cached;
}

export function fetchSearchIndex(): Promise<SearchIndexEntry[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = fetch('./data/search-index.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load search index');
      return res.json();
    });
  }
  return searchIndexPromise;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(n);
}

export function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function getCategoryGradient(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('project')) return 'from-violet-600/80 via-indigo-600/80 to-blue-700/80';
  if (c.includes('full-stack') || c.includes('web')) return 'from-cyan-600/80 via-blue-600/80 to-indigo-700/80';
  if (c.includes('python') || c.includes('ai')) return 'from-emerald-600/80 via-teal-600/80 to-cyan-700/80';
  if (c.includes('c++')) return 'from-amber-600/80 via-orange-600/80 to-rose-700/80';
  if (c.includes('java')) return 'from-rose-600/80 via-pink-600/80 to-indigo-700/80';
  return 'from-indigo-600/80 via-purple-600/80 to-slate-800/80';
}

export function getCategoryBadgeClass(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('project')) return 'bg-violet-500/15 text-violet-300 border-violet-500/30';
  if (c.includes('full-stack') || c.includes('web')) return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
  if (c.includes('python') || c.includes('ai')) return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  if (c.includes('c++')) return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  if (c.includes('java')) return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
}

export function getBatchCompletionCount(
  batchId: string,
  completed: Record<string, boolean>
): number {
  const prefix = `${batchId}:`;
  let count = 0;
  for (const key in completed) {
    if (completed[key] && key.startsWith(prefix)) count++;
  }
  return count;
}

export function cleanBatchTitle(name: string): string {
  return name.replace(/^\d+\.\s*/, '');
}
