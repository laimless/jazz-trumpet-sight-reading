// Web Audio API synthesizer, acoustic output clock sync, lookahead scheduler, and calibration metronome.

import { DEFAULT_SWING_RATIO, beatToSeconds } from './grading.js';

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function normalizeEventTimeStamp(eventTimeStampMs) {
  const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (typeof eventTimeStampMs === 'number' && Math.abs(eventTimeStampMs - perfNow) < 5000) {
    return eventTimeStampMs;
  }
  return perfNow;
}

export function createAudioEngine() {
  let audioCtx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let silentMode = false;
  let tapSoundEnabled = true;

  const activeNodes = new Set();
  let sustainedVoice = null;
  let lookaheadTimer = null;
  let rafId = null;
  let isRunning = false;

  function ensureContext() {
    if (silentMode) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx({ latencyHint: 'interactive' });
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.85;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Maps an optional DOMHighResTimeStamp (performance.now epoch) to the exact acoustic output clock in AudioContext seconds.
  function getOutputClockTime(ctx, eventTimeStampMs = null) {
    const perfMs = normalizeEventTimeStamp(eventTimeStampMs);
    const nowMs = performance.now();
    const deltaSec = (perfMs - nowMs) / 1000;

    if (ctx && typeof ctx.getOutputTimestamp === 'function') {
      try {
        const ts = ctx.getOutputTimestamp();
        if (ts && ts.contextTime > 0 && ts.performanceTime > 0) {
          return ts.contextTime + (perfMs - ts.performanceTime) / 1000;
        }
      } catch (_e) {
        // Fallback below
      }
    }

    if (ctx) {
      const latency = ctx.outputLatency || ctx.baseLatency || 0;
      return ctx.currentTime + deltaSec - latency;
    }
    return perfMs / 1000;
  }

  function ensureNoiseBuffer(ctx) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function trackNode(node, endTime) {
    activeNodes.add(node);
    const cleanup = () => activeNodes.delete(node);
    if ('onended' in node) {
      node.onended = cleanup;
    } else {
      setTimeout(cleanup, Math.max(50, (endTime - (audioCtx ? audioCtx.currentTime : 0)) * 1000 + 80));
    }
  }

  function setSilent(flag) {
    silentMode = Boolean(flag);
    if (silentMode) {
      stopSustainedTrumpetNote(null);
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015);
      }
    } else if (!silentMode && masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.02);
    }
  }

  function isSilent() {
    return silentMode;
  }

  function setTapSoundEnabled(flag) {
    tapSoundEnabled = Boolean(flag);
  }

  function playTrumpetNote(concertMidi, startTime, durationSec, velocity = 0.42) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const dur = Math.max(0.08, durationSec);
    const freq = midiToFreq(concertMidi);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.0018, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.2, startTime);
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2200, freq * 2.8), startTime + dur * 0.75);

    const gain = ctx.createGain();
    const peak = Math.min(0.55, velocity);
    const attack = Math.min(0.028, dur * 0.25);
    const release = Math.min(0.06, dur * 0.3);
    const sustainEnd = Math.max(startTime + attack, startTime + dur - release);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + attack);
    gain.gain.setValueAtTime(peak * 0.85, sustainEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.02);
    osc2.stop(startTime + dur + 0.02);

    trackNode(osc1, startTime + dur + 0.03);
    trackNode(osc2, startTime + dur + 0.03);
  }

  function releaseSustainedVoice(voice, releaseSec = 0.035) {
    if (!voice || voice.released) return;
    voice.released = true;
    if (voice.releaseTimer) {
      clearTimeout(voice.releaseTimer);
      voice.releaseTimer = null;
    }
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    try {
      const curGain = Math.max(0.0001, voice.gain.gain.value);
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(curGain, now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + releaseSec);
    } catch (_e) {
      // Ignore gain scheduling errors if node already stopped
    }
    const stopAt = now + releaseSec + 0.02;
    try {
      voice.osc1.stop(stopAt);
    } catch (_e) {
      // Ignore
    }
    try {
      voice.osc2.stop(stopAt);
    } catch (_e) {
      // Ignore
    }
  }

  function startSustainedTrumpetNote(concertMidi, pointerId = 'default', velocity = 0.48) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    if (sustainedVoice) {
      releaseSustainedVoice(sustainedVoice, 0.018);
      sustainedVoice = null;
    }

    const now = ctx.currentTime;
    const freq = midiToFreq(concertMidi);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.0018, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.4, now);
    filter.frequency.setValueAtTime(Math.min(3600, freq * 5.4), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2300, freq * 3.0), now + 0.15);

    const gain = ctx.createGain();
    const peak = Math.min(0.58, velocity);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.linearRampToValueAtTime(peak * 0.84, now + 0.098);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);

    activeNodes.add(osc1);
    activeNodes.add(osc2);
    osc1.onended = () => activeNodes.delete(osc1);
    osc2.onended = () => activeNodes.delete(osc2);

    const voice = {
      pointerId,
      osc1,
      osc2,
      filter,
      gain,
      released: false,
      releaseTimer: null,
    };

    voice.releaseTimer = setTimeout(() => {
      if (sustainedVoice === voice) {
        sustainedVoice = null;
        releaseSustainedVoice(voice, 0.05);
      }
    }, 6000);

    sustainedVoice = voice;
  }

  function stopSustainedTrumpetNote(pointerId = null) {
    if (!sustainedVoice) return;
    if (pointerId !== null && sustainedVoice.pointerId !== pointerId) return;
    const voice = sustainedVoice;
    sustainedVoice = null;
    releaseSustainedVoice(voice, 0.035);
  }

  function playConcertChord(concertChord, startTime, durationSec) {
    if (silentMode || !concertChord || !concertChord.concertVoicing) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const dur = Math.max(0.2, durationSec);
    const voicing = concertChord.concertVoicing;
    const perNoteGain = 0.11 / Math.max(1, voicing.length / 2);

    voicing.forEach((midi) => {
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, startTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(perNoteGain, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
      trackNode(osc, startTime + dur + 0.03);
    });
  }

  function playWoodClick(startTime, accented = false, quick = false) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const dur = quick ? 0.025 : 0.05;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accented ? 1320 : 960, startTime);
    osc.frequency.exponentialRampToValueAtTime(accented ? 660 : 500, startTime + dur * 0.8);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accented ? 0.3 : 0.19, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.01);
    trackNode(osc, startTime + dur + 0.02);
  }

  function playRideCymbal(startTime, accent = false) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer(ctx);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5200, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.14 : 0.08, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + (accent ? 0.18 : 0.1));

    src.connect(hp);
    hp.connect(gain);
    gain.connect(masterGain);
    src.start(startTime);
    src.stop(startTime + 0.2);
    trackNode(src, startTime + 0.22);
  }

  function playHiHatChick(startTime) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(8200, startTime);
    bp.Q.setValueAtTime(1.8, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.05);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(masterGain);
    src.start(startTime);
    src.stop(startTime + 0.06);
    trackNode(src, startTime + 0.07);
  }

  function playTapClick() {
    if (silentMode || !tapSoundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    playWoodClick(ctx.currentTime, true, true);
  }

  function stopAll() {
    isRunning = false;
    stopSustainedTrumpetNote(null);
    if (lookaheadTimer !== null) {
      clearInterval(lookaheadTimer);
      lookaheadTimer = null;
    }
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    activeNodes.forEach((node) => {
      try {
        node.stop(0);
      } catch (_e) {
        // Ignore already-stopped nodes
      }
      try {
        node.disconnect();
      } catch (_e) {
        // Ignore
      }
    });
    activeNodes.clear();
  }

  function playPhrasePreview(phrase, { withBacking = true, tempoScale = 1, onNoteActive, onComplete } = {}) {
    stopAll();
    const scaledTempo = Math.max(45, Math.round(phrase.tempo * tempoScale));
    const scaledPhrase = { ...phrase, tempo: scaledTempo };
    const secPerBeat = 60 / scaledTempo;
    const totalBeats = scaledPhrase.bars.length * 4;
    const totalSec = totalBeats * secPerBeat;

    const ctx = silentMode ? null : ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.06 : performance.now() / 1000 + 0.06;
    isRunning = true;

    if (useAudioClock) {
      scaledPhrase.bars.forEach((bar, bIdx) => {
        const barStart = startClock + bIdx * 4 * secPerBeat;
        if (withBacking && bar.chord) {
          playConcertChord(bar.chord, barStart, 3.8 * secPerBeat);
        }
        for (let b = 0; b < 4; b += 1) {
          const bt = barStart + b * secPerBeat;
          if (b === 1 || b === 3) {
            playHiHatChick(bt);
          }
          playRideCymbal(bt, b === 0 || b === 2);
        }
      });

      const bars = scaledPhrase.bars;
      for (let b = 0; b < bars.length; b += 1) {
        const events = bars[b].events;
        for (let e = 0; e < events.length; e += 1) {
          const ev = events[e];
          if (ev.isRest || ev.tiedFromPrev || !ev.note) continue;

          const startSec = beatToSeconds(b, ev.beat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO);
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
          const endSec = beatToSeconds(endBar, endBeat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO);
          playTrumpetNote(ev.note.concertMidi, startClock + startSec, Math.max(0.08, endSec - startSec) * 0.94, 0.44);
        }
      }
    }

    const noteTimeline = [];
    scaledPhrase.bars.forEach((bar, bIdx) => {
      bar.events.forEach((ev) => {
        if (ev.isRest || !ev.note) return;
        const onset = beatToSeconds(bIdx, ev.beat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO);
        noteTimeline.push({ id: ev.id, barIndex: bIdx, beat: ev.beat, onset });
      });
    });

    function tick() {
      if (!isRunning) return;
      const now = useAudioClock ? getOutputClockTime(ctx) : performance.now() / 1000;
      const elapsed = now - startClock;

      if (elapsed >= totalSec + 0.12) {
        isRunning = false;
        if (onNoteActive) onNoteActive(null, null);
        if (onComplete) onComplete();
        return;
      }

      if (elapsed >= 0) {
        const beatPos = elapsed / secPerBeat;
        const barIndex = Math.min(scaledPhrase.bars.length - 1, Math.floor(beatPos / 4));
        const beat = beatPos - barIndex * 4;
        let activeId = null;
        for (let i = noteTimeline.length - 1; i >= 0; i -= 1) {
          if (elapsed >= noteTimeline[i].onset) {
            activeId = noteTimeline[i].id;
            break;
          }
        }
        if (onNoteActive) onNoteActive(activeId, { barIndex, beat });
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  function playStartingHint(phrase) {
    stopAll();
    const ctx = silentMode ? null : ensureContext();
    if (!ctx || silentMode) return;
    const now = ctx.currentTime + 0.03;
    const firstBar = phrase.bars[0];
    if (firstBar && firstBar.chord) {
      playConcertChord(firstBar.chord, now, 1.3);
    }
    const firstNoteEv = phrase.bars.flatMap((b) => b.events).find((e) => !e.isRest && e.note);
    if (firstNoteEv && firstNoteEv.note) {
      playTrumpetNote(firstNoteEv.note.concertMidi, now + 0.25, 0.9, 0.44);
    }
  }

  function startSwingTapTransport(phrase, {
    playMelodyGuide = false,
    onFrame,
    onComplete,
  } = {}) {
    stopAll();
    const tempo = phrase.tempo;
    const secPerBeat = 60 / tempo;
    const countInBeats = 4;
    const phraseBeats = phrase.bars.length * 4;
    const totalBeats = countInBeats + phraseBeats;

    const ctx = silentMode ? null : ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.12 : performance.now() / 1000 + 0.12;
    const phraseStartClock = startClock + countInBeats * secPerBeat;

    isRunning = true;

    let nextBeatToSchedule = 0;
    const scheduleAheadSec = 0.14;

    function scheduleBeat(globalBeat) {
      if (!useAudioClock) return;
      const t = startClock + globalBeat * secPerBeat;
      if (globalBeat < countInBeats) {
        playWoodClick(t, globalBeat === 0 || globalBeat === 2);
        return;
      }

      const phraseBeat = globalBeat - countInBeats;
      const barIdx = Math.floor(phraseBeat / 4);
      const beatInBar = phraseBeat % 4;

      if (beatInBar === 0 && phrase.bars[barIdx] && phrase.bars[barIdx].chord) {
        playConcertChord(phrase.bars[barIdx].chord, t, 3.8 * secPerBeat);
      }

      if (phrase.feel === 'swing') {
        playRideCymbal(t, beatInBar === 0 || beatInBar === 2);
        if (beatInBar === 1 || beatInBar === 3) {
          playHiHatChick(t);
          playRideCymbal(t + DEFAULT_SWING_RATIO * secPerBeat, false);
        }
      } else {
        playWoodClick(t, beatInBar === 0);
      }

      if (playMelodyGuide && beatInBar === 0 && phrase.bars[barIdx]) {
        const events = phrase.bars[barIdx].events;
        events.forEach((ev) => {
          if (ev.isRest || ev.tiedFromPrev || !ev.note) return;
          const evSec = beatToSeconds(0, ev.beat, tempo, phrase.feel, DEFAULT_SWING_RATIO);
          playTrumpetNote(ev.note.concertMidi, t + evSec, Math.max(0.1, ev.duration * secPerBeat * 0.9), 0.34);
        });
      }
    }

    if (useAudioClock) {
      lookaheadTimer = setInterval(() => {
        if (!isRunning) return;
        const horizon = ctx.currentTime + scheduleAheadSec;
        while (nextBeatToSchedule < totalBeats) {
          const beatTime = startClock + nextBeatToSchedule * secPerBeat;
          if (beatTime > horizon) break;
          scheduleBeat(nextBeatToSchedule);
          nextBeatToSchedule += 1;
        }
      }, 25);
    }

    function getElapsedPhraseSec(eventTimeStampMs = null) {
      const clockSec = useAudioClock
        ? getOutputClockTime(ctx, eventTimeStampMs)
        : normalizeEventTimeStamp(eventTimeStampMs) / 1000;
      return clockSec - phraseStartClock;
    }

    function frameLoop() {
      if (!isRunning) return;
      const now = useAudioClock ? getOutputClockTime(ctx) : performance.now() / 1000;
      const fromStart = now - startClock;
      const totalDurationSec = totalBeats * secPerBeat;

      if (fromStart >= totalDurationSec + 0.18) {
        isRunning = false;
        if (lookaheadTimer !== null) {
          clearInterval(lookaheadTimer);
          lookaheadTimer = null;
        }
        if (onComplete) onComplete();
        return;
      }

      const elapsedPhraseSec = now - phraseStartClock;
      const isCountIn = elapsedPhraseSec < 0;
      const countInBeat = isCountIn ? Math.max(1, Math.min(4, Math.floor(Math.max(0, fromStart) / secPerBeat) + 1)) : 4;
      const phraseBeatFloat = Math.max(0, elapsedPhraseSec / secPerBeat);
      const barIndex = Math.min(phrase.bars.length - 1, Math.floor(phraseBeatFloat / 4));
      const beatInBar = Math.min(4, phraseBeatFloat - barIndex * 4);

      if (onFrame) {
        onFrame({
          isCountIn,
          countInBeat,
          barIndex,
          beatInBar,
          elapsedPhraseSec,
          progressRatio: Math.max(0, Math.min(1, fromStart / totalDurationSec)),
        });
      }

      rafId = requestAnimationFrame(frameLoop);
    }

    rafId = requestAnimationFrame(frameLoop);

    return {
      getElapsedPhraseSec,
    };
  }

  function startCalibrationMetronome({ beats = 8, bpm = 100, onBeat, onComplete } = {}) {
    stopAll();
    const secPerBeat = 60 / bpm;
    const ctx = ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.15 : performance.now() / 1000 + 0.15;

    isRunning = true;
    let nextBeat = 0;

    if (useAudioClock) {
      lookaheadTimer = setInterval(() => {
        if (!isRunning) return;
        const horizon = ctx.currentTime + 0.14;
        while (nextBeat < beats) {
          const bt = startClock + nextBeat * secPerBeat;
          if (bt > horizon) break;
          playWoodClick(bt, nextBeat % 4 === 0);
          nextBeat += 1;
        }
      }, 25);
    }

    let lastNotifiedBeat = -1;
    function tick() {
      if (!isRunning) return;
      const now = useAudioClock ? getOutputClockTime(ctx) : performance.now() / 1000;
      const elapsed = now - startClock;
      if (elapsed >= beats * secPerBeat + 0.25) {
        isRunning = false;
        if (lookaheadTimer !== null) {
          clearInterval(lookaheadTimer);
          lookaheadTimer = null;
        }
        if (onComplete) onComplete();
        return;
      }

      if (elapsed >= 0) {
        const curBeat = Math.min(beats - 1, Math.floor(elapsed / secPerBeat));
        if (curBeat !== lastNotifiedBeat) {
          lastNotifiedBeat = curBeat;
          if (onBeat) onBeat(curBeat + 1, beats);
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return {
      getBeatOffsetMs(eventTimeStampMs = null) {
        const tapClock = useAudioClock
          ? getOutputClockTime(ctx, eventTimeStampMs)
          : normalizeEventTimeStamp(eventTimeStampMs) / 1000;
        let bestIdx = 0;
        let bestDiffSec = Infinity;
        for (let i = 0; i < beats; i += 1) {
          const expected = startClock + i * secPerBeat;
          const diff = tapClock - expected;
          if (Math.abs(diff) < Math.abs(bestDiffSec)) {
            bestDiffSec = diff;
            bestIdx = i;
          }
        }
        return {
          beatIndex: bestIdx,
          offsetMs: Math.round(bestDiffSec * 1000),
        };
      },
    };
  }

  return {
    setSilent,
    isSilent,
    setTapSoundEnabled,
    playTapClick,
    startSustainedTrumpetNote,
    stopSustainedTrumpetNote,
    playStartingHint,
    playPhrasePreview,
    startSwingTapTransport,
    startCalibrationMetronome,
    stopAll,
    isRunning: () => isRunning,
  };
}
