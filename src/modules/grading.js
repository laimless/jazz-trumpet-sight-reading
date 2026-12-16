// Swing timing calculation, rapid-tap onset matching, and session result grading.

export const DEFAULT_SWING_RATIO = 0.64;

export const TIMING_THRESHOLDS_MS = {
  perfect: 50,
  good: 100,
  window: 160,
};

export function applyFeelToBeat(beat, feel = 'swing', swingRatio = DEFAULT_SWING_RATIO) {
  if (feel !== 'swing') return beat;
  const whole = Math.floor(beat + 1e-6);
  const frac = beat - whole;
  // Shift standard eighth-note off-beats (0.5) to swing ratio (~0.64).
  // Keep triplets (1/3, 2/3) and on-beats (0) exact.
  if (Math.abs(frac - 0.5) < 0.02) {
    return whole + swingRatio;
  }
  return beat;
}

export function beatToSeconds(barIndex, beat, tempo, feel = 'swing', swingRatio = DEFAULT_SWING_RATIO) {
  const secPerBeat = 60 / tempo;
  const adjustedBeat = applyFeelToBeat(beat, feel, swingRatio);
  return (barIndex * 4 + adjustedBeat) * secPerBeat;
}

export function extractTargetOnsets(phrase, swingRatio = DEFAULT_SWING_RATIO) {
  const targets = [];
  const { bars, tempo, feel } = phrase;

  for (let b = 0; b < bars.length; b += 1) {
    const bar = bars[b];
    for (let e = 0; e < bar.events.length; e += 1) {
      const ev = bar.events[e];
      if (ev.isRest || ev.tiedFromPrev) continue;

      const startSec = beatToSeconds(b, ev.beat, tempo, feel, swingRatio);

      // Compute full sounding duration across any tied continuations.
      let endBar = b;
      let endBeat = ev.beat + ev.duration;
      let curEv = ev;
      let curB = b;
      let curE = e;

      while (curEv.tiedToNext) {
        if (curE + 1 < bars[curB].events.length) {
          curE += 1;
        } else if (curB + 1 < bars.length) {
          curB += 1;
          curE = 0;
        } else {
          break;
        }
        curEv = bars[curB].events[curE];
        if (!curEv || !curEv.tiedFromPrev) break;
        endBar = curB;
        endBeat = curEv.beat + curEv.duration;
      }

      const endSec = beatToSeconds(endBar, endBeat, tempo, feel, swingRatio);

      targets.push({
        eventId: ev.id,
        barIndex: b,
        beat: ev.beat,
        expectedSec: startSec,
        durationSec: Math.max(0.08, endSec - startSec),
      });
    }
  }

  return targets;
}

export function judgeTap(tapSec, targets, alreadyJudgedMap, latencyOffsetMs = 0) {
  const adjustedTapSec = tapSec - latencyOffsetMs / 1000;
  const maxWindowSec = TIMING_THRESHOLDS_MS.window / 1000;

  let bestTarget = null;
  let bestAbsDiff = Infinity;
  let bestSignedDiffMs = 0;

  // Pass 1: Voronoi partition bounded by midpoints to adjacent targets so rapid eighths/triplets never steal neighbor slots.
  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    if (alreadyJudgedMap && alreadyJudgedMap[target.eventId]) continue;

    const leftBound =
      i > 0
        ? Math.max(target.expectedSec - maxWindowSec, (targets[i - 1].expectedSec + target.expectedSec) / 2)
        : target.expectedSec - maxWindowSec;
    const rightBound =
      i < targets.length - 1
        ? Math.min(target.expectedSec + maxWindowSec, (target.expectedSec + targets[i + 1].expectedSec) / 2)
        : target.expectedSec + maxWindowSec;

    if (adjustedTapSec >= leftBound - 1e-6 && adjustedTapSec <= rightBound + 1e-6) {
      const signedDiffSec = adjustedTapSec - target.expectedSec;
      const absDiff = Math.abs(signedDiffSec);
      if (absDiff < bestAbsDiff) {
        bestAbsDiff = absDiff;
        bestTarget = target;
        bestSignedDiffMs = Math.round(signedDiffSec * 1000);
      }
    }
  }

  // Pass 2: Fallback if neighbor slot was already judged or user tapped slightly past midpoint.
  if (!bestTarget) {
    for (let i = 0; i < targets.length; i += 1) {
      const target = targets[i];
      if (alreadyJudgedMap && alreadyJudgedMap[target.eventId]) continue;

      const signedDiffSec = adjustedTapSec - target.expectedSec;
      const absDiff = Math.abs(signedDiffSec);
      if (absDiff <= maxWindowSec && absDiff < bestAbsDiff) {
        bestAbsDiff = absDiff;
        bestTarget = target;
        bestSignedDiffMs = Math.round(signedDiffSec * 1000);
      }
    }
  }

  if (!bestTarget) {
    return {
      matched: false,
      grade: 'extra',
      badge: '余分',
      eventId: null,
      diffMs: null,
    };
  }

  const absMs = Math.abs(bestSignedDiffMs);
  let grade;
  let badge;
  if (absMs <= TIMING_THRESHOLDS_MS.perfect) {
    grade = 'perfect';
    badge = '◎';
  } else if (absMs <= TIMING_THRESHOLDS_MS.good) {
    grade = 'good';
    badge = '○';
  } else if (bestSignedDiffMs < 0) {
    grade = 'early';
    badge = '早';
  } else {
    grade = 'late';
    badge = '遅';
  }

  return {
    matched: true,
    grade,
    badge,
    eventId: bestTarget.eventId,
    diffMs: bestSignedDiffMs,
  };
}

export function summarizeTapResults(targets, judgmentsMap, extraCount = 0) {
  const counts = {
    perfect: 0,
    good: 0,
    early: 0,
    late: 0,
    miss: 0,
    extra: extraCount,
  };

  let weightedSum = 0;
  let signedSumMs = 0;
  let hitCount = 0;

  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    const j = judgmentsMap ? judgmentsMap[target.eventId] : null;
    if (!j) {
      counts.miss += 1;
      continue;
    }

    if (j.grade === 'perfect') {
      counts.perfect += 1;
      weightedSum += 100;
    } else if (j.grade === 'good') {
      counts.good += 1;
      weightedSum += 80;
    } else if (j.grade === 'early') {
      counts.early += 1;
      weightedSum += 40;
    } else if (j.grade === 'late') {
      counts.late += 1;
      weightedSum += 40;
    } else {
      counts.miss += 1;
    }

    if (typeof j.diffMs === 'number') {
      signedSumMs += j.diffMs;
      hitCount += 1;
    }
  }

  const totalTargets = targets.length;
  const rawScore = totalTargets > 0 ? weightedSum / totalTargets : 100;
  const extraPenalty = Math.min(25, extraCount * 5);
  const accuracy = Math.max(0, Math.round(rawScore - extraPenalty));
  const avgOffsetMs = hitCount > 0 ? Math.round(signedSumMs / hitCount) : 0;

  let tendencyText = 'ジャストなタイム感！';
  if (hitCount === 0) {
    tendencyText = 'タップが検出されませんでした';
  } else if (avgOffsetMs <= -30) {
    tendencyText = `平均 ${avgOffsetMs}ms（少し走り気味）`;
  } else if (avgOffsetMs >= 30) {
    tendencyText = `平均 +${avgOffsetMs}ms（少し遅れ気味）`;
  } else {
    const sign = avgOffsetMs > 0 ? '+' : '';
    tendencyText = `平均 ${sign}${avgOffsetMs}ms（安定しています）`;
  }

  return {
    totalTargets,
    accuracy,
    counts,
    avgOffsetMs,
    tendencyText,
  };
}

export function findNearestTargetPitch(
  phrase,
  targets,
  tapSec,
  matchedEventId = null,
  latencyOffsetMs = 0,
) {
  const findConcertMidiByEventId = (evId) => {
    if (!phrase || !Array.isArray(phrase.bars) || !evId) return null;
    for (let b = 0; b < phrase.bars.length; b += 1) {
      const events = phrase.bars[b].events || [];
      for (let e = 0; e < events.length; e += 1) {
        const ev = events[e];
        if (ev.id === evId && ev.note && typeof ev.note.concertMidi === 'number') {
          return ev.note.concertMidi;
        }
      }
    }
    return null;
  };

  if (matchedEventId) {
    const exactMidi = findConcertMidiByEventId(matchedEventId);
    if (exactMidi !== null) return exactMidi;
  }

  if (Array.isArray(targets) && targets.length > 0) {
    const adjustedTapSec = tapSec - latencyOffsetMs / 1000;
    let bestTarget = null;
    let bestDiff = Infinity;
    for (let i = 0; i < targets.length; i += 1) {
      const diff = Math.abs(adjustedTapSec - targets[i].expectedSec);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestTarget = targets[i];
      }
    }
    if (bestTarget) {
      const nearestMidi = findConcertMidiByEventId(bestTarget.eventId);
      if (nearestMidi !== null) return nearestMidi;
    }
  }

  // Fallback: Concert Bb3 (Written C4)
  return 58;
}
