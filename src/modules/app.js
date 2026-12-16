// Main UI controller for Jazz Trumpet Sight-Reading Trainer (Swing Tap & Flash Score).

import { ALL_KEY_IDS, KEYS, getKeyDef, pickKeyId } from './theory.js';
import { clonePhraseWithTempo, generateFlashPhrase, generateSwingTapPhrase } from './patterns.js';
import { extractTargetOnsets, findNearestTargetPitch, judgeTap, summarizeTapResults } from './grading.js';
import {
  appendSvgJudgment,
  getStaffLayout,
  renderPhraseSvg,
  setSvgActiveNote,
  setSvgLookAheadBar,
  updateSvgPlayhead,
} from './staffSvg.js';
import { createAudioEngine } from './audio.js';
import {
  getWeakKeys,
  loadAppState,
  recordFlashResult,
  recordTapResult,
  resetAppStats,
  saveAppState,
} from './storage.js';

export function initSightReadingApp() {
  function getTapFeedbackMode() {
    const mode = state.settings.tapFeedbackMode;
    if (mode === 'trumpet' || mode === 'click' || mode === 'off') return mode;
    return state.settings.tapSoundEnabled === false ? 'off' : 'trumpet';
  }

  const state = loadAppState();
  const audio = createAudioEngine();
  audio.setSilent(state.settings.silentMode);
  audio.setTapSoundEnabled(getTapFeedbackMode() === 'click');

  // DOM References
  const btnSilentToggle = document.getElementById('btnSilentToggle');
  const btnOpenStats = document.getElementById('btnOpenStats');
  const tabBtnTap = document.getElementById('tabBtnTap');
  const tabBtnFlash = document.getElementById('tabBtnFlash');
  const panelTap = document.getElementById('panelTap');
  const panelFlash = document.getElementById('panelFlash');

  // Swing Tap DOM
  const selTapKey = document.getElementById('selTapKey');
  const rngTapTempo = document.getElementById('rngTapTempo');
  const lblTapTempo = document.getElementById('lblTapTempo');
  const btnTapLookAhead = document.getElementById('btnTapLookAhead');
  const btnToggleChords = document.getElementById('btnToggleChords');
  const btnToggleTapSound = document.getElementById('btnToggleTapSound');
  const lblTapKeyHint = document.getElementById('lblTapKeyHint');
  const lblTapPhase = document.getElementById('lblTapPhase');
  const btnTapStopTop = document.getElementById('btnTapStopTop');
  const barTapProgress = document.getElementById('barTapProgress');
  const tapStaffContainer = document.getElementById('tapStaffContainer');
  const tapLiveToast = document.getElementById('tapLiveToast');
  const tapIdleControls = document.getElementById('tapIdleControls');
  const tapRunningControls = document.getElementById('tapRunningControls');
  const tapPreviewControls = document.getElementById('tapPreviewControls');
  const btnTapStart = document.getElementById('btnTapStart');
  const btnTapNew = document.getElementById('btnTapNew');
  const btnTapListen = document.getElementById('btnTapListen');
  const btnTapPad = document.getElementById('btnTapPad');
  const btnTapStop = document.getElementById('btnTapStop');
  const btnTapPreviewStop = document.getElementById('btnTapPreviewStop');
  const tapResultCard = document.getElementById('tapResultCard');
  const lblResultAccuracy = document.getElementById('lblResultAccuracy');
  const lblResultTendency = document.getElementById('lblResultTendency');
  const lblResultCounts = document.getElementById('lblResultCounts');
  const btnResultListen = document.getElementById('btnResultListen');
  const btnResultRetry = document.getElementById('btnResultRetry');
  const btnResultNext = document.getElementById('btnResultNext');
  const beatDots = Array.from(document.querySelectorAll('.beat-dot'));

  // Flash Score DOM
  const selFlashDuration = document.getElementById('selFlashDuration');
  const selFlashKey = document.getElementById('selFlashKey');
  const selFlashSession = document.getElementById('selFlashSession');
  const lblFlashProgress = document.getElementById('lblFlashProgress');
  const lblFlashKeyBadge = document.getElementById('lblFlashKeyBadge');
  const btnFlashStopSession = document.getElementById('btnFlashStopSession');
  const barFlashSessionProgress = document.getElementById('barFlashSessionProgress');
  const flashTimerWrap = document.getElementById('flashTimerWrap');
  const lblFlashTimerText = document.getElementById('lblFlashTimerText');
  const btnFlashHideNow = document.getElementById('btnFlashHideNow');
  const barFlashCountdown = document.getElementById('barFlashCountdown');
  const flashStaffContainer = document.getElementById('flashStaffContainer');
  const flashHiddenActions = document.getElementById('flashHiddenActions');
  const btnFlashPeek = document.getElementById('btnFlashPeek');
  const btnFlashStartNoteHidden = document.getElementById('btnFlashStartNoteHidden');
  const flashPreRevealControls = document.getElementById('flashPreRevealControls');
  const btnFlashHintAudio = document.getElementById('btnFlashHintAudio');
  const btnFlashReveal = document.getElementById('btnFlashReveal');
  const flashPostRevealControls = document.getElementById('flashPostRevealControls');
  const btnFlashPlayNormal = document.getElementById('btnFlashPlayNormal');
  const btnFlashPlaySlow = document.getElementById('btnFlashPlaySlow');
  const btnFlashAudioStop = document.getElementById('btnFlashAudioStop');
  const btnRateGood = document.getElementById('btnRateGood');
  const btnRateAlmost = document.getElementById('btnRateAlmost');
  const btnRateRetry = document.getElementById('btnRateRetry');
  const flashSessionDone = document.getElementById('flashSessionDone');
  const lblFlashSessionSummary = document.getElementById('lblFlashSessionSummary');
  const lblFlashSessionBreakdown = document.getElementById('lblFlashSessionBreakdown');
  const btnFlashRestartSession = document.getElementById('btnFlashRestartSession');
  const btnFlashReviewQueue = document.getElementById('btnFlashReviewQueue');

  // Modal & Calibration DOM
  const modalStats = document.getElementById('modalStats');
  const btnCloseStats = document.getElementById('btnCloseStats');
  const kpiToday = document.getElementById('kpiToday');
  const kpiTotal = document.getElementById('kpiTotal');
  const kpiStreak = document.getElementById('kpiStreak');
  const statsTapBest = document.getElementById('statsTapBest');
  const statsFlashKeys = document.getElementById('statsFlashKeys');
  const btnPracticeWeakKey = document.getElementById('btnPracticeWeakKey');
  const rngLatencyOffset = document.getElementById('rngLatencyOffset');
  const lblLatencyOffset = document.getElementById('lblLatencyOffset');
  const btnCalibStart = document.getElementById('btnCalibStart');
  const calibPanel = document.getElementById('calibPanel');
  const lblCalibStatus = document.getElementById('lblCalibStatus');
  const btnCalibStop = document.getElementById('btnCalibStop');
  const btnCalibTap = document.getElementById('btnCalibTap');
  const btnResetStats = document.getElementById('btnResetStats');
  const lblPwaStatus = document.getElementById('lblPwaStatus');
  const btnInstallPwa = document.getElementById('btnInstallPwa');

  // Runtime State
  let tapPhrase = null;
  let tapLayout = null;
  let tapStatus = 'idle'; // 'idle' | 'running' | 'preview' | 'done'
  let tapTransport = null;
  let tapTargets = [];
  let tapJudgments = {};
  let tapExtraCount = 0;
  let tapToastTimer = null;

  let flashPhrase = null;
  let flashLayout = null;
  let flashState = 'viewing'; // 'viewing' | 'hidden' | 'revealed' | 'sessionDone'
  let flashTimerId = null;
  let flashDeadlineMs = 0;
  let flashSessionIndex = 1;
  let flashSessionCounts = { good: 0, almost: 0, retry: 0 };
  let flashActiveEventId = null;

  const activeTapPointers = new Set();

  let calibSession = null;
  let calibOffsets = [];
  let calibSeenBeats = new Set();

  let flashReviewMode = false;

  function populateKeySelectors() {
    const commonGroups = [
      { value: 'staple', label: '定番4キー (B♭/F/E♭/C)' },
      { value: 'flat', label: 'フラット系 (B♭〜B)' },
      { value: 'all12', label: '全12キー ランダム' },
    ];
    const individualKeys = ALL_KEY_IDS.map((id) => ({
      value: id,
      label: KEYS[id].label,
    }));

    const tapOptions = [...commonGroups, ...individualKeys];
    selTapKey.innerHTML = tapOptions
      .map((o) => `<option value="${o.value}">${o.label}</option>`)
      .join('');

    const flashOptions = [
      ...commonGroups,
      { value: 'weak', label: '🎯 苦手キー重点' },
      ...individualKeys,
    ];
    selFlashKey.innerHTML = flashOptions
      .map((o) => `<option value="${o.value}">${o.label}</option>`)
      .join('');
  }

  function stopCalibration() {
    if (calibSession) {
      audio.stopAll();
      calibSession = null;
    }
    calibOffsets = [];
    calibSeenBeats = new Set();
    if (calibPanel) calibPanel.classList.add('hidden');
  }

  function releaseAllHeldTaps() {
    activeTapPointers.clear();
    if (btnTapPad) btnTapPad.classList.remove('pressed');
    audio.stopSustainedTrumpetNote(null);
  }

  function stopAllTimersAndAudio() {
    releaseAllHeldTaps();
    audio.stopAll();
    calibSession = null;
    if (calibPanel) calibPanel.classList.add('hidden');
    if (flashTimerId !== null) {
      clearInterval(flashTimerId);
      flashTimerId = null;
    }
    if (tapToastTimer !== null) {
      clearTimeout(tapToastTimer);
      tapToastTimer = null;
    }
    tapTransport = null;
  }

  function updateSilentToggleUi() {
    const isSilent = state.settings.silentMode;
    btnSilentToggle.textContent = isSilent ? '🔇 無音モード' : '🔊 音あり';
    btnSilentToggle.setAttribute('aria-pressed', String(isSilent));
    btnSilentToggle.classList.toggle('is-silent', isSilent);
  }

  function updateBeatDots(activeBeat1To4) {
    beatDots.forEach((dot) => {
      const b = Number(dot.dataset.beat);
      dot.classList.toggle('lit', b === activeBeat1To4);
    });
  }

  function showTapToast(grade, badge, diffMs) {
    const labelMap = {
      perfect: '◎ Perfect',
      good: '○ Good',
      early: `早 ${diffMs}ms`,
      late: `遅 +${diffMs}ms`,
      extra: '余分タップ',
    };
    tapLiveToast.textContent = labelMap[grade] || badge;
    tapLiveToast.className = `tap-toast show grade-${grade}`;
    if (tapToastTimer !== null) clearTimeout(tapToastTimer);
    tapToastTimer = setTimeout(() => {
      tapLiveToast.className = 'tap-toast';
    }, 450);
  }

  function renderTapStaff(opts = {}) {
    if (!tapPhrase) return;
    const renderOpts = {
      showChords: state.settings.showChords,
      showJudgmentSpace: true,
      judgments: opts.showJudgments ? tapJudgments : null,
      hiddenBarIndex: opts.hiddenBarIndex ?? null,
      playhead: opts.playhead ?? null,
      activeEventId: opts.activeEventId ?? null,
    };
    tapLayout = getStaffLayout(tapPhrase, renderOpts);
    tapStaffContainer.innerHTML = renderPhraseSvg(tapPhrase, renderOpts);
  }

  function syncTapSettingsUi() {
    const s = state.settings;
    document.querySelectorAll('[data-tap-level]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.tapLevel) === s.tapLevel);
    });
    document.querySelectorAll('[data-tap-bars]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.tapBars) === s.tapBars);
    });
    document.querySelectorAll('[data-tap-feel]').forEach((el) => {
      el.classList.toggle('active', el.dataset.tapFeel === s.tapFeel);
    });
    selTapKey.value = s.tapKeySelection;
    rngTapTempo.value = String(s.tapTempo);
    lblTapTempo.textContent = String(s.tapTempo);
    btnTapLookAhead.classList.toggle('active', s.tapLookAhead);
    btnTapLookAhead.setAttribute('aria-pressed', String(s.tapLookAhead));
    btnToggleChords.classList.toggle('active', s.showChords);
    btnToggleChords.setAttribute('aria-pressed', String(s.showChords));
    if (btnToggleTapSound) {
      const mode = getTapFeedbackMode();
      const isActive = mode !== 'off';
      btnToggleTapSound.classList.toggle('active', isActive);
      btnToggleTapSound.setAttribute('aria-pressed', String(isActive));
      if (mode === 'trumpet') {
        btnToggleTapSound.textContent = '🎺 音符を鳴らす';
      } else if (mode === 'click') {
        btnToggleTapSound.textContent = '🔊 クリック音';
      } else {
        btnToggleTapSound.textContent = '🔇 タップ音OFF';
      }
    }
  }

  function setTapUiMode(mode) {
    tapStatus = mode;
    tapIdleControls.classList.toggle('hidden', mode !== 'idle' && mode !== 'done');
    tapRunningControls.classList.toggle('hidden', mode !== 'running');
    tapPreviewControls.classList.toggle('hidden', mode !== 'preview');
    btnTapStopTop.classList.toggle('hidden', mode !== 'running' && mode !== 'preview');
    tapResultCard.classList.toggle('hidden', mode !== 'done');
  }

  function createNewTapPhrase() {
    stopAllTimersAndAudio();
    const keyId = pickKeyId(state.settings.tapKeySelection, getWeakKeys(state.stats));
    tapPhrase = generateSwingTapPhrase({
      level: state.settings.tapLevel,
      barsCount: state.settings.tapBars,
      keyId,
      tempo: state.settings.tapTempo,
      feel: state.settings.tapFeel,
    });
    tapTargets = extractTargetOnsets(tapPhrase);
    tapJudgments = {};
    tapExtraCount = 0;

    const kDef = getKeyDef(tapPhrase.keyId);
    lblTapKeyHint.textContent = kDef.shortLabel;
    lblTapPhase.textContent = '待機中（スタートで4拍カウント）';
    barTapProgress.style.width = '0%';
    updateBeatDots(0);
    setTapUiMode('idle');
    renderTapStaff({ showJudgments: false });
  }

  function startSwingTapRun() {
    if (!tapPhrase) createNewTapPhrase();
    stopAllTimersAndAudio();
    tapPhrase = clonePhraseWithTempo(tapPhrase, state.settings.tapTempo);
    tapPhrase.feel = state.settings.tapFeel;
    tapTargets = extractTargetOnsets(tapPhrase);
    tapJudgments = {};
    tapExtraCount = 0;
    setTapUiMode('running');

    // Render SVG ONCE before starting transport; zero innerHTML during playback!
    renderTapStaff({ showJudgments: false, hiddenBarIndex: null, playhead: null });

    let lastPhaseText = '';
    let lastBeatDot = -1;
    let lastPct = -1;
    let lastHiddenBar = null;

    tapTransport = audio.startSwingTapTransport(tapPhrase, {
      playMelodyGuide: false,
      onFrame: (frame) => {
        const pct = Math.round(frame.progressRatio * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          barTapProgress.style.width = `${pct}%`;
        }

        if (frame.isCountIn) {
          const phaseStr = `カウントイン: ${frame.countInBeat} / 4`;
          if (phaseStr !== lastPhaseText) {
            lastPhaseText = phaseStr;
            lblTapPhase.textContent = phaseStr;
          }
          if (frame.countInBeat !== lastBeatDot) {
            lastBeatDot = frame.countInBeat;
            updateBeatDots(frame.countInBeat);
          }
          if (lastHiddenBar !== null) {
            lastHiddenBar = null;
            setSvgLookAheadBar(tapStaffContainer, null);
          }
          updateSvgPlayhead(tapStaffContainer, tapPhrase, tapLayout, null, 0);
        } else {
          const curBeat = Math.min(4, Math.floor(frame.beatInBar) + 1);
          const phaseStr = `演奏中: 小節 ${frame.barIndex + 1} / ${tapPhrase.bars.length}`;
          if (phaseStr !== lastPhaseText) {
            lastPhaseText = phaseStr;
            lblTapPhase.textContent = phaseStr;
          }
          if (curBeat !== lastBeatDot) {
            lastBeatDot = curBeat;
            updateBeatDots(curBeat);
          }
          const hideBar =
            state.settings.tapLookAhead && frame.barIndex < tapPhrase.bars.length - 1
              ? frame.barIndex
              : null;
          if (hideBar !== lastHiddenBar) {
            lastHiddenBar = hideBar;
            setSvgLookAheadBar(tapStaffContainer, hideBar);
          }
          updateSvgPlayhead(tapStaffContainer, tapPhrase, tapLayout, frame.barIndex, frame.beatInBar);
        }
      },
      onComplete: () => {
        finishSwingTapRun();
      },
    });
  }

  function finishSwingTapRun() {
    releaseAllHeldTaps();
    tapTransport = null;
    updateBeatDots(0);
    barTapProgress.style.width = '100%';
    lblTapPhase.textContent = '判定完了！';

    tapTargets.forEach((t) => {
      if (!tapJudgments[t.eventId]) {
        tapJudgments[t.eventId] = { grade: 'miss', badge: '×', diffMs: null };
      }
    });

    const summary = summarizeTapResults(tapTargets, tapJudgments, tapExtraCount);
    recordTapResult(state, {
      level: tapPhrase.level,
      accuracy: summary.accuracy,
      avgOffsetMs: summary.avgOffsetMs,
    });

    lblResultAccuracy.textContent = `${summary.accuracy}%`;
    lblResultTendency.textContent = summary.tendencyText;
    lblResultCounts.innerHTML = [
      `<span class="count-pill">◎ Perfect ${summary.counts.perfect}</span>`,
      `<span class="count-pill">○ Good ${summary.counts.good}</span>`,
      `<span class="count-pill">早 ${summary.counts.early} / 遅 ${summary.counts.late}</span>`,
      `<span class="count-pill">× Miss ${summary.counts.miss}</span>`,
      summary.counts.extra > 0 ? `<span class="count-pill">余分 ${summary.counts.extra}</span>` : '',
    ].join('');

    setTapUiMode('done');
    renderTapStaff({ showJudgments: true });
  }

  function stopSwingTapRun() {
    stopAllTimersAndAudio();
    updateBeatDots(0);
    barTapProgress.style.width = '0%';
    lblTapPhase.textContent = '途中停止しました';
    setTapUiMode('idle');
    renderTapStaff({ showJudgments: false });
  }

  function handleUserTapDown(eventTimeStampMs, pointerId = 'default') {
    if (tapStatus !== 'running' || !tapTransport) return;
    const tapSec = tapTransport.getElapsedPhraseSec(eventTimeStampMs);

    const result = judgeTap(tapSec, tapTargets, tapJudgments, state.settings.latencyOffsetMs);
    const mode = getTapFeedbackMode();
    if (mode === 'trumpet') {
      const concertMidi = findNearestTargetPitch(
        tapPhrase,
        tapTargets,
        tapSec,
        result.matched ? result.eventId : null,
        state.settings.latencyOffsetMs,
      );
      audio.startSustainedTrumpetNote(concertMidi, pointerId);
    } else if (mode === 'click') {
      audio.playTapClick();
    }

    activeTapPointers.add(pointerId);
    btnTapPad.classList.add('pressed');

    if (result.matched && result.eventId) {
      const entry = {
        grade: result.grade,
        badge: result.badge,
        diffMs: result.diffMs,
      };
      tapJudgments[result.eventId] = entry;
      appendSvgJudgment(tapStaffContainer, tapLayout, result.eventId, entry);
    } else {
      tapExtraCount += 1;
    }
    showTapToast(result.grade, result.badge, result.diffMs);
  }

  function handleUserTapUp(pointerId = 'default') {
    activeTapPointers.delete(pointerId);
    if (activeTapPointers.size === 0 && btnTapPad) {
      btnTapPad.classList.remove('pressed');
    }
    audio.stopSustainedTrumpetNote(pointerId);
  }

  function previewTapPhrase() {
    if (!tapPhrase) return;
    stopAllTimersAndAudio();
    const prevMode = tapStatus;
    setTapUiMode('preview');
    lblTapPhase.textContent = 'お手本を再生中…';
    const synced = clonePhraseWithTempo(tapPhrase, state.settings.tapTempo);
    synced.feel = state.settings.tapFeel;

    renderTapStaff({ showJudgments: prevMode === 'done' });
    let prevEvId = null;

    audio.playPhrasePreview(synced, {
      withBacking: true,
      tempoScale: 1,
      onNoteActive: (evId, ph) => {
        setSvgActiveNote(tapStaffContainer, prevEvId, evId);
        prevEvId = evId;
        if (ph) {
          updateSvgPlayhead(tapStaffContainer, synced, tapLayout, ph.barIndex, ph.beat);
        } else {
          updateSvgPlayhead(tapStaffContainer, synced, tapLayout, null, 0);
        }
      },
      onComplete: () => {
        setSvgActiveNote(tapStaffContainer, prevEvId, null);
        updateSvgPlayhead(tapStaffContainer, synced, tapLayout, null, 0);
        lblTapPhase.textContent = prevMode === 'done' ? '判定完了！' : '待機中';
        setTapUiMode(prevMode === 'done' ? 'done' : 'idle');
      },
    });
  }

  // =========================================================
  // TAB 2: FLASH SCORE LOGIC
  // =========================================================

  function syncFlashSettingsUi() {
    const s = state.settings;
    document.querySelectorAll('[data-flash-level]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.flashLevel) === s.flashLevel);
    });
    document.querySelectorAll('[data-flash-bars]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.flashBars) === s.flashBars);
    });
    selFlashDuration.value = String(s.flashDurationSec);
    selFlashKey.value = s.flashKeySelection;
    selFlashSession.value = String(s.flashSessionTarget);
  }

  function renderFlashStaff() {
    if (!flashPhrase) return;
    const renderOpts = {
      showChords: state.settings.showChords,
      showAnswers: flashState === 'revealed',
      hiddenAll: flashState === 'hidden',
      activeEventId: flashActiveEventId,
      playhead: null,
    };
    flashLayout = getStaffLayout(flashPhrase, renderOpts);
    flashStaffContainer.innerHTML = renderPhraseSvg(flashPhrase, renderOpts);
  }

  function updateFlashSessionHeader() {
    const target = state.settings.flashSessionTarget;
    if (flashReviewMode) {
      lblFlashProgress.textContent = `復習モード (${state.stats.reviewQueue.length}問)`;
      barFlashSessionProgress.style.width = '50%';
    } else if (target > 0) {
      lblFlashProgress.textContent = `進捗: ${Math.min(flashSessionIndex, target)} / ${target}問`;
      const pct = Math.round(((flashSessionIndex - 1) / target) * 100);
      barFlashSessionProgress.style.width = `${Math.min(100, pct)}%`;
    } else {
      lblFlashProgress.textContent = `フリー練習: ${flashSessionIndex}問目`;
      barFlashSessionProgress.style.width = '100%';
    }
    if (flashPhrase) {
      lblFlashKeyBadge.textContent = getKeyDef(flashPhrase.keyId).shortLabel;
    }
  }

  function setFlashUiState(nextState) {
    flashState = nextState;
    flashTimerWrap.classList.toggle('hidden', nextState !== 'viewing' || state.settings.flashDurationSec === 0);
    flashHiddenActions.classList.toggle('hidden', nextState !== 'hidden');
    flashPreRevealControls.classList.toggle('hidden', nextState !== 'viewing' && nextState !== 'hidden');
    flashPostRevealControls.classList.toggle('hidden', nextState !== 'revealed');
    flashSessionDone.classList.toggle('hidden', nextState !== 'sessionDone');
    renderFlashStaff();
  }

  function startFlashCountdown(seconds) {
    if (flashTimerId !== null) {
      clearInterval(flashTimerId);
      flashTimerId = null;
    }
    if (!seconds || seconds <= 0) {
      flashTimerWrap.classList.add('hidden');
      return;
    }
    const totalMs = seconds * 1000;
    flashDeadlineMs = Date.now() + totalMs;
    flashTimerWrap.classList.remove('hidden');

    flashTimerId = setInterval(() => {
      const remMs = flashDeadlineMs - Date.now();
      if (remMs <= 0) {
        clearInterval(flashTimerId);
        flashTimerId = null;
        setFlashUiState('hidden');
        return;
      }
      const ratio = Math.max(0, Math.min(100, (remMs / totalMs) * 100));
      barFlashCountdown.style.width = `${ratio.toFixed(1)}%`;
      lblFlashTimerText.textContent = `記憶中… 残り ${(remMs / 1000).toFixed(1)}秒`;
    }, 60);
  }

  function loadNextFlashQuestion({ useReviewQueue = false } = {}) {
    stopAllTimersAndAudio();
    flashActiveEventId = null;

    if (useReviewQueue && state.stats.reviewQueue.length > 0) {
      flashReviewMode = true;
      flashPhrase = state.stats.reviewQueue[0];
    } else {
      flashReviewMode = false;
      const keyId = pickKeyId(state.settings.flashKeySelection, getWeakKeys(state.stats));
      flashPhrase = generateFlashPhrase({
        level: state.settings.flashLevel,
        barsCount: state.settings.flashBars,
        keyId,
        tempo: 88,
        feel: 'swing',
      });
    }

    updateFlashSessionHeader();
    setFlashUiState('viewing');

    if (state.settings.flashDurationSec > 0) {
      startFlashCountdown(state.settings.flashDurationSec);
    }

    if (!state.settings.silentMode && state.settings.flashAutoPitchHint) {
      audio.playStartingHint(flashPhrase);
    }
  }

  function revealAndPlayFlashAnswer(tempoScale = 1) {
    if (!flashPhrase) return;
    if (flashTimerId !== null) {
      clearInterval(flashTimerId);
      flashTimerId = null;
    }
    setFlashUiState('revealed');
    let prevEvId = null;
    audio.playPhrasePreview(flashPhrase, {
      withBacking: true,
      tempoScale,
      onNoteActive: (evId, ph) => {
        setSvgActiveNote(flashStaffContainer, prevEvId, evId);
        prevEvId = evId;
        flashActiveEventId = evId;
        if (ph) {
          updateSvgPlayhead(flashStaffContainer, flashPhrase, flashLayout, ph.barIndex, ph.beat);
        } else {
          updateSvgPlayhead(flashStaffContainer, flashPhrase, flashLayout, null, 0);
        }
      },
      onComplete: () => {
        setSvgActiveNote(flashStaffContainer, prevEvId, null);
        flashActiveEventId = null;
        updateSvgPlayhead(flashStaffContainer, flashPhrase, flashLayout, null, 0);
      },
    });
  }

  function rateFlashQuestion(rating) {
    if (!flashPhrase) return;
    stopAllTimersAndAudio();
    recordFlashResult(state, { phrase: flashPhrase, rating });
    flashSessionCounts[rating] = (flashSessionCounts[rating] || 0) + 1;

    const target = state.settings.flashSessionTarget;
    if (!flashReviewMode && target > 0 && flashSessionIndex >= target) {
      barFlashSessionProgress.style.width = '100%';
      lblFlashSessionSummary.textContent = `${target}問 完了！`;
      lblFlashSessionBreakdown.innerHTML = [
        `<span class="count-pill">◎ 歌えた ${flashSessionCounts.good}</span>`,
        `<span class="count-pill">△ あと少し ${flashSessionCounts.almost}</span>`,
        `<span class="count-pill">× もう一度 ${flashSessionCounts.retry}</span>`,
      ].join('');
      setFlashUiState('sessionDone');
      return;
    }

    if (flashReviewMode && state.stats.reviewQueue.length === 0) {
      flashReviewMode = false;
      lblFlashSessionSummary.textContent = '復習キューを全問クリア！';
      lblFlashSessionBreakdown.innerHTML = '<span class="count-pill">おつかれさまでした！</span>';
      setFlashUiState('sessionDone');
      return;
    }

    flashSessionIndex += 1;
    loadNextFlashQuestion({ useReviewQueue: flashReviewMode });
  }

  function interruptFlashSession() {
    stopAllTimersAndAudio();
    flashSessionIndex = 1;
    flashSessionCounts = { good: 0, almost: 0, retry: 0 };
    flashReviewMode = false;
    loadNextFlashQuestion();
  }

  // =========================================================
  // STATS, SETTINGS & LATENCY CALIBRATION MODAL
  // =========================================================

  function updateLatencyUi() {
    rngLatencyOffset.value = String(state.settings.latencyOffsetMs);
    lblLatencyOffset.textContent = `${state.settings.latencyOffsetMs > 0 ? '+' : ''}${state.settings.latencyOffsetMs} ms`;
  }

  function renderStatsModal() {
    const st = state.stats;
    kpiToday.textContent = `${st.todayCount}回`;
    kpiTotal.textContent = `${st.totalCount}回`;
    kpiStreak.textContent = `${st.streak}日`;

    statsTapBest.innerHTML = [1, 2, 3]
      .map((lvl) => `<div class="stats-row"><span>Lv${lvl} ベスト精度</span><strong>${st.tapBestByLevel[lvl] || 0}%</strong></div>`)
      .join('');

    const keyEntries = Object.entries(st.flashByKey);
    if (keyEntries.length === 0) {
      statsFlashKeys.innerHTML = '<div class="stats-row"><span>まだフラッシュ譜面の記録がありません</span><strong>-</strong></div>';
    } else {
      statsFlashKeys.innerHTML = keyEntries
        .map(([kId, rec]) => {
          const total = (rec.good || 0) + (rec.almost || 0) + (rec.retry || 0);
          const rate = total > 0 ? Math.round(((rec.good + rec.almost * 0.5) / total) * 100) : 0;
          return `<div class="stats-row"><span>${getKeyDef(kId).label} (${total}問)</span><strong>${rate}%</strong></div>`;
        })
        .join('');
    }

    updateLatencyUi();
  }

  function finishCalibration() {
    if (calibOffsets.length > 0) {
      const sorted = calibOffsets.slice().sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
      const clamped = Math.max(-150, Math.min(150, Math.round(median / 5) * 5));
      state.settings.latencyOffsetMs = clamped;
      saveAppState(state);
      updateLatencyUi();
      lblCalibStatus.textContent = `計測完了！補正を ${clamped > 0 ? '+' : ''}${clamped} ms に設定しました`;
    } else {
      lblCalibStatus.textContent = '有効なタップが不足しました（3拍目以降をタップ）';
    }
    calibSession = null;
    setTimeout(() => {
      if (!calibSession && calibPanel) calibPanel.classList.add('hidden');
    }, 1800);
  }

  function startCalibration() {
    stopAllTimersAndAudio();
    calibOffsets = [];
    calibSeenBeats = new Set();
    calibPanel.classList.remove('hidden');
    lblCalibStatus.textContent = 'クリックに合わせて8回タップ！（最初の2拍は慣らし）';

    calibSession = audio.startCalibrationMetronome({
      beats: 8,
      bpm: 100,
      onBeat: (beatNum, total) => {
        if (calibSession) {
          lblCalibStatus.textContent = `拍 ${beatNum} / ${total}（計測済み: ${calibOffsets.length}回）`;
        }
      },
      onComplete: () => {
        finishCalibration();
      },
    });
  }

  function switchTab(tabName) {
    stopAllTimersAndAudio();
    state.settings.activeTab = tabName;
    saveAppState(state);

    const isTap = tabName === 'tap';
    tabBtnTap.classList.toggle('active', isTap);
    tabBtnTap.setAttribute('aria-selected', String(isTap));
    tabBtnFlash.classList.toggle('active', !isTap);
    tabBtnFlash.setAttribute('aria-selected', String(!isTap));
    panelTap.classList.toggle('active', isTap);
    panelFlash.classList.toggle('active', !isTap);

    if (isTap && !tapPhrase) {
      createNewTapPhrase();
    } else if (!isTap && !flashPhrase) {
      loadNextFlashQuestion();
    }
  }

  // =========================================================
  // EVENT LISTENERS
  // =========================================================

  btnSilentToggle.addEventListener('click', () => {
    state.settings.silentMode = !state.settings.silentMode;
    audio.setSilent(state.settings.silentMode);
    saveAppState(state);
    updateSilentToggleUi();
  });

  tabBtnTap.addEventListener('click', () => switchTab('tap'));
  tabBtnFlash.addEventListener('click', () => switchTab('flash'));

  document.querySelectorAll('[data-tap-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.tapLevel = Number(btn.dataset.tapLevel);
      saveAppState(state);
      syncTapSettingsUi();
      createNewTapPhrase();
    });
  });

  document.querySelectorAll('[data-tap-bars]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.tapBars = Number(btn.dataset.tapBars);
      saveAppState(state);
      syncTapSettingsUi();
      createNewTapPhrase();
    });
  });

  document.querySelectorAll('[data-tap-feel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.tapFeel = btn.dataset.tapFeel;
      saveAppState(state);
      syncTapSettingsUi();
      if (tapPhrase) tapPhrase.feel = state.settings.tapFeel;
    });
  });

  selTapKey.addEventListener('change', () => {
    state.settings.tapKeySelection = selTapKey.value;
    saveAppState(state);
    createNewTapPhrase();
  });

  rngTapTempo.addEventListener('input', () => {
    state.settings.tapTempo = Number(rngTapTempo.value);
    lblTapTempo.textContent = String(state.settings.tapTempo);
    saveAppState(state);
    if (tapPhrase) tapPhrase.tempo = state.settings.tapTempo;
  });

  btnTapLookAhead.addEventListener('click', () => {
    state.settings.tapLookAhead = !state.settings.tapLookAhead;
    saveAppState(state);
    syncTapSettingsUi();
  });

  btnToggleChords.addEventListener('click', () => {
    state.settings.showChords = !state.settings.showChords;
    saveAppState(state);
    syncTapSettingsUi();
    renderTapStaff({ showJudgments: tapStatus === 'done' });
    renderFlashStaff();
  });

  if (btnToggleTapSound) {
    btnToggleTapSound.addEventListener('click', () => {
      const cur = getTapFeedbackMode();
      const next = cur === 'trumpet' ? 'click' : cur === 'click' ? 'off' : 'trumpet';
      state.settings.tapFeedbackMode = next;
      state.settings.tapSoundEnabled = next !== 'off';
      audio.setTapSoundEnabled(next === 'click');
      if (next !== 'trumpet') {
        audio.stopSustainedTrumpetNote(null);
      }
      saveAppState(state);
      syncTapSettingsUi();
    });
  }

  btnTapStart.addEventListener('click', startSwingTapRun);
  btnTapNew.addEventListener('click', createNewTapPhrase);
  btnTapListen.addEventListener('click', previewTapPhrase);
  btnTapStop.addEventListener('click', stopSwingTapRun);
  btnTapStopTop.addEventListener('click', () => {
    if (tapStatus === 'preview') {
      stopAllTimersAndAudio();
      lblTapPhase.textContent = '待機中';
      setTapUiMode('idle');
      renderTapStaff();
    } else {
      stopSwingTapRun();
    }
  });
  btnTapPreviewStop.addEventListener('click', () => {
    stopAllTimersAndAudio();
    lblTapPhase.textContent = '待機中';
    setTapUiMode('idle');
    renderTapStaff();
  });

  btnTapPad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      btnTapPad.setPointerCapture(e.pointerId);
    } catch (_err) {
      // Ignore if pointer capture is unsupported
    }
    handleUserTapDown(e.timeStamp, `ptr_${e.pointerId}`);
  });

  const onPadRelease = (e) => {
    handleUserTapUp(`ptr_${e.pointerId}`);
  };
  btnTapPad.addEventListener('pointerup', onPadRelease);
  btnTapPad.addEventListener('pointercancel', onPadRelease);
  btnTapPad.addEventListener('lostpointercapture', onPadRelease);

  btnResultListen.addEventListener('click', previewTapPhrase);
  btnResultRetry.addEventListener('click', startSwingTapRun);
  btnResultNext.addEventListener('click', createNewTapPhrase);

  // Flash settings & controls
  document.querySelectorAll('[data-flash-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.flashLevel = Number(btn.dataset.flashLevel);
      saveAppState(state);
      syncFlashSettingsUi();
      loadNextFlashQuestion();
    });
  });

  document.querySelectorAll('[data-flash-bars]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.flashBars = Number(btn.dataset.flashBars);
      saveAppState(state);
      syncFlashSettingsUi();
      loadNextFlashQuestion();
    });
  });

  selFlashDuration.addEventListener('change', () => {
    state.settings.flashDurationSec = Number(selFlashDuration.value);
    saveAppState(state);
    loadNextFlashQuestion();
  });

  selFlashKey.addEventListener('change', () => {
    state.settings.flashKeySelection = selFlashKey.value;
    saveAppState(state);
    loadNextFlashQuestion();
  });

  selFlashSession.addEventListener('change', () => {
    state.settings.flashSessionTarget = Number(selFlashSession.value);
    saveAppState(state);
    flashSessionIndex = 1;
    flashSessionCounts = { good: 0, almost: 0, retry: 0 };
    loadNextFlashQuestion();
  });

  btnFlashStopSession.addEventListener('click', interruptFlashSession);

  btnFlashHideNow.addEventListener('click', () => {
    if (flashTimerId !== null) {
      clearInterval(flashTimerId);
      flashTimerId = null;
    }
    setFlashUiState('hidden');
  });

  btnFlashPeek.addEventListener('click', () => {
    setFlashUiState('viewing');
    startFlashCountdown(2);
  });

  btnFlashStartNoteHidden.addEventListener('click', () => {
    if (flashPhrase) audio.playStartingHint(flashPhrase);
  });

  btnFlashHintAudio.addEventListener('click', () => {
    if (flashPhrase) audio.playStartingHint(flashPhrase);
  });

  btnFlashReveal.addEventListener('click', () => revealAndPlayFlashAnswer(1));
  btnFlashPlayNormal.addEventListener('click', () => revealAndPlayFlashAnswer(1));
  btnFlashPlaySlow.addEventListener('click', () => revealAndPlayFlashAnswer(0.75));
  btnFlashAudioStop.addEventListener('click', () => {
    audio.stopAll();
    flashActiveEventId = null;
    renderFlashStaff();
  });

  btnRateGood.addEventListener('click', () => rateFlashQuestion('good'));
  btnRateAlmost.addEventListener('click', () => rateFlashQuestion('almost'));
  btnRateRetry.addEventListener('click', () => rateFlashQuestion('retry'));

  btnFlashRestartSession.addEventListener('click', () => {
    flashSessionIndex = 1;
    flashSessionCounts = { good: 0, almost: 0, retry: 0 };
    loadNextFlashQuestion();
  });

  btnFlashReviewQueue.addEventListener('click', () => {
    if (state.stats.reviewQueue.length === 0) {
      flashSessionIndex = 1;
      flashSessionCounts = { good: 0, almost: 0, retry: 0 };
      loadNextFlashQuestion();
      return;
    }
    loadNextFlashQuestion({ useReviewQueue: true });
  });

  // Modal & Calibration listeners
  btnOpenStats.addEventListener('click', () => {
    renderStatsModal();
    modalStats.classList.remove('hidden');
  });
  btnCloseStats.addEventListener('click', () => {
    stopCalibration();
    modalStats.classList.add('hidden');
  });
  modalStats.addEventListener('click', (e) => {
    if (e.target === modalStats) {
      stopCalibration();
      modalStats.classList.add('hidden');
    }
  });

  if (btnCalibStart) {
    btnCalibStart.addEventListener('click', startCalibration);
  }
  if (btnCalibStop) {
    btnCalibStop.addEventListener('click', stopCalibration);
  }
  if (btnCalibTap) {
    btnCalibTap.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!calibSession) return;
      audio.playTapClick();
      const res = calibSession.getBeatOffsetMs(e.timeStamp);
      if (res.beatIndex >= 2 && Math.abs(res.offsetMs) <= 180 && !calibSeenBeats.has(res.beatIndex)) {
        calibSeenBeats.add(res.beatIndex);
        calibOffsets.push(res.offsetMs);
        lblCalibStatus.textContent = `拍 ${res.beatIndex + 1} / 8 (${res.offsetMs > 0 ? '+' : ''}${res.offsetMs}ms)`;
      }
    });
  }

  btnPracticeWeakKey.addEventListener('click', () => {
    stopCalibration();
    state.settings.flashKeySelection = 'weak';
    saveAppState(state);
    modalStats.classList.add('hidden');
    syncFlashSettingsUi();
    switchTab('flash');
    loadNextFlashQuestion();
  });

  rngLatencyOffset.addEventListener('input', () => {
    state.settings.latencyOffsetMs = Number(rngLatencyOffset.value);
    updateLatencyUi();
    saveAppState(state);
  });

  btnResetStats.addEventListener('click', () => {
    if (window.confirm('練習記録をすべてリセットしますか？')) {
      resetAppStats(state);
      renderStatsModal();
    }
  });

  // Keyboard shortcuts for PC practice
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.code === 'Escape') {
      stopAllTimersAndAudio();
      if (state.settings.activeTab === 'tap' && (tapStatus === 'running' || tapStatus === 'preview')) {
        stopSwingTapRun();
      }
      return;
    }
    if (e.code === 'Space') {
      if (e.repeat) return;
      if (state.settings.activeTab === 'tap' && tapStatus === 'running') {
        e.preventDefault();
        handleUserTapDown(e.timeStamp, 'key_space');
      } else if (state.settings.activeTab === 'flash' && (flashState === 'viewing' || flashState === 'hidden')) {
        e.preventDefault();
        revealAndPlayFlashAnswer(1);
      }
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      if (state.settings.activeTab === 'tap' && tapStatus !== 'running') {
        previewTapPhrase();
      } else if (state.settings.activeTab === 'flash' && flashState === 'revealed') {
        revealAndPlayFlashAnswer(1);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      handleUserTapUp('key_space');
    }
  });

  window.addEventListener('blur', releaseAllHeldTaps);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllHeldTaps();
  });

  // Initialize UI & PWA
  function setupPwaFeatures() {
    let deferredInstallPrompt = null;

    function refreshOnlineLabel(isCached) {
      if (!lblPwaStatus) return;
      if (window.location.protocol === 'file:') {
        lblPwaStatus.textContent = 'ローカルファイル実行中';
        return;
      }
      if (!navigator.onLine) {
        lblPwaStatus.textContent = isCached ? 'オフライン動作中（キャッシュ起動）' : 'オフライン';
        return;
      }
      lblPwaStatus.textContent = isCached ? 'オフライン利用OK（キャッシュ済み）' : 'オンライン待機中';
    }

    const canRegisterSw =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');

    if (!canRegisterSw) {
      refreshOnlineLabel(false);
    } else {
      refreshOnlineLabel(false);
      navigator.serviceWorker
        .register('./sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          refreshOnlineLabel(true);
        })
        .catch(() => {
          refreshOnlineLabel(false);
        });

      window.addEventListener('online', () => refreshOnlineLabel(true));
      window.addEventListener('offline', () => refreshOnlineLabel(true));
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnInstallPwa) btnInstallPwa.classList.remove('hidden');
    });

    if (btnInstallPwa) {
      btnInstallPwa.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice;
        } catch (_e) {
          // Ignore dismissed prompt errors
        }
        deferredInstallPrompt = null;
        btnInstallPwa.classList.add('hidden');
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (btnInstallPwa) btnInstallPwa.classList.add('hidden');
      if (lblPwaStatus) lblPwaStatus.textContent = 'アプリとしてインストール済み';
    });
  }

  populateKeySelectors();
  updateSilentToggleUi();
  syncTapSettingsUi();
  syncFlashSettingsUi();
  setupPwaFeatures();
  switchTab(state.settings.activeTab || 'tap');
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSightReadingApp);
  } else {
    initSightReadingApp();
  }
}
