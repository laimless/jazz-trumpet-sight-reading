// Web Audio API synthesizer, natural tap release, jazz trio backing, and endless transport.

import { DEFAULT_SWING_RATIO, beatToSeconds } from './grading.js';
import { buildWalkingBassBar } from './theory.js';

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
  let ambienceBus = null;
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

      // Subtle warm club room ambience (parallel delay + lowpass)
      try {
        const delay = audioCtx.createDelay(0.25);
        delay.delayTime.value = 0.085;
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1700;
        const wet = audioCtx.createGain();
        wet.gain.value = 0.14;
        ambienceBus = audioCtx.createGain();
        ambienceBus.gain.value = 1.0;
        ambienceBus.connect(delay);
        delay.connect(lp);
        lp.connect(wet);
        wet.connect(masterGain);
      } catch (_e) {
        ambienceBus = null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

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
      stopSustainedTrumpetNote(null, { immediate: true });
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

  function addAttackBreath(ctx, startTime, freq) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = ensureNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(4000, Math.max(1200, freq * 3.2)), startTime);
      bp.Q.setValueAtTime(1.4, startTime);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.032, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.024);

      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      src.start(startTime);
      src.stop(startTime + 0.03);
      trackNode(src, startTime + 0.04);
    } catch (_e) {
      // Ignore breath transient errors
    }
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

    // Subtle jazz vibrato on sustained notes
    let lfo = null;
    if (dur >= 0.32) {
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, startTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0, startTime);
      lfoGain.gain.linearRampToValueAtTime(3.2, startTime + 0.16);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(startTime);
      lfo.stop(startTime + dur + 0.04);
      trackNode(lfo, startTime + dur + 0.05);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.1, startTime);
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2100, freq * 2.7), startTime + dur * 0.78);

    const gain = ctx.createGain();
    const peak = Math.min(0.55, velocity);
    const attack = Math.min(0.026, dur * 0.25);
    const release = Math.min(0.11, dur * 0.35);
    const sustainEnd = Math.max(startTime + attack, startTime + dur - release);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + attack);
    gain.gain.setValueAtTime(peak * 0.85, sustainEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    if (ambienceBus) gain.connect(ambienceBus);

    addAttackBreath(ctx, startTime, freq);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.02);
    osc2.stop(startTime + dur + 0.02);

    trackNode(osc1, startTime + dur + 0.03);
    trackNode(osc2, startTime + dur + 0.03);
  }

  function releaseSustainedVoice(voice, releaseSec = 0.14) {
    if (!voice || voice.released) return;
    voice.released = true;
    if (voice.releaseTimer) {
      clearTimeout(voice.releaseTimer);
      voice.releaseTimer = null;
    }
    if (voice.pendingReleaseTimer) {
      clearTimeout(voice.pendingReleaseTimer);
      voice.pendingReleaseTimer = null;
    }
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    try {
      const curGain = Math.max(0.0001, voice.gain.gain.value);
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(curGain, now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + releaseSec);
    } catch (_e) {
      // Ignore gain scheduling errors
    }
    const stopAt = now + releaseSec + 0.025;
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
    if (voice.lfo) {
      try {
        voice.lfo.stop(stopAt);
      } catch (_e) {
        // Ignore
      }
    }
  }

  function startSustainedTrumpetNote(concertMidi, pointerId = 'default', velocity = 0.48, options = {}) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const minDurationSec = Math.max(0.16, Math.min(1.2, options.minDurationSec ?? 0.24));

    if (sustainedVoice) {
      releaseSustainedVoice(sustainedVoice, 0.025);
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

    let lfo = null;
    try {
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0, now);
      lfoGain.gain.linearRampToValueAtTime(3.2, now + 0.22);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(now);
      activeNodes.add(lfo);
      lfo.onended = () => activeNodes.delete(lfo);
    } catch (_e) {
      lfo = null;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.2, now);
    filter.frequency.setValueAtTime(Math.min(3500, freq * 5.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2200, freq * 2.9), now + 0.16);

    const gain = ctx.createGain();
    const peak = Math.min(0.56, velocity);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.02);
    gain.gain.linearRampToValueAtTime(peak * 0.84, now + 0.11);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    if (ambienceBus) gain.connect(ambienceBus);

    addAttackBreath(ctx, now, freq);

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
      lfo,
      filter,
      gain,
      startTime: now,
      minEndTime: now + minDurationSec,
      released: false,
      releaseTimer: null,
      pendingReleaseTimer: null,
    };

    voice.releaseTimer = setTimeout(() => {
      if (sustainedVoice === voice) {
        sustainedVoice = null;
        releaseSustainedVoice(voice, 0.14);
      }
    }, 6000);

    sustainedVoice = voice;
  }

  function stopSustainedTrumpetNote(pointerId = null, options = {}) {
    if (!sustainedVoice) return;
    if (pointerId !== null && sustainedVoice.pointerId !== pointerId) return;
    const voice = sustainedVoice;
    const immediate = Boolean(options.immediate);

    if (immediate || !audioCtx) {
      sustainedVoice = null;
      releaseSustainedVoice(voice, 0.035);
      return;
    }

    const now = audioCtx.currentTime;
    const remainingSec = voice.minEndTime - now;
    if (remainingSec > 0.015) {
      if (!voice.pendingReleaseTimer) {
        voice.pendingReleaseTimer = setTimeout(() => {
          if (sustainedVoice === voice) {
            sustainedVoice = null;
          }
          releaseSustainedVoice(voice, 0.14);
        }, Math.round(remainingSec * 1000));
      }
      return;
    }

    sustainedVoice = null;
    releaseSustainedVoice(voice, 0.14);
  }

  function playWalkingBassNote(concertMidi, startTime, durationSec) {
    if (silentMode) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const dur = Math.max(0.12, durationSec);
    const freq = midiToFreq(concertMidi);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, startTime);
    filter.frequency.exponentialRampToValueAtTime(220, startTime + dur * 0.8);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.26, startTime + 0.014);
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

  function playCompingChord(concertChord, startTime, durationSec, velocity = 0.13) {
    if (silentMode || !concertChord) return;
    const voicing = concertChord.shellVoicing || concertChord.concertVoicing;
    if (!voicing || voicing.length === 0) return;
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;

    const dur = Math.max(0.14, durationSec);
    const perNoteGain = velocity / Math.max(1, voicing.length / 2);

    voicing.forEach((midi) => {
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1550, startTime);
      filter.frequency.exponentialRampToValueAtTime(850, startTime + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(perNoteGain, startTime + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      if (ambienceBus) gain.connect(ambienceBus);

      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
      trackNode(osc, startTime + dur + 0.03);
    });
  }

  function playConcertChord(concertChord, startTime, durationSec) {
    playCompingChord(concertChord, startTime, durationSec, 0.14);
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
    gain.gain.setValueAtTime(accent ? 0.13 : 0.075, startTime);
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
    gain.gain.setValueAtTime(0.17, startTime);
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

  function scheduleBarBacking(bar, nextBar, barStartClock, secPerBeat, feel, beatsPerBar) {
    if (!bar) return;
    const chord = bar.chord;
    const nextChord = nextBar ? nextBar.chord : null;

    // Walking bass (1 note per beat)
    const bassNotes = buildWalkingBassBar(chord, nextChord, beatsPerBar);
    for (let b = 0; b < beatsPerBar; b += 1) {
      const bt = barStartClock + b * secPerBeat;
      if (bassNotes[b]) {
        playWalkingBassNote(bassNotes[b], bt, secPerBeat * 0.9);
      }

      if (feel === 'swing') {
        if (beatsPerBar === 3) {
          playRideCymbal(bt, b === 0);
          if (b === 1) playHiHatChick(bt);
          if (b === 2) playRideCymbal(bt + DEFAULT_SWING_RATIO * secPerBeat, false);
        } else {
          playRideCymbal(bt, b === 0 || b === 2);
          if (b === 1 || b === 3) {
            playHiHatChick(bt);
            playRideCymbal(bt + DEFAULT_SWING_RATIO * secPerBeat, false);
          }
        }
      } else {
        playWoodClick(bt, b === 0);
        if (b === 1 || (beatsPerBar === 4 && b === 3)) {
          playHiHatChick(bt);
        }
      }
    }

    // Syncopated Jazz Piano Comping
    if (chord) {
      if (feel === 'swing') {
        if (beatsPerBar === 3) {
          playCompingChord(chord, barStartClock, 0.85 * secPerBeat, 0.11);
          playCompingChord(chord, barStartClock + (1 + DEFAULT_SWING_RATIO) * secPerBeat, 0.95 * secPerBeat, 0.09);
        } else {
          // Classic Charleston comping (beat 1 + and-of-2)
          playCompingChord(chord, barStartClock, 0.85 * secPerBeat, 0.12);
          playCompingChord(chord, barStartClock + (1 + DEFAULT_SWING_RATIO) * secPerBeat, 1.15 * secPerBeat, 0.1);
        }
      } else {
        // Bossa/Straight syncopated comping
        playCompingChord(chord, barStartClock, 0.9 * secPerBeat, 0.11);
        playCompingChord(chord, barStartClock + 1.5 * secPerBeat, 0.9 * secPerBeat, 0.09);
        if (beatsPerBar === 4) {
          playCompingChord(chord, barStartClock + 3.0 * secPerBeat, 0.65 * secPerBeat, 0.08);
        }
      }
    }
  }

  function stopAll() {
    isRunning = false;
    stopSustainedTrumpetNote(null, { immediate: true });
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
    const beatsPerBar = phrase.beatsPerBar || 4;
    const scaledPhrase = { ...phrase, tempo: scaledTempo, beatsPerBar };
    const secPerBeat = 60 / scaledTempo;
    const totalBeats = scaledPhrase.bars.length * beatsPerBar;
    const totalSec = totalBeats * secPerBeat;

    const ctx = silentMode ? null : ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.06 : performance.now() / 1000 + 0.06;
    isRunning = true;

    if (useAudioClock) {
      scaledPhrase.bars.forEach((bar, bIdx) => {
        const barStart = startClock + bIdx * beatsPerBar * secPerBeat;
        if (withBacking) {
          const nextBar = bIdx + 1 < scaledPhrase.bars.length ? scaledPhrase.bars[bIdx + 1] : null;
          scheduleBarBacking(bar, nextBar, barStart, secPerBeat, scaledPhrase.feel, beatsPerBar);
        }
      });

      const bars = scaledPhrase.bars;
      for (let b = 0; b < bars.length; b += 1) {
        const events = bars[b].events;
        for (let e = 0; e < events.length; e += 1) {
          const ev = events[e];
          if (ev.isRest || ev.tiedFromPrev || !ev.note) continue;

          const startSec = beatToSeconds(b, ev.beat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO, beatsPerBar);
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
          const endSec = beatToSeconds(endBar, endBeat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO, beatsPerBar);
          playTrumpetNote(ev.note.concertMidi, startClock + startSec, Math.max(0.08, endSec - startSec) * 0.94, 0.44);
        }
      }
    }

    const noteTimeline = [];
    scaledPhrase.bars.forEach((bar, bIdx) => {
      bar.events.forEach((ev) => {
        if (ev.isRest || !ev.note) return;
        const onset = beatToSeconds(bIdx, ev.beat, scaledTempo, scaledPhrase.feel, DEFAULT_SWING_RATIO, beatsPerBar);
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
        const barIndex = Math.min(scaledPhrase.bars.length - 1, Math.floor(beatPos / beatsPerBar));
        const beat = beatPos - barIndex * beatsPerBar;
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
    const beatsPerBar = phrase.beatsPerBar || 4;
    const secPerBeat = 60 / tempo;
    const countInBeats = beatsPerBar;
    const phraseBeats = phrase.bars.length * beatsPerBar;
    const totalBeats = countInBeats + phraseBeats;

    const ctx = silentMode ? null : ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.12 : performance.now() / 1000 + 0.12;
    const phraseStartClock = startClock + countInBeats * secPerBeat;

    isRunning = true;

    let nextBeatToSchedule = 0;
    const scheduleAheadSec = 0.16;
    const scheduledBars = new Set();

    function scheduleBeat(globalBeat) {
      if (!useAudioClock) return;
      const t = startClock + globalBeat * secPerBeat;
      if (globalBeat < countInBeats) {
        playWoodClick(t, globalBeat === 0 || (beatsPerBar === 4 && globalBeat === 2));
        return;
      }

      const phraseBeat = globalBeat - countInBeats;
      const barIdx = Math.floor(phraseBeat / beatsPerBar);
      const beatInBar = phraseBeat % beatsPerBar;

      if (beatInBar === 0 && !scheduledBars.has(barIdx)) {
        scheduledBars.add(barIdx);
        const curBar = phrase.bars[barIdx];
        const nextBar = barIdx + 1 < phrase.bars.length ? phrase.bars[barIdx + 1] : null;
        scheduleBarBacking(curBar, nextBar, t, secPerBeat, phrase.feel, beatsPerBar);

        if (playMelodyGuide && curBar) {
          curBar.events.forEach((ev) => {
            if (ev.isRest || ev.tiedFromPrev || !ev.note) return;
            const evSec = beatToSeconds(0, ev.beat, tempo, phrase.feel, DEFAULT_SWING_RATIO, beatsPerBar);
            playTrumpetNote(ev.note.concertMidi, t + evSec, Math.max(0.1, ev.duration * secPerBeat * 0.9), 0.34);
          });
        }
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
      const countInBeat = isCountIn ? Math.max(1, Math.min(countInBeats, Math.floor(Math.max(0, fromStart) / secPerBeat) + 1)) : countInBeats;
      const phraseBeatFloat = Math.max(0, elapsedPhraseSec / secPerBeat);
      const barIndex = Math.min(phrase.bars.length - 1, Math.floor(phraseBeatFloat / beatsPerBar));
      const beatInBar = Math.min(beatsPerBar, phraseBeatFloat - barIndex * beatsPerBar);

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

  function startEndlessTapTransport({
    tempo = 100,
    feel = 'swing',
    beatsPerBar = 4,
    getBarByIndex,
    onFrame,
  } = {}) {
    stopAll();
    const secPerBeat = 60 / tempo;
    const countInBeats = beatsPerBar;
    const ctx = silentMode ? null : ensureContext();
    const useAudioClock = Boolean(ctx && !silentMode);
    const startClock = useAudioClock ? ctx.currentTime + 0.12 : performance.now() / 1000 + 0.12;
    const phraseStartClock = startClock + countInBeats * secPerBeat;

    isRunning = true;
    let nextBeatToSchedule = 0;
    const scheduleAheadSec = 0.2;
    const scheduledBars = new Set();

    function scheduleBeat(globalBeat) {
      if (!useAudioClock) return;
      const t = startClock + globalBeat * secPerBeat;
      if (globalBeat < countInBeats) {
        playWoodClick(t, globalBeat === 0 || (beatsPerBar === 4 && globalBeat === 2));
        return;
      }

      const phraseBeat = globalBeat - countInBeats;
      const barIdx = Math.floor(phraseBeat / beatsPerBar);
      const beatInBar = phraseBeat % beatsPerBar;

      if (beatInBar === 0 && !scheduledBars.has(barIdx)) {
        scheduledBars.add(barIdx);
        const curBar = getBarByIndex ? getBarByIndex(barIdx) : null;
        const nextBar = getBarByIndex ? getBarByIndex(barIdx + 1) : null;
        scheduleBarBacking(curBar, nextBar, t, secPerBeat, feel, beatsPerBar);
      }
    }

    if (useAudioClock) {
      lookaheadTimer = setInterval(() => {
        if (!isRunning) return;
        const horizon = ctx.currentTime + scheduleAheadSec;
        while (true) {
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
      const elapsedPhraseSec = now - phraseStartClock;
      const isCountIn = elapsedPhraseSec < 0;
      const countInBeat = isCountIn ? Math.max(1, Math.min(countInBeats, Math.floor(Math.max(0, fromStart) / secPerBeat) + 1)) : countInBeats;
      const phraseBeatFloat = Math.max(0, elapsedPhraseSec / secPerBeat);
      const barIndex = Math.floor(phraseBeatFloat / beatsPerBar);
      const beatInBar = Math.min(beatsPerBar, phraseBeatFloat - barIndex * beatsPerBar);

      if (onFrame) {
        onFrame({
          isCountIn,
          countInBeat,
          barIndex,
          beatInBar,
          elapsedPhraseSec,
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
    startEndlessTapTransport,
    startCalibrationMetronome,
    stopAll,
    isRunning: () => isRunning,
  };
}
