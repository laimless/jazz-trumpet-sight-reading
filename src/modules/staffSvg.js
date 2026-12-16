// Custom SVG Treble-Clef Music Notation Renderer with dynamic collision-free layout, 3/4 & 16th support, and timing bars.

import {
  FLAT_KEYSIG_ORDER,
  SHARP_KEYSIG_ORDER,
  getConcertChordDegree,
  getKeyDef,
  getKeySignatureAccidentalMap,
} from './theory.js';
import { DEFAULT_SWING_RATIO } from './grading.js';

export const SVG_LINE_GAP = 10;
export const SVG_STEP_Y = 5;

export const JUDGMENT_BADGE_COLORS = {
  perfect: '#15803D',
  good: '#0369A1',
  early: '#D97706',
  late: '#B45309',
  miss: '#DC2626',
};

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
    return `<rect x="${(x - 6).toFixed(1)}" y="${(middleLineY - 5).toFixed(1)}" width="12" height="5" fill="${inkColor}" rx="0.8"/>`;
  }
  if (duration >= 0.99) {
    const y = middleLineY;
    return `<path d="M ${(x - 2).toFixed(1)} ${(y - 13).toFixed(1)} L ${(x + 4).toFixed(1)} ${(y - 6).toFixed(1)} L ${(x - 3).toFixed(1)} ${(y + 1).toFixed(1)} L ${(x + 4).toFixed(1)} ${(y + 7).toFixed(1)} C ${(x - 2).toFixed(1)} ${(y + 9).toFixed(1)} ${(x - 4).toFixed(1)} ${(y + 13).toFixed(1)} ${(x + 1).toFixed(1)} ${(y + 15).toFixed(1)}"
      fill="none" stroke="${inkColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (duration <= 0.3) {
    // 16th rest (double flag)
    const y = middleLineY;
    return `<g stroke="${inkColor}" fill="${inkColor}" stroke-linecap="round">
      <circle cx="${(x - 2.5).toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="2.2"/>
      <path d="M ${(x - 1).toFixed(1)} ${(y - 5).toFixed(1)} Q ${(x + 3).toFixed(1)} ${(y - 4).toFixed(1)} ${(x + 4.5).toFixed(1)} ${(y - 8).toFixed(1)} L ${(x - 1.5).toFixed(1)} ${(y + 12).toFixed(1)}" fill="none" stroke-width="1.8"/>
      <circle cx="${(x - 3.5).toFixed(1)}" cy="${(y + 1).toFixed(1)}" r="2.2"/>
      <path d="M ${(x - 2).toFixed(1)} ${(y + 2).toFixed(1)} Q ${(x + 2).toFixed(1)} ${(y + 3).toFixed(1)} ${(x + 3).toFixed(1)} ${(y - 1).toFixed(1)}" fill="none" stroke-width="1.8"/>
    </g>`;
  }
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

export function resolveBeamAndTripletGroups(events, beatsPerBar = 4) {
  const beamGroups = [];
  const tripletGroups = [];
  const beamedIds = new Set();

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

  // Group eighth & sixteenth notes inside beat-group boundaries (4/4: [0,2],[2,4]; 3/4: [0,1],[1,2],[2,3])
  const windows = beatsPerBar === 3 ? [[0, 1], [1, 2], [2, 3]] : [[0, 2], [2, 4]];
  windows.forEach(([startB, endB]) => {
    let run = [];
    for (let i = 0; i < events.length; i += 1) {
      const ev = events[i];
      if (ev.beat < startB - 0.001 || ev.beat >= endB - 0.001) continue;
      const isBeamableSubdivision =
        !ev.isRest &&
        !ev.isTriplet &&
        (Math.abs(ev.duration - 0.5) < 0.01 || Math.abs(ev.duration - 0.25) < 0.01);
      if (isBeamableSubdivision) {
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

export function elapsedBeatToVisualBeat(bar, elapsedBeat, feel = 'swing', swingRatio = DEFAULT_SWING_RATIO, beatsPerBar = 4) {
  const clamped = Math.max(0, Math.min(beatsPerBar, elapsedBeat));
  if (feel !== 'swing') return clamped;
  if (clamped >= beatsPerBar) return beatsPerBar;

  const whole = Math.floor(clamped);
  const frac = clamped - whole;

  const hasTripletInBeat =
    bar &&
    Array.isArray(bar.events) &&
    bar.events.some((ev) => ev.isTriplet && ev.beat >= whole - 0.01 && ev.beat < whole + 0.99);

  if (hasTripletInBeat) return clamped;

  const visualFrac =
    frac <= swingRatio
      ? (frac / swingRatio) * 0.5
      : 0.5 + ((frac - swingRatio) / (1 - swingRatio)) * 0.5;

  return whole + visualFrac;
}

function computeSystemVerticalBounds(barsInSys) {
  let minOffset = -20; // Top line of staff relative to middleLineY
  let maxOffset = 20;  // Bottom line of staff relative to middleLineY

  barsInSys.forEach((bar) => {
    bar.events.forEach((ev) => {
      if (ev.isRest || !ev.note) return;
      const dy = -(ev.note.diatonicPos - 34) * SVG_STEP_Y;
      const stemUp = ev.note.diatonicPos < 34;
      const topReach = stemUp ? dy - 34 : dy - 10;
      const bottomReach = stemUp ? dy + 10 : dy + 34;
      if (topReach < minOffset) minOffset = topReach;
      if (bottomReach > maxOffset) maxOffset = bottomReach;
      if (ev.isTriplet) {
        if (stemUp && dy - 46 < minOffset) minOffset = dy - 46;
        if (!stemUp && dy + 46 > maxOffset) maxOffset = dy + 46;
      }
    });
  });

  return { minOffset, maxOffset };
}

export function getStaffLayout(phrase, options = {}) {
  const {
    showChords = true,
    showAnswers = false,
    showJudgmentSpace = false,
    showTimingBars = false,
    judgments = null,
  } = options;

  const keyDef = getKeyDef(phrase.keyId);
  const beatsPerBar = phrase.beatsPerBar || 4;
  const bars = phrase.bars || [];
  const totalBars = bars.length;
  const barsPerSystem = totalBars === 1 ? 1 : 2;
  const systemCount = Math.ceil(totalBars / barsPerSystem);

  const svgWidth = totalBars === 1 ? 380 : 660;
  const sigCount = keyDef.sharps > 0 ? keyDef.sharps : keyDef.flats;
  const keySigWidth = sigCount * 11;

  const systems = [];
  const barsByIndex = {};
  const eventPositions = {};

  let runningTop = 0;

  for (let sysIdx = 0; sysIdx < systemCount; sysIdx += 1) {
    const barsInSys = bars.slice(sysIdx * barsPerSystem, (sysIdx + 1) * barsPerSystem);
    const { minOffset, maxOffset } = computeSystemVerticalBounds(barsInSys);

    const chordOffsetY = Math.min(-34, minOffset - 14);
    const topPad = showChords
      ? Math.max(42, Math.abs(chordOffsetY) + 18)
      : Math.max(24, Math.abs(Math.min(-24, minOffset)) + 12);

    const hasJudgArea = Boolean(showJudgmentSpace || judgments);
    const badgeOffsetY = Math.max(42, maxOffset + 18);
    const timingBarOffsetY = badgeOffsetY + 11;
    const ansOffsetY = hasJudgArea
      ? (showTimingBars && judgments ? badgeOffsetY + 28 : badgeOffsetY + 20)
      : Math.max(42, maxOffset + 18);

    let bottomPad = 28;
    if (showAnswers) {
      bottomPad = ansOffsetY + 38;
    } else if (hasJudgArea) {
      bottomPad = (showTimingBars ? timingBarOffsetY + 14 : badgeOffsetY + 12);
    } else {
      bottomPad = Math.max(28, maxOffset + 14);
    }

    const middleLineY = runningTop + topPad;
    const systemHeight = topPad + bottomPad;
    runningTop += systemHeight;

    const staffLeft = 14;
    const staffRight = svgWidth - 14;

    let cursorX = staffLeft + 34 + keySigWidth + 6;
    cursorX += sysIdx === 0 ? 20 : 8;

    const systemStartX = cursorX + 18;
    const systemEndX = staffRight - 14;
    const beatPx = (systemEndX - systemStartX) / (barsInSys.length * beatsPerBar);

    const sysBars = [];
    for (let bi = 0; bi < barsInSys.length; bi += 1) {
      const bar = barsInSys[bi];
      const barBeatOffset = bi * beatsPerBar;
      const barLeft = bi === 0 ? cursorX : systemStartX + beatsPerBar * beatPx - 13;
      const barRight =
        bi < barsInSys.length - 1 ? systemStartX + beatsPerBar * beatPx - 13 : staffRight;

      const info = {
        barIndex: bar.barIndex,
        systemIndex: sysIdx,
        bi,
        middleLineY,
        systemStartX,
        beatPx,
        beatsPerBar,
        barBeatOffset,
        barLeft,
        barRight,
      };
      sysBars.push(info);
      barsByIndex[bar.barIndex] = info;

      bar.events.forEach((ev) => {
        const x = systemStartX + (barBeatOffset + ev.beat) * beatPx;
        const y = ev.note ? diatonicPosToY(ev.note.diatonicPos, middleLineY) : middleLineY;
        eventPositions[ev.id] = {
          x,
          y,
          badgeY: middleLineY + badgeOffsetY,
          timingBarY: middleLineY + timingBarOffsetY,
          ansY: middleLineY + ansOffsetY,
          middleLineY,
        };
      });
    }

    systems.push({
      sysIdx,
      middleLineY,
      chordY: middleLineY + chordOffsetY,
      badgeY: middleLineY + badgeOffsetY,
      timingBarY: middleLineY + timingBarOffsetY,
      ansY: middleLineY + ansOffsetY,
      staffLeft,
      staffRight,
      cursorX,
      systemStartX,
      beatPx,
      bars: sysBars,
    });
  }

  return {
    svgWidth,
    svgHeight: runningTop,
    beatsPerBar,
    keyDef,
    systems,
    barsByIndex,
    eventPositions,
  };
}

export function computePlayheadCoords(phrase, layout, barIndex, rawBeat) {
  const barInfo = layout && layout.barsByIndex ? layout.barsByIndex[barIndex] : null;
  if (!barInfo) return null;
  const bar = (phrase.bars || []).find((b) => b.barIndex === barIndex) || phrase.bars[barIndex];
  const beatsPerBar = phrase.beatsPerBar || barInfo.beatsPerBar || 4;
  const vBeat = elapsedBeatToVisualBeat(bar, rawBeat, phrase.feel, DEFAULT_SWING_RATIO, beatsPerBar);
  const x = barInfo.systemStartX + (barInfo.barBeatOffset + vBeat) * barInfo.beatPx;
  return {
    systemIndex: barInfo.systemIndex,
    x,
    y1: barInfo.middleLineY - 28,
    y2: barInfo.middleLineY + 28,
  };
}

function renderTimingBarSvg(x, y, diffMs) {
  const clamped = Math.max(-150, Math.min(150, diffMs));
  const halfW = 12;
  const offsetPx = (clamped / 150) * halfW;
  const absMs = Math.abs(diffMs);
  const dotColor = absMs <= 50 ? '#15803D' : absMs <= 100 ? '#0369A1' : '#D97706';
  return `<g data-timing-bar="true">
    <line x1="${(x - halfW).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + halfW).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round"/>
    <line x1="${x.toFixed(1)}" y1="${(y - 3).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 3).toFixed(1)}" stroke="#94A3B8" stroke-width="1"/>
    <circle cx="${(x + offsetPx).toFixed(1)}" cy="${y.toFixed(1)}" r="2.7" fill="${dotColor}"/>
  </g>`;
}

export function renderPhraseSvg(phrase, options = {}) {
  const {
    showChords = true,
    showAnswers = false,
    showJudgmentSpace = false,
    showTimingBars = false,
    hiddenAll = false,
    hiddenBarIndex = null,
    activeEventId = null,
    playhead = null,
    judgments = null,
    compact = false,
    systemBadges = null,
  } = options;

  const inkColor = '#1C1917';
  const staffLineColor = '#57534E';
  const activeColor = '#D97706';
  const chordColor = '#B45309';

  const layout = getStaffLayout(phrase, {
    showChords,
    showAnswers,
    showJudgmentSpace,
    showTimingBars,
    judgments,
  });
  const { svgWidth, svgHeight, beatsPerBar, keyDef, systems } = layout;
  const bars = phrase.bars || [];
  const totalBars = bars.length;
  const maxBarIndex = bars.reduce((mx, b) => Math.max(mx, b.barIndex), -1);

  let bodySvg = '';

  for (let sIdx = 0; sIdx < systems.length; sIdx += 1) {
    const sys = systems[sIdx];
    const { middleLineY, staffLeft, staffRight, chordY } = sys;

    // 5 staff lines
    for (let ln = -2; ln <= 2; ln += 1) {
      const ly = middleLineY + ln * SVG_LINE_GAP;
      bodySvg += `<line x1="${staffLeft}" y1="${ly}" x2="${staffRight}" y2="${ly}" stroke="${staffLineColor}" stroke-width="1.2"/>`;
    }

    // Left barline & treble clef
    bodySvg += `<line x1="${staffLeft}" y1="${middleLineY - 20}" x2="${staffLeft}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.6"/>`;
    bodySvg += renderTrebleClefSvg(staffLeft + 4, middleLineY, inkColor);

    // Written key signature
    const keySigStartX = staffLeft + 34;
    if (keyDef.sharps > 0) {
      for (let s = 0; s < keyDef.sharps && s < SHARP_KEYSIG_ORDER.length; s += 1) {
        const symY = diatonicPosToY(SHARP_KEYSIG_ORDER[s].diatonicPos, middleLineY);
        bodySvg += renderAccidentalSvg(1, keySigStartX + s * 11, symY, inkColor, 0.88);
      }
    } else if (keyDef.flats > 0) {
      for (let f = 0; f < keyDef.flats && f < FLAT_KEYSIG_ORDER.length; f += 1) {
        const symY = diatonicPosToY(FLAT_KEYSIG_ORDER[f].diatonicPos, middleLineY);
        bodySvg += renderAccidentalSvg(-1, keySigStartX + f * 11, symY, inkColor, 0.88);
      }
    }

    // Time Signature on system 0 (4/4 or 3/4)
    if (sIdx === 0) {
      const timeSigX = sys.cursorX - 14;
      bodySvg += `<text x="${timeSigX.toFixed(1)}" y="${(middleLineY - 2).toFixed(1)}" font-family="Georgia, serif" font-weight="700" font-size="18" fill="${inkColor}" text-anchor="middle">${beatsPerBar}</text>`;
      bodySvg += `<text x="${timeSigX.toFixed(1)}" y="${(middleLineY + 18).toFixed(1)}" font-family="Georgia, serif" font-weight="700" font-size="18" fill="${inkColor}" text-anchor="middle">4</text>`;
    }

    if (systemBadges && systemBadges[sIdx]) {
      bodySvg += `<text x="${(staffRight - 2).toFixed(1)}" y="${(chordY - 2).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="700" font-size="10.5" fill="#64748B" text-anchor="end">${escapeSvgText(systemBadges[sIdx])}</text>`;
    }

    const eventCoords = new Map();

    for (let bi = 0; bi < sys.bars.length; bi += 1) {
      const barInfo = sys.bars[bi];
      const bar = bars.find((b) => b.barIndex === barInfo.barIndex) || bars[barInfo.barIndex];
      const { barLeft, barRight } = barInfo;
      const isFinalBarOfPhrase = !phrase.isEndless && bar.barIndex === maxBarIndex && totalBars > 0;

      if (showChords && bar.chord) {
        bodySvg += `<text x="${(barLeft + 10).toFixed(1)}" y="${chordY.toFixed(1)}" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="16" fill="${chordColor}">${escapeSvgText(bar.chord.symbol)}</text>`;
      }

      if (isFinalBarOfPhrase) {
        bodySvg += `<line x1="${(barRight - 5).toFixed(1)}" y1="${middleLineY - 20}" x2="${(barRight - 5).toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.3"/>`;
        bodySvg += `<line x1="${barRight.toFixed(1)}" y1="${middleLineY - 20}" x2="${barRight.toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="3.2"/>`;
      } else {
        bodySvg += `<line x1="${barRight.toFixed(1)}" y1="${middleLineY - 20}" x2="${barRight.toFixed(1)}" y2="${middleLineY + 20}" stroke="${inkColor}" stroke-width="1.5"/>`;
      }

      const keyAccMap = getKeySignatureAccidentalMap(keyDef);
      const barAccState = new Map();
      const { beamGroups, tripletGroups, beamedIds } = resolveBeamAndTripletGroups(bar.events, beatsPerBar);

      for (let ei = 0; ei < bar.events.length; ei += 1) {
        const ev = bar.events[ei];
        const pos = layout.eventPositions[ev.id];
        const stemUp = ev.note ? ev.note.diatonicPos < 34 : true;
        eventCoords.set(ev.id, { ev, x: pos.x, y: pos.y, stemUp, barLeft, barRight });
      }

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

      for (let ei = 0; ei < bar.events.length; ei += 1) {
        const ev = bar.events[ei];
        const coord = eventCoords.get(ev.id);
        const { x, y, stemUp } = coord;
        const pos = layout.eventPositions[ev.id];
        const isActive = activeEventId === ev.id;
        const noteColor = isActive ? activeColor : inkColor;

        if (ev.isRest) {
          bodySvg += renderRestSvg(ev.duration, x, middleLineY, noteColor);
          continue;
        }

        const note = ev.note;
        if (!note) continue;

        bodySvg += renderLedgerLinesSvg(x, note.diatonicPos, middleLineY, inkColor);

        const pitchKey = `${note.letter}_${note.octave}`;
        const activeAcc = barAccState.has(pitchKey) ? barAccState.get(pitchKey) : keyAccMap[note.letter];
        if (!ev.tiedFromPrev && note.accidental !== activeAcc) {
          bodySvg += renderAccidentalSvg(note.accidental, x - 11, y, noteColor, 0.88);
          barAccState.set(pitchKey, note.accidental);
        }

        const isHalf = ev.duration >= 1.99;
        if (isHalf) {
          bodySvg += `<ellipse data-note-event="${ev.id}" data-note-hollow="1" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.2" ry="4.4" transform="rotate(-18 ${x.toFixed(1)} ${y.toFixed(1)})" fill="#FAF7F0" stroke="${noteColor}" stroke-width="2.2"/>`;
        } else {
          bodySvg += `<ellipse data-note-event="${ev.id}" data-note-hollow="0" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.2" ry="4.4" transform="rotate(-18 ${x.toFixed(1)} ${y.toFixed(1)})" fill="${noteColor}"/>`;
        }

        // Dotted quarter (1.5) or dotted eighth (0.75)
        if (Math.abs(ev.duration - 1.5) < 0.01 || Math.abs(ev.duration - 0.75) < 0.01) {
          const isOnLine = note.diatonicPos % 2 === 0;
          const dotY = isOnLine ? y - 4.5 : y;
          bodySvg += `<circle cx="${(x + 11).toFixed(1)}" cy="${dotY.toFixed(1)}" r="2.1" fill="${noteColor}"/>`;
        }

        if (!beamedIds.has(ev.id)) {
          const stemX = stemUp ? x + 5.4 : x - 5.4;
          const stemEndY = stemUp ? y - 30 : y + 30;
          bodySvg += `<line x1="${stemX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${stemX.toFixed(1)}" y2="${stemEndY.toFixed(1)}" stroke="${noteColor}" stroke-width="1.7"/>`;

          const isEighth = Math.abs(ev.duration - 0.5) < 0.01 || Math.abs(ev.duration - 0.75) < 0.01;
          const isSixteenth = Math.abs(ev.duration - 0.25) < 0.01;
          if (isEighth || isSixteenth) {
            if (stemUp) {
              bodySvg += `<path d="M ${stemX.toFixed(1)} ${stemEndY.toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY + 7).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY + 17).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
              if (isSixteenth) {
                bodySvg += `<path d="M ${stemX.toFixed(1)} ${(stemEndY + 6).toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY + 13).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY + 23).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
              }
            } else {
              bodySvg += `<path d="M ${stemX.toFixed(1)} ${stemEndY.toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY - 7).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY - 17).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
              if (isSixteenth) {
                bodySvg += `<path d="M ${stemX.toFixed(1)} ${(stemEndY - 6).toFixed(1)} Q ${(stemX + 8).toFixed(1)} ${(stemEndY - 13).toFixed(1)} ${(stemX + 5).toFixed(1)} ${(stemEndY - 23).toFixed(1)}" fill="none" stroke="${noteColor}" stroke-width="2.2" stroke-linecap="round"/>`;
              }
            }
          }
        }

        if (showAnswers && !ev.tiedFromPrev) {
          const baseAnsY = pos.ansY;
          const deg = getConcertChordDegree(note.midi, bar.chord);
          bodySvg += `<text x="${x.toFixed(1)}" y="${baseAnsY.toFixed(1)}" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" fill="#1C1917" text-anchor="middle">${escapeSvgText(note.solfege)}</text>`;
          bodySvg += `<rect x="${(x - 13).toFixed(1)}" y="${(baseAnsY + 4).toFixed(1)}" width="26" height="14" rx="4" fill="#FDE68A" stroke="#D97706" stroke-width="0.8"/>`;
          bodySvg += `<text x="${x.toFixed(1)}" y="${(baseAnsY + 14).toFixed(1)}" font-family="ui-monospace, monospace" font-weight="700" font-size="9.5" fill="#92400E" text-anchor="middle">${escapeSvgText(note.fingering)}</text>`;
          if (deg) {
            bodySvg += `<text x="${x.toFixed(1)}" y="${(baseAnsY + 29).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="600" font-size="9.5" fill="#64748B" text-anchor="middle">${escapeSvgText(deg)}</text>`;
          }
        }
      }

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
        const maxSlope = 12;
        if (Math.abs(beamY2 - beamY1) > maxSlope) {
          const avg = (beamY1 + beamY2) / 2;
          beamY1 = avg - (beamY2 > beamY1 ? maxSlope / 2 : -maxSlope / 2);
          beamY2 = avg + (beamY2 > beamY1 ? maxSlope / 2 : -maxSlope / 2);
        }

        coords.forEach((c) => {
          const sx = stemUp ? c.x + 5.4 : c.x - 5.4;
          const t = lastStemX === firstStemX ? 0 : (sx - firstStemX) / (lastStemX - firstStemX);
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

        // Primary 8th/16th beam
        bodySvg += `<line x1="${firstStemX.toFixed(1)}" y1="${beamY1.toFixed(1)}" x2="${lastStemX.toFixed(1)}" y2="${beamY2.toFixed(1)}" stroke="${inkColor}" stroke-width="4.4" stroke-linecap="butt"/>`;

        // Secondary beam for adjacent 16th notes
        const beamOffset = stemUp ? 6.5 : -6.5;
        for (let ci = 0; ci < coords.length - 1; ci += 1) {
          const cA = coords[ci];
          const cB = coords[ci + 1];
          if (Math.abs(cA.ev.duration - 0.25) < 0.01 && Math.abs(cB.ev.duration - 0.25) < 0.01) {
            const sxA = stemUp ? cA.x + 5.4 : cA.x - 5.4;
            const sxB = stemUp ? cB.x + 5.4 : cB.x - 5.4;
            const tA = lastStemX === firstStemX ? 0 : (sxA - firstStemX) / (lastStemX - firstStemX);
            const tB = lastStemX === firstStemX ? 0 : (sxB - firstStemX) / (lastStemX - firstStemX);
            const yA = beamY1 + tA * (beamY2 - beamY1) + beamOffset;
            const yB = beamY1 + tB * (beamY2 - beamY1) + beamOffset;
            bodySvg += `<line x1="${sxA.toFixed(1)}" y1="${yA.toFixed(1)}" x2="${sxB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="${inkColor}" stroke-width="3.6" stroke-linecap="butt"/>`;
          }
        }
      });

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
          bodySvg += renderCurvedTieSvg(c1.x + 6, barRight - 3, c1.y, c1.stemUp, inkColor);
        }
      }

      if (bar.events.length > 0 && bar.events[0].tiedFromPrev) {
        const cFirst = eventCoords.get(bar.events[0].id);
        if (cFirst) {
          bodySvg += renderCurvedTieSvg(barLeft + 2, cFirst.x - 6, cFirst.y, cFirst.stemUp, inkColor);
        }
      }

      // Pre-render Look-Ahead Curtain layer per bar
      const isBarHidden = hiddenBarIndex !== null && hiddenBarIndex === bar.barIndex;
      const curtainStyle = isBarHidden ? '' : ' style="display:none"';
      const curtainW = barRight - barLeft - 4;
      bodySvg += `<g data-curtain-bar="${bar.barIndex}"${curtainStyle}>`;
      bodySvg += `<rect x="${(barLeft + 2).toFixed(1)}" y="${(middleLineY - 28).toFixed(1)}" width="${curtainW.toFixed(1)}" height="56" rx="8" fill="#1E293B" opacity="0.93"/>`;
      bodySvg += `<text x="${(barLeft + (barRight - barLeft) / 2).toFixed(1)}" y="${(middleLineY - 2).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="700" font-size="13" fill="#F59E0B" text-anchor="middle">先読み中 ▶</text>`;
      bodySvg += `<text x="${(barLeft + (barRight - barLeft) / 2).toFixed(1)}" y="${(middleLineY + 16).toFixed(1)}" font-family="system-ui, sans-serif" font-weight="600" font-size="11" fill="#E2E8F0" text-anchor="middle">次の小節を見よう</text>`;
      bodySvg += `</g>`;
    }
  }

  // Persistent judgment badges + optional timing deviation bars layer
  let judgmentItems = '';
  if (judgments) {
    const entries = judgments instanceof Map ? Array.from(judgments.entries()) : Object.entries(judgments);
    entries.forEach(([evId, j]) => {
      const pos = layout.eventPositions[evId];
      if (!pos || !j) return;
      const jColor = JUDGMENT_BADGE_COLORS[j.grade] || '#57534E';
      judgmentItems += `<text data-judgment-event="${escapeSvgText(evId)}" x="${pos.x.toFixed(1)}" y="${pos.badgeY.toFixed(1)}" font-family="system-ui, sans-serif" font-weight="800" font-size="13" fill="${jColor}" text-anchor="middle">${escapeSvgText(j.badge)}</text>`;
      if (showTimingBars && typeof j.diffMs === 'number') {
        judgmentItems += renderTimingBarSvg(pos.x, pos.timingBarY, j.diffMs);
      }
    });
  }
  bodySvg += `<g data-judgment-layer="true">${judgmentItems}</g>`;

  // Persistent single playhead overlay line
  const phCoords = playhead ? computePlayheadCoords(phrase, layout, playhead.barIndex, playhead.beat) : null;
  if (phCoords) {
    bodySvg += `<line data-playhead-line="true" x1="${phCoords.x.toFixed(1)}" y1="${phCoords.y1.toFixed(1)}" x2="${phCoords.x.toFixed(1)}" y2="${phCoords.y2.toFixed(1)}" stroke="#F59E0B" stroke-width="2.6" opacity="0.92"/>`;
  } else {
    bodySvg += `<line data-playhead-line="true" x1="0" y1="0" x2="0" y2="0" stroke="#F59E0B" stroke-width="2.6" opacity="0.92" style="display:none"/>`;
  }

  if (hiddenAll) {
    bodySvg += `<rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" rx="12" fill="#1E293B" opacity="0.97"/>`;
    bodySvg += `<text x="${svgWidth / 2}" y="${svgHeight / 2 - 8}" font-family="system-ui, sans-serif" font-weight="800" font-size="18" fill="#F59E0B" text-anchor="middle">譜面を記憶中…</text>`;
    bodySvg += `<text x="${svgWidth / 2}" y="${svgHeight / 2 + 18}" font-family="system-ui, sans-serif" font-weight="600" font-size="13" fill="#CBD5E1" text-anchor="middle">頭の中でドレミ＆運指を歌おう！</text>`;
  }

  const cls = compact ? 'staff-svg staff-svg-compact' : 'staff-svg';
  return `<svg class="${cls}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bフラットトランペット五線譜">${bodySvg}</svg>`;
}

// =========================================================================
// Incremental DOM helpers (zero innerHTML during 60fps playback & tapping)
// =========================================================================

export function updateSvgPlayhead(containerEl, phrase, layout, barIndex, rawBeat) {
  if (!containerEl) return;
  const line = containerEl.querySelector('[data-playhead-line="true"]');
  if (!line) return;

  if (barIndex === null || barIndex === undefined || !layout) {
    line.style.display = 'none';
    return;
  }

  const coords = computePlayheadCoords(phrase, layout, barIndex, rawBeat);
  if (!coords) {
    line.style.display = 'none';
    return;
  }

  const xStr = coords.x.toFixed(1);
  line.setAttribute('x1', xStr);
  line.setAttribute('x2', xStr);
  line.setAttribute('y1', coords.y1.toFixed(1));
  line.setAttribute('y2', coords.y2.toFixed(1));
  line.style.display = '';
}

export function setSvgLookAheadBar(containerEl, hiddenBarIndex) {
  if (!containerEl) return;
  const curtains = containerEl.querySelectorAll('[data-curtain-bar]');
  curtains.forEach((el) => {
    const idx = Number(el.getAttribute('data-curtain-bar'));
    el.style.display = hiddenBarIndex !== null && idx === hiddenBarIndex ? '' : 'none';
  });
}

export function appendSvgJudgment(containerEl, layout, eventId, judgment) {
  if (!containerEl || !layout || !eventId || !judgment) return;
  const layer = containerEl.querySelector('[data-judgment-layer="true"]');
  const pos = layout.eventPositions[eventId];
  if (!layer || !pos) return;

  const existing = layer.querySelector(`[data-judgment-event="${eventId}"]`);
  const textEl =
    existing || document.createElementNS('http://www.w3.org/2000/svg', 'text');

  textEl.setAttribute('data-judgment-event', eventId);
  textEl.setAttribute('x', pos.x.toFixed(1));
  textEl.setAttribute('y', pos.badgeY.toFixed(1));
  textEl.setAttribute('font-family', 'system-ui, sans-serif');
  textEl.setAttribute('font-weight', '800');
  textEl.setAttribute('font-size', '13');
  textEl.setAttribute('fill', JUDGMENT_BADGE_COLORS[judgment.grade] || '#57534E');
  textEl.setAttribute('text-anchor', 'middle');
  textEl.textContent = judgment.badge;

  if (!existing) {
    layer.appendChild(textEl);
  }
}

export function setSvgActiveNote(containerEl, prevEventId, nextEventId) {
  if (!containerEl || prevEventId === nextEventId) return;
  const paint = (id, active) => {
    if (!id) return;
    const el = containerEl.querySelector(`[data-note-event="${id}"]`);
    if (!el) return;
    const color = active ? '#D97706' : '#1C1917';
    if (el.getAttribute('data-note-hollow') === '1') {
      el.setAttribute('stroke', color);
    } else {
      el.setAttribute('fill', color);
    }
  };
  paint(prevEventId, false);
  paint(nextEventId, true);
}
