export interface CatalogSummary {
  totalBatches: number;
  totalModules: number;
  totalLessons: number;
  totalVideos: number;
  totalPDFs: number;
}

export interface BatchSummary {
  batchId: string;
  batchName: string;
  category: string;
  learningTrack: string;
  batchUrl: string | null;
  thumbnail: string | null;
  accessStatus: string;
  displayedTotalModules: number;
  displayedTotalLessons: number;
  totalModules: number;
  totalLessons: number;
  totalVideos: number;
  totalPDFs: number;
}

export interface CatalogData {
  source: string;
  scrapedAt: string;
  summary: CatalogSummary;
  displayedCounters: Record<string, unknown> | null;
  categories: string[];
  tracks: string[];
  discrepancies: Array<Record<string, unknown>>;
  batches: BatchSummary[];
}

export interface CompactVideo {
  src: string | null;
  reason?: string | null;
}

export interface CompactDocument {
  id: string | null;
  url: string | null;
  preview: string | null;
  dl: string | null;
  file: string | null;
  reason?: string | null;
}

export interface CompactLesson {
  id: string;
  t: string;
  o: number;
  k: 'video' | 'pdf';
  s: string;
  u: string | null;
  vid?: CompactVideo | null;
  doc?: CompactDocument | null;
}

export interface CompactModule {
  id: string;
  name: string;
  order: number;
  total: number;
  videos: number;
  pdfs: number;
  lessons: CompactLesson[];
}

export interface BatchDetail {
  batchId: string;
  batchName: string;
  category: string;
  learningTrack: string;
  thumbnail: string | null;
  totalModules: number;
  totalLessons: number;
  totalVideos: number;
  totalPDFs: number;
  modules: CompactModule[];
}

// [batchId, moduleIdx, lessonId, title, isPdf (0|1)]
export type SearchIndexEntry = [string, number, string, string, number];

export interface HistoryEntry {
  batchId: string;
  batchName: string;
  lessonId: string;
  lessonTitle: string;
  lessonType: 'video' | 'pdf';
  moduleIdx: number;
  moduleName: string;
  timestamp: number;
}

export interface BookmarkEntry {
  batchId: string;
  batchName: string;
  lessonId: string;
  lessonTitle: string;
  lessonType: 'video' | 'pdf';
  moduleIdx: number;
  moduleName: string;
  savedAt: number;
}

export interface UserState {
  completed: Record<string, boolean>; // lessonId -> true
  bookmarks: Record<string, BookmarkEntry>; // lessonId -> BookmarkEntry
  notes: Record<string, string>; // lessonId -> markdown text
  playbackPositions: Record<string, number>; // lessonId -> seconds
  lastLessonByBatch: Record<string, string>; // batchId -> lessonId
  history: HistoryEntry[];
  theme: 'dark' | 'light';
  playbackSpeed: number;
  autoAdvance: boolean;
}
