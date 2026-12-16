// Persistent localStorage state for user settings, daily streaks, and practice history.

import { ALL_KEY_IDS, STAPLE_KEY_IDS } from './theory.js';

export const STORAGE_KEY = 'jazz_trumpet_sight_reading_v1';

export function getLocalDateStr(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState() {
  return {
    settings: {
      activeTab: 'tap', // 'tap' | 'flash'
      silentMode: false,
      tapSoundEnabled: true,
      tapFeedbackMode: 'trumpet', // 'trumpet' | 'click' | 'off'
      showChords: true,
      latencyOffsetMs: 0,
      tapLevel: 1,
      tapBars: 2,
      tapTempo: 100,
      tapFeel: 'swing',
      tapKeySelection: 'staple',
      tapLookAhead: false,
      flashLevel: 1,
      flashBars: 1,
      flashDurationSec: 3, // 2 | 3 | 5 | 0 (always visible)
      flashKeySelection: 'staple',
      flashSessionTarget: 5, // 5 | 10 | 0 (free)
      flashAutoPitchHint: true,
    },
    stats: {
      todayDate: getLocalDateStr(),
      todayCount: 0,
      totalCount: 0,
      streak: 0,
      lastPracticeDate: null,
      tapBestByLevel: { 1: 0, 2: 0, 3: 0 },
      tapHistory: [], // last 20: { date, level, accuracy, avgOffsetMs }
      flashByLevel: {
        1: { good: 0, almost: 0, retry: 0 },
        2: { good: 0, almost: 0, retry: 0 },
        3: { good: 0, almost: 0, retry: 0 },
      },
      flashByKey: {}, // keyId -> { good, almost, retry }
      reviewQueue: [], // up to 15 phrases marked almost/retry
    },
  };
}

const memoryFallbackStore = new Map();

function safeReadStorage(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch (_e) {
    // Private mode or blocked storage
  }
  return memoryFallbackStore.get(key) || null;
}

function safeWriteStorage(key, val) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, val);
      return;
    }
  } catch (_e) {
    // Private mode fallback
  }
  memoryFallbackStore.set(key, val);
}

export function normalizeDayRollover(state) {
  const today = getLocalDateStr();
  if (state.stats.todayDate !== today) {
    // Check if yesterday was practiced for streak continuity
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateStr(yesterday);
    if (state.stats.lastPracticeDate !== yesterdayStr && state.stats.lastPracticeDate !== today) {
      state.stats.streak = 0;
    }
    state.stats.todayDate = today;
    state.stats.todayCount = 0;
  }
  return state;
}

export function loadAppState() {
  const def = createDefaultState();
  const raw = safeReadStorage(STORAGE_KEY);
  if (!raw) return def;

  try {
    const parsed = JSON.parse(raw);
    const merged = {
      settings: { ...def.settings, ...(parsed.settings || {}) },
      stats: {
        ...def.stats,
        ...(parsed.stats || {}),
        tapBestByLevel: { ...def.stats.tapBestByLevel, ...((parsed.stats && parsed.stats.tapBestByLevel) || {}) },
        flashByLevel: { ...def.stats.flashByLevel, ...((parsed.stats && parsed.stats.flashByLevel) || {}) },
        flashByKey: (parsed.stats && parsed.stats.flashByKey) || {},
        tapHistory: Array.isArray(parsed.stats && parsed.stats.tapHistory) ? parsed.stats.tapHistory : [],
        reviewQueue: Array.isArray(parsed.stats && parsed.stats.reviewQueue) ? parsed.stats.reviewQueue : [],
      },
    };
    if (parsed.settings && !parsed.settings.tapFeedbackMode && parsed.settings.tapSoundEnabled === false) {
      merged.settings.tapFeedbackMode = 'off';
    }
    if (!['trumpet', 'click', 'off'].includes(merged.settings.tapFeedbackMode)) {
      merged.settings.tapFeedbackMode = 'trumpet';
    }
    return normalizeDayRollover(merged);
  } catch (_e) {
    return def;
  }
}

export function saveAppState(state) {
  safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
}

export function incrementPracticeCounter(state) {
  normalizeDayRollover(state);
  const today = getLocalDateStr();
  if (state.stats.lastPracticeDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateStr(yesterday);
    state.stats.streak = state.stats.lastPracticeDate === yesterdayStr ? state.stats.streak + 1 : 1;
    state.stats.lastPracticeDate = today;
  }
  state.stats.todayCount += 1;
  state.stats.totalCount += 1;
}

export function recordTapResult(state, { level, accuracy, avgOffsetMs }) {
  incrementPracticeCounter(state);
  const lvl = Number(level) || 1;
  if (accuracy > (state.stats.tapBestByLevel[lvl] || 0)) {
    state.stats.tapBestByLevel[lvl] = accuracy;
  }
  state.stats.tapHistory.unshift({
    date: getLocalDateStr(),
    level: lvl,
    accuracy,
    avgOffsetMs,
  });
  state.stats.tapHistory = state.stats.tapHistory.slice(0, 20);
  saveAppState(state);
}

export function recordFlashResult(state, { phrase, rating }) {
  // rating: 'good' | 'almost' | 'retry'
  incrementPracticeCounter(state);
  const lvl = Number(phrase.level) || 1;
  if (!state.stats.flashByLevel[lvl]) {
    state.stats.flashByLevel[lvl] = { good: 0, almost: 0, retry: 0 };
  }
  state.stats.flashByLevel[lvl][rating] = (state.stats.flashByLevel[lvl][rating] || 0) + 1;

  const keyId = phrase.keyId || 'concertBb';
  if (!state.stats.flashByKey[keyId]) {
    state.stats.flashByKey[keyId] = { good: 0, almost: 0, retry: 0 };
  }
  state.stats.flashByKey[keyId][rating] = (state.stats.flashByKey[keyId][rating] || 0) + 1;

  if (rating === 'almost' || rating === 'retry') {
    const exists = state.stats.reviewQueue.some((p) => p.id === phrase.id);
    if (!exists) {
      state.stats.reviewQueue.unshift(phrase);
      state.stats.reviewQueue = state.stats.reviewQueue.slice(0, 15);
    }
  } else if (rating === 'good') {
    state.stats.reviewQueue = state.stats.reviewQueue.filter((p) => p.id !== phrase.id);
  }

  saveAppState(state);
}

export function getWeakKeys(stats) {
  const entries = ALL_KEY_IDS.map((keyId) => {
    const rec = stats.flashByKey[keyId];
    if (!rec) {
      return { keyId, total: 0, masteryRate: 100 };
    }
    const total = (rec.good || 0) + (rec.almost || 0) + (rec.retry || 0);
    if (total === 0) return { keyId, total: 0, masteryRate: 100 };
    const masteryRate = Math.round(((rec.good + rec.almost * 0.5) / total) * 100);
    return { keyId, total, masteryRate };
  });

  const practiced = entries.filter((e) => e.total > 0);
  if (practiced.length === 0) return STAPLE_KEY_IDS.slice();

  practiced.sort((a, b) => a.masteryRate - b.masteryRate || b.total - a.total);
  return practiced.map((e) => e.keyId);
}

export function resetAppStats(state) {
  const fresh = createDefaultState();
  state.stats = fresh.stats;
  saveAppState(state);
}
