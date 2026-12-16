import test from 'node:test';
import assert from 'node:assert/strict';

import {
  completeDailyStage,
  computeUserRank,
  createDefaultState,
  getLocalDateStr,
  getRecentDailyActivity,
  getWeakRhythmFeatures,
  normalizeDayRollover,
  recordEndlessResult,
  recordTapResult,
} from '../src/modules/storage.js';

test('computeUserRank scales XP and advances tiers properly', () => {
  const st = createDefaultState();
  const r0 = computeUserRank(st.stats);
  assert.equal(r0.title, 'Session Rookie');

  st.stats.totalCount = 40;
  st.stats.streak = 7;
  st.stats.endlessBestBars = 24;
  st.stats.tapBestByLevel[2] = 95;
  const rMid = computeUserRank(st.stats);
  assert.ok(rMid.xp >= 1000);
  assert.ok(rMid.tierIndex >= 3);
});

test('recordTapResult, recordEndlessResult, and getWeakRhythmFeatures aggregate diagnostics', () => {
  const st = createDefaultState();
  recordTapResult(st, {
    level: 2,
    accuracy: 84,
    avgOffsetMs: 28,
    maxCombo: 6,
    byFeature: {
      offbeat: { total: 4, perfect: 1, good: 0, early: 0, late: 2, miss: 1, sumOffsetMs: 110, hitCount: 3 },
      onbeat: { total: 4, perfect: 4, good: 0, early: 0, late: 0, miss: 0, sumOffsetMs: 12, hitCount: 4 },
    },
    offsetBins: [0, 0, 0, 5, 1, 1, 0],
  });

  recordEndlessResult(st, {
    barsCleared: 14,
    accuracy: 88,
    avgOffsetMs: 10,
    maxCombo: 12,
  });

  assert.equal(st.stats.endlessBestBars, 14);
  assert.equal(st.stats.endlessBestCombo, 12);
  assert.equal(st.stats.timingOffsetBuckets[3], 5);

  const weak = getWeakRhythmFeatures(st.stats, 3);
  assert.ok(weak.length >= 2);
  assert.equal(weak[0].tag, 'offbeat');
});

test('completeDailyStage and getRecentDailyActivity track daily completion and 7-day history', () => {
  const st = createDefaultState();
  completeDailyStage(st, 0);
  completeDailyStage(st, 1);
  assert.equal(st.stats.dailyWorkout.completed, false);
  completeDailyStage(st, 2);
  assert.equal(st.stats.dailyWorkout.completed, true);

  const today = getLocalDateStr();
  assert.equal(st.stats.dailyHistory[today].dailyCompleted, true);

  const recent = getRecentDailyActivity(st.stats, 7);
  assert.equal(recent.length, 7);
  assert.equal(recent[6].date, today);
  assert.equal(recent[6].dailyCompleted, true);

  // Day rollover resets dailyWorkout when date differs
  st.stats.dailyWorkout.date = '2020-01-01';
  normalizeDayRollover(st);
  assert.equal(st.stats.dailyWorkout.date, today);
  assert.equal(st.stats.dailyWorkout.completed, false);
});
