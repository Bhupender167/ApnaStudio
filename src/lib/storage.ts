import type { BookmarkEntry, HistoryEntry, UserState } from '../types';

const STORAGE_KEY = 'apnacollege_learning_studio_v1';

export const DEFAULT_USER_STATE: UserState = {
  completed: {},
  bookmarks: {},
  notes: {},
  playbackPositions: {},
  lastLessonByBatch: {},
  history: [],
  theme: 'dark',
  playbackSpeed: 1,
  autoAdvance: true,
};

export function loadUserState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_STATE };
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      ...DEFAULT_USER_STATE,
      ...parsed,
      completed: parsed.completed || {},
      bookmarks: parsed.bookmarks || {},
      notes: parsed.notes || {},
      playbackPositions: parsed.playbackPositions || {},
      lastLessonByBatch: parsed.lastLessonByBatch || {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return { ...DEFAULT_USER_STATE };
  }
}

export function saveUserState(state: UserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function toggleLessonComplete(state: UserState, lessonId: string, force?: boolean): UserState {
  const nextCompleted = { ...state.completed };
  const target = force !== undefined ? force : !nextCompleted[lessonId];
  if (target) {
    nextCompleted[lessonId] = true;
  } else {
    delete nextCompleted[lessonId];
  }
  return { ...state, completed: nextCompleted };
}

export function toggleBookmark(state: UserState, entry: BookmarkEntry): UserState {
  const nextBookmarks = { ...state.bookmarks };
  if (nextBookmarks[entry.lessonId]) {
    delete nextBookmarks[entry.lessonId];
  } else {
    nextBookmarks[entry.lessonId] = entry;
  }
  return { ...state, bookmarks: nextBookmarks };
}

export function removeBookmark(state: UserState, lessonId: string): UserState {
  const nextBookmarks = { ...state.bookmarks };
  delete nextBookmarks[lessonId];
  return { ...state, bookmarks: nextBookmarks };
}

export function recordHistory(state: UserState, entry: HistoryEntry): UserState {
  const filtered = state.history.filter((h) => h.lessonId !== entry.lessonId);
  const nextHistory = [entry, ...filtered].slice(0, 60);
  return {
    ...state,
    history: nextHistory,
    lastLessonByBatch: {
      ...state.lastLessonByBatch,
      [entry.batchId]: entry.lessonId,
    },
  };
}

export function removeHistoryItem(state: UserState, lessonId: string): UserState {
  const nextHistory = state.history.filter((h) => h.lessonId !== lessonId);
  const nextLast = { ...state.lastLessonByBatch };
  for (const [bId, lId] of Object.entries(nextLast)) {
    if (lId === lessonId) delete nextLast[bId];
  }
  return { ...state, history: nextHistory, lastLessonByBatch: nextLast };
}

export function clearHistory(state: UserState): UserState {
  return { ...state, history: [], lastLessonByBatch: {} };
}

export function resetBatchProgress(state: UserState, batchId: string): UserState {
  const prefix = `${batchId}:`;
  const nextCompleted: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(state.completed)) {
    if (!k.startsWith(prefix)) nextCompleted[k] = v;
  }
  const nextPos: Record<string, number> = {};
  for (const [k, v] of Object.entries(state.playbackPositions)) {
    if (!k.startsWith(prefix)) nextPos[k] = v;
  }
  const nextLast = { ...state.lastLessonByBatch };
  delete nextLast[batchId];
  const nextHistory = state.history.filter((h) => h.batchId !== batchId);

  return {
    ...state,
    completed: nextCompleted,
    playbackPositions: nextPos,
    lastLessonByBatch: nextLast,
    history: nextHistory,
  };
}

export function clearAllProgress(state: UserState): UserState {
  return {
    ...state,
    completed: {},
    playbackPositions: {},
    lastLessonByBatch: {},
    history: [],
  };
}

export function setLessonNote(state: UserState, lessonId: string, text: string): UserState {
  const nextNotes = { ...state.notes };
  if (text.trim().length === 0) {
    delete nextNotes[lessonId];
  } else {
    nextNotes[lessonId] = text;
  }
  return { ...state, notes: nextNotes };
}

export function removeNote(state: UserState, lessonId: string): UserState {
  const nextNotes = { ...state.notes };
  delete nextNotes[lessonId];
  return { ...state, notes: nextNotes };
}
