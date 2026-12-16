// Main UI controller for Jazz Trumpet Sight-Reading Trainer v2.

import { ALL_KEY_IDS, KEYS, getKeyDef, pickKeyId } from './theory.js';
import {
  RHYTHM_FEATURE_LABELS,
  clonePhraseWithTempo,
  generateEndlessBarPair,
  generateFlashPhrase,
  generateSwingTapPhrase,
} from './patterns.js';
import {
  extractTargetOnsets,
  extractTargetsForBar,
  findNearestTargetInfo,
  judgeTap,
  summarizeTapResults,
} from './grading.js';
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
  completeDailyStage,
  computeUserRank,
  getRecentDailyActivity,
  getWeakKeys,
  getWeakRhythmFeatures,
  loadAppState,
  recordEndlessResult,
  recordFlashResult,
  recordTapResult,
  resetAppStats,
  saveAppState,
} from './storage.js';

export function initSightReadingApp() {
  const state = loadAppState();
  const audio = createAudioEngine();

  function getTapFeedbackMode() {
    const mode = state.settings.tapFeedbackMode;
    if (mode === 'trumpet' || mode === 'click' || mode === 'off') return mode;
    return state.settings.tapSoundEnabled === false ? 'off' : 'trumpet';
  }

  audio.setSilent(state.settings.silentMode);
  audio.setTapSoundEnabled(getTapFeedbackMode() === 'click');

  // DOM References
  const lblHeaderRank = document.getElementById('lblHeaderRank');
  const btnSilentToggle = document.getElementById('btnSilentToggle');
  const btnOpenStats = document.getElementById('btnOpenStats');
  const tabBtnTap = document.getElementById('tabBtnTap');
  const tabBtnFlash = document.getElementById('tabBtnFlash');
  const panelTap = document.getElementById('panelTap');
  const panelFlash = document.getElementById('panelFlash');

  // Daily Workout DOM
  const dailyCard = document.getElementById('dailyCard');
  const lblDailySubtitle = document.getElementById('lblDailySubtitle');
  const btnDailyStart = document.getElementById('btnDailyStart');
  const dailyStageEls = [
    document.getElementById('dailyStage0'),
    document.getElementById('dailyStage1'),
    document.getElementById('dailyStage2'),
  ];
  const dailyActiveBanner = document.getElementById('dailyActiveBanner');
  const lblDailyMission = document.getElementById('lblDailyMission');
  const btnDailyStop = document.getElementById('btnDailyStop');

  // Focus Drill DOM
  const focusDrillBanner = document.getElementById('focusDrillBanner');
  const lblFocusDrill = document.getElementById('lblFocusDrill');
  const btnFocusDrillStop = document.getElementById('btnFocusDrillStop');

  // Swing Tap DOM
  const selTapKey = document.getElementById('selTapKey');
  const rngTapTempo = document.getElementById('rngTapTempo');
  const lblTapTempo = document.getElementById('lblTapTempo');
  const btnTapLookAhead = document.getElementById('btnTapLookAhead');
  const btnToggleChords = document.getElementById('btnToggleChords');
  const btnToggleTapSound = document.getElementById('btnToggleTapSound');
  const btnTapAutoTempo = document.getElementById('btnTapAutoTempo');
  const lblTapKeyHint = document.getElementById('lblTapKeyHint');
  const lblTapIdiomBadge = document.getElementById('lblTapIdiomBadge');
  const lblTapPhase = document.getElementById('lblTapPhase');
  const lblTapCombo = document.getElementById('lblTapCombo');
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
  const lblResultTitle = document.getElementById('lblResultTitle');
  const lblResultAccuracy = document.getElementById('lblResultAccuracy');
  const lblResultTendency = document.getElementById('lblResultTendency');
  const lblResultCombo = document.getElementById('lblResultCombo');
  const lblResultAutoTempo = document.getElementById('lblResultAutoTempo');
  const lblResultCounts = document.getElementById('lblResultCounts');
  const lblResultAdvice = document.getElementById('lblResultAdvice');
  const btnResultShowAnswers = document.getElementById('btnResultShowAnswers');
  const btnResultListen = document.getElementById('btnResultListen');
  const btnResultRetry = document.getElementById('btnResultRetry');
  const btnResultNext = document.getElementById('btnResultNext');
  const beatDots = Array.from(document.querySelectorAll('.beat-dot'));

  // Flash Score DOM
  const selFlashDuration = document.getElementById('selFlashDuration');
  const selFlashKey = document.getElementById('selFlashKey');
  const selFlashSession = document.getElementById('selFlashSession');
  const rngFlashTempo = document.getElementById('rngFlashTempo');
  const lblFlashTempo = document.getElementById('lblFlashTempo');
  const btnFlashToggleChords = document.getElementById('btnFlashToggleChords');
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
  const lblRankTitle = document.getElementById('lblRankTitle');
  const lblRankXp = document.getElementById('lblRankXp');
  const lblEndlessBest = document.getElementById('lblEndlessBest');
  const barRankProgress = document.getElementById('barRankProgress');
  const kpiToday = document.getElementById('kpiToday');
  const kpiTotal = document.getElementById('kpiTotal');
  const kpiStreak = document.getElementById('kpiStreak');
  const statsWeeklyChart = document.getElementById('statsWeeklyChart');
  const statsTimingHistogram = document.getElementById('statsTimingHistogram');
  const statsWeakRhythms = document.getElementById('statsWeakRhythms');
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
  const btnToggleHaptics = document.getElementById('btnToggleHaptics');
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
  let tapCurCombo = 0;
  let tapMaxCombo = 0;
  let tapToastTimer = null;

  // Endless runtime state
  let endlessSession = null;

  // Daily workout runtime state
  let dailySession = { active: false, stage: 0, flashCount: 0 };

  // Focus drill runtime state
  let focusDrill = { active: false, featureTag: null, doneCount: 0, targetCount: 5 };

  // Flash runtime state
  let flashPhrase = null;
  let flashLayout = null;
  let flashState = 'viewing'; // 'viewing' | 'hidden' | 'revealed' | 'sessionDone'
  let flashTimerId = null;
  let flashDeadlineMs = 0;
  let flashSessionIndex = 1;
  let flashSessionCounts = { good: 0, almost: 0, retry: 0 };
  let flashActiveEventId = null;
  let flashReviewMode = false;

  const activeTapPointers = new Set();

  let calibSession = null;
  let calibOffsets = [];
  let calibSeenBeats = new Set();

  function triggerHaptic(ms = 8) {
    if (!state.settings.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch (_e) {
        // Ignore unsupported haptics
      }
    }
  }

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

  function updateHeaderRankUi() {
    if (!lblHeaderRank) return;
    const rank = computeUserRank(state.stats);
    const streakStr = state.stats.streak > 0 ? ` • 🔥${state.stats.streak}日` : '';
    lblHeaderRank.textContent = `${rank.title}${streakStr}`;
  }

  function updateDailyUi() {
    const dw = state.stats.dailyWorkout;
    const stagesDone = dw.stages.filter(Boolean).length;
    dailyCard.classList.toggle('completed', dw.completed);

    dailyStageEls.forEach((el, idx) => {
      if (!el) return;
      el.classList.toggle('done', Boolean(dw.stages[idx]));
      el.classList.toggle('current', dailySession.active && dailySession.stage === idx);
    });

    if (dw.completed) {
      lblDailySubtitle.textContent = '本日のデイリー達成済み！お疲れさまでした';
      btnDailyStart.textContent = '✅ 達成済み';
    } else if (stagesDone > 0) {
      lblDailySubtitle.textContent = `達成 ${stagesDone} / 3 ステージ — 続きから開始できます`;
      btnDailyStart.textContent = '▶ 続きから';
    } else {
      lblDailySubtitle.textContent = '3ステージでリズム・読譜・テンポを鍛えよう';
      btnDailyStart.textContent = '▶ デイリー開始';
    }

    if (dailySession.active) {
      dailyActiveBanner.classList.remove('hidden');
      const missions = [
        'Stage 1/3: スイング・タップ 2小節（精度75%以上でクリア）',
        `Stage 2/3: 苦手キー フラッシュ譜面 (${dailySession.flashCount + 1}/3問)`,
        `Stage 3/3: スイング・タップ 4小節（BPM ${state.settings.tapTempo} 完走でクリア）`,
      ];
      lblDailyMission.textContent = missions[dailySession.stage] || 'デイリー実行中';
    } else {
      dailyActiveBanner.classList.add('hidden');
    }
  }

  function updateFocusDrillUi() {
    if (!focusDrillBanner) return;
    if (focusDrill.active && focusDrill.featureTag) {
      const label = RHYTHM_FEATURE_LABELS[focusDrill.featureTag] || focusDrill.featureTag;
      focusDrillBanner.classList.remove('hidden');
      lblFocusDrill.textContent = `🎯 集中特訓中: 「${label}」 (${focusDrill.doneCount}/${focusDrill.targetCount}回)`;
    } else {
      focusDrillBanner.classList.add('hidden');
    }
  }

  function startFocusDrill(featureTag) {
    focusDrill = { active: true, featureTag, doneCount: 0, targetCount: 5 };
    if (state.settings.tapBars === 'endless') {
      state.settings.tapBars = 2;
      saveAppState(state);
    }
    updateFocusDrillUi();
    syncTapSettingsUi();
    switchTab('tap');
    createNewTapPhrase();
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
    audio.stopSustainedTrumpetNote(null, { immediate: true });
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

  function updateBeatDots(activeBeat1To4, meter = state.settings.tapMeter || 4) {
    beatDots.forEach((dot) => {
      const b = Number(dot.dataset.beat);
      dot.classList.toggle('hidden', b > meter);
      dot.classList.toggle('lit', b === activeBeat1To4 && b <= meter);
    });
  }

  function updateComboUi() {
    if (!lblTapCombo) return;
    if (tapStatus === 'running' && tapCurCombo >= 2) {
      lblTapCombo.textContent = `🔥 ${tapCurCombo} Combo`;
      lblTapCombo.classList.remove('hidden');
    } else {
      lblTapCombo.classList.add('hidden');
    }
  }

  function showTapToast(grade, badge, diffMs) {
    const labelMap = {
      perfect: tapCurCombo >= 3 ? `◎ Perfect (${tapCurCombo})` : '◎ Perfect',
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
    const isDone = opts.showJudgments || tapStatus === 'done';
    const renderOpts = {
      showChords: state.settings.showChords,
      showAnswers: Boolean(isDone && state.settings.tapShowAnswersOnDone),
      showJudgmentSpace: true,
      showTimingBars: Boolean(isDone),
      judgments: opts.showJudgments ? tapJudgments : null,
      hiddenBarIndex: opts.hiddenBarIndex ?? null,
      playhead: opts.playhead ?? null,
      activeEventId: opts.activeEventId ?? null,
      systemBadges: opts.systemBadges ?? null,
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
      const val = el.dataset.tapBars === 'endless' ? 'endless' : Number(el.dataset.tapBars);
      el.classList.toggle('active', val === s.tapBars);
    });
    document.querySelectorAll('[data-tap-meter]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.tapMeter) === (s.tapMeter || 4));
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
    if (btnTapAutoTempo) {
      btnTapAutoTempo.classList.toggle('active', Boolean(s.tapAutoTempoUp));
      btnTapAutoTempo.setAttribute('aria-pressed', String(Boolean(s.tapAutoTempoUp)));
    }
    if (btnResultShowAnswers) {
      btnResultShowAnswers.classList.toggle('active', Boolean(s.tapShowAnswersOnDone));
      btnResultShowAnswers.setAttribute('aria-pressed', String(Boolean(s.tapShowAnswersOnDone)));
    }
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
    updateBeatDots(0, s.tapMeter || 4);
  }

  function setTapUiMode(mode) {
    tapStatus = mode;
    tapIdleControls.classList.toggle('hidden', mode !== 'idle' && mode !== 'done');
    tapRunningControls.classList.toggle('hidden', mode !== 'running');
    tapPreviewControls.classList.toggle('hidden', mode !== 'preview');
    btnTapStopTop.classList.toggle('hidden', mode !== 'running' && mode !== 'preview');
    tapResultCard.classList.toggle('hidden', mode !== 'done');

    const isEndless = state.settings.tapBars === 'endless';
    btnTapListen.classList.toggle('hidden', isEndless);
    if (btnTapStop) {
      btnTapStop.textContent = isEndless ? '⏹ 終了して結果を見る' : '⏹ 途中停止（ストップ）';
    }
    if (btnTapStopTop) {
      btnTapStopTop.textContent = isEndless ? '⏹ 終了して採点' : '⏹ 途中停止';
    }
    updateComboUi();
  }

  function createEndlessSession(keyId) {
    const progIdx = Math.floor(Math.random() * 3);
    const p0 = generateEndlessBarPair({
      startBarIndex: 0,
      level: state.settings.tapLevel,
      keyId,
      beatsPerBar: state.settings.tapMeter || 4,
      feel: state.settings.tapFeel,
      progressionIndex: progIdx,
      prevNoteObj: null,
      focusFeature: focusDrill.active ? focusDrill.featureTag : null,
    });
    const p1 = generateEndlessBarPair({
      startBarIndex: 2,
      level: state.settings.tapLevel,
      keyId,
      beatsPerBar: state.settings.tapMeter || 4,
      feel: state.settings.tapFeel,
      progressionIndex: progIdx,
      prevNoteObj: p0.lastNoteObj,
      focusFeature: focusDrill.active ? focusDrill.featureTag : null,
    });

    const barsMap = new Map();
    const allBars = [...p0.bars, ...p1.bars];
    allBars.forEach((b) => barsMap.set(b.barIndex, b));

    return {
      keyId,
      progressionIndex: progIdx,
      progressionName: p0.progressionName,
      lastNoteObj: p1.lastNoteObj,
      nextPairStart: 4,
      barsMap,
      system0Bars: p0.bars,
      system1Bars: p1.bars,
      highestClearedBar: 0,
    };
  }

  function ensureEndlessBar(barIdx) {
    if (!endlessSession) return null;
    while (!endlessSession.barsMap.has(barIdx)) {
      const pair = generateEndlessBarPair({
        startBarIndex: endlessSession.nextPairStart,
        level: state.settings.tapLevel,
        keyId: endlessSession.keyId,
        beatsPerBar: state.settings.tapMeter || 4,
        feel: state.settings.tapFeel,
        progressionIndex: endlessSession.progressionIndex,
        prevNoteObj: endlessSession.lastNoteObj,
        focusFeature: focusDrill.active ? focusDrill.featureTag : null,
      });
      pair.bars.forEach((b) => {
        endlessSession.barsMap.set(b.barIndex, b);
        const newTargets = extractTargetsForBar(
          b,
          state.settings.tapTempo,
          state.settings.tapFeel,
          state.settings.tapMeter || 4,
        );
        newTargets.forEach((t) => tapTargets.push(t));
      });
      endlessSession.lastNoteObj = pair.lastNoteObj;
      endlessSession.nextPairStart += 2;
    }
    return endlessSession.barsMap.get(barIdx);
  }

  function getEndlessDisplayPhrase() {
    if (!endlessSession) return null;
    return {
      id: `endless_${endlessSession.keyId}_${Date.now()}`,
      mode: 'tap',
      isEndless: true,
      level: state.settings.tapLevel,
      keyId: endlessSession.keyId,
      tempo: state.settings.tapTempo,
      feel: state.settings.tapFeel,
      beatsPerBar: state.settings.tapMeter || 4,
      idiomLabel: `∞ ${endlessSession.progressionName}`,
      bars: [...endlessSession.system0Bars, ...endlessSession.system1Bars],
    };
  }

  function getEndlessSystemBadges() {
    if (!endlessSession) return null;
    const s0 = endlessSession.system0Bars;
    const s1 = endlessSession.system1Bars;
    return [
      `小節 ${s0[0].barIndex + 1}–${s0[1].barIndex + 1}`,
      `小節 ${s1[0].barIndex + 1}–${s1[1].barIndex + 1}`,
    ];
  }

  function createNewTapPhrase() {
    stopAllTimersAndAudio();
    tapJudgments = {};
    tapExtraCount = 0;
    tapCurCombo = 0;
    tapMaxCombo = 0;

    const keyId = pickKeyId(state.settings.tapKeySelection, getWeakKeys(state.stats));
    const meter = state.settings.tapMeter || 4;

    if (state.settings.tapBars === 'endless') {
      endlessSession = createEndlessSession(keyId);
      tapPhrase = getEndlessDisplayPhrase();
      tapTargets = extractTargetOnsets(tapPhrase);
      const kDef = getKeyDef(tapPhrase.keyId);
      lblTapKeyHint.textContent = kDef.shortLabel;
      if (lblTapIdiomBadge) lblTapIdiomBadge.textContent = tapPhrase.idiomLabel;
      lblTapPhase.textContent = '∞ エンドレス待機中（スタートでカウント）';
      barTapProgress.style.width = '0%';
      updateBeatDots(0, meter);
      setTapUiMode('idle');
      renderTapStaff({ showJudgments: false, systemBadges: getEndlessSystemBadges() });
      return;
    }

    endlessSession = null;
    tapPhrase = generateSwingTapPhrase({
      level: state.settings.tapLevel,
      barsCount: state.settings.tapBars,
      keyId,
      tempo: state.settings.tapTempo,
      feel: state.settings.tapFeel,
      beatsPerBar: meter,
      focusFeature: focusDrill.active ? focusDrill.featureTag : null,
    });
    tapTargets = extractTargetOnsets(tapPhrase);

    const kDef = getKeyDef(tapPhrase.keyId);
    lblTapKeyHint.textContent = kDef.shortLabel;
    if (lblTapIdiomBadge) {
      lblTapIdiomBadge.textContent = tapPhrase.idiomLabel ? `${tapPhrase.idiomLabel}` : '';
    }
    lblTapPhase.textContent = `待機中（スタートで${meter}拍カウント）`;
    barTapProgress.style.width = '0%';
    updateBeatDots(0, meter);
    setTapUiMode('idle');
    renderTapStaff({ showJudgments: false });
  }

  function startEndlessTapRun() {
    if (!endlessSession || !tapPhrase) createNewTapPhrase();
    stopAllTimersAndAudio();
    const keyId = endlessSession.keyId;
    endlessSession = createEndlessSession(keyId);
    tapPhrase = getEndlessDisplayPhrase();
    tapTargets = extractTargetOnsets(tapPhrase);
    tapJudgments = {};
    tapExtraCount = 0;
    tapCurCombo = 0;
    tapMaxCombo = 0;
    setTapUiMode('running');

    const meter = state.settings.tapMeter || 4;
    renderTapStaff({ showJudgments: false, systemBadges: getEndlessSystemBadges() });

    let lastPhaseText = '';
    let lastBeatDot = -1;

    tapTransport = audio.startEndlessTapTransport({
      tempo: state.settings.tapTempo,
      feel: state.settings.tapFeel,
      beatsPerBar: meter,
      getBarByIndex: (idx) => ensureEndlessBar(idx),
      onFrame: (frame) => {
        if (frame.isCountIn) {
          const phaseStr = `∞ カウントイン: ${frame.countInBeat} / ${meter}`;
          if (phaseStr !== lastPhaseText) {
            lastPhaseText = phaseStr;
            lblTapPhase.textContent = phaseStr;
          }
          if (frame.countInBeat !== lastBeatDot) {
            lastBeatDot = frame.countInBeat;
            updateBeatDots(frame.countInBeat, meter);
          }
          updateSvgPlayhead(tapStaffContainer, tapPhrase, tapLayout, null, 0);
          return;
        }

        endlessSession.highestClearedBar = Math.max(endlessSession.highestClearedBar, frame.barIndex + 1);
        const curBeat = Math.min(meter, Math.floor(frame.beatInBar) + 1);
        const phaseStr = `∞ 演奏中: ${frame.barIndex + 1}小節目`;
        if (phaseStr !== lastPhaseText) {
          lastPhaseText = phaseStr;
          lblTapPhase.textContent = phaseStr;
        }
        if (curBeat !== lastBeatDot) {
          lastBeatDot = curBeat;
          updateBeatDots(curBeat, meter);
        }

        // Flip system 0 when playhead passes into system 1 (barIndex % 4 === 2)
        let flipped = false;
        if (frame.barIndex % 4 === 2 && frame.beatInBar >= 0.35 && endlessSession.system0Bars[0].barIndex < frame.barIndex) {
          const bA = ensureEndlessBar(frame.barIndex + 2);
          const bB = ensureEndlessBar(frame.barIndex + 3);
          endlessSession.system0Bars = [bA, bB];
          flipped = true;
        } else if (frame.barIndex >= 4 && frame.barIndex % 4 === 0 && frame.beatInBar >= 0.35 && endlessSession.system1Bars[0].barIndex < frame.barIndex) {
          const bA = ensureEndlessBar(frame.barIndex + 2);
          const bB = ensureEndlessBar(frame.barIndex + 3);
          endlessSession.system1Bars = [bA, bB];
          flipped = true;
        }

        if (flipped) {
          tapPhrase = getEndlessDisplayPhrase();
          renderTapStaff({ showJudgments: false, systemBadges: getEndlessSystemBadges() });
          // Re-apply visible judgments for bars currently on screen
          const curIds = new Set(tapPhrase.bars.flatMap((b) => b.events.map((e) => e.id)));
          Object.entries(tapJudgments).forEach(([evId, j]) => {
            if (curIds.has(evId)) appendSvgJudgment(tapStaffContainer, tapLayout, evId, j);
          });
        }

        updateSvgPlayhead(tapStaffContainer, tapPhrase, tapLayout, frame.barIndex, frame.beatInBar);
      },
    });
  }

  function finishEndlessTapRun() {
    const clearedBars = endlessSession ? Math.max(1, endlessSession.highestClearedBar) : 1;
    stopAllTimersAndAudio();
    updateBeatDots(0, state.settings.tapMeter || 4);

    // Grade only bars up to clearedBars
    const activeTargets = tapTargets.filter((t) => t.barIndex < clearedBars);
    activeTargets.forEach((t) => {
      if (!tapJudgments[t.eventId]) {
        tapJudgments[t.eventId] = { grade: 'miss', badge: '×', diffMs: null };
      }
    });

    const summary = summarizeTapResults(activeTargets, tapJudgments, tapExtraCount);
    recordEndlessResult(state, {
      barsCleared: clearedBars,
      accuracy: summary.accuracy,
      avgOffsetMs: summary.avgOffsetMs,
      maxCombo: Math.max(tapMaxCombo, summary.maxCombo),
      byFeature: summary.byFeature,
      offsetBins: summary.offsetBins,
    });

    updateHeaderRankUi();
    renderTapResultCard(summary, `∞ エンドレス ${clearedBars}小節完走！`);
    setTapUiMode('done');
    renderTapStaff({ showJudgments: true, systemBadges: getEndlessSystemBadges() });
  }

  function startSwingTapRun() {
    if (state.settings.tapBars === 'endless') {
      startEndlessTapRun();
      return;
    }
    if (!tapPhrase) createNewTapPhrase();
    stopAllTimersAndAudio();
    tapPhrase = clonePhraseWithTempo(tapPhrase, state.settings.tapTempo);
    tapPhrase.feel = state.settings.tapFeel;
    tapPhrase.beatsPerBar = state.settings.tapMeter || 4;
    tapTargets = extractTargetOnsets(tapPhrase);
    tapJudgments = {};
    tapExtraCount = 0;
    tapCurCombo = 0;
    tapMaxCombo = 0;
    setTapUiMode('running');

    const meter = tapPhrase.beatsPerBar;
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
          const phaseStr = `カウントイン: ${frame.countInBeat} / ${meter}`;
          if (phaseStr !== lastPhaseText) {
            lastPhaseText = phaseStr;
            lblTapPhase.textContent = phaseStr;
          }
          if (frame.countInBeat !== lastBeatDot) {
            lastBeatDot = frame.countInBeat;
            updateBeatDots(frame.countInBeat, meter);
          }
          if (lastHiddenBar !== null) {
            lastHiddenBar = null;
            setSvgLookAheadBar(tapStaffContainer, null);
          }
          updateSvgPlayhead(tapStaffContainer, tapPhrase, tapLayout, null, 0);
        } else {
          const curBeat = Math.min(meter, Math.floor(frame.beatInBar) + 1);
          const phaseStr = `演奏中: 小節 ${frame.barIndex + 1} / ${tapPhrase.bars.length}`;
          if (phaseStr !== lastPhaseText) {
            lastPhaseText = phaseStr;
            lblTapPhase.textContent = phaseStr;
          }
          if (curBeat !== lastBeatDot) {
            lastBeatDot = curBeat;
            updateBeatDots(curBeat, meter);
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

  function renderTapResultCard(summary, customTitle = '精度スコア') {
    lblResultTitle.textContent = customTitle;
    lblResultAccuracy.textContent = `${summary.accuracy}%`;
    lblResultTendency.textContent = summary.tendencyText;
    const bestCombo = Math.max(tapMaxCombo, summary.maxCombo || 0);
    if (lblResultCombo) {
      lblResultCombo.textContent = bestCombo >= 2 ? `🔥 最大 ${bestCombo} Combo` : '';
    }

    lblResultCounts.innerHTML = [
      `<span class="count-pill">◎ Perfect ${summary.counts.perfect}</span>`,
      `<span class="count-pill">○ Good ${summary.counts.good}</span>`,
      `<span class="count-pill">早 ${summary.counts.early} / 遅 ${summary.counts.late}</span>`,
      `<span class="count-pill">× Miss ${summary.counts.miss}</span>`,
      summary.counts.extra > 0 ? `<span class="count-pill">余分 ${summary.counts.extra}</span>` : '',
    ].join('');

    // Auto BPM+4 check
    if (lblResultAutoTempo) {
      if (!tapPhrase.isEndless && state.settings.tapAutoTempoUp && summary.accuracy >= 90 && state.settings.tapTempo < 200) {
        const prevBpm = state.settings.tapTempo;
        state.settings.tapTempo = Math.min(200, prevBpm + 4);
        saveAppState(state);
        syncTapSettingsUi();
        lblResultAutoTempo.textContent = `🚀 精度90%以上達成！ 次回 BPM ${prevBpm} → ${state.settings.tapTempo} にアップ`;
        lblResultAutoTempo.classList.remove('hidden');
      } else {
        lblResultAutoTempo.classList.add('hidden');
      }
    }

    // Weak feature advice for this run
    if (lblResultAdvice) {
      const weakInRun = Object.entries(summary.byFeature || {})
        .map(([tag, r]) => ({
          tag,
          label: RHYTHM_FEATURE_LABELS[tag] || tag,
          issues: (r.miss || 0) + (r.early || 0) + (r.late || 0),
          total: r.total || 0,
        }))
        .filter((x) => x.total > 0 && x.issues > 0)
        .sort((a, b) => b.issues / b.total - a.issues / a.total);

      if (weakInRun.length > 0) {
        const top = weakInRun[0];
        lblResultAdvice.innerHTML = `<span>💡 「${top.label}」で ${top.issues}/${top.total} ズレ・ミス</span><button type="button" class="weak-row-btn" data-drill-tag="${top.tag}">🎯 5回特訓</button>`;
        lblResultAdvice.classList.remove('hidden');
        const btn = lblResultAdvice.querySelector('[data-drill-tag]');
        if (btn) {
          btn.addEventListener('click', () => startFocusDrill(top.tag));
        }
      } else {
        lblResultAdvice.classList.add('hidden');
      }
    }
  }

  function finishSwingTapRun() {
    releaseAllHeldTaps();
    tapTransport = null;
    updateBeatDots(0, state.settings.tapMeter || 4);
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
      maxCombo: Math.max(tapMaxCombo, summary.maxCombo),
      byFeature: summary.byFeature,
      offsetBins: summary.offsetBins,
    });

    // Focus Drill progression
    if (focusDrill.active) {
      focusDrill.doneCount += 1;
      if (focusDrill.doneCount >= focusDrill.targetCount) {
        const finishedLabel = RHYTHM_FEATURE_LABELS[focusDrill.featureTag] || focusDrill.featureTag;
        focusDrill.active = false;
        lblTapPhase.textContent = `🎉 「${finishedLabel}」5回特訓完了！`;
      }
      updateFocusDrillUi();
    }

    // Daily Workout progression
    if (dailySession.active) {
      if (dailySession.stage === 0 && summary.accuracy >= 75) {
        completeDailyStage(state, 0);
        dailySession.stage = 1;
        dailySession.flashCount = 0;
        updateDailyUi();
        lblTapPhase.textContent = '🎉 デイリー Stage 1 クリア！ Stage 2（苦手キーFlash）へ進みましょう';
      } else if (dailySession.stage === 2) {
        completeDailyStage(state, 2);
        dailySession.active = false;
        updateDailyUi();
        lblTapPhase.textContent = '🏆 今日の3分デイリー完全制覇！おつかれさまでした！';
      }
    }

    updateHeaderRankUi();
    renderTapResultCard(summary);
    setTapUiMode('done');
    renderTapStaff({ showJudgments: true });
  }

  function stopSwingTapRun() {
    if (state.settings.tapBars === 'endless' && endlessSession && tapStatus === 'running') {
      finishEndlessTapRun();
      return;
    }
    stopAllTimersAndAudio();
    updateBeatDots(0, state.settings.tapMeter || 4);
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
      const info = findNearestTargetInfo(
        tapPhrase,
        tapTargets,
        tapSec,
        result.matched ? result.eventId : null,
        state.settings.latencyOffsetMs,
      );
      const minDurationSec = Math.max(0.20, Math.min(1.1, info.durationSec * 0.88));
      audio.startSustainedTrumpetNote(info.concertMidi, pointerId, 0.48, { minDurationSec });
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
      if (result.grade === 'perfect' || result.grade === 'good') {
        tapCurCombo += 1;
        if (tapCurCombo > tapMaxCombo) tapMaxCombo = tapCurCombo;
        triggerHaptic(result.grade === 'perfect' ? 10 : 6);
      } else {
        tapCurCombo = 0;
      }
    } else {
      tapExtraCount += 1;
      tapCurCombo = 0;
    }
    updateComboUi();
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
    if (!tapPhrase || state.settings.tapBars === 'endless') return;
    stopAllTimersAndAudio();
    const prevMode = tapStatus;
    setTapUiMode('preview');
    lblTapPhase.textContent = 'お手本を再生中…';
    const synced = clonePhraseWithTempo(tapPhrase, state.settings.tapTempo);
    synced.feel = state.settings.tapFeel;
    synced.beatsPerBar = state.settings.tapMeter || 4;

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
    document.querySelectorAll('[data-flash-meter]').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.flashMeter) === (s.flashMeter || 4));
    });
    document.querySelectorAll('[data-flash-feel]').forEach((el) => {
      el.classList.toggle('active', el.dataset.flashFeel === (s.flashFeel || 'swing'));
    });
    selFlashDuration.value = String(s.flashDurationSec);
    selFlashKey.value = s.flashKeySelection;
    selFlashSession.value = String(s.flashSessionTarget);
    if (rngFlashTempo) rngFlashTempo.value = String(s.flashTempo || 90);
    if (lblFlashTempo) lblFlashTempo.textContent = String(s.flashTempo || 90);
    if (btnFlashToggleChords) {
      btnFlashToggleChords.classList.toggle('active', s.showChords);
      btnFlashToggleChords.setAttribute('aria-pressed', String(s.showChords));
    }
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
        tempo: state.settings.flashTempo || 90,
        feel: state.settings.flashFeel || 'swing',
        beatsPerBar: state.settings.flashMeter || 4,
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
    const synced = clonePhraseWithTempo(flashPhrase, state.settings.flashTempo || flashPhrase.tempo || 90);
    let prevEvId = null;
    audio.playPhrasePreview(synced, {
      withBacking: true,
      tempoScale,
      onNoteActive: (evId, ph) => {
        setSvgActiveNote(flashStaffContainer, prevEvId, evId);
        prevEvId = evId;
        flashActiveEventId = evId;
        if (ph) {
          updateSvgPlayhead(flashStaffContainer, synced, flashLayout, ph.barIndex, ph.beat);
        } else {
          updateSvgPlayhead(flashStaffContainer, synced, flashLayout, null, 0);
        }
      },
      onComplete: () => {
        setSvgActiveNote(flashStaffContainer, prevEvId, null);
        flashActiveEventId = null;
        updateSvgPlayhead(flashStaffContainer, synced, flashLayout, null, 0);
      },
    });
  }

  function rateFlashQuestion(rating) {
    if (!flashPhrase) return;
    stopAllTimersAndAudio();
    recordFlashResult(state, { phrase: flashPhrase, rating });
    updateHeaderRankUi();
    flashSessionCounts[rating] = (flashSessionCounts[rating] || 0) + 1;

    // Daily Workout Stage 2 handling
    if (dailySession.active && dailySession.stage === 1) {
      dailySession.flashCount += 1;
      if (dailySession.flashCount >= 3) {
        completeDailyStage(state, 1);
        dailySession.stage = 2;
        updateDailyUi();
        // Move to Stage 3: Tap 4 bars +4 BPM challenge
        state.settings.tapBars = 4;
        state.settings.tapTempo = Math.min(200, (state.settings.tapTempo || 100) + 4);
        saveAppState(state);
        syncTapSettingsUi();
        switchTab('tap');
        createNewTapPhrase();
        lblTapPhase.textContent = '🎉 Stage 2 クリア！ 最終 Stage 3（+4 BPM 4小節）に挑戦しよう';
        return;
      }
      updateDailyUi();
    }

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
  // DAILY WORKOUT FLOW
  // =========================================================

  function startDailyWorkout() {
    const dw = state.stats.dailyWorkout;
    let nextStage = dw.stages.findIndex((done) => !done);
    if (nextStage === -1) nextStage = 0;

    dailySession = { active: true, stage: nextStage, flashCount: 0 };
    updateDailyUi();

    if (nextStage === 0) {
      state.settings.tapBars = 2;
      saveAppState(state);
      syncTapSettingsUi();
      switchTab('tap');
      createNewTapPhrase();
      lblTapPhase.textContent = '🔥 デイリー Stage 1: ウォームアップ 2小節（精度75%以上でクリア）';
    } else if (nextStage === 1) {
      state.settings.flashKeySelection = 'weak';
      saveAppState(state);
      syncFlashSettingsUi();
      switchTab('flash');
      loadNextFlashQuestion();
    } else {
      state.settings.tapBars = 4;
      state.settings.tapTempo = Math.min(200, (state.settings.tapTempo || 100) + 4);
      saveAppState(state);
      syncTapSettingsUi();
      switchTab('tap');
      createNewTapPhrase();
      lblTapPhase.textContent = `🔥 デイリー Stage 3: BPM ${state.settings.tapTempo} 4小節に挑戦！`;
    }
  }

  // =========================================================
  // STATS, CHARTS, RANK & CALIBRATION MODAL
  // =========================================================

  function renderWeeklyChartSvg() {
    if (!statsWeeklyChart) return;
    const days = getRecentDailyActivity(state.stats, 7);
    const maxCount = Math.max(5, ...days.map((d) => d.count));
    const w = 320;
    const h = 92;
    const barW = 24;
    const gap = (w - 20) / 7;

    let inner = '';
    days.forEach((d, idx) => {
      const cx = 10 + idx * gap + gap / 2;
      const barH = d.count > 0 ? Math.max(6, Math.round((d.count / maxCount) * 48)) : 3;
      const y = 62 - barH;
      const fill = d.dailyCompleted ? '#10B981' : d.count > 0 ? '#F59E0B' : '#334155';
      inner += `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${fill}"/>`;
      if (d.count > 0) {
        inner += `<text x="${cx.toFixed(1)}" y="${y - 3}" font-size="9" font-weight="700" fill="#E2E8F0" text-anchor="middle">${d.count}</text>`;
      }
      if (d.dailyCompleted) {
        inner += `<text x="${cx.toFixed(1)}" y="11" font-size="9" fill="#6EE7B7" text-anchor="middle">★</text>`;
      }
      inner += `<text x="${cx.toFixed(1)}" y="78" font-size="10" font-weight="700" fill="#94A3B8" text-anchor="middle">${d.dayLabel}</text>`;
    });

    statsWeeklyChart.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
  }

  function renderTimingHistogramSvg() {
    if (!statsTimingHistogram) return;
    const bins = state.stats.timingOffsetBuckets || [0, 0, 0, 0, 0, 0, 0];
    const total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) {
      statsTimingHistogram.innerHTML = '<div class="hint-text">まだタップ記録がありません。</div>';
      return;
    }

    const labels = ['-100', '-75', '-35', '0ms', '+35', '+75', '+100'];
    const colors = ['#EF4444', '#F59E0B', '#38BDF8', '#10B981', '#38BDF8', '#F59E0B', '#EF4444'];
    const maxVal = Math.max(1, ...bins);
    const w = 320;
    const h = 84;
    const gap = (w - 20) / 7;
    const barW = 26;

    let inner = '';
    bins.forEach((val, idx) => {
      const cx = 10 + idx * gap + gap / 2;
      const barH = val > 0 ? Math.max(5, Math.round((val / maxVal) * 46)) : 2;
      const y = 58 - barH;
      inner += `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${colors[idx]}"/>`;
      if (val > 0) {
        inner += `<text x="${cx.toFixed(1)}" y="${y - 3}" font-size="8.5" font-weight="700" fill="#E2E8F0" text-anchor="middle">${val}</text>`;
      }
      inner += `<text x="${cx.toFixed(1)}" y="74" font-size="9" font-weight="700" fill="#94A3B8" text-anchor="middle">${labels[idx]}</text>`;
    });

    statsTimingHistogram.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
  }

  function renderWeakRhythmsList() {
    if (!statsWeakRhythms) return;
    const weak = getWeakRhythmFeatures(state.stats, 3);
    if (weak.length === 0) {
      statsWeakRhythms.innerHTML = '<div class="stats-row"><span>データが貯まると苦手リズムを自動診断します</span><strong>-</strong></div>';
      return;
    }

    statsWeakRhythms.innerHTML = weak
      .slice(0, 4)
      .map(
        (w) =>
          `<div class="weak-row"><span>${w.advice}</span><button type="button" class="weak-row-btn" data-modal-drill="${w.tag}">🎯 5回特訓</button></div>`,
      )
      .join('');

    statsWeakRhythms.querySelectorAll('[data-modal-drill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.modalDrill;
        stopCalibration();
        modalStats.classList.add('hidden');
        startFocusDrill(tag);
      });
    });
  }

  function updateLatencyUi() {
    rngLatencyOffset.value = String(state.settings.latencyOffsetMs);
    lblLatencyOffset.textContent = `${state.settings.latencyOffsetMs > 0 ? '+' : ''}${state.settings.latencyOffsetMs} ms`;
  }

  function updateHapticsUi() {
    if (!btnToggleHaptics) return;
    const on = Boolean(state.settings.hapticsEnabled);
    btnToggleHaptics.textContent = on ? '📳 振動 ON' : '📴 振動 OFF';
    btnToggleHaptics.classList.toggle('active', on);
    btnToggleHaptics.setAttribute('aria-pressed', String(on));
  }

  function renderStatsModal() {
    const st = state.stats;
    const rank = computeUserRank(st);
    if (lblRankTitle) lblRankTitle.textContent = `${rank.title}（${rank.jp}）`;
    if (lblRankXp) lblRankXp.textContent = `${rank.xp} XP`;
    if (lblEndlessBest) lblEndlessBest.textContent = `∞最高: ${st.endlessBestBars || 0}小節 / 🔥${st.endlessBestCombo || 0}`;
    if (barRankProgress) barRankProgress.style.width = `${rank.progressPct}%`;

    kpiToday.textContent = `${st.todayCount}回`;
    kpiTotal.textContent = `${st.totalCount}回`;
    kpiStreak.textContent = `${st.streak}日`;

    renderWeeklyChartSvg();
    renderTimingHistogramSvg();
    renderWeakRhythmsList();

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
    updateHapticsUi();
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

  if (btnDailyStart) {
    btnDailyStart.addEventListener('click', startDailyWorkout);
  }
  if (btnDailyStop) {
    btnDailyStop.addEventListener('click', () => {
      dailySession.active = false;
      updateDailyUi();
    });
  }
  if (btnFocusDrillStop) {
    btnFocusDrillStop.addEventListener('click', () => {
      focusDrill.active = false;
      updateFocusDrillUi();
    });
  }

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
      state.settings.tapBars = btn.dataset.tapBars === 'endless' ? 'endless' : Number(btn.dataset.tapBars);
      saveAppState(state);
      syncTapSettingsUi();
      createNewTapPhrase();
    });
  });

  document.querySelectorAll('[data-tap-meter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.tapMeter = Number(btn.dataset.tapMeter);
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
      if (state.settings.tapFeel === 'straight' && state.settings.tapLevel >= 2) {
        createNewTapPhrase();
      } else if (tapPhrase) {
        tapPhrase.feel = state.settings.tapFeel;
      }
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
    syncFlashSettingsUi();
    renderTapStaff({ showJudgments: tapStatus === 'done' });
    renderFlashStaff();
  });

  if (btnTapAutoTempo) {
    btnTapAutoTempo.addEventListener('click', () => {
      state.settings.tapAutoTempoUp = !state.settings.tapAutoTempoUp;
      saveAppState(state);
      syncTapSettingsUi();
    });
  }

  if (btnResultShowAnswers) {
    btnResultShowAnswers.addEventListener('click', () => {
      state.settings.tapShowAnswersOnDone = !state.settings.tapShowAnswersOnDone;
      saveAppState(state);
      syncTapSettingsUi();
      renderTapStaff({ showJudgments: tapStatus === 'done' });
    });
  }

  if (btnToggleTapSound) {
    btnToggleTapSound.addEventListener('click', () => {
      const cur = getTapFeedbackMode();
      const next = cur === 'trumpet' ? 'click' : cur === 'click' ? 'off' : 'trumpet';
      state.settings.tapFeedbackMode = next;
      state.settings.tapSoundEnabled = next !== 'off';
      audio.setTapSoundEnabled(next === 'click');
      if (next !== 'trumpet') {
        audio.stopSustainedTrumpetNote(null, { immediate: true });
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
      // Ignore unsupported pointer capture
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

  document.querySelectorAll('[data-flash-meter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.flashMeter = Number(btn.dataset.flashMeter);
      saveAppState(state);
      syncFlashSettingsUi();
      loadNextFlashQuestion();
    });
  });

  document.querySelectorAll('[data-flash-feel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.flashFeel = btn.dataset.flashFeel;
      saveAppState(state);
      syncFlashSettingsUi();
      loadNextFlashQuestion();
    });
  });

  if (rngFlashTempo) {
    rngFlashTempo.addEventListener('input', () => {
      state.settings.flashTempo = Number(rngFlashTempo.value);
      if (lblFlashTempo) lblFlashTempo.textContent = String(state.settings.flashTempo);
      saveAppState(state);
    });
  }

  if (btnFlashToggleChords) {
    btnFlashToggleChords.addEventListener('click', () => {
      state.settings.showChords = !state.settings.showChords;
      saveAppState(state);
      syncTapSettingsUi();
      syncFlashSettingsUi();
      renderTapStaff({ showJudgments: tapStatus === 'done' });
      renderFlashStaff();
    });
  }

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

  if (btnToggleHaptics) {
    btnToggleHaptics.addEventListener('click', () => {
      state.settings.hapticsEnabled = !state.settings.hapticsEnabled;
      saveAppState(state);
      updateHapticsUi();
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
      updateHeaderRankUi();
      updateDailyUi();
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
  updateHeaderRankUi();
  updateDailyUi();
  updateFocusDrillUi();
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
