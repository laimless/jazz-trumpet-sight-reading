import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_KEY_IDS } from '../src/modules/theory.js';
import {
  LEVEL_RANGES,
  generateFlashPhrase,
  generateSwingTapPhrase,
} from '../src/modules/patterns.js';

function assertPhraseInvariants(phrase, expectedBars, expectedLevel) {
  assert.equal(phrase.bars.length, expectedBars);
  assert.equal(phrase.level, expectedLevel);
  const range = LEVEL_RANGES[expectedLevel];

  let prevNote = null;
  for (let b = 0; b < phrase.bars.length; b += 1) {
    const bar = phrase.bars[b];
    assert.equal(bar.barIndex, b);
    assert.ok(bar.chord && bar.chord.symbol);
    assert.ok(bar.events.length > 0);

    let beatSum = 0;
    let prevBeatEnd = 0;

    for (let e = 0; e < bar.events.length; e += 1) {
      const ev = bar.events[e];
      assert.ok(Math.abs(ev.beat - prevBeatEnd) < 1e-4, `Beat gap/overlap in bar ${b}: beat=${ev.beat} expected=${prevBeatEnd}`);
      assert.ok(ev.duration > 0);
      beatSum += ev.duration;
      prevBeatEnd = ev.beat + ev.duration;

      if (ev.isRest) {
        assert.equal(ev.note, null);
        assert.equal(ev.tiedFromPrev, false);
        assert.equal(ev.tiedToNext, false);
      } else {
        assert.ok(ev.note, `Non-rest event missing note in bar ${b}`);
        assert.ok(
          ev.note.midi >= range.min && ev.note.midi <= range.max,
          `MIDI ${ev.note.midi} out of range [${range.min}, ${range.max}] for Lv${expectedLevel}`,
        );
        if (ev.tiedFromPrev && prevNote) {
          assert.equal(ev.note.midi, prevNote.midi);
          assert.equal(ev.note.letter, prevNote.letter);
          assert.equal(ev.note.accidental, prevNote.accidental);
          assert.equal(ev.note.octave, prevNote.octave);
        }
        prevNote = ev.note;
      }
    }

    assert.ok(Math.abs(beatSum - 4.0) < 1e-5, `Bar ${b} duration sum was ${beatSum}, expected 4.0`);
  }
}

test('120 randomized Swing Tap phrases satisfy bar duration, range, and tie invariants', () => {
  for (let i = 0; i < 120; i += 1) {
    const level = (i % 3) + 1;
    const barsCount = i % 2 === 0 ? 2 : 4;
    const keyId = ALL_KEY_IDS[i % ALL_KEY_IDS.length];
    const phrase = generateSwingTapPhrase({ level, barsCount, keyId, tempo: 110, feel: 'swing' });
    assertPhraseInvariants(phrase, barsCount, level);
  }
});

test('120 randomized Flash Score phrases satisfy bar duration, range, and tie invariants', () => {
  for (let i = 0; i < 120; i += 1) {
    const level = (i % 3) + 1;
    const barsCount = i % 2 === 0 ? 1 : 2;
    const keyId = ALL_KEY_IDS[i % ALL_KEY_IDS.length];
    const phrase = generateFlashPhrase({ level, barsCount, keyId, tempo: 90, feel: 'swing' });
    assertPhraseInvariants(phrase, barsCount, level);
  }
});
