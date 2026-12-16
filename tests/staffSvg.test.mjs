import test from 'node:test';
import assert from 'node:assert/strict';

import { generateFlashPhrase, generateSwingTapPhrase } from '../src/modules/patterns.js';
import {
  computePlayheadCoords,
  elapsedBeatToVisualBeat,
  getStaffLayout,
  renderPhraseSvg,
} from '../src/modules/staffSvg.js';

test('renderPhraseSvg emits valid SVG without NaN/undefined for 1, 2, and 4 bar phrases', () => {
  const p1 = generateFlashPhrase({ level: 1, barsCount: 1, keyId: 'concertBb' });
  const p2 = generateSwingTapPhrase({ level: 2, barsCount: 2, keyId: 'concertEb' });
  const p4 = generateSwingTapPhrase({ level: 3, barsCount: 4, keyId: 'concertC' });

  for (const phrase of [p1, p2, p4]) {
    const svg = renderPhraseSvg(phrase, { showChords: true });
    assert.ok(svg.startsWith('<svg'));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(!svg.includes('NaN'), 'SVG must not contain NaN');
    assert.ok(!svg.includes('undefined'), 'SVG must not contain undefined');
    assert.ok(svg.includes(phrase.bars[0].chord.symbol));
    assert.ok(svg.includes('data-playhead-line="true"'));
    assert.ok(svg.includes('data-judgment-layer="true"'));
  }
});

test('renderPhraseSvg supports Look-Ahead curtain and Flash Score answer annotations', () => {
  const phrase = generateFlashPhrase({ level: 2, barsCount: 2, keyId: 'concertF' });

  const svgAnswers = renderPhraseSvg(phrase, { showChords: true, showAnswers: true });
  const firstNote = phrase.bars.flatMap((b) => b.events).find((e) => !e.isRest && e.note).note;
  assert.ok(svgAnswers.includes(firstNote.solfege));
  assert.ok(svgAnswers.includes(firstNote.fingering));

  const svgLookAhead = renderPhraseSvg(phrase, { hiddenBarIndex: 0 });
  assert.ok(svgLookAhead.includes('先読み中'));
  assert.ok(svgLookAhead.includes('data-curtain-bar="0"'));

  const svgHiddenAll = renderPhraseSvg(phrase, { hiddenAll: true });
  assert.ok(svgHiddenAll.includes('頭の中でドレミ'));
});

test('Playhead crosses barline continuously with zero horizontal jump', () => {
  const phrase = generateSwingTapPhrase({ level: 1, barsCount: 2, keyId: 'concertBb', feel: 'straight' });
  const layout = getStaffLayout(phrase, { showChords: true, showJudgmentSpace: true });

  const endBar0 = computePlayheadCoords(phrase, layout, 0, 3.999);
  const startBar1 = computePlayheadCoords(phrase, layout, 1, 0.0);

  assert.equal(endBar0.systemIndex, startBar1.systemIndex);
  assert.ok(
    Math.abs(endBar0.x - startBar1.x) < 0.2,
    `Playhead jumped across barline: bar0End=${endBar0.x}, bar1Start=${startBar1.x}`,
  );
});

test('elapsedBeatToVisualBeat aligns swing off-beat 0.64 to visual 0.5 and keeps triplets linear', () => {
  const swingBar = {
    events: [
      { beat: 0, duration: 0.5, isTriplet: false },
      { beat: 0.5, duration: 0.5, isTriplet: false },
    ],
  };
  assert.ok(Math.abs(elapsedBeatToVisualBeat(swingBar, 0.64, 'swing') - 0.5) < 1e-6);
  assert.ok(Math.abs(elapsedBeatToVisualBeat(swingBar, 1.64, 'swing') - 1.5) < 1e-6);

  const tripletBar = {
    events: [
      { beat: 0, duration: 1 / 3, isTriplet: true },
      { beat: 1 / 3, duration: 1 / 3, isTriplet: true },
      { beat: 2 / 3, duration: 1 / 3, isTriplet: true },
    ],
  };
  assert.ok(Math.abs(elapsedBeatToVisualBeat(tripletBar, 1 / 3, 'swing') - 1 / 3) < 1e-6);
  assert.ok(Math.abs(elapsedBeatToVisualBeat(tripletBar, 2 / 3, 'swing') - 2 / 3) < 1e-6);
});

test('Dynamic layout prevents overlap on extreme F#3 and C6 notes, supports 3/4, 16ths, and timing bars', () => {
  const extremePhrase = {
    id: 'test_extreme',
    mode: 'tap',
    level: 3,
    keyId: 'concertBb',
    tempo: 100,
    feel: 'straight',
    beatsPerBar: 3,
    bars: [
      {
        barIndex: 0,
        chord: { symbol: 'B♭Maj7' },
        events: [
          {
            id: 'b0_e0',
            beat: 0,
            duration: 0.25,
            isRest: false,
            isTriplet: false,
            tiedToNext: false,
            tiedFromPrev: false,
            note: { midi: 54, diatonicPos: 24, letter: 'F', accidental: 1, octave: 3, solfege: 'ファ♯', fingering: '1-2-3' },
          },
          {
            id: 'b0_e1',
            beat: 0.25,
            duration: 0.25,
            isRest: false,
            isTriplet: false,
            tiedToNext: false,
            tiedFromPrev: false,
            note: { midi: 84, diatonicPos: 42, letter: 'C', accidental: 0, octave: 6, solfege: 'ド', fingering: '0' },
          },
          {
            id: 'b0_e2',
            beat: 0.5,
            duration: 2.5,
            isRest: true,
            isTriplet: false,
            tiedToNext: false,
            tiedFromPrev: false,
            note: null,
          },
        ],
      },
    ],
  };

  const judgments = {
    b0_e0: { grade: 'perfect', badge: '◎', diffMs: 12 },
    b0_e1: { grade: 'early', badge: '早', diffMs: -115 },
  };

  const layout = getStaffLayout(extremePhrase, {
    showChords: true,
    showAnswers: true,
    showTimingBars: true,
    judgments,
  });

  const sys = layout.systems[0];
  const lowPos = layout.eventPositions.b0_e0;
  const highPos = layout.eventPositions.b0_e1;

  // Chord label must stay clearly above C6 notehead
  assert.ok(sys.chordY < highPos.y - 10, `chordY=${sys.chordY} collided with C6 y=${highPos.y}`);
  // Judgment badge must stay below F#3 notehead, and answer solfege must stay below timing bar
  assert.ok(lowPos.badgeY > lowPos.y + 12, `badgeY=${lowPos.badgeY} collided with F#3 y=${lowPos.y}`);
  assert.ok(lowPos.ansY > lowPos.timingBarY + 10, `ansY=${lowPos.ansY} collided with timingBarY=${lowPos.timingBarY}`);

  const svg = renderPhraseSvg(extremePhrase, {
    showChords: true,
    showAnswers: true,
    showTimingBars: true,
    judgments,
    systemBadges: ['小節 1–1'],
  });
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('data-timing-bar="true"'));
  assert.ok(svg.includes('>3</text>'));
  assert.ok(svg.includes('小節 1–1'));
});
