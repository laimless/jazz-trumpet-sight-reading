// Authentic jazz rhythm cells and melodic phrase generators for Swing Tap & Flash Score.

import {
  KEYS,
  buildConcertChord,
  getKeyDef,
  spellWrittenMidi,
} from './theory.js';

export const LEVEL_RANGES = {
  1: { min: 60, max: 79 }, // C4 - G5
  2: { min: 55, max: 81 }, // G3 - A5
  3: { min: 54, max: 84 }, // F#3 - C6
};

// Standard jazz progressions in semitone offsets from the concert key root.
export const PROGRESSIONS_BY_BARS = {
  1: [
    [{ offset: 0, quality: 'Maj7' }],
    [{ offset: 0, quality: '7' }],
  ],
  2: [
    [{ offset: 2, quality: 'm7' }, { offset: 7, quality: '7' }],
    [{ offset: 7, quality: '7' }, { offset: 0, quality: 'Maj7' }],
    [{ offset: 0, quality: 'Maj7' }, { offset: 9, quality: 'm7' }],
  ],
  4: [
    [
      { offset: 2, quality: 'm7' },
      { offset: 7, quality: '7' },
      { offset: 0, quality: 'Maj7' },
      { offset: 0, quality: 'Maj7' },
    ],
    [
      { offset: 0, quality: 'Maj7' },
      { offset: 9, quality: 'm7' },
      { offset: 2, quality: 'm7' },
      { offset: 7, quality: '7' },
    ],
    [
      { offset: 0, quality: '7' },
      { offset: 5, quality: '7' },
      { offset: 0, quality: '7' },
      { offset: 7, quality: '7' },
    ],
  ],
};

// Rhythm cells for 2-beat (half-bar) and 4-beat (full-bar) construction.
// Each item: { beatOffset, duration, isRest, isTriplet, tieOut }
// Every 2-beat cell MUST sum to exactly 2.0 beats.
export const HALF_BAR_CELLS_LV1 = [
  // Two quarters
  [
    { d: 1, r: false },
    { d: 1, r: false },
  ],
  // Quarter + two eighths
  [
    { d: 1, r: false },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
  ],
  // Two eighths + quarter
  [
    { d: 0.5, r: false },
    { d: 0.5, r: false },
    { d: 1, r: false },
  ],
  // Half note
  [
    { d: 2, r: false },
  ],
  // Quarter rest + quarter
  [
    { d: 1, r: true },
    { d: 1, r: false },
  ],
  // Quarter + quarter rest
  [
    { d: 1, r: false },
    { d: 1, r: true },
  ],
  // Four eighths
  [
    { d: 0.5, r: false },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
  ],
];

export const HALF_BAR_CELLS_LV2 = [
  // Eighth rest + eighth + quarter (classic offbeat entry)
  [
    { d: 0.5, r: true },
    { d: 0.5, r: false },
    { d: 1, r: false },
  ],
  // Eighth + quarter + eighth (syncopated Charlestown/jazz figure)
  [
    { d: 0.5, r: false },
    { d: 1, r: false },
    { d: 0.5, r: false },
  ],
  // Dotted quarter + eighth
  [
    { d: 1.5, r: false },
    { d: 0.5, r: false },
  ],
  // Eighth rest + 3 eighths
  [
    { d: 0.5, r: true },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
  ],
  // Quarter + eighth rest + eighth
  [
    { d: 1, r: false },
    { d: 0.5, r: true },
    { d: 0.5, r: false },
  ],
  // Quarter rest + two eighths
  [
    { d: 1, r: true },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
  ],
  // Two eighths + quarter rest
  [
    { d: 0.5, r: false },
    { d: 0.5, r: false },
    { d: 1, r: true },
  ],
];

export const HALF_BAR_CELLS_LV3 = [
  // Triplet (3 x 1/3) + quarter
  [
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
    { d: 1, r: false },
  ],
  // Quarter + triplet
  [
    { d: 1, r: false },
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
  ],
  // Triplet + two eighths
  [
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
    { d: 1 / 3, r: false, tr: true },
    { d: 0.5, r: false },
    { d: 0.5, r: false },
  ],
  // Eighth rest + eighth + eighth rest + eighth (big band kicks)
  [
    { d: 0.5, r: true },
    { d: 0.5, r: false },
    { d: 0.5, r: true },
    { d: 0.5, r: false },
  ],
  // Dotted quarter + eighth
  [
    { d: 1.5, r: false },
    { d: 0.5, r: false },
  ],
  // Eighth + quarter + eighth
  [
    { d: 0.5, r: false },
    { d: 1, r: false },
    { d: 0.5, r: false },
  ],
];

export function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildBarChords(barsCount, keyDef) {
  const options = PROGRESSIONS_BY_BARS[barsCount] || PROGRESSIONS_BY_BARS[2];
  const chosen = randChoice(options);
  return chosen.map((spec) => buildConcertChord(keyDef.concertRootPc + spec.offset, spec.quality, keyDef));
}

export function getDiatonicPoolInRange(keyDef, minMidi, maxMidi) {
  const pool = [];
  for (let m = minMidi; m <= maxMidi; m += 1) {
    const pc = ((m % 12) + 12) % 12;
    if (keyDef.scalePcs.includes(pc)) {
      pool.push(m);
    }
  }
  return pool;
}

export function getChordTonePoolInRange(concertChord, minMidi, maxMidi) {
  const pool = [];
  for (let m = minMidi; m <= maxMidi; m += 1) {
    const pc = ((m % 12) + 12) % 12;
    if (concertChord.writtenTonePcs.includes(pc)) {
      pool.push(m);
    }
  }
  return pool;
}

export function buildRawRhythmBar(level, isLastBar) {
  const cellsPool =
    level === 1
      ? HALF_BAR_CELLS_LV1
      : level === 2
        ? [...HALF_BAR_CELLS_LV2, ...HALF_BAR_CELLS_LV1.slice(0, 3)]
        : [...HALF_BAR_CELLS_LV3, ...HALF_BAR_CELLS_LV2.slice(0, 4)];

  let firstHalf = randChoice(cellsPool);
  let secondHalf = randChoice(cellsPool);

  // Ensure the bar is not all rests.
  const hasNote = (cells) => cells.some((c) => !c.r);
  if (!hasNote(firstHalf) && !hasNote(secondHalf)) {
    firstHalf = HALF_BAR_CELLS_LV1[0];
  }

  // On final bar of phrase, prefer ending cleanly (no awkward orphan eighth rest or tie out).
  if (isLastBar && secondHalf.every((c) => c.r)) {
    secondHalf = [{ d: 2, r: false }];
  }

  const combined = [];
  let cursor = 0;
  let tripletCounter = 0;

  const pushHalf = (half) => {
    let trRemaining = 0;
    let currentTrId = null;
    for (let i = 0; i < half.length; i += 1) {
      const seg = half[i];
      let tripletGroupId = null;
      if (seg.tr) {
        if (trRemaining === 0) {
          tripletCounter += 1;
          currentTrId = `tr_${tripletCounter}`;
          trRemaining = 3;
        }
        tripletGroupId = currentTrId;
        trRemaining -= 1;
      }
      combined.push({
        beat: Math.round(cursor * 10000) / 10000,
        duration: seg.d,
        isRest: seg.r,
        isTriplet: Boolean(seg.tr),
        tripletGroupId,
        tiedToNext: false,
        tiedFromPrev: false,
      });
      cursor += seg.d;
    }
  };

  pushHalf(firstHalf);
  pushHalf(secondHalf);

  // Fix rounding drift on final item so exact sum === 4.0
  const total = combined.reduce((acc, item) => acc + item.duration, 0);
  if (Math.abs(total - 4) > 1e-6 && combined.length > 0) {
    combined[combined.length - 1].duration += 4 - total;
  }

  // Optional beat 2->3 tie (anticipation into beat 3) for Lv1/Lv2/Lv3.
  const canTieBeat2To3 =
    firstHalf[firstHalf.length - 1] &&
    !firstHalf[firstHalf.length - 1].r &&
    firstHalf[firstHalf.length - 1].d === 0.5 &&
    !secondHalf[0].r &&
    secondHalf[0].d >= 0.5 &&
    !secondHalf[0].tr;

  const tieProbBeat2 = level === 1 ? 0.18 : level === 2 ? 0.42 : 0.35;
  if (canTieBeat2To3 && Math.random() < tieProbBeat2) {
    const splitIdx = firstHalf.length - 1;
    combined[splitIdx].tiedToNext = true;
    combined[splitIdx + 1].tiedFromPrev = true;
  }

  return combined;
}

export function attachBarlineTies(bars, level) {
  const tieProbBarline = level === 1 ? 0.2 : level === 2 ? 0.45 : 0.4;
  for (let i = 0; i < bars.length - 1; i += 1) {
    const curEvents = bars[i].events;
    const nextEvents = bars[i + 1].events;
    if (curEvents.length === 0 || nextEvents.length === 0) continue;
    const lastEv = curEvents[curEvents.length - 1];
    const firstNext = nextEvents[0];

    const endsWithEighthAnticipation =
      !lastEv.isRest &&
      !lastEv.isTriplet &&
      Math.abs(lastEv.duration - 0.5) < 0.01 &&
      !firstNext.isRest &&
      !firstNext.isTriplet;

    if (endsWithEighthAnticipation && Math.random() < tieProbBarline) {
      lastEv.tiedToNext = true;
      firstNext.tiedFromPrev = true;
    }
  }
}

export function chooseNextMelodicMidi({
  prevMidi,
  keyDef,
  concertChord,
  level,
  range,
  preferChordTone,
}) {
  const diatonicPool = getDiatonicPoolInRange(keyDef, range.min, range.max);
  const chordPool = getChordTonePoolInRange(concertChord, range.min, range.max);

  const maxStep = level === 1 ? 5 : level === 2 ? 9 : 12;

  if (prevMidi === null) {
    // Prefer comfortable mid-register chord tone to start.
    const comfortable = chordPool.filter((m) => m >= 62 && m <= 74);
    const base = comfortable.length > 0 ? comfortable : chordPool.length > 0 ? chordPool : diatonicPool;
    return randChoice(base);
  }

  // Lv2/Lv3 occasional chromatic approach note into a chord tone
  if (level >= 2 && !preferChordTone && Math.random() < (level === 2 ? 0.2 : 0.35)) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const cand = prevMidi + dir;
    if (cand >= range.min && cand <= range.max) {
      return cand;
    }
  }

  const sourcePool = preferChordTone && chordPool.length > 0 ? chordPool : diatonicPool;
  let candidates = sourcePool.filter((m) => m !== prevMidi && Math.abs(m - prevMidi) <= maxStep);

  // If Lv1, strongly bias toward stepwise motion (<= 3 semitones) or small 3rd/4th leaps.
  if (level === 1 && candidates.length > 2) {
    const close = candidates.filter((m) => Math.abs(m - prevMidi) <= 4);
    if (close.length > 0 && Math.random() < 0.8) {
      candidates = close;
    }
  }

  if (candidates.length === 0) {
    candidates = sourcePool.filter((m) => Math.abs(m - prevMidi) <= 12);
  }
  if (candidates.length === 0) {
    candidates = sourcePool;
  }

  return randChoice(candidates);
}

export function assignMelodicPitches(bars, keyDef, level, mode) {
  const range = LEVEL_RANGES[level] || LEVEL_RANGES[1];
  let prevMidi = null;
  let prevNoteObj = null;

  for (let b = 0; b < bars.length; b += 1) {
    const bar = bars[b];
    const events = bar.events;

    for (let e = 0; e < events.length; e += 1) {
      const ev = events[e];
      if (ev.isRest) {
        ev.note = null;
        continue;
      }

      if (ev.tiedFromPrev && prevNoteObj) {
        ev.note = { ...prevNoteObj };
        continue;
      }

      let midi;
      if (mode === 'tap') {
        // Swing Tap keeps melodic motion smooth & playable while focusing brain on rhythm.
        const preferChord = e === 0 || ev.duration >= 1;
        midi = chooseNextMelodicMidi({
          prevMidi,
          keyDef,
          concertChord: bar.chord,
          level: Math.min(level, 2),
          range,
          preferChordTone: preferChord,
        });
      } else {
        // Flash Score: highlight chord tones on strong beats/long notes, melodic flow otherwise.
        const strongBeat = Math.abs(ev.beat % 2) < 0.01 || ev.duration >= 1;
        midi = chooseNextMelodicMidi({
          prevMidi,
          keyDef,
          concertChord: bar.chord,
          level,
          range,
          preferChordTone: strongBeat,
        });
      }

      const bias = prevMidi !== null && midi > prevMidi ? 'sharp' : 'flat';
      const spelled = spellWrittenMidi(midi, keyDef, level >= 2 ? bias : null);
      ev.note = spelled;
      prevMidi = midi;
      prevNoteObj = spelled;
    }
  }
}

export function buildPhrase({ mode, level, barsCount, keyId, tempo, feel }) {
  const safeLevel = [1, 2, 3].includes(Number(level)) ? Number(level) : 1;
  const safeBars = [1, 2, 4].includes(Number(barsCount)) ? Number(barsCount) : 2;
  const keyDef = getKeyDef(keyId || 'concertBb');
  const chords = buildBarChords(safeBars, keyDef);

  const bars = [];
  for (let b = 0; b < safeBars; b += 1) {
    const rawEvents = buildRawRhythmBar(safeLevel, b === safeBars - 1);
    const barEvents = rawEvents.map((ev, idx) => ({
      id: `b${b}_e${idx}`,
      beat: ev.beat,
      duration: ev.duration,
      isRest: ev.isRest,
      isTriplet: ev.isTriplet,
      tripletGroupId: ev.tripletGroupId ? `b${b}_${ev.tripletGroupId}` : null,
      tiedToNext: ev.tiedToNext,
      tiedFromPrev: ev.tiedFromPrev,
      note: null,
    }));

    bars.push({
      barIndex: b,
      chord: chords[b],
      events: barEvents,
    });
  }

  attachBarlineTies(bars, safeLevel);
  assignMelodicPitches(bars, keyDef, safeLevel, mode);

  return {
    id: `${mode}_${keyDef.id}_L${safeLevel}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    mode,
    level: safeLevel,
    keyId: keyDef.id,
    tempo: Number(tempo) || 100,
    feel: feel === 'straight' ? 'straight' : 'swing',
    bars,
  };
}

export function generateSwingTapPhrase({ level = 1, barsCount = 2, keyId = 'concertBb', tempo = 100, feel = 'swing' } = {}) {
  return buildPhrase({ mode: 'tap', level, barsCount, keyId, tempo, feel });
}

export function generateFlashPhrase({ level = 1, barsCount = 1, keyId = 'concertBb', tempo = 92, feel = 'swing' } = {}) {
  // For Flash Score Lv1, keep rhythm extra clean so user focuses on pitch/solfege reading.
  const phrase = buildPhrase({ mode: 'flash', level, barsCount, keyId, tempo, feel });
  return phrase;
}

export function clonePhraseWithTempo(phrase, tempo) {
  return {
    ...phrase,
    tempo,
    bars: phrase.bars.map((bar) => ({
      ...bar,
      events: bar.events.map((ev) => ({
        ...ev,
        note: ev.note ? { ...ev.note } : null,
      })),
    })),
  };
}
