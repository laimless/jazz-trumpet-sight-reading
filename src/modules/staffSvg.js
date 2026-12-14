// Custom SVG Treble-Clef Music Notation Renderer (Bb staff + Concert chords).

import {
  FLAT_KEYSIG_ORDER,
  SHARP_KEYSIG_ORDER,
  getConcertChordDegree,
  getKeyDef,
  getKeySignatureAccidentalMap,
} from './theory.js';

export const SVG_LINE_GAP = 10;
export const SVG_STEP_Y = 5;

export function escapeSvgText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function diatonicPosToY(diatonicPos, middleLineY) {
  return middleLineY - (diatonicPos - 34) * SVG_STEP_Y;
}

export function renderTrebleClefSvg(x, middleLineY, inkColor) {
  // Crisp stylized G-clef scaled cleanly to 4-space staff (height ~72px, centered around G4 = middleLineY + 10).
  const gLineY = middleLineY + SVG_LINE_GAP;
  const scale = 0.85;
  const tx = x;
  const ty = gLineY - 34 * scale;
  return `<g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale})">
    <path d="M 13 58 C 7 58 4 53 6 48 C 8 43 15 44 16 49 C 17 52 14 55 11 55 C 15 58 21 55 21 47 L 20 12 C 20 4 14 2 11 7 C 8 13 13 21 19 27 C 24 32 25 39 20 43 C 15 47 7 45 5 38 C 3 30 9 23 17 18 C 22 14 23 8 19 4"
      fill="none" stroke="${inkColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="10.5" cy="52" r="2.6" fill="${inkColor}"/>
  </g>`;
}

export function renderAccidentalSvg(accType, x, y, inkColor, scale = 1) {
  // accType: 1 (sharp), -1 (flat), 0 (natural)
  if (accType === 1) {
    return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})" stroke="${inkColor}" stroke-linecap="round">
      <line x1="-2.5" y1="-9" x2="-2.5" y2="9" stroke-width="1.5"/>
      <line x1="2.5" y1="-10" x2="2.5" y2="8" stroke-width="1.5"/>
      <line x1="-6" y1="-3" x2="6" y2="-5.5" stroke-width="2.4"/>
      <line x1="-6" y1="4.5" x2="6" y2="2" stroke-width="2.4"/>
    </g>`;
  }
  if (accType === -1) {
    return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})" fill="none" stroke="${inkColor}" stroke-linecap="round" stroke-linejoin="round">
      <line x1="-3.5" y1="-13" x2="-3.5" y2="6" stroke-width="1.6"/>
      <path d="M -3.5 0 C 2 -4 5.5 0 2.5 4 C 0.5 6.2 -2.2 6.5 -3.5 6" stroke-width="2.1"/>
    </g>`;
  }
  return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})" stroke="${inkColor}" stroke-linecap="round">
    <line x1="-2.5" y1="-10" x2="-2.5" y2="5" stroke-width="1.5"/>
    <line x1="2.5" y1="-5" x2="2.5" y2="10" stroke-width="1.5"/>
    <line x1="-2.5" y1="-3" x2="2.5" y2="-5" stroke-width="2.2"/>
    <line x1="-2.5" y1="5" x2="2.5" y2="3" stroke-width="2.2"/>
  </g>`;
}

export function renderRestSvg(duration, x, middleLineY, inkColor) {
  if (duration >= 1.99) {
    // Half rest sits on middle line (B4)
    return `<rect x="${(x - 6).toFixed(1)}" y="${(middleLineY - 5).toFixed(1)}" width="12" height="5" fill="${inkColor}" rx="0.8"/>`;
  }
  if (duration >= 0.99) {
    // Quarter rest stylized path around middle line
    const y = middleLineY;
    return `<path d="M ${(x - 2).toFixed(1)} ${(y - 13).toFixed(1)} L ${(x + 4).toFixed(1)} ${(y - 6).toFixed(1)} L ${(x - 3).toFixed(1)} ${(y + 1).toFixed(1)} L ${(x + 4).toFixed(1)} ${(y + 7).toFixed(1)} C ${(x - 2).toFixed(1)} ${(y + 9).toFixed(1)} ${(x - 4).toFixed(1)} ${(y + 13).toFixed(1)} ${(x + 1).toFixed(1)} ${(y + 15).toFixed(1)}"
      fill="none" stroke="${inkColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  // Eighth rest
  const y = middleLineY;
  return `<g stroke="${inkColor}" fill="${inkColor}" stroke-linecap="round">
    <circle cx="${(x - 2.5).toFixed(1)}" cy="${(y - 3).toFixed(1)}" r="2.5"/>
    <path d="M ${(x - 1).toFixed(1)} ${(y - 2).toFixed(1)} Q ${(x + 3).toFixed(1)} ${(y - 1).toFixed(1)} ${(x + 4).toFixed(1)} ${(y - 6).toFixed(1)} L ${(x - 1).toFixed(1)} ${(y + 10).toFixed(1)}" fill="none" stroke-width="1.9"/>
  </g>`;
}

export function renderLedgerLinesSvg(x, diatonicPos, middleLineY, inkColor) {
  let out = '';
  if (diatonicPos <= 28) {
    for (let pos = 28; pos >= diatonicPos; pos -= 2) {
      const ly = diatonicPosToY(pos, middleLineY);
      out += `<line x1="${(x - 9.5).toFixed(1)}" y1="${ly.toFixed(1)}" x2="${(x + 9.5).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${inkColor}" stroke-width="1.4"/>`;
    }
  } else if (diatonicPos >= 40) {
    for (let pos = 40; pos <= diatonicPos; pos += 2) {
      const ly = diatonicPosToY(pos, middleLineY);
      out += `<line x1="${(x - 9.5).toFixed(1)}" y1="${ly.toFixed(1)}" x2="${(x + 9.5).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${inkColor}" stroke-width="1.4"/>`;
    }
  }
  return out;
}

export function resolveBeamAndTripletGroups(events) {
  const beamGroups = [];
  const tripletGroups = [];
  const beamedIds = new Set();

  // Triplets first (grouped by tripletGroupId)
  const trMap = new Map();
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    if (ev.isTriplet && ev.tripletGroupId && !ev.isRest) {
      if (!trMap.has(ev.tripletGroupId)) trMap.set(ev.tripletGroupId, []);
      trMap.get(ev.tripletGroupId).push(ev);
    }
  }
  trMap.forEach((group) => {
    if (group.length >= 2) {
      tripletGroups.push(group);
      beamGroups.push(group);
      group.forEach((ev) => beamedIds.add(ev.id));
    }
  });

  // Consecutive eighth notes within half-bar boundaries ([0,2) and [2,4))
  const halves = [[0, 2], [2, 4]];
  halves.forEach(([startB, endB]) => {
    let run = [];
    for (let i = 0; i < events.length; i += 1) {
      const ev = events[i];
      if (ev.beat < startB - 0.001 || ev.beat >= endB - 0.001) continue;
      const isEighthNote = !ev.isRest && !ev.isTriplet && Math.abs(ev.duration - 0.5) < 0.01;
      if (isEighthNote) {
        run.push(ev);
      } else {
        if (run.length >= 2) {
          beamGroups.push(run);
          run.forEach((r) => beamedIds.add(r.id));
        }
        run = [];
      }
    }
    if (run.length >= 2) {
      beamGroups.push(run);
      run.forEach((r) => beamedIds.add(r.id));
    }
  });

  return { beamGroups, tripletGroups, beamedIds };
}

export function renderCurvedTieSvg(x1, x2, y, stemUp, color) {
  const dir = stemUp ? 1 : -1;
  const ctrlY = y + dir * 13;
  const midX = (x1 + x2) / 2;
  const baseY = y + dir * 5;
  return `<path d="M ${x1.toFixed(1)} ${baseY.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${baseY.toFixed(1)}"
    fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
}

export function renderPhraseSvg(phrase, options = {}) {
  const {
    showChords = true,
    showAnswers = false,
    hiddenAll = false,
    hiddenBarIndex = null,
    activeEventId = null,
    playhead = null,
    judgments = null,
    compact = false,
  } = options;

  const inkColor = '#1C1917';
  const staffLineColor = '#57534E';
  const activeColor = '#D97706';
  const chordColor = '#B45309';

  const keyDef = getKeyDef(phrase.keyId);
  const bars = phrase.bars || [];
  const totalBars = bars.length;
  const barsPerSystem = totalBars === 1 ? 1 : 2;
  const systemCount = Math.ceil(totalBars / barsPerSystem);

  const svgWidth = totalBars === 1 ? 360 : 620;
  const topPad = showChords ? 40 : 24;
  const bottomPad = showAnswers ? 72 : judgments ? 46 : 30;
  const systemHeight = 76 + topPad + bottomPad;
  const svgHeight = systemCount * systemHeight;

  const sigCount = keyDef.sharps > 0 ? keyDef.sharps : keyDef.flats;
  const keySigWidth = sigCount * 11;

  let bodySvg = '';

  for (let sysIdx = 0; sysIdx < systemCount; sysIdx += 1) {
    const sysTop = sysIdx * systemHeight;
    const middleLineY = sysTop + topPad + 28;
    const staffLeft = 14;
    const staffRight = svgWidth - 14;

    // 5 staff lines
    for (let ln = -2; ln <= 2; ln += 1) {
      const ly = middleLineY + ln * SVG_LINE_GAP;
      bodySvg += `<line x1="${staffLeft}" y1="${ly}" x2="${staffRight}" y2="${ly}" stroke="${staffLineColor}" stroke-width="1.2"/>`;
    }

    // Left barline
    bodySvg += `<line x1="${staffLeft}" y1="${middleLineY - 20}" x2="${staffLeft}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.6"/>`;

    // Treble Clef
    bodySvg += renderTrebleClefSvg(staffLeft + 4, middleLineY, inkColor);

    // Key Signature (written key for Bb trumpet)
    let cursorX = staffLeft + 34;
    if (keyDef.sharps > 0) {
      for (let s = 0; s < keyDef.sharps && s < SHARP_KEYSIG_ORDER.length; s += 1) {
        const symY = diatonicPosToY(SHARP_KEYSIG_ORDER[s].diatonicPos, middleLineY);
        bodySvg += renderAccidentalSvg(1, cursorX + s * 11, symY, inkColor, 0.88);
      }
    } else if (keyDef.flats > 0) {
      for (let f = 0; f < keyDef.flats && f < FLAT_KEYSIG_ORDER.length; f += 1) {
        const symY = diatonicPosToY(FLAT_KEYSIG_ORDER[f].diatonicPos, middleLineY);
        bodySvg += renderAccidentalSvg(-1, cursorX + f * 11, symY, inkColor, 0.88);
      }
    }
    cursorX += keySigWidth + 6;

    // Time Signature 4/4 on first system
    if (sysIdx === 0) {
      bodySvg += `<text x="${(cursorX + 6).toFixed(1)}" y="${(middleLineY - 2).toFixed(1)}" font-family="Georgia, serif" font-weight="700" font-size="18" fill="${inkColor}" text-anchor="middle">4</text>`;
      bodySvg += `<text x="${(cursorX + 6).toFixed(1)}" y="${(middleLineY + 18).toFixed(1)}" font-family="Georgia, serif" font-weight="700" font-size="18" fill="${inkColor}" text-anchor="middle">4</text>`;
      cursorX += 20;
    } else {
      cursorX += 8;
    }

    const barsInSys = bars.slice(sysIdx * barsPerSystem, (sysIdx + 1) * barsPerSystem);
    const contentWidth = staffRight - cursorX;
    const barWidth = contentWidth / barsInSys.length;

    const eventCoords = new Map();

    for (let bi = 0; bi < barsInSys.length; bi += 1) {
      const bar = barsInSys[bi];
      const barLeft = cursorX + bi * barWidth;
      const barRight = barLeft + barWidth;
      const innerLeft = barLeft + 18;
      const innerWidth = barWidth - 30;
      const isFinalBarOfPhrase = bar.barIndex === totalBars - 1;

      // Concert Chord Symbol above the bar
      if (showChords && bar.chord) {
        bodySvg += `<text x="${(barLeft + 10).toFixed(1)}" y="${(middleLineY - 34).toFixed(1)}" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="16" fill="${chordColor}">${escapeSvgText(bar.chord.symbol)}</text>`;
      }

      // Barline at end of bar
      if (isFinalBarOfPhrase) {
        bodySvg += `<line x1="${(barRight - 5).toFixed(1)}" y1="${middleLineY - 20}" x2="${(barRight - 5).toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.3"/>`;
        bodySvg += `<line x1="${barRight.toFixed(1)}" y1="${middleLineY - 20}" x2="${barRight.toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="3.2"/>`;
      } else {
        bodySvg += `<line x1="${barRight.toFixed(1)}" y1="${middleLineY - 20}" x2="${barRight.toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.5"/>`;
      }

      // Track bar-scoped accidentals initialized from written key signature
      const keyAccMap = getKeySignatureAccidentalMap(keyDef);
      const barAccState = new Map();

      const { beamGroups, tripletGroups, beamedIds } = resolveBeamAndTripletGroups(bar.events);

      // Compute coordinates for every event in bar
      for (let ei = 0; ei < bar.events.length; ei += 1) {
        const ev = bar.events[ei];
        const x = innerLeft + (ev.beat / 4) * innerWidth;
        const y = ev.note ? diatonicPosToY(ev.note.diatonicPos, middleLineY) : middleLineY;
        const stemUp = ev.note ? ev.note.diatonicPos < 34 : true;
        eventCoords.set(ev.id, { ev, x, y, stemUp, barLeft, barRight });
      }

      // Adjust stem direction across beamed groups so beams are consistent
      beamGroups.forEach((group) => {
        let maxDist = -1;
        let groupStemUp = true;
        group.forEach((ev) => {
          if (!ev.note) return;
          const dist = Math.abs(ev.note.diatonicPos - 34);
          if (dist > maxDist) {
            maxDist = dist;
            groupStemUp = ev.note.diatonicPos < 34;
          }
        });
        group.forEach((ev) => {
          const c = eventCoords.get(ev.id);
          if (c) c.stemUp = groupStemUp;
        });
      });

      // Render noteheads, accidentals, rests, standalone stems/flags, dots, annotations
      for (let ei = 0; ei < bar.events.length; ei += 1) {
        const ev = bar.events[ei];
        const coord = eventCoords.get(ev.id);
        const { x, y, stemUp } = coord;
        const isActive = activeEventId === ev.id;
        const noteColor = isActive ? activeColor : inkColor;

        if (ev.isRest) {
          bodySvg += renderRestSvg(ev.duration, x, middleLineY, noteColor);
          continue;
        }

        const note = ev.note;
        if (!note) continue;

        // Ledger lines
        bodySvg += renderLedgerLinesSvg(x, note.diatonicPos, middleLineY, inkColor);

        // Bar-scoped accidental rendering (skip if tiedFromPrev)
        const pitchKey = `${note.letter}_${note.octave}`;
        const activeAcc = barAccState.has(pitchKey) ? barAccState.get(pitchKey) : keyAccMap[note.letter];
        if (!ev.tiedFromPrev && note.accidental !== activeAcc) {
          bodySvg += renderAccidentalSvg(note.accidental, x - 14, y, noteColor, 0.92);
          barAccState.set(pitchKey, note.accidental);
        }

        // Notehead: hollow for half note (>= 1.99), filled otherwise
        const isHalf = ev.duration >= 1.99;
        if (isHalf) {
          bodySvg += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.2" ry="4.4" transform="rotate(-18 ${x.toFixed(1)} ${y.toFixed(1)})" fill="#FAF7F0" stroke="${noteColor}" stroke-width="2.2"/>`;
        } else {
          bodySvg += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.2" ry="4.4" transform="rotate(-18 ${x.toFixed(1)} ${y.toFixed(1)})" fill="${noteColor}"/>`;
        }

        // Augmentation dot for dotted quarter (1.5)
        if (Math.abs(ev.duration - 1.5) < 0.01) {
          const isOnLine = note.diatonicPos % 2 === 0;
          const dotY = isOnLine ? y - 4.5 : y;
          bodySvg += `<circle cx="${(x + 11).toFixed(1)}" cy="${dotY.toFixed(1)}" r="2.1" fill="${noteColor}"/>`;
        }

        // Stem (if not beamed, draw full stem + flag for lone eighth)
        if (!beamedIds.has(ev.id)) {
          const stemX = stemUp ? x + 5.4 : x - 5.4;
          const stemEndY = stemUp ? y - 30 : y + 30;
          bodySvg += `<line x1="${stemX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${stemX.toFixed(1)}" y2="${stemEndY.toFixed(1)}" stroke="${noteColor}" stroke-width="1.7"/>`;

          // Lone eighth flag
          if (Math.abs(ev.duration - 0.5) < 0.01) {
            if (stemUp) {
              bodySvg += `<path d="M ${stemX.toFixed(1)} ${stemEndY.toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY + 7).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY + 17).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
            } else {
              bodySvg += `<path d="M ${stemX.toFixed(1)} ${stemEndY.toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY - 7).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY - 17).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
            }
          }
        }

        // Judgment badges (Swing Tap feedback)
        const judgment = judgments ? (judgments instanceof Map ? judgments.get(ev.id) : judgments[ev.id]) : null;
        if (judgment && !ev.tiedFromPrev) {
          const badgeColors = {
            perfect: '#15803D',
            good: '#0369A1',
            early: '#D97706',
            late: '#B45309',
            miss: '#DC2626',
          };
          const jColor = badgeColors[judgment.grade] || '#57534E';
          const badgeY = middleLineY + 42;
          bodySvg += `<text x="${x.toFixed(1)}" y="${badgeY.toFixed(1)}" font-family="system-ui, sans-serif" font-weight="800" font-size="13" fill="${jColor}" text-anchor="middle">${escapeSvgText(judgment.badge)}</text>`;
        }

        // Answer annotations (Flash Score revealed: Trumpet Solfege + Fingering + Concert Degree)
        if (showAnswers && !ev.tiedFromPrev) {
          const baseAnsY = middleLineY + 42;
          const deg = getConcertChordDegree(note.midi, bar.chord);
          bodySvg += `<text x="${x.toFixed(1)}" y="${baseAnsY.toFixed(1)}" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" fill="#1C1917" text-anchor="middle">${escapeSvgText(note.solfege)}</text>`;
          bodySvg += `<rect x="${(x - 13).toFixed(1)}" y="${(baseAnsY + 4).toFixed(1)}" width="26" height="14" rx="4" fill="#FDE68A" stroke="#D97706" stroke-width="0.8"/>`;
          bodySvg += `<text x="${x.toFixed(1)}" y="${(baseAnsY + 14).toFixed(1)}" font-family="ui-monospace, monospace" font-weight="700" font-size="9.5" fill="#92400E" text-anchor="middle">${escapeSvgText(note.fingering)}</text>`;
          if (deg) {
            bodySvg += `<text x="${x.toFixed(1)}" y="${(baseAnsY + 29).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="600" font-size="9.5" fill="#64748B" text-anchor="middle">${escapeSvgText(deg)}</text>`;
          }
        }
      }

      // Render beamed groups & stems
      beamGroups.forEach((group) => {
        const coords = group.map((ev) => eventCoords.get(ev.id)).filter(Boolean);
        if (coords.length < 2) return;
        const stemUp = coords[0].stemUp;
        const first = coords[0];
        const last = coords[coords.length - 1];
        const firstStemX = stemUp ? first.x + 5.4 : first.x - 5.4;
        const lastStemX = stemUp ? last.x + 5.4 : last.x - 5.4;

        let beamY1 = stemUp ? first.y - 30 : first.y + 30;
        let beamY2 = stemUp ? last.y - 30 : last.y + 30;
        // Clamp slope so beam stays neat
        const maxSlope = 12;
        if (Math.abs(beamY2 - beamY1) > maxSlope) {
          const avg = (beamY1 + beamY2) / 2;
          beamY1 = avg - (beamY2 > beamY1 ? maxSlope / 2 : -maxSlope / 2);
          beamY2 = avg + (beamY2 > beamY1 ? maxSlope / 2 : -maxSlope / 2);
        }

        // Ensure beam clears every notehead in the group
        coords.forEach((c) => {
          const t = lastStemX === firstStemX ? 0 : ((stemUp ? c.x + 5.4 : c.x - 5.4) - firstStemX) / (lastStemX - firstStemX);
          const curBeamY = beamY1 + t * (beamY2 - beamY1);
          const requiredClear = stemUp ? c.y - 22 : c.y + 22;
          if (stemUp && curBeamY > requiredClear) {
            const shift = curBeamY - requiredClear;
            beamY1 -= shift;
            beamY2 -= shift;
          } else if (!stemUp && curBeamY < requiredClear) {
            const shift = requiredClear - curBeamY;
            beamY1 += shift;
            beamY2 += shift;
          }
        });

        coords.forEach((c) => {
          const sx = stemUp ? c.x + 5.4 : c.x - 5.4;
          const t = lastStemX === firstStemX ? 0 : (sx - firstStemX) / (lastStemX - firstStemX);
          const by = beamY1 + t * (beamY2 - beamY1);
          const col = activeEventId === c.ev.id ? activeColor : inkColor;
          bodySvg += `<line x1="${sx.toFixed(1)}" y1="${c.y.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="1.7"/>`;
        });

        bodySvg += `<line x1="${firstStemX.toFixed(1)}" y1="${beamY1.toFixed(1)}" x2="${lastStemX.toFixed(1)}" y2="${beamY2.toFixed(1)}" stroke="${inkColor}" stroke-width="4.4" stroke-linecap="butt"/>`;
      });

      // Triplet "3" brackets
      tripletGroups.forEach((group) => {
        const coords = group.map((ev) => eventCoords.get(ev.id)).filter(Boolean);
        if (coords.length < 2) return;
        const stemUp = coords[0].stemUp;
        const first = coords[0];
        const last = coords[coords.length - 1];
        const midX = (first.x + last.x) / 2;
        const minY = Math.min(...coords.map((c) => c.y));
        const maxY = Math.max(...coords.map((c) => c.y));
        const brY = stemUp ? minY - 40 : maxY + 42;
        bodySvg += `<text x="${midX.toFixed(1)}" y="${(brY + (stemUp ? 3 : 5)).toFixed(1)}" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="12" fill="${inkColor}" text-anchor="middle">3</text>`;
      });

      // Ties within bar and exiting bar
      for (let ei = 0; ei < bar.events.length; ei += 1) {
        const ev = bar.events[ei];
        if (!ev.tiedToNext) continue;
        const c1 = eventCoords.get(ev.id);
        if (!c1) continue;

        if (ei + 1 < bar.events.length) {
          const nextEv = bar.events[ei + 1];
          const c2 = eventCoords.get(nextEv.id);
          if (c2) {
            bodySvg += renderCurvedTieSvg(c1.x + 6, c2.x - 6, c1.y, c1.stemUp, inkColor);
          }
        } else {
          // Tie exiting barline to right
          bodySvg += renderCurvedTieSvg(c1.x + 6, barRight - 3, c1.y, c1.stemUp, inkColor);
        }
      }

      // Tie entering bar from previous bar
      if (bar.events.length > 0 && bar.events[0].tiedFromPrev) {
        const cFirst = eventCoords.get(bar.events[0].id);
        if (cFirst) {
          bodySvg += renderCurvedTieSvg(barLeft + 2, cFirst.x - 6, cFirst.y, cFirst.stemUp, inkColor);
        }
      }

      // Playhead line if playhead is inside this bar
      if (playhead && playhead.barIndex === bar.barIndex) {
        const clampedBeat = Math.max(0, Math.min(4, playhead.beat));
        const px = innerLeft + (clampedBeat / 4) * innerWidth;
        bodySvg += `<line x1="${px.toFixed(1)}" y1="${(middleLineY - 28).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(middleLineY + 28).toFixed(1)}" stroke="#F59E0B" stroke-width="2.6" opacity="0.9"/>`;
      }

      // Look-Ahead Mode Curtain over currently playing bar
      if (hiddenBarIndex !== null && hiddenBarIndex === bar.barIndex) {
        bodySvg += `<rect x="${(barLeft + 2).toFixed(1)}" y="${(middleLineY - 28).toFixed(1)}" width="${(barWidth - 4).toFixed(1)}" height="56" rx="8" fill="#1E293B" opacity="0.93"/>`;
        bodySvg += `<text x="${(barLeft + barWidth / 2).toFixed(1)}" y="${(middleLineY - 2).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="700" font-size="13" fill="#F59E0B" text-anchor="middle">先読み中 ▶</text>`;
        bodySvg += `<text x="${(barLeft + barWidth / 2).toFixed(1)}" y="${(middleLineY + 16).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="600" font-size="11" fill="#E2E8F0" text-anchor="middle">次の小節を見よう</text>`;
      }
    }
  }

  // Full Hidden Overlay for Flash Score
  if (hiddenAll) {
    bodySvg += `<rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" rx="12" fill="#1E293B" opacity="0.97"/>`;
    bodySvg += `<text x="${svgWidth / 2}" y="${svgHeight / 2 - 8}" font-family="system-ui, sans-serif" font-weight="800" font-size="18" fill="#F59E0B" text-anchor="middle">譜面を記憶中…</text>`;
    bodySvg += `<text x="${svgWidth / 2}" y="${svgHeight / 2 + 18}" font-family="system-ui, sans-serif" font-weight="600" font-size="13" fill="#CBD5E1" text-anchor="middle">頭の中でドレミ＆運指を歌おう！</text>`;
  }

  const cls = compact ? 'staff-svg staff-svg-compact' : 'staff-svg';
  return `<svg class="${cls}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bフラットトランペット五線譜">${bodySvg}</svg>`;
}
