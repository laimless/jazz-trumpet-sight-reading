// Persistent localStorage state for user settings, daily streaks, ranks, and rhythm diagnostics.

import { ALL_KEY_IDS, STAPLE_KEY_IDS } from './theory.js';
import { RHYTHM_FEATURE_LABELS } from './patterns.js';

export const STORAGE_KEY = 'jazz_trumpet_sight_reading_v1';

export const RANK_TIERS = [
  { minXp: 0, title: 'Session Rookie', jp: 'セッション入門' },
  { minXp: 150, title: 'Club Regular', jp: 'クラブ常連' },
  { minXp: 450, title: 'Section Player', jp: 'セクション奏者' },
  { minXp: 1000, title: 'Big Band Lead', jp: 'ビッグバンド・リード' },
  { minXp: 2000, title: 'Studio Sight-Reader', jp: 'スタジオ初見プロ' },
];

export function getLocalDateStr(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState() {
  const today = getLocalDateStr();
  return {
    settings: {
      activeTab: 'tap', // 'tap' | 'flash'
      silentMode: false,
      tapSoundEnabled: true,
      tapFeedbackMode: 'trumpet', // 'trumpet' | 'click' | 'off'
      showChords: true,
      latencyOffsetMs: 0,
      tapLevel: 1,
      tapBars: 2, // 2 | 4 | 'endless'
      tapMeter: 4, // 4 | 3
      tapTempo: 100,
      tapFeel: 'swing',
      tapKeySelection: 'staple',
      tapLookAhead: false,
      tapAutoTempoUp: false,
      tapShowAnswersOnDone: false,
      hapticsEnabled: true,
      flashLevel: 1,
      flashBars: 1,
      flashDurationSec: 3, // 2 | 3 | 5 | 0 (always visible)
      flashKeySelection: 'staple',
      flashSessionTarget: 5, // 5 | 10 | 0 (free)
      flashAutoPitchHint: true,
      flashTempo: 90,
      flashFeel: 'swing',
      flashMeter: 4,
    },
    stats: {
      todayDate: today,
      todayCount: 0,
      totalCount: 0,
      streak: 0,
      lastPracticeDate: null,
      tapBestByLevel: { 1: 0, 2: 0, 3: 0 },
      tapHistory: [], // last 20: { date, level, accuracy, avgOffsetMs }
      endlessBestBars: 0,
      endlessBestCombo: 0,
      featureStats: {}, // tag -> { total, miss, early, late, perfect, good, sumOffsetMs, hitCount }
      timingOffsetBuckets: [0, 0, 0, 0, 0, 0, 0],
      dailyHistory: {}, // 'YYYY-MM-DD' -> { count, dailyCompleted, bestAccuracy }
      dailyWorkout: {
        date: today,
        stages: [false, false, false],
        completed: false,
      },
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
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateStr(yesterday);
    if (state.stats.lastPracticeDate !== yesterdayStr && state.stats.lastPracticeDate !== today) {
      state.stats.streak = 0;
    }
    state.stats.todayDate = today;
    state.stats.todayCount = 0;
  }
  if (!state.stats.dailyWorkout || state.stats.dailyWorkout.date !== today) {
    state.stats.dailyWorkout = {
      date: today,
      stages: [false, false, false],
      completed: false,
    };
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
        featureStats: (parsed.stats && parsed.stats.featureStats) || {},
        dailyHistory: (parsed.stats && parsed.stats.dailyHistory) || {},
        timingOffsetBuckets:
          Array.isArray(parsed.stats && parsed.stats.timingOffsetBuckets) &&
          parsed.stats.timingOffsetBuckets.length === 7
            ? parsed.stats.timingOffsetBuckets
            : [0, 0, 0, 0, 0, 0, 0],
        dailyWorkout:
          parsed.stats && parsed.stats.dailyWorkout
            ? {
                date: parsed.stats.dailyWorkout.date || def.stats.todayDate,
                stages: Array.isArray(parsed.stats.dailyWorkout.stages)
                  ? [
                      Boolean(parsed.stats.dailyWorkout.stages[0]),
                      Boolean(parsed.stats.dailyWorkout.stages[1]),
                      Boolean(parsed.stats.dailyWorkout.stages[2]),
                    ]
                  : [false, false, false],
                completed: Boolean(parsed.stats.dailyWorkout.completed),
              }
            : def.stats.dailyWorkout,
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
    if (![2, 4, 'endless'].includes(merged.settings.tapBars)) {
      merged.settings.tapBars = 2;
    }
    return normalizeDayRollover(merged);
  } catch (_e) {
    return def;
  }
}

export function saveAppState(state) {
  safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
}

function ensureTodayHistory(state) {
  const today = getLocalDateStr();
  if (!state.stats.dailyHistory || typeof state.stats.dailyHistory !== 'object') {
    state.stats.dailyHistory = {};
  }
  if (!state.stats.dailyHistory[today]) {
    state.stats.dailyHistory[today] = { count: 0, dailyCompleted: false, bestAccuracy: 0 };
  }
  return state.stats.dailyHistory[today];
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
  const hist = ensureTodayHistory(state);
  hist.count += 1;
}

function mergeFeatureAndOffsetStats(state, byFeature, offsetBins) {
  if (byFeature && typeof byFeature === 'object') {
    if (!state.stats.featureStats) state.stats.featureStats = {};
    Object.entries(byFeature).forEach(([tag, rec]) => {
      if (!state.stats.featureStats[tag]) {
        state.stats.featureStats[tag] = {
          total: 0,
          perfect: 0,
          good: 0,
          early: 0,
          late: 0,
          miss: 0,
          sumOffsetMs: 0,
          hitCount: 0,
        };
      }
      const dst = state.stats.featureStats[tag];
      dst.total += rec.total || 0;
      dst.perfect += rec.perfect || 0;
      dst.good += rec.good || 0;
      dst.early += rec.early || 0;
      dst.late += rec.late || 0;
      dst.miss += rec.miss || 0;
      dst.sumOffsetMs += rec.sumOffsetMs || 0;
      dst.hitCount += rec.hitCount || 0;
    });
  }

  if (Array.isArray(offsetBins) && offsetBins.length === 7) {
    if (!Array.isArray(state.stats.timingOffsetBuckets) || state.stats.timingOffsetBuckets.length !== 7) {
      state.stats.timingOffsetBuckets = [0, 0, 0, 0, 0, 0, 0];
    }
    for (let i = 0; i < 7; i += 1) {
      state.stats.timingOffsetBuckets[i] += offsetBins[i] || 0;
    }
  }
}

export function recordTapResult(state, { level, accuracy, avgOffsetMs, maxCombo = 0, byFeature = null, offsetBins = null }) {
  incrementPracticeCounter(state);
  const lvl = Number(level) || 1;
  if (accuracy > (state.stats.tapBestByLevel[lvl] || 0)) {
    state.stats.tapBestByLevel[lvl] = accuracy;
  }
  const hist = ensureTodayHistory(state);
  if (accuracy > (hist.bestAccuracy || 0)) {
    hist.bestAccuracy = accuracy;
  }
  state.stats.tapHistory.unshift({
    date: getLocalDateStr(),
    level: lvl,
    accuracy,
    avgOffsetMs,
    maxCombo,
  });
  state.stats.tapHistory = state.stats.tapHistory.slice(0, 20);
  mergeFeatureAndOffsetStats(state, byFeature, offsetBins);
  saveAppState(state);
}

export function recordEndlessResult(state, { barsCleared, accuracy, avgOffsetMs, maxCombo = 0, byFeature = null, offsetBins = null }) {
  incrementPracticeCounter(state);
  if (barsCleared > (state.stats.endlessBestBars || 0)) {
    state.stats.endlessBestBars = barsCleared;
  }
  if (maxCombo > (state.stats.endlessBestCombo || 0)) {
    state.stats.endlessBestCombo = maxCombo;
  }
  const hist = ensureTodayHistory(state);
  if (accuracy > (hist.bestAccuracy || 0)) {
    hist.bestAccuracy = accuracy;
  }
  mergeFeatureAndOffsetStats(state, byFeature, offsetBins);
  saveAppState(state);
}

export function completeDailyStage(state, stageIdx) {
  normalizeDayRollover(state);
  if (stageIdx < 0 || stageIdx > 2) return state.stats.dailyWorkout;
  state.stats.dailyWorkout.stages[stageIdx] = true;
  if (state.stats.dailyWorkout.stages.every(Boolean)) {
    state.stats.dailyWorkout.completed = true;
    const hist = ensureTodayHistory(state);
    hist.dailyCompleted = true;
  }
  saveAppState(state);
  return state.stats.dailyWorkout;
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

export function getWeakRhythmFeatures(stats, minAttempts = 3) {
  const fStats = (stats && stats.featureStats) || {};
  const list = [];

  Object.entries(fStats).forEach(([tag, rec]) => {
    const total = rec.total || 0;
    if (total < minAttempts) return;
    const issues = (rec.miss || 0) + (rec.early || 0) + (rec.late || 0);
    const issueRate = Math.round((issues / total) * 100);
    const avgOffsetMs = rec.hitCount > 0 ? Math.round((rec.sumOffsetMs || 0) / rec.hitCount) : 0;
    const scorePenalty = issueRate + Math.min(40, Math.abs(avgOffsetMs) * 0.4);
    const label = RHYTHM_FEATURE_LABELS[tag] || tag;

    let advice = `${label}: 正確率 ${100 - issueRate}%`;
    if (rec.miss / total >= 0.25) {
      advice = `${label}の取りこぼしが多め (${issueRate}%ミス/ズレ)`;
    } else if (avgOffsetMs >= 25) {
      advice = `${label}が平均 +${avgOffsetMs}ms 遅れ気味`;
    } else if (avgOffsetMs <= -25) {
      advice = `${label}が平均 ${avgOffsetMs}ms 走り気味`;
    } else if (issueRate >= 25) {
      advice = `${label}のタイミングが不安定 (ズレ ${issueRate}%)`;
    }

    list.push({
      tag,
      label,
      total,
      issueRate,
      avgOffsetMs,
      scorePenalty,
      advice,
    });
  });

  list.sort((a, b) => b.scorePenalty - a.scorePenalty || b.total - a.total);
  return list;
}

export function computeUserRank(stats) {
  const totalCount = (stats && stats.totalCount) || 0;
  const streak = (stats && stats.streak) || 0;
  const bestTap = stats && stats.tapBestByLevel
    ? Math.max(stats.tapBestByLevel[1] || 0, stats.tapBestByLevel[2] || 0, stats.tapBestByLevel[3] || 0)
    : 0;
  const endlessBars = (stats && stats.endlessBestBars) || 0;
  const dailyCompletedDays = stats && stats.dailyHistory
    ? Object.values(stats.dailyHistory).filter((d) => d && d.dailyCompleted).length
    : 0;
  const practicedKeys = stats && stats.flashByKey ? Object.keys(stats.flashByKey).length : 0;

  const xp =
    totalCount * 15 +
    streak * 35 +
    dailyCompletedDays * 60 +
    practicedKeys * 20 +
    endlessBars * 8 +
    Math.round(bestTap * 1.5);

  let currentIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (xp >= RANK_TIERS[i].minXp) {
      currentIdx = i;
    }
  }

  const current = RANK_TIERS[currentIdx];
  const next = currentIdx + 1 < RANK_TIERS.length ? RANK_TIERS[currentIdx + 1] : null;
  const progressPct = next
    ? Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100)))
    : 100;

  return {
    xp,
    tierIndex: currentIdx,
    title: current.title,
    jp: current.jp,
    nextTitle: next ? next.title : null,
    nextXp: next ? next.minXp : xp,
    progressPct,
  };
}

export function getRecentDailyActivity(stats, days = 7) {
  const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
  const hist = (stats && stats.dailyHistory) || {};
  const result = [];
  const base = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const dateStr = getLocalDateStr(d);
    const rec = hist[dateStr] || { count: 0, dailyCompleted: false, bestAccuracy: 0 };
    result.push({
      date: dateStr,
      dayLabel: dayNames[d.getDay()],
      count: rec.count || 0,
      dailyCompleted: Boolean(rec.dailyCompleted),
      bestAccuracy: rec.bestAccuracy || 0,
    });
  }

  return result;
}

export function resetAppStats(state) {
  const fresh = createDefaultState();
  state.stats = fresh.stats;
  saveAppState(state);
}
