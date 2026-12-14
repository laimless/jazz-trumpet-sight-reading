import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SWING_RATIO,
  beatToSeconds,
  extractTargetOnsets,
  judgeTap,
  summarizeTapResults,
} from '../src/modules/grading.js';

test('Swing timing shifts eighth off-beats to 0.64 while keeping on-beats and triplets exact', () => {
  // At 120 BPM, 1 beat = 0.5s
  assert.equal(beatToSeconds(0, 0, 120, 'swing'), 0);
  assert.equal(beatToSeconds(0, 1, 120, 'swing'), 0.5);
  assert.ok(Math.abs(beatToSeconds(0, 0.5, 120, 'swing') - 0.5 * DEFAULT_SWING_RATIO) < 1e-6);
  // Straight feel keeps 0.5 at 0.25s
  assert.ok(Math.abs(beatToSeconds(0, 0.5, 120, 'straight') - 0.25) < 1e-6);
  // Triplet stays exact 1/3 beat
  assert.ok(Math.abs(beatToSeconds(0, 1 / 3, 120, 'swing') - 0.5 / 3) < 1e-6);
});

test('extractTargetOnsets excludes rests and tied continuations and combines tied duration', () => {
  const mockPhrase = {
    tempo: 120, // 0.5s per beat
    feel: 'straight',
    bars: [
      {
        barIndex: 0,
        events: [
          { id: 'b0_e0', beat: 0, duration: 1, isRest: true, tiedFromPrev: false, tiedToNext: false },
          { id: 'b0_e1', beat: 1, duration: 2.5, isRest: false, tiedFromPrev: false, tiedToNext: false },
          { id: 'b0_e2', beat: 3.5, duration: 0.5, isRest: false, tiedFromPrev: false, tiedToNext: true },
        ],
      },
      {
        barIndex: 1,
        events: [
          { id: 'b1_e0', beat: 0, duration: 1, isRest: false, tiedFromPrev: true, tiedToNext: false },
          { id: 'b1_e1', beat: 1, duration: 3, isRest: false, tiedFromPrev: false, tiedToNext: false },
        ],
      },
    ],
  };

  const targets = extractTargetOnsets(mockPhrase);
  assert.equal(targets.length, 3);
  assert.deepEqual(
    targets.map((t) => t.eventId),
    ['b0_e1', 'b0_e2', 'b1_e1'],
  );
  // b0_e2 (0.5 beat) + tied b1_e0 (1.0 beat) = 1.5 beats = 0.75s at 120 BPM
  assert.ok(Math.abs(targets[1].durationSec - 0.75) < 1e-6);
});

test('judgeTap grades Perfect, Good, Early, Late, Extra and applies latencyOffsetMs', () => {
  const targets = [
    { eventId: 'e0', expectedSec: 1.0 },
    { eventId: 'e1', expectedSec: 2.0 },
    { eventId: 'e2', expectedSec: 3.0 },
    { eventId: 'e3', expectedSec: 4.0 },
  ];
  const judged = {};

  // Exact -> perfect
  const r0 = judgeTap(1.02, targets, judged, 0);
  assert.equal(r0.matched, true);
  assert.equal(r0.grade, 'perfect');
  judged[r0.eventId] = r0;

  // +85ms -> good
  const r1 = judgeTap(2.085, targets, judged, 0);
  assert.equal(r1.grade, 'good');
  judged[r1.eventId] = r1;

  // -140ms -> early
  const r2 = judgeTap(2.86, targets, judged, 0);
  assert.equal(r2.grade, 'early');
  judged[r2.eventId] = r2;

  // With +60ms Bluetooth latency compensation, tapping at 4.08s reads as +20ms (perfect!)
  const r3 = judgeTap(4.08, targets, judged, 60);
  assert.equal(r3.grade, 'perfect');
  assert.equal(r3.diffMs, 20);
  judged[r3.eventId] = r3;

  // Unmatched tap -> extra
  const rExtra = judgeTap(5.5, targets, judged, 0);
  assert.equal(rExtra.matched, false);
  assert.equal(rExtra.grade, 'extra');

  const summary = summarizeTapResults(targets, judged, 1);
  assert.equal(summary.counts.perfect, 2);
  assert.equal(summary.counts.good, 1);
  assert.equal(summary.counts.early, 1);
  assert.equal(summary.counts.miss, 0);
  assert.equal(summary.counts.extra, 1);
  assert.ok(summary.accuracy > 70 && summary.accuracy <= 90);
});
