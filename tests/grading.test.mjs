import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SWING_RATIO,
  beatToSeconds,
  extractTargetOnsets,
  findNearestTargetInfo,
  findNearestTargetPitch,
  judgeTap,
  summarizeTapResults,
} from '../src/modules/grading.js';

test('Swing timing shifts eighth off-beats to 0.64 while keeping on-beats and triplets exact', () => {
  assert.equal(beatToSeconds(0, 0, 120, 'swing'), 0);
  assert.equal(beatToSeconds(0, 1, 120, 'swing'), 0.5);
  assert.ok(Math.abs(beatToSeconds(0, 0.5, 120, 'swing') - 0.5 * DEFAULT_SWING_RATIO) < 1e-6);
  assert.ok(Math.abs(beatToSeconds(0, 0.5, 120, 'straight') - 0.25) < 1e-6);
  assert.ok(Math.abs(beatToSeconds(0, 1 / 3, 120, 'swing') - 0.5 / 3) < 1e-6);
});

test('extractTargetOnsets excludes rests and tied continuations and combines tied duration', () => {
  const mockPhrase = {
    tempo: 120,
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

  const r0 = judgeTap(1.02, targets, judged, 0);
  assert.equal(r0.matched, true);
  assert.equal(r0.grade, 'perfect');
  judged[r0.eventId] = r0;

  const r1 = judgeTap(2.085, targets, judged, 0);
  assert.equal(r1.grade, 'good');
  judged[r1.eventId] = r1;

  const r2 = judgeTap(2.86, targets, judged, 0);
  assert.equal(r2.grade, 'early');
  judged[r2.eventId] = r2;

  const r3 = judgeTap(4.08, targets, judged, 60);
  assert.equal(r3.grade, 'perfect');
  assert.equal(r3.diffMs, 20);
  judged[r3.eventId] = r3;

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

test('judgeTap handles rapid consecutive swing eighths and triplets 1-to-1 without stealing neighbor slots', () => {
  // Swing eighths at 160 BPM: beat=0.64 -> 0.24s, next beat=1.0 -> 0.375s (135ms apart!)
  const secPerBeat160 = 60 / 160; // 0.375s
  const swingTargets = [
    { eventId: 's0', expectedSec: 0.64 * secPerBeat160 }, // 0.240s
    { eventId: 's1', expectedSec: 1.0 * secPerBeat160 },  // 0.375s
    { eventId: 's2', expectedSec: 1.64 * secPerBeat160 }, // 0.615s
  ];
  const swingJudged = {};

  // Slightly late tap on s0 (+40ms = 0.280s) must still hit s0, not s1 (which is 95ms away)
  const js0 = judgeTap(0.28, swingTargets, swingJudged, 0);
  assert.equal(js0.eventId, 's0');
  swingJudged[js0.eventId] = js0;

  // Slightly early tap on s1 (-35ms = 0.340s) must hit s1
  const js1 = judgeTap(0.34, swingTargets, swingJudged, 0);
  assert.equal(js1.eventId, 's1');
  swingJudged[js1.eventId] = js1;

  const js2 = judgeTap(0.62, swingTargets, swingJudged, 0);
  assert.equal(js2.eventId, 's2');

  // Triplets at 140 BPM (~142.8ms apart)
  const secPerBeat140 = 60 / 140;
  const tripletTargets = [
    { eventId: 't0', expectedSec: 0 },
    { eventId: 't1', expectedSec: (1 / 3) * secPerBeat140 },
    { eventId: 't2', expectedSec: (2 / 3) * secPerBeat140 },
    { eventId: 't3', expectedSec: 1.0 * secPerBeat140 },
  ];
  const tripletJudged = {};
  const taps = [
    0.015,
    (1 / 3) * secPerBeat140 + 0.025,
    (2 / 3) * secPerBeat140 - 0.02,
    1.0 * secPerBeat140 + 0.01,
  ];
  const matchedIds = taps.map((t) => {
    const r = judgeTap(t, tripletTargets, tripletJudged, 0);
    if (r.eventId) tripletJudged[r.eventId] = r;
    return r.eventId;
  });
  assert.deepEqual(matchedIds, ['t0', 't1', 't2', 't3']);
});

test('findNearestTargetPitch resolves matched event pitch, nearest fallback, and empty-phrase default', () => {
  const phrase = {
    tempo: 120,
    feel: 'straight',
    bars: [
      {
        barIndex: 0,
        events: [
          { id: 'e0', beat: 0, duration: 1, isRest: false, note: { concertMidi: 60 } },
          { id: 'e1', beat: 1, duration: 1, isRest: true, note: null },
          { id: 'e2', beat: 2, duration: 2, isRest: false, note: { concertMidi: 67 } },
        ],
      },
    ],
  };
  const targets = [
    { eventId: 'e0', expectedSec: 0.0 },
    { eventId: 'e2', expectedSec: 1.0 },
  ];

  // Matched event ID takes priority
  assert.equal(findNearestTargetPitch(phrase, targets, 0.9, 'e0', 0), 60);
  // Unmatched tap uses nearest target onset
  assert.equal(findNearestTargetPitch(phrase, targets, 0.85, null, 0), 67);
  // Latency offset shifts lookup window cleanly
  assert.equal(findNearestTargetPitch(phrase, targets, 0.25, null, 0), 60);
  // Empty phrase fallback returns Concert Bb3 (58)
  assert.equal(findNearestTargetPitch({ bars: [] }, [], 0.0, null, 0), 58);
});

test('3/4 meter timing, feature analytics, offsetBins, maxCombo, and findNearestTargetInfo work accurately', () => {
  assert.equal(beatToSeconds(1, 0, 120, 'straight', DEFAULT_SWING_RATIO, 3), 1.5);

  const targets = [
    { eventId: 'e0', expectedSec: 0.0, durationSec: 0.5, rhythmTag: 'onbeat' },
    { eventId: 'e1', expectedSec: 0.5, durationSec: 0.25, rhythmTag: 'offbeat' },
    { eventId: 'e2', expectedSec: 1.0, durationSec: 1.0, rhythmTag: 'offbeat' },
  ];
  const judged = {
    e0: { grade: 'perfect', diffMs: 10 },
    e1: { grade: 'good', diffMs: 60 },
    e2: { grade: 'miss', diffMs: null },
  };
  const summary = summarizeTapResults(targets, judged, 0);
  assert.equal(summary.maxCombo, 2);
  assert.equal(summary.byFeature.onbeat.perfect, 1);
  assert.equal(summary.byFeature.offbeat.good, 1);
  assert.equal(summary.byFeature.offbeat.miss, 1);
  assert.equal(summary.offsetBins[3], 1); // 10ms in -20..+20
  assert.equal(summary.offsetBins[5], 1); // 60ms in +50..+100

  const info = findNearestTargetInfo(
    { bars: [{ events: [{ id: 'e2', note: { concertMidi: 65 } }] }] },
    targets,
    1.0,
    'e2',
    0,
  );
  assert.equal(info.concertMidi, 65);
  assert.equal(info.durationSec, 1.0);
});
