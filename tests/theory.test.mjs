import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALL_KEY_IDS,
  KEYS,
  TRUMPET_FINGERINGS,
  buildConcertChord,
  concertToWrittenMidi,
  getConcertChordDegree,
  getTrumpetFingering,
  spellWrittenMidi,
  writtenToConcertMidi,
} from '../src/modules/theory.js';

test('Bb transposition preserves written = concert + 2 semitones', () => {
  // Concert Bb3 (58) -> Written C4 (60) -> Trumpet ド (0)
  const writtenC4 = concertToWrittenMidi(58);
  assert.equal(writtenC4, 60);
  assert.equal(writtenToConcertMidi(60), 58);

  const spelled = spellWrittenMidi(60, KEYS.concertBb);
  assert.equal(spelled.solfege, 'ド');
  assert.equal(spelled.fingering, '0');
  assert.equal(spelled.diatonicPos, 28); // C4
});

test('All trumpet fingerings from F#3 (54) through C6 (84) are defined', () => {
  for (let midi = 54; midi <= 84; midi += 1) {
    assert.ok(TRUMPET_FINGERINGS[midi], `Missing fingering for written MIDI ${midi}`);
    assert.equal(getTrumpetFingering(midi), TRUMPET_FINGERINGS[midi]);
  }
  assert.equal(getTrumpetFingering(54), '1-2-3');
  assert.equal(getTrumpetFingering(60), '0');
  assert.equal(getTrumpetFingering(65), '1');
  assert.equal(getTrumpetFingering(84), '0');
});

test('All 12 concert keys map to valid written Bb key signatures', () => {
  assert.equal(ALL_KEY_IDS.length, 12);
  for (const keyId of ALL_KEY_IDS) {
    const k = KEYS[keyId];
    assert.equal((k.concertRootPc + 2) % 12, k.writtenRootPc);
    assert.equal(k.scalePcs.length, 7);
  }
});

test('Concert chords map cleanly to written trumpet solfege and degrees', () => {
  // Concert Cm7 (C=0, Eb=3, G=7, Bb=10) -> Written D, F, A, C (レ, ファ, ラ, ド)
  const cm7 = buildConcertChord(0, 'm7', KEYS.concertBb);
  assert.equal(cm7.symbol, 'Cm7');
  assert.deepEqual(cm7.writtenTonePcs, [2, 5, 9, 0]);
  assert.equal(getConcertChordDegree(62, cm7), 'R'); // Written D4 = Concert C4
  assert.equal(getConcertChordDegree(65, cm7), 'm3'); // Written F4 = Concert Eb4
  assert.equal(getConcertChordDegree(69, cm7), '5'); // Written A4 = Concert G4
  assert.equal(getConcertChordDegree(72, cm7), '♭7'); // Written C5 = Concert Bb4

  // Concert BbMaj7 -> Written C, E, G, B (ド, ミ, ソ, シ)
  const bbMaj7 = buildConcertChord(10, 'Maj7', KEYS.concertBb);
  assert.equal(bbMaj7.symbol, 'B♭Maj7');
  assert.deepEqual(bbMaj7.writtenTonePcs, [0, 4, 7, 11]);
  assert.equal(spellWrittenMidi(60, KEYS.concertBb).solfege, 'ド');
  assert.equal(spellWrittenMidi(64, KEYS.concertBb).solfege, 'ミ');

  // Concert F7 -> Written G, B, D, F (ソ, シ, レ, ファ)
  const f7 = buildConcertChord(5, '7', KEYS.concertBb);
  assert.equal(f7.symbol, 'F7');
  assert.deepEqual(f7.writtenTonePcs, [7, 11, 2, 5]);
});
