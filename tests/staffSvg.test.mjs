import test from 'node:test';
import assert from 'node:assert/strict';

import { generateFlashPhrase, generateSwingTapPhrase } from '../src/modules/patterns.js';
import { renderPhraseSvg } from '../src/modules/staffSvg.js';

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
    // Must render chord symbol of bar 0
    assert.ok(svg.includes(phrase.bars[0].chord.symbol));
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

  const svgHiddenAll = renderPhraseSvg(phrase, { hiddenAll: true });
  assert.ok(svgHiddenAll.includes('頭の中でドレミ'));
});
