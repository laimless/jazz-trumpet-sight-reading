// Authentic jazz rhythm cells, bebop idioms, 3/4 & 16th meters, and endless phrase generators.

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

export const RHYTHM_FEATURE_LABELS = {
  onbeat: 'オンビート',
  offbeat: '裏拍入り',
  syncopation: 'シンコペーション',
  barlineTie: '小節またぎタイ',
  triplet: '3連符',
  sixteenth: '16分音符',
};

// Standard jazz progressions in semitone offsets from the concert key root.
export const PROGRESSIONS_BY_BARS = {
  1: [
    { name: 'Tonic Maj7', chords: [{ offset: 0, quality: 'Maj7' }] },
    { name: 'Dominant 7', chords: [{ offset: 0, quality: '7' }] },
    { name: 'Minor 7', chords: [{ offset: 0, quality: 'm7' }] },
  ],
  2: [
    { name: 'ii-V', chords: [{ offset: 2, quality: 'm7' }, { offset: 7, quality: '7' }] },
    { name: 'V-I', chords: [{ offset: 7, quality: '7' }, { offset: 0, quality: 'Maj7' }] },
    { name: 'I-vi', chords: [{ offset: 0, quality: 'Maj7' }, { offset: 9, quality: 'm7' }] },
    { name: 'Minor ii-V', chords: [{ offset: 2, quality: 'm7b5' }, { offset: 7, quality: '7b9' }] },
    { name: 'Backdoor', chords: [{ offset: 5, quality: 'm7' }, { offset: 10, quality: '7' }] },
  ],
  4: [
    {
      name: 'ii-V-I',
      chords: [
        { offset: 2, quality: 'm7' },
        { offset: 7, quality: '7' },
        { offset: 0, quality: 'Maj7' },
        { offset: 0, quality: 'Maj7' },
      ],
    },
    {
      name: 'Minor ii-V-i',
      chords: [
        { offset: 2, quality: 'm7b5' },
        { offset: 7, quality: '7b9' },
        { offset: 0, quality: 'm7' },
        { offset: 0, quality: 'm6' },
      ],
    },
    {
      name: 'Turnaround',
      chords: [
        { offset: 0, quality: 'Maj7' },
        { offset: 9, quality: 'm7' },
        { offset: 2, quality: 'm7' },
        { offset: 7, quality: '7' },
      ],
    },
    {
      name: 'Blues 1-4',
      chords: [
        { offset: 0, quality: '7' },
        { offset: 5, quality: '7' },
        { offset: 0, quality: '7' },
        { offset: 7, quality: '7' },
      ],
    },
    {
      name: 'Rhythm Chg',
      chords: [
        { offset: 0, quality: 'Maj7' },
        { offset: 9, quality: '7' },
        { offset: 2, quality: 'm7' },
        { offset: 7, quality: '7b9' },
      ],
    },
  ],
};

// 8-bar jazz cycles for Endless Sight-Reading mode.
export const ENDLESS_PROGRESSIONS = [
  {
    name: 'Standard AABA',
    chords: [
      { offset: 0, quality: 'Maj7' },
      { offset: 9, quality: 'm7' },
      { offset: 2, quality: 'm7' },
      { offset: 7, quality: '7' },
      { offset: 4, quality: 'm7' },
      { offset: 9, quality: '7' },
      { offset: 2, quality: 'm7' },
      { offset: 7, quality: '7b9' },
    ],
  },
  {
    name: 'Minor Cycle',
    chords: [
      { offset: 0, quality: 'm7' },
      { offset: 0, quality: 'm6' },
      { offset: 2, quality: 'm7b5' },
      { offset: 7, quality: '7b9' },
      { offset: 0, quality: 'm7' },
      { offset: 5, quality: 'm7' },
      { offset: 2, quality: 'm7b5' },
      { offset: 7, quality: '7b9' },
    ],
  },
  {
    name: 'Blues Cycle',
    chords: [
      { offset: 0, quality: '7' },
      { offset: 5, quality: '7' },
      { offset: 0, quality: '7' },
      { offset: 0, quality: '7' },
      { offset: 5, quality: '7' },
      { offset: 5, quality: '7' },
      { offset: 2, quality: 'm7' },
      { offset: 7, quality: '7' },
    ],
  },
];

// Rhythm cells for 2-beat (half-bar) construction in 4/4.
// Every 2-beat cell MUST sum to exactly 2.0 beats.
export const HALF_BAR_CELLS_LV1 = [
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['onbeat'], items: [{ d: 0.5, r: false }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 2, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: true }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 1, r: true }] },
  { tags: ['onbeat'], items: [{ d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
];

export const HALF_BAR_CELLS_LV2 = [
  { tags: ['offbeat'], items: [{ d: 0.5, r: true }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['syncopation'], items: [{ d: 0.5, r: false }, { d: 1, r: false }, { d: 0.5, r: false }] },
  { tags: ['syncopation'], items: [{ d: 1.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['offbeat'], items: [{ d: 0.5, r: true }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['offbeat'], items: [{ d: 1, r: false }, { d: 0.5, r: true }, { d: 0.5, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: true }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['onbeat'], items: [{ d: 0.5, r: false }, { d: 0.5, r: false }, { d: 1, r: true }] },
];

export const HALF_BAR_CELLS_LV3 = [
  {
    tags: ['triplet'],
    items: [
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1, r: false },
    ],
  },
  {
    tags: ['triplet'],
    items: [
      { d: 1, r: false },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
    ],
  },
  {
    tags: ['triplet'],
    items: [
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 0.5, r: false },
      { d: 0.5, r: false },
    ],
  },
  {
    tags: ['offbeat'],
    items: [{ d: 0.5, r: true }, { d: 0.5, r: false }, { d: 0.5, r: true }, { d: 0.5, r: false }],
  },
  { tags: ['syncopation'], items: [{ d: 1.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['syncopation'], items: [{ d: 0.5, r: false }, { d: 1, r: false }, { d: 0.5, r: false }] },
];

// 2-beat cells with 16th notes for Straight Lv2 / Lv3. Sum === 2.0 beats.
export const STRAIGHT_16TH_HALF_CELLS = [
  { tags: ['sixteenth'], items: [{ d: 0.25, r: false }, { d: 0.25, r: false }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['sixteenth'], items: [{ d: 0.5, r: false }, { d: 0.25, r: false }, { d: 0.25, r: false }, { d: 1, r: false }] },
  { tags: ['sixteenth', 'syncopation'], items: [{ d: 0.75, r: false }, { d: 0.25, r: false }, { d: 1, r: false }] },
  { tags: ['sixteenth', 'offbeat'], items: [{ d: 0.25, r: true }, { d: 0.25, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['sixteenth', 'syncopation'], items: [{ d: 0.25, r: false }, { d: 0.5, r: false }, { d: 0.25, r: false }, { d: 1, r: false }] },
];

// Full-bar cells for 3/4 Jazz Waltz. Every cell MUST sum to exactly 3.0 beats.
export const WALTZ_BAR_CELLS_LV1 = [
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 1, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 2, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 2, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 0.5, r: false }, { d: 0.5, r: false }, { d: 1, r: false }, { d: 1, r: false }] },
  { tags: ['onbeat'], items: [{ d: 1, r: true }, { d: 1, r: false }, { d: 1, r: false }] },
];

export const WALTZ_BAR_CELLS_LV2 = [
  { tags: ['syncopation'], items: [{ d: 1.5, r: false }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['offbeat'], items: [{ d: 0.5, r: true }, { d: 0.5, r: false }, { d: 1, r: false }, { d: 1, r: false }] },
  { tags: ['syncopation'], items: [{ d: 0.5, r: false }, { d: 1, r: false }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['offbeat'], items: [{ d: 1, r: false }, { d: 0.5, r: true }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
  { tags: ['syncopation'], items: [{ d: 1, r: false }, { d: 1.5, r: false }, { d: 0.5, r: false }] },
];

export const WALTZ_BAR_CELLS_LV3 = [
  {
    tags: ['triplet'],
    items: [
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1, r: false },
      { d: 1, r: false },
    ],
  },
  {
    tags: ['triplet'],
    items: [
      { d: 1, r: false },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 1 / 3, r: false, tr: true },
      { d: 0.5, r: false },
      { d: 0.5, r: false },
    ],
  },
  { tags: ['offbeat'], items: [{ d: 0.5, r: true }, { d: 0.5, r: false }, { d: 0.5, r: true }, { d: 0.5, r: false }, { d: 1, r: false }] },
  { tags: ['syncopation'], items: [{ d: 1.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }, { d: 0.5, r: false }] },
];

export function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildBarChordsWithMeta(barsCount, keyDef) {
  const options = PROGRESSIONS_BY_BARS[barsCount] || PROGRESSIONS_BY_BARS[2];
  const chosen = randChoice(options);
  return {
    progressionName: chosen.name,
    chords: chosen.chords.map((spec) => buildConcertChord(keyDef.concertRootPc + spec.offset, spec.quality, keyDef)),
  };
}

export function buildBarChords(barsCount, keyDef) {
  return buildBarChordsWithMeta(barsCount, keyDef).chords;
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

function getGuideTonePoolInRange(concertChord, minMidi, maxMidi) {
  const pcs = concertChord.guideToneWrittenPcs || concertChord.writtenTonePcs || [];
  const pool = [];
  for (let m = minMidi; m <= maxMidi; m += 1) {
    const pc = ((m % 12) + 12) % 12;
    if (pcs.includes(pc)) {
      pool.push(m);
    }
  }
  return pool;
}

function pickCellFromPool(pool, focusFeature) {
  if (focusFeature && Math.random() < 0.82) {
    const matched = pool.filter((c) => c.tags && c.tags.includes(focusFeature));
    if (matched.length > 0) return randChoice(matched);
  }
  return randChoice(pool);
}

function assignRhythmTagsToBarEvents(events) {
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    if (ev.isRest) {
      ev.rhythmTag = null;
      continue;
    }
    if (ev.isTriplet) {
      ev.rhythmTag = 'triplet';
      continue;
    }
    const frac = ev.beat - Math.floor(ev.beat + 1e-6);
    if (
      Math.abs(ev.duration - 0.25) < 0.01 ||
      Math.abs(ev.duration - 0.75) < 0.01 ||
      Math.abs(frac - 0.25) < 0.02 ||
      Math.abs(frac - 0.75) < 0.02
    ) {
      ev.rhythmTag = 'sixteenth';
      continue;
    }
    if (i === events.length - 1 && ev.tiedToNext) {
      ev.rhythmTag = 'barlineTie';
      continue;
    }
    const prev = i > 0 ? events[i - 1] : null;
    if (Math.abs(frac - 0.5) < 0.02 && prev && prev.isRest) {
      ev.rhythmTag = 'offbeat';
      continue;
    }
    if (
      ev.tiedToNext ||
      (Math.abs(frac - 0.5) < 0.02 && ev.duration >= 0.99) ||
      (prev && !prev.isRest && Math.abs(prev.duration - 1.5) < 0.01)
    ) {
      ev.rhythmTag = 'syncopation';
      continue;
    }
    ev.rhythmTag = 'onbeat';
  }
}

export function buildRawRhythmBar(level, isLastBar, options = {}) {
  const {
    beatsPerBar = 4,
    feel = 'swing',
    focusFeature = null,
  } = options;

  const combined = [];
  let cursor = 0;
  let tripletCounter = 0;

  const pushItems = (items) => {
    let trRemaining = 0;
    let currentTrId = null;
    for (let i = 0; i < items.length; i += 1) {
      const seg = items[i];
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
        rhythmTag: 'onbeat',
      });
      cursor += seg.d;
    }
  };

  if (beatsPerBar === 3) {
    const waltzPool =
      level === 1
        ? WALTZ_BAR_CELLS_LV1
        : level === 2
          ? [...WALTZ_BAR_CELLS_LV2, ...WALTZ_BAR_CELLS_LV1.slice(0, 3)]
          : [...WALTZ_BAR_CELLS_LV3, ...WALTZ_BAR_CELLS_LV2, ...WALTZ_BAR_CELLS_LV1.slice(0, 2)];

    let chosen = pickCellFromPool(waltzPool, focusFeature);
    if (chosen.items.every((c) => c.r)) {
      chosen = WALTZ_BAR_CELLS_LV1[0];
    }
    pushItems(chosen.items);
  } else {
    let cellsPool =
      level === 1
        ? HALF_BAR_CELLS_LV1
        : level === 2
          ? [...HALF_BAR_CELLS_LV2, ...HALF_BAR_CELLS_LV1.slice(0, 3)]
          : [...HALF_BAR_CELLS_LV3, ...HALF_BAR_CELLS_LV2.slice(0, 4)];

    if (feel === 'straight' && level >= 2) {
      cellsPool = [...cellsPool, ...STRAIGHT_16TH_HALF_CELLS];
    }

    let firstHalf = pickCellFromPool(cellsPool, focusFeature).items;
    let secondHalf = pickCellFromPool(cellsPool, focusFeature).items;

    const hasNote = (items) => items.some((c) => !c.r);
    if (!hasNote(firstHalf) && !hasNote(secondHalf)) {
      firstHalf = HALF_BAR_CELLS_LV1[0].items;
    }
    if (isLastBar && secondHalf.every((c) => c.r)) {
      secondHalf = [{ d: 2, r: false }];
    }

    pushItems(firstHalf);
    pushItems(secondHalf);

    // Optional beat 2->3 tie (anticipation into beat 3)
    const canTieBeat2To3 =
      firstHalf[firstHalf.length - 1] &&
      !firstHalf[firstHalf.length - 1].r &&
      Math.abs(firstHalf[firstHalf.length - 1].d - 0.5) < 0.01 &&
      !secondHalf[0].r &&
      secondHalf[0].d >= 0.5 &&
      !secondHalf[0].tr;

    const baseTieProb = level === 1 ? 0.18 : level === 2 ? 0.42 : 0.35;
    const tieProbBeat2 = focusFeature === 'syncopation' ? 0.72 : baseTieProb;
    if (canTieBeat2To3 && Math.random() < tieProbBeat2) {
      const splitIdx = firstHalf.length - 1;
      combined[splitIdx].tiedToNext = true;
      combined[splitIdx + 1].tiedFromPrev = true;
    }
  }

  // Fix rounding drift on final item so exact sum === beatsPerBar
  const total = combined.reduce((acc, item) => acc + item.duration, 0);
  if (Math.abs(total - beatsPerBar) > 1e-6 && combined.length > 0) {
    combined[combined.length - 1].duration += beatsPerBar - total;
  }

  assignRhythmTagsToBarEvents(combined);
  return combined;
}

export function attachBarlineTies(bars, level, focusFeature = null) {
  const baseProb = level === 1 ? 0.2 : level === 2 ? 0.45 : 0.4;
  const tieProbBarline = focusFeature === 'barlineTie' ? 0.85 : baseProb;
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
  bars.forEach((bar) => assignRhythmTagsToBarEvents(bar.events));
}

export function chooseNextMelodicMidi({
  prevMidi,
  keyDef,
  concertChord,
  level,
  range,
  preferChordTone,
  preferGuideTone = false,
}) {
  const diatonicPool = getDiatonicPoolInRange(keyDef, range.min, range.max);
  const chordPool = getChordTonePoolInRange(concertChord, range.min, range.max);
  const guidePool = getGuideTonePoolInRange(concertChord, range.min, range.max);

  const maxStep = level === 1 ? 5 : level === 2 ? 9 : 12;

  if (prevMidi === null) {
    const comfortable = chordPool.filter((m) => m >= 62 && m <= 74);
    const base = comfortable.length > 0 ? comfortable : chordPool.length > 0 ? chordPool : diatonicPool;
    return randChoice(base);
  }

  // Guide-tone voice leading (smooth 1-2 semitone resolution into 3rd or 7th of new chord)
  if (preferGuideTone && guidePool.length > 0) {
    const smoothGuides = guidePool.filter((m) => Math.abs(m - prevMidi) <= 2);
    if (smoothGuides.length > 0) {
      return randChoice(smoothGuides);
    }
  }

  // Lv2/Lv3 occasional chromatic passing tone (natural/accidental reading practice)
  if (level >= 2 && !preferChordTone && Math.random() < (level === 2 ? 0.22 : 0.34)) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const cand = prevMidi + dir;
    if (cand >= range.min && cand <= range.max) {
      return cand;
    }
  }

  const sourcePool = preferChordTone && chordPool.length > 0 ? chordPool : diatonicPool;
  let candidates = sourcePool.filter((m) => m !== prevMidi && Math.abs(m - prevMidi) <= maxStep);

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

// Attempts a classic bebop idiom (enclosure or arpeggio-up-step-down) over consecutive sounding events.
function tryBuildBebopIdiomRun(events, startIdx, prevMidi, keyDef, chord, level, range) {
  if (startIdx + 2 >= events.length) return null;
  const e0 = events[startIdx];
  const e1 = events[startIdx + 1];
  const e2 = events[startIdx + 2];
  if (e0.isRest || e1.isRest || e2.isRest) return null;
  if (e0.tiedFromPrev || e1.tiedFromPrev || e2.tiedFromPrev) return null;
  if (e0.duration > 0.6 || e1.duration > 0.6) return null;

  const chordPool = getChordTonePoolInRange(chord, range.min, range.max);
  if (chordPool.length === 0) return null;

  // Pick a target chord tone near prevMidi
  const anchor = prevMidi ?? 67;
  const nearbyTargets = chordPool.filter((m) => Math.abs(m - anchor) <= 7);
  const target = nearbyTargets.length > 0 ? randChoice(nearbyTargets) : randChoice(chordPool);

  // Idiom A (Lv2/Lv3): Upper-lower chromatic/diatonic enclosure -> target ([T+2 or T+1, T-1, T])
  if (level >= 2 && Math.random() < 0.55) {
    const upper = target + (Math.random() < 0.5 ? 2 : 1);
    const lower = target - 1;
    if (upper <= range.max && lower >= range.min && target >= range.min && target <= range.max) {
      return [upper, lower, target];
    }
  }

  // Idiom B (Lv1-3): Rising chord-tone arpeggio + step down (3 notes, or 4 if e3 exists)
  const idxInPool = chordPool.indexOf(target);
  if (idxInPool >= 0 && idxInPool + 1 < chordPool.length) {
    const m0 = chordPool[idxInPool];
    const m1 = chordPool[idxInPool + 1];
    if (m1 - m0 <= 5) {
      const diatonicPool = getDiatonicPoolInRange(keyDef, range.min, range.max);
      const lowerStep = diatonicPool.filter((m) => m < m1 && m >= m1 - 3);
      const m2 = lowerStep.length > 0 ? lowerStep[lowerStep.length - 1] : m0;
      if (m0 >= range.min && m1 <= range.max && m2 >= range.min) {
        return [m0, m1, m2];
      }
    }
  }

  return null;
}

export function assignMelodicPitches(bars, keyDef, level, mode, initialPrevNote = null) {
  const range = LEVEL_RANGES[level] || LEVEL_RANGES[1];
  let prevMidi = initialPrevNote ? Math.max(range.min, Math.min(range.max, initialPrevNote.midi)) : null;
  let prevNoteObj = initialPrevNote || null;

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

      // Apply jazz bebop idioms (enclosures / arpeggio figures) on consecutive fast notes
      const idiomProb = mode === 'tap' ? (level >= 2 ? 0.36 : 0.22) : (level >= 2 ? 0.42 : 0.24);
      if (Math.random() < idiomProb) {
        const run = tryBuildBebopIdiomRun(events, e, prevMidi, keyDef, bar.chord, level, range);
        if (run && run.length === 3) {
          for (let k = 0; k < 3; k += 1) {
            const targetEv = events[e + k];
            const m = Math.max(range.min, Math.min(range.max, run[k]));
            const nextM = k < 2 ? run[k + 1] : null;
            const bias = nextM !== null ? (m < nextM ? 'flat' : 'sharp') : (prevMidi !== null && m > prevMidi ? 'sharp' : 'flat');
            const spelled = spellWrittenMidi(m, keyDef, level >= 2 ? bias : null);
            targetEv.note = spelled;
            prevMidi = m;
            prevNoteObj = spelled;
          }
          e += 2;
          continue;
        }
      }

      const isBarStartGuide = e === 0 && b > 0;
      let midi;
      if (mode === 'tap') {
        const preferChord = e === 0 || ev.duration >= 1;
        midi = chooseNextMelodicMidi({
          prevMidi,
          keyDef,
          concertChord: bar.chord,
          level: Math.min(level, 2),
          range,
          preferChordTone: preferChord,
          preferGuideTone: isBarStartGuide,
        });
      } else {
        const strongBeat = Math.abs(ev.beat % 2) < 0.01 || ev.duration >= 1;
        midi = chooseNextMelodicMidi({
          prevMidi,
          keyDef,
          concertChord: bar.chord,
          level,
          range,
          preferChordTone: strongBeat,
          preferGuideTone: isBarStartGuide,
        });
      }

      midi = Math.max(range.min, Math.min(range.max, midi));
      const bias = prevMidi !== null && midi > prevMidi ? 'sharp' : 'flat';
      const spelled = spellWrittenMidi(midi, keyDef, level >= 2 ? bias : null);
      ev.note = spelled;
      prevMidi = midi;
      prevNoteObj = spelled;
    }
  }

  return prevNoteObj;
}

export function buildPhrase({
  mode,
  level,
  barsCount,
  keyId,
  tempo,
  feel,
  beatsPerBar = 4,
  focusFeature = null,
}) {
  const safeLevel = [1, 2, 3].includes(Number(level)) ? Number(level) : 1;
  const safeBars = [1, 2, 4].includes(Number(barsCount)) ? Number(barsCount) : 2;
  const safeMeter = Number(beatsPerBar) === 3 ? 3 : 4;
  const safeFeel = feel === 'straight' ? 'straight' : 'swing';
  const keyDef = getKeyDef(keyId || 'concertBb');
  const { progressionName, chords } = buildBarChordsWithMeta(safeBars, keyDef);

  const bars = [];
  for (let b = 0; b < safeBars; b += 1) {
    const rawEvents = buildRawRhythmBar(safeLevel, b === safeBars - 1, {
      beatsPerBar: safeMeter,
      feel: safeFeel,
      focusFeature,
    });
    const barEvents = rawEvents.map((ev, idx) => ({
      id: `b${b}_e${idx}`,
      beat: ev.beat,
      duration: ev.duration,
      isRest: ev.isRest,
      isTriplet: ev.isTriplet,
      tripletGroupId: ev.tripletGroupId ? `b${b}_${ev.tripletGroupId}` : null,
      tiedToNext: ev.tiedToNext,
      tiedFromPrev: ev.tiedFromPrev,
      rhythmTag: ev.rhythmTag,
      note: null,
    }));

    bars.push({
      barIndex: b,
      chord: chords[b],
      events: barEvents,
    });
  }

  attachBarlineTies(bars, safeLevel, focusFeature);
  assignMelodicPitches(bars, keyDef, safeLevel, mode);

  return {
    id: `${mode}_${keyDef.id}_L${safeLevel}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    mode,
    level: safeLevel,
    keyId: keyDef.id,
    tempo: Number(tempo) || 100,
    feel: safeFeel,
    beatsPerBar: safeMeter,
    idiomLabel: progressionName,
    bars,
  };
}

export function generateSwingTapPhrase({
  level = 1,
  barsCount = 2,
  keyId = 'concertBb',
  tempo = 100,
  feel = 'swing',
  beatsPerBar = 4,
  focusFeature = null,
} = {}) {
  return buildPhrase({ mode: 'tap', level, barsCount, keyId, tempo, feel, beatsPerBar, focusFeature });
}

export function generateFlashPhrase({
  level = 1,
  barsCount = 1,
  keyId = 'concertBb',
  tempo = 92,
  feel = 'swing',
  beatsPerBar = 4,
} = {}) {
  return buildPhrase({ mode: 'flash', level, barsCount, keyId, tempo, feel, beatsPerBar });
}

export function generateEndlessBarPair({
  startBarIndex = 0,
  level = 1,
  keyId = 'concertBb',
  beatsPerBar = 4,
  feel = 'swing',
  progressionIndex = 0,
  prevNoteObj = null,
  focusFeature = null,
} = {}) {
  const safeLevel = [1, 2, 3].includes(Number(level)) ? Number(level) : 1;
  const safeMeter = Number(beatsPerBar) === 3 ? 3 : 4;
  const safeFeel = feel === 'straight' ? 'straight' : 'swing';
  const keyDef = getKeyDef(keyId || 'concertBb');
  const prog = ENDLESS_PROGRESSIONS[progressionIndex % ENDLESS_PROGRESSIONS.length];

  const bars = [];
  for (let offset = 0; offset < 2; offset += 1) {
    const bIdx = startBarIndex + offset;
    const spec = prog.chords[bIdx % prog.chords.length];
    const chord = buildConcertChord(keyDef.concertRootPc + spec.offset, spec.quality, keyDef);
    const rawEvents = buildRawRhythmBar(safeLevel, offset === 1, {
      beatsPerBar: safeMeter,
      feel: safeFeel,
      focusFeature,
    });
    const barEvents = rawEvents.map((ev, idx) => ({
      id: `b${bIdx}_e${idx}`,
      beat: ev.beat,
      duration: ev.duration,
      isRest: ev.isRest,
      isTriplet: ev.isTriplet,
      tripletGroupId: ev.tripletGroupId ? `b${bIdx}_${ev.tripletGroupId}` : null,
      tiedToNext: ev.tiedToNext,
      tiedFromPrev: ev.tiedFromPrev,
      rhythmTag: ev.rhythmTag,
      note: null,
    }));
    bars.push({
      barIndex: bIdx,
      chord,
      events: barEvents,
    });
  }

  // Allow barline tie inside the 2-bar pair (bars[0] -> bars[1]), keeping pair boundary clean for flips.
  attachBarlineTies(bars, safeLevel, focusFeature);
  const lastNoteObj = assignMelodicPitches(bars, keyDef, safeLevel, 'tap', prevNoteObj);

  return {
    bars,
    lastNoteObj,
    progressionName: prog.name,
  };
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
