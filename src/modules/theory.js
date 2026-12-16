// Music theory, Bb trumpet transposition, fingerings, keys, and concert chords.

export const DIATONIC_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
export const DIATONIC_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_BASE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const SOLFEGE_MAP = {
  C: 'ド',
  D: 'レ',
  E: 'ミ',
  F: 'ファ',
  G: 'ソ',
  A: 'ラ',
  B: 'シ',
};

// Standard trumpet valve fingerings for written MIDI 54 (F#3) through 84 (C6).
export const TRUMPET_FINGERINGS = {
  54: '1-2-3',
  55: '1-3',
  56: '2-3',
  57: '1-2',
  58: '1',
  59: '2',
  60: '0',
  61: '1-2-3',
  62: '1-3',
  63: '2-3',
  64: '1-2',
  65: '1',
  66: '2',
  67: '0',
  68: '2-3',
  69: '1-2',
  70: '1',
  71: '2',
  72: '0',
  73: '1-2',
  74: '1',
  75: '2',
  76: '0',
  77: '1',
  78: '2',
  79: '0',
  80: '2-3',
  81: '1-2',
  82: '1',
  83: '2',
  84: '0',
};

export const KEYS = {
  concertBb: {
    id: 'concertBb',
    concertLabel: 'B♭',
    writtenLabel: 'C',
    label: '実音B♭ (記譜C)',
    shortLabel: '実B♭/記C',
    concertRootPc: 10,
    writtenRootPc: 0,
    sharps: 0,
    flats: 0,
    staple: true,
    scalePcs: [0, 2, 4, 5, 7, 9, 11],
    scaleLetters: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
    scaleAcc: [0, 0, 0, 0, 0, 0, 0],
  },
  concertEb: {
    id: 'concertEb',
    concertLabel: 'E♭',
    writtenLabel: 'F',
    label: '実音E♭ (記譜F / ♭1)',
    shortLabel: '実E♭/記F',
    concertRootPc: 3,
    writtenRootPc: 5,
    sharps: 0,
    flats: 1,
    staple: true,
    scalePcs: [5, 7, 9, 10, 0, 2, 4],
    scaleLetters: ['F', 'G', 'A', 'B', 'C', 'D', 'E'],
    scaleAcc: [0, 0, 0, -1, 0, 0, 0],
  },
  concertAb: {
    id: 'concertAb',
    concertLabel: 'A♭',
    writtenLabel: 'B♭',
    label: '実音A♭ (記譜B♭ / ♭2)',
    shortLabel: '実A♭/記B♭',
    concertRootPc: 8,
    writtenRootPc: 10,
    sharps: 0,
    flats: 2,
    staple: false,
    scalePcs: [10, 0, 2, 3, 5, 7, 9],
    scaleLetters: ['B', 'C', 'D', 'E', 'F', 'G', 'A'],
    scaleAcc: [-1, 0, 0, -1, 0, 0, 0],
  },
  concertDb: {
    id: 'concertDb',
    concertLabel: 'D♭',
    writtenLabel: 'E♭',
    label: '実音D♭ (記譜E♭ / ♭3)',
    shortLabel: '実D♭/記E♭',
    concertRootPc: 1,
    writtenRootPc: 3,
    sharps: 0,
    flats: 3,
    staple: false,
    scalePcs: [3, 5, 7, 8, 10, 0, 2],
    scaleLetters: ['E', 'F', 'G', 'A', 'B', 'C', 'D'],
    scaleAcc: [-1, 0, 0, -1, -1, 0, 0],
  },
  concertGb: {
    id: 'concertGb',
    concertLabel: 'G♭',
    writtenLabel: 'A♭',
    label: '実音G♭ (記譜A♭ / ♭4)',
    shortLabel: '実G♭/記A♭',
    concertRootPc: 6,
    writtenRootPc: 8,
    sharps: 0,
    flats: 4,
    staple: false,
    scalePcs: [8, 10, 0, 1, 3, 5, 7],
    scaleLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    scaleAcc: [-1, -1, 0, -1, -1, 0, 0],
  },
  concertB: {
    id: 'concertB',
    concertLabel: 'B',
    writtenLabel: 'D♭',
    label: '実音B (記譜D♭ / ♭5)',
    shortLabel: '実B/記D♭',
    concertRootPc: 11,
    writtenRootPc: 1,
    sharps: 0,
    flats: 5,
    staple: false,
    scalePcs: [1, 3, 5, 6, 8, 10, 0],
    scaleLetters: ['D', 'E', 'F', 'G', 'A', 'B', 'C'],
    scaleAcc: [-1, -1, 0, -1, -1, -1, 0],
  },
  concertF: {
    id: 'concertF',
    concertLabel: 'F',
    writtenLabel: 'G',
    label: '実音F (記譜G / ♯1)',
    shortLabel: '実F/記G',
    concertRootPc: 5,
    writtenRootPc: 7,
    sharps: 1,
    flats: 0,
    staple: true,
    scalePcs: [7, 9, 11, 0, 2, 4, 6],
    scaleLetters: ['G', 'A', 'B', 'C', 'D', 'E', 'F'],
    scaleAcc: [0, 0, 0, 0, 0, 0, 1],
  },
  concertC: {
    id: 'concertC',
    concertLabel: 'C',
    writtenLabel: 'D',
    label: '実音C (記譜D / ♯2)',
    shortLabel: '実C/記D',
    concertRootPc: 0,
    writtenRootPc: 2,
    sharps: 2,
    flats: 0,
    staple: true,
    scalePcs: [2, 4, 6, 7, 9, 11, 1],
    scaleLetters: ['D', 'E', 'F', 'G', 'A', 'B', 'C'],
    scaleAcc: [0, 0, 1, 0, 0, 0, 1],
  },
  concertG: {
    id: 'concertG',
    concertLabel: 'G',
    writtenLabel: 'A',
    label: '実音G (記譜A / ♯3)',
    shortLabel: '実G/記A',
    concertRootPc: 7,
    writtenRootPc: 9,
    sharps: 3,
    flats: 0,
    staple: false,
    scalePcs: [9, 11, 1, 2, 4, 6, 8],
    scaleLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    scaleAcc: [0, 0, 1, 0, 0, 1, 1],
  },
  concertD: {
    id: 'concertD',
    concertLabel: 'D',
    writtenLabel: 'E',
    label: '実音D (記譜E / ♯4)',
    shortLabel: '実D/記E',
    concertRootPc: 2,
    writtenRootPc: 4,
    sharps: 4,
    flats: 0,
    staple: false,
    scalePcs: [4, 6, 8, 9, 11, 1, 3],
    scaleLetters: ['E', 'F', 'G', 'A', 'B', 'C', 'D'],
    scaleAcc: [0, 1, 1, 0, 0, 1, 1],
  },
  concertA: {
    id: 'concertA',
    concertLabel: 'A',
    writtenLabel: 'B',
    label: '実音A (記譜B / ♯5)',
    shortLabel: '実A/記B',
    concertRootPc: 9,
    writtenRootPc: 11,
    sharps: 5,
    flats: 0,
    staple: false,
    scalePcs: [11, 1, 3, 4, 6, 8, 10],
    scaleLetters: ['B', 'C', 'D', 'E', 'F', 'G', 'A'],
    scaleAcc: [0, 1, 1, 0, 1, 1, 1],
  },
  concertE: {
    id: 'concertE',
    concertLabel: 'E',
    writtenLabel: 'F♯',
    label: '実音E (記譜F♯ / ♯6)',
    shortLabel: '実E/記F♯',
    concertRootPc: 4,
    writtenRootPc: 6,
    sharps: 6,
    flats: 0,
    staple: false,
    scalePcs: [6, 8, 10, 11, 1, 3, 5],
    scaleLetters: ['F', 'G', 'A', 'B', 'C', 'D', 'E'],
    scaleAcc: [1, 1, 1, 0, 1, 1, 1],
  },
};

export const STAPLE_KEY_IDS = ['concertBb', 'concertF', 'concertEb', 'concertC'];
export const FLAT_KEY_IDS = ['concertBb', 'concertEb', 'concertAb', 'concertDb', 'concertGb', 'concertB'];
export const ALL_KEY_IDS = Object.keys(KEYS);

export const SHARP_KEYSIG_ORDER = [
  { letter: 'F', octave: 5, diatonicPos: 38 },
  { letter: 'C', octave: 5, diatonicPos: 35 },
  { letter: 'G', octave: 5, diatonicPos: 39 },
  { letter: 'D', octave: 5, diatonicPos: 36 },
  { letter: 'A', octave: 4, diatonicPos: 33 },
  { letter: 'E', octave: 5, diatonicPos: 37 },
];

export const FLAT_KEYSIG_ORDER = [
  { letter: 'B', octave: 4, diatonicPos: 34 },
  { letter: 'E', octave: 5, diatonicPos: 37 },
  { letter: 'A', octave: 4, diatonicPos: 33 },
  { letter: 'D', octave: 5, diatonicPos: 36 },
  { letter: 'G', octave: 4, diatonicPos: 32 },
];

export const CHROMATIC_FLAT_SPELLING = [
  { letter: 'C', acc: 0 },
  { letter: 'D', acc: -1 },
  { letter: 'D', acc: 0 },
  { letter: 'E', acc: -1 },
  { letter: 'E', acc: 0 },
  { letter: 'F', acc: 0 },
  { letter: 'G', acc: -1 },
  { letter: 'G', acc: 0 },
  { letter: 'A', acc: -1 },
  { letter: 'A', acc: 0 },
  { letter: 'B', acc: -1 },
  { letter: 'B', acc: 0 },
];

export const CHROMATIC_SHARP_SPELLING = [
  { letter: 'C', acc: 0 },
  { letter: 'C', acc: 1 },
  { letter: 'D', acc: 0 },
  { letter: 'D', acc: 1 },
  { letter: 'E', acc: 0 },
  { letter: 'F', acc: 0 },
  { letter: 'F', acc: 1 },
  { letter: 'G', acc: 0 },
  { letter: 'G', acc: 1 },
  { letter: 'A', acc: 0 },
  { letter: 'A', acc: 1 },
  { letter: 'B', acc: 0 },
];

export const CONCERT_ROOT_FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const CONCERT_ROOT_SHARP_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export const CHORD_INTERVALS = {
  Maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
  '7b9': [0, 4, 7, 10],
  m6: [0, 3, 7, 9],
};

export const DEGREE_LABELS = ['R', '♭9', '9', 'm3', '3', '11', '♯11', '5', '♭13', '13', '♭7', '7'];

export function concertToWrittenMidi(concertMidi) {
  return concertMidi + 2;
}

export function writtenToConcertMidi(writtenMidi) {
  return writtenMidi - 2;
}

export function getTrumpetFingering(writtenMidi) {
  return TRUMPET_FINGERINGS[writtenMidi] || '0';
}

export function getKeySignatureAccidentalMap(keyDef) {
  const map = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (!keyDef) return map;
  for (let i = 0; i < keyDef.scaleLetters.length; i += 1) {
    map[keyDef.scaleLetters[i]] = keyDef.scaleAcc[i];
  }
  return map;
}

export function computeOctaveForSpelling(midi, letter, accidental) {
  const basePc = LETTER_BASE_PC[letter];
  const raw = midi - basePc - accidental;
  return Math.round(raw / 12) - 1;
}

export function spellWrittenMidi(writtenMidi, keyDef, preferBias = null) {
  const pc = ((writtenMidi % 12) + 12) % 12;
  let letter = null;
  let accidental = 0;

  if (keyDef && keyDef.scalePcs) {
    const idx = keyDef.scalePcs.indexOf(pc);
    if (idx !== -1) {
      letter = keyDef.scaleLetters[idx];
      accidental = keyDef.scaleAcc[idx];
    }
  }

  if (letter === null) {
    const useSharp = preferBias ? preferBias === 'sharp' : Boolean(keyDef && keyDef.sharps > 0);
    const table = useSharp ? CHROMATIC_SHARP_SPELLING : CHROMATIC_FLAT_SPELLING;
    letter = table[pc].letter;
    accidental = table[pc].acc;
  }

  const octave = computeOctaveForSpelling(writtenMidi, letter, accidental);
  const diatonicPos = octave * 7 + DIATONIC_INDEX[letter];
  const accStr = accidental === 1 ? '♯' : accidental === -1 ? '♭' : '';
  const solfege = `${SOLFEGE_MAP[letter]}${accStr}`;
  const fingering = getTrumpetFingering(writtenMidi);

  return {
    midi: writtenMidi,
    concertMidi: writtenToConcertMidi(writtenMidi),
    letter,
    accidental,
    octave,
    diatonicPos,
    solfege,
    fingering,
  };
}

export function buildConcertChord(concertRootPc, quality = 'Maj7', keyDef = null) {
  const pc = ((concertRootPc % 12) + 12) % 12;
  const intervals = CHORD_INTERVALS[quality] || CHORD_INTERVALS.Maj7;
  const useSharpNames = Boolean(keyDef && keyDef.sharps >= 2);
  const rootName = useSharpNames ? CONCERT_ROOT_SHARP_NAMES[pc] : CONCERT_ROOT_FLAT_NAMES[pc];
  const qualityLabel = quality === 'm7b5' ? 'm7♭5' : quality === '7b9' ? '7(♭9)' : quality;
  const symbol = `${rootName}${qualityLabel}`;

  // Voice chord smoothly around C3 (48) - A4 (69) for soft EP accompaniment.
  const baseRoot = pc <= 4 ? 48 + pc : 36 + pc;
  const concertVoicing = intervals.map((iv, idx) => {
    let note = baseRoot + iv;
    if (idx === 1 && note < 52) note += 12;
    if (idx === 3 && note > 68) note -= 12;
    return note;
  }).sort((a, b) => a - b);

  const writtenTonePcs = intervals.map((iv) => (pc + iv + 2) % 12);
  const guideToneWrittenPcs = [(pc + intervals[1] + 2) % 12, (pc + intervals[3] + 2) % 12];

  // Shell voicing (3rd, 7th/6th, and 9th/5th) placed smoothly in F3(53) - G4(67) for jazz piano comping.
  const colorIv = quality === '7b9' ? 13 : quality === 'm7b5' ? 6 : 14;
  const rawShell = [intervals[1], intervals[3], colorIv];
  const shellVoicing = rawShell.map((iv) => {
    let note = 48 + ((pc + iv) % 12);
    if (note < 53) note += 12;
    if (note > 67) note -= 12;
    return note;
  }).sort((a, b) => a - b);

  // Bass root in upright bass register E2 (40) - Eb3 (51).
  const rawBass = 36 + pc;
  const bassRootMidi = rawBass < 40 ? rawBass + 12 : rawBass;

  return {
    rootPc: pc,
    quality,
    symbol,
    intervals,
    concertVoicing,
    writtenTonePcs,
    guideToneWrittenPcs,
    shellVoicing,
    bassRootMidi,
  };
}

function clampBassMidi(midi) {
  let m = midi;
  while (m < 38) m += 12;
  while (m > 60) m -= 12;
  return m;
}

export function buildWalkingBassBar(chord, nextChord = null, beatsPerBar = 4) {
  if (!chord) return [];
  const root = clampBassMidi(chord.bassRootMidi || (36 + (chord.rootPc || 0)));
  const ivs = chord.intervals || CHORD_INTERVALS.Maj7;
  const third = clampBassMidi(root + ivs[1]);
  const fifth = clampBassMidi(root + ivs[2]);
  const seventh = clampBassMidi(root + (ivs[3] ?? 10));

  let approach = fifth;
  if (nextChord) {
    const nextRoot = clampBassMidi(nextChord.bassRootMidi || (36 + (nextChord.rootPc || 0)));
    const diff = nextRoot - root;
    const step = diff >= 0 ? -1 : 1;
    approach = clampBassMidi(nextRoot + step);
    if (approach === root) {
      approach = clampBassMidi(nextRoot + 1);
    }
  }

  if (beatsPerBar === 3) {
    return [root, third, approach];
  }
  const beat3 = fifth !== approach ? fifth : seventh;
  return [root, third, beat3, approach];
}

export function getConcertChordDegree(writtenMidi, concertChord) {
  if (!concertChord) return '';
  const concertMidi = writtenToConcertMidi(writtenMidi);
  const diff = ((concertMidi - concertChord.rootPc) % 12 + 12) % 12;
  return DEGREE_LABELS[diff] || '';
}

export function getKeyDef(keyId) {
  return KEYS[keyId] || KEYS.concertBb;
}

export function pickKeyId(keySelection, weakKeys = []) {
  if (keySelection === 'staple') {
    return STAPLE_KEY_IDS[Math.floor(Math.random() * STAPLE_KEY_IDS.length)];
  }
  if (keySelection === 'flat') {
    return FLAT_KEY_IDS[Math.floor(Math.random() * FLAT_KEY_IDS.length)];
  }
  if (keySelection === 'all12') {
    return ALL_KEY_IDS[Math.floor(Math.random() * ALL_KEY_IDS.length)];
  }
  if (keySelection === 'weak' && weakKeys.length > 0) {
    const pool = weakKeys.slice(0, 3);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (KEYS[keySelection]) {
    return keySelection;
  }
  return 'concertBb';
}
