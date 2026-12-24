'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const canvas3d = document.getElementById('gameCanvas3D');
let renderMode = '2d';
const ALLOW_3D_MODE = (typeof window !== 'undefined' && window.location && /[?&]render=3d(?:&|$)/.test(window.location.search || ''));

function is3DModeActive() {
    return renderMode === '3d' && typeof renderer3D !== 'undefined' && renderer3D.ready;
}

function updateRenderModeToggleUI() {
    const active3d = is3DModeActive();
    const labelHtml = active3d ? '<span>🧊</span><span>3D</span>' : '<span>🎨</span><span>2D</span>';
    const btnHud = document.getElementById('btn-render-mode');
    const btnTitle = document.getElementById('btn-render-mode-title');
    if (btnHud) {
        btnHud.innerHTML = labelHtml;
        btnHud.classList.toggle('border-cyan-500/80', active3d);
        btnHud.classList.toggle('bg-cyan-950/90', active3d);
        btnHud.classList.toggle('text-cyan-200', active3d);
        btnHud.classList.toggle('border-amber-500/80', !active3d);
        btnHud.classList.toggle('bg-zinc-900/90', !active3d);
        btnHud.classList.toggle('text-amber-300', !active3d);
    }
    if (btnTitle) {
        btnTitle.innerHTML = labelHtml;
        btnTitle.classList.toggle('border-cyan-500/70', active3d);
        btnTitle.classList.toggle('bg-cyan-950/90', active3d);
        btnTitle.classList.toggle('text-cyan-200', active3d);
        btnTitle.classList.toggle('border-amber-500/70', !active3d);
        btnTitle.classList.toggle('bg-zinc-900', !active3d);
        btnTitle.classList.toggle('text-amber-300', !active3d);
    }
    if (canvas3d) {
        canvas3d.classList.toggle('hidden', !active3d);
    }
}

function toggleRenderMode() {
    if (!ALLOW_3D_MODE) { renderMode = '2d'; updateRenderModeToggleUI(); return; }
    if (renderMode === '2d') {
        if (typeof renderer3D !== 'undefined' && !renderer3D.ready && canvas3d) {
            renderer3D.init(canvas3d);
        }
        if (typeof renderer3D !== 'undefined' && renderer3D.ready) {
            renderMode = '3d';
            const container = document.getElementById('viewport-container');
            const rect = container ? container.getBoundingClientRect() : null;
            const w3 = (typeof window !== 'undefined' && window.innerWidth) || (rect && rect.width) || 900;
            const h3 = (typeof window !== 'undefined' && window.innerHeight) || (rect && rect.height) || 520;
            renderer3D.resize(w3, h3);
        }
    } else {
        renderMode = '2d';
    }
    updateRenderModeToggleUI();
}

function resizeCanvas() {
    const container = document.getElementById('viewport-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    if (is3DModeActive() && typeof renderer3D !== 'undefined') {
        const w3 = (typeof window !== 'undefined' && window.innerWidth) || rect.width;
        const h3 = (typeof window !== 'undefined' && window.innerHeight) || rect.height;
        renderer3D.resize(w3, h3);
    }
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => {
    setTimeout(resizeCanvas, 80);
    setTimeout(resizeCanvas, 260);
});

let gameState = 'title';
let titlePhase = 'op'; // 'op' | 'splash' | 'home'
let opStartTime = (typeof performance !== 'undefined') ? performance.now() : 0;
const OP_DURATION_MS = 2500;
let lastTitlePhaseSwitchTime = 0;

const UI_SETTINGS_KEY = 'back_alley_brawl_ui_settings_v1';
let uiSettings = {
    btnSize: 'md',          // 'sm' | 'md' | 'lg'
    landscapeOpacity: 'mid', // 'low' | 'mid' | 'high'
    bgmTrack: 1,            // 0 | 1 | 2 | 3
    seEnabled: true,
    backGuardEnabled: true  // true: スト風後ろ入れ自動ガード / false: 専用ガードボタン式
};

function loadUISettings() {
    try {
        const raw = localStorage.getItem(UI_SETTINGS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                if (['sm', 'md', 'lg'].includes(parsed.btnSize)) uiSettings.btnSize = parsed.btnSize;
                if (['low', 'mid', 'high'].includes(parsed.landscapeOpacity)) uiSettings.landscapeOpacity = parsed.landscapeOpacity;
                if (typeof parsed.bgmTrack === 'number' && parsed.bgmTrack >= 0 && parsed.bgmTrack <= 3) uiSettings.bgmTrack = parsed.bgmTrack;
                if (typeof parsed.seEnabled === 'boolean') uiSettings.seEnabled = parsed.seEnabled;
                if (typeof parsed.backGuardEnabled === 'boolean') uiSettings.backGuardEnabled = parsed.backGuardEnabled;
            }
        }
    } catch (e) {}
}

function saveUISettings() {
    try {
        localStorage.setItem(UI_SETTINGS_KEY, JSON.stringify(uiSettings));
    } catch (e) {}
}

function applyUISettings() {
    if (typeof document !== 'undefined' && document.body) {
        document.body.setAttribute('data-ctrl-size', uiSettings.btnSize);
        document.body.setAttribute('data-ctrl-opacity', uiSettings.landscapeOpacity);
    }
    if (typeof sfx !== 'undefined' && sfx) {
        sfx.bgmTrack = uiSettings.bgmTrack;
        sfx.seEnabled = uiSettings.seEnabled;
    }
    updateBGMButtonLabel();
    const soundBtn = document.getElementById('btn-sound');
    if (soundBtn) soundBtn.textContent = uiSettings.seEnabled ? '🔊SE' : '🔇SE';
    const guardBtn = document.getElementById('btn-guard');
    if (guardBtn) guardBtn.classList.toggle('hidden', !!uiSettings.backGuardEnabled);
    syncSettingsModalUI();
    if (typeof resizeCanvas === 'function') resizeCanvas();
}

function syncSettingsModalUI() {
    const activePill = 'py-1.5 px-1 rounded-lg text-[11px] font-black bg-amber-500 text-black shadow cursor-pointer';
    const inactivePill = 'py-1.5 px-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
    [0, 1, 2, 3].forEach(n => {
        const el = document.getElementById('set-bgm-' + n);
        if (el) el.className = (uiSettings.bgmTrack === n) ? activePill : inactivePill;
    });
    const seOn = document.getElementById('set-se-on');
    const seOff = document.getElementById('set-se-off');
    if (seOn) seOn.className = uiSettings.seEnabled
        ? 'py-1.5 rounded-lg text-[11px] font-black bg-emerald-500 text-black shadow cursor-pointer'
        : 'py-1.5 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
    if (seOff) seOff.className = !uiSettings.seEnabled
        ? 'py-1.5 rounded-lg text-[11px] font-black bg-rose-500 text-white shadow cursor-pointer'
        : 'py-1.5 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
    ['sm', 'md', 'lg'].forEach(sz => {
        const el = document.getElementById('set-size-' + sz);
        if (el) el.className = (uiSettings.btnSize === sz) ? activePill : inactivePill;
    });
    ['low', 'mid', 'high'].forEach(op => {
        const el = document.getElementById('set-opacity-' + op);
        if (el) el.className = (uiSettings.landscapeOpacity === op) ? activePill : inactivePill;
    });
    const bgOn = document.getElementById('set-backguard-on');
    const bgOff = document.getElementById('set-backguard-off');
    if (bgOn) bgOn.className = uiSettings.backGuardEnabled
        ? 'py-1.5 px-1 rounded-lg text-[11px] font-black bg-emerald-500 text-black shadow cursor-pointer'
        : 'py-1.5 px-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
    if (bgOff) bgOff.className = !uiSettings.backGuardEnabled
        ? 'py-1.5 px-1 rounded-lg text-[11px] font-black bg-sky-400 text-black shadow cursor-pointer'
        : 'py-1.5 px-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
}

function setSettingsBGM(trackNum) {
    sfx.init();
    uiSettings.bgmTrack = Math.max(0, Math.min(3, Number(trackNum) || 0));
    saveUISettings();
    applyUISettings();
    if (uiSettings.bgmTrack === 0) sfx.stopBGM();
    else if (gameState === 'playing') sfx.startBGM();
    else sfx.block();
}

function setSettingsSE(enabled) {
    uiSettings.seEnabled = !!enabled;
    saveUISettings();
    applyUISettings();
    if (uiSettings.seEnabled) {
        sfx.init();
        sfx.block();
    }
}

function setControllerSize(sizeKey) {
    if (!['sm', 'md', 'lg'].includes(sizeKey)) return;
    sfx.init();
    sfx.block();
    uiSettings.btnSize = sizeKey;
    saveUISettings();
    applyUISettings();
}

function setControllerOpacity(opacityKey) {
    if (!['low', 'mid', 'high'].includes(opacityKey)) return;
    sfx.init();
    sfx.block();
    uiSettings.landscapeOpacity = opacityKey;
    saveUISettings();
    applyUISettings();
}

function setBackGuardMode(enabled) {
    sfx.init();
    sfx.block();
    uiSettings.backGuardEnabled = !!enabled;
    if (typeof keys !== 'undefined') keys.guard = false;
    saveUISettings();
    applyUISettings();
}

function openSettingsModal() {
    sfx.init();
    sfx.block();
    syncSettingsModalUI();
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeSettingsModal() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.add('hidden');
}

function openMovesFromSettings() {
    sfx.init();
    sfx.block();
    if (typeof BABCharRegistry !== 'undefined') BABCharRegistry.syncMovesModalDOM();
    const mm = document.getElementById('moves-modal');
    if (mm) mm.classList.remove('hidden');
}

function replayOpeningSequence() {
    if (typeof isOnlineActive === 'function' && isOnlineActive() && typeof disconnectOnlineAndExit === 'function') {
        disconnectOnlineAndExit();
    } else {
        returnToTitle();
    }
    sfx.init();
    sfx.whoosh();
    gameState = 'title';
    opStartTime = performance.now();
    setTitlePhase('op');
    resizeCanvas();
}

// Encyclopedia & Rumor Board modals are provided by js/codex.js (loaded before main.js).
if (typeof openEncyclopediaModal !== 'function') {
    window.openEncyclopediaModal = function () {
        const m = document.getElementById('encyclopedia-modal');
        if (m) m.classList.remove('hidden');
    };
}
if (typeof closeEncyclopediaModal !== 'function') {
    window.closeEncyclopediaModal = function () {
        const m = document.getElementById('encyclopedia-modal');
        if (m) m.classList.add('hidden');
    };
}
if (typeof openRumorBoardModal !== 'function') {
    window.openRumorBoardModal = function () {
        const m = document.getElementById('rumor-board-modal');
        if (m) m.classList.remove('hidden');
    };
}
if (typeof closeRumorBoardModal !== 'function') {
    window.closeRumorBoardModal = function () {
        const m = document.getElementById('rumor-board-modal');
        if (m) m.classList.add('hidden');
    };
}

function setTitlePhase(nextPhase) {
    titlePhase = nextPhase;
    lastTitlePhaseSwitchTime = performance.now();
    const titleScreen = document.getElementById('title-screen');
    const splashUI = document.getElementById('title-splash-ui');
    const skipHint = document.getElementById('op-skip-hint');
    const homeScreen = document.getElementById('home-screen');
    const topHudBar = document.getElementById('top-hud-bar');
    const ctrlDeck = document.getElementById('controller-deck');
    const selectScreen = document.getElementById('char-select-screen');
    const btnCharTop = document.getElementById('btn-char-select-top');

    if (typeof hideMatchResultOverlay === 'function') hideMatchResultOverlay();
    if (topHudBar) topHudBar.classList.add('hidden');
    if (ctrlDeck) ctrlDeck.classList.add('hidden');
    if (selectScreen) selectScreen.classList.add('hidden');
    if (btnCharTop) btnCharTop.classList.add('hidden');

    if (nextPhase === 'op') {
        if (titleScreen) titleScreen.classList.remove('hidden');
        if (splashUI) splashUI.classList.add('hidden');
        if (skipHint) skipHint.classList.remove('hidden');
        if (homeScreen) homeScreen.classList.add('hidden');
    } else if (nextPhase === 'splash') {
        if (typeof updateTitleUnlockStatus === 'function') updateTitleUnlockStatus();
        if (titleScreen) titleScreen.classList.remove('hidden');
        if (splashUI) splashUI.classList.remove('hidden');
        if (skipHint) skipHint.classList.add('hidden');
        if (homeScreen) homeScreen.classList.add('hidden');
    } else {
        if (typeof updateTitleUnlockStatus === 'function') updateTitleUnlockStatus();
        if (titleScreen) titleScreen.classList.add('hidden');
        if (splashUI) splashUI.classList.add('hidden');
        if (skipHint) skipHint.classList.add('hidden');
        if (homeScreen) homeScreen.classList.remove('hidden');
        if (typeof BABScenario !== 'undefined' && typeof BABScenario.checkScenarioUnlocks === 'function') {
            BABScenario.checkScenarioUnlocks({ deferModal: false });
        }
    }
}

function handleTitleScreenInteraction() {
    if (gameState !== 'title') return;
    if (titlePhase === 'op') {
        try { sfx.init(); sfx.whoosh(); } catch (e) {}
        setTitlePhase('splash');
        return;
    }
    if (titlePhase === 'splash') {
        if (performance.now() - lastTitlePhaseSwitchTime < 280) return;
        try {
            sfx.init();
            sfx.superFlash();
        } catch (e) {}
        setTitlePhase('home');
    }
}

let activeSelectSide = 'p1';
let activeCharFilter = 'all'; // 'all' | 'normal' | 'boss' | 'intrusion'
let resultOverlayTimer = null;
let resultOverlayContext = null;

function hideMatchResultOverlay() {
    if (resultOverlayTimer) {
        clearTimeout(resultOverlayTimer);
        resultOverlayTimer = null;
    }
    resultOverlayContext = null;
    const el = document.getElementById('match-result-overlay');
    if (el) el.classList.add('hidden');
}

function scheduleMatchResultOverlay(opts, delayMs = 1650) {
    if (resultOverlayTimer) clearTimeout(resultOverlayTimer);
    resultOverlayTimer = setTimeout(() => {
        resultOverlayTimer = null;
        if (gameState !== 'ko') return;
        showMatchResultOverlay(opts);
    }, delayMs);
}

function showMatchResultOverlay(opts) {
    const el = document.getElementById('match-result-overlay');
    if (!el) return;
    const o = opts || {};
    resultOverlayContext = o;

    const kickerEl = document.getElementById('result-overlay-kicker');
    const titleEl = document.getElementById('result-overlay-title');
    const subEl = document.getElementById('result-overlay-sub');
    const nextBtn = document.getElementById('btn-result-next-stage');
    const rematchBtn = document.getElementById('btn-result-rematch');
    const dojoBtn = document.getElementById('btn-result-dojo');
    const selectBtn = document.getElementById('btn-result-select');

    const tone = o.kickerTone || 'amber';
    if (kickerEl) {
        kickerEl.textContent = o.kicker || 'MATCH RESULT';
        kickerEl.className = tone === 'rose'
            ? 'inline-block px-3 py-0.5 rounded-full bg-rose-500/20 border border-rose-400 text-[10px] font-black tracking-widest text-rose-300'
            : (tone === 'sky'
                ? 'inline-block px-3 py-0.5 rounded-full bg-sky-500/20 border border-sky-400 text-[10px] font-black tracking-widest text-sky-300'
                : 'inline-block px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-[10px] font-black tracking-widest text-amber-300');
    }
    if (titleEl) titleEl.textContent = o.title || 'MATCH RESULT';
    if (subEl) subEl.textContent = o.sub || '';
    const quoteEl = document.getElementById('result-overlay-quote');
    if (quoteEl) {
        if (o.victoryQuote) {
            quoteEl.textContent = o.victoryQuote;
            quoteEl.classList.remove('hidden');
        } else {
            quoteEl.textContent = '';
            quoteEl.classList.add('hidden');
        }
    }

    if (nextBtn) {
        const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
        if (typeof o.scenarioNextEpIdx === 'number') {
            nextBtn.textContent = `📜 次の話へ進む（${o.scenarioNextTitle || 'NEXT'}） ▶`;
            nextBtn.classList.remove('hidden');
        } else if (typeof o.nextStageIdx === 'number' && o.nextStageIdx >= 0 && o.nextStageIdx < curLadder.length) {
            const nextCid = curLadder[o.nextStageIdx];
            const nextName = CHAR_DISPLAY_NAMES[nextCid] || nextCid;
            const prefix = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) ? '裏STAGE' : 'STAGE';
            nextBtn.textContent = `⚔️ 次のステージへ（${prefix} ${o.nextStageIdx + 1}: ${nextName}）`;
            nextBtn.classList.remove('hidden');
        } else {
            nextBtn.classList.add('hidden');
        }
    }
    if (rematchBtn) {
        rematchBtn.textContent = o.rematchLabel || '🔁 もう1戦（即リマッチ）';
        rematchBtn.classList.toggle('hidden', !!o.hideRematch);
    }
    if (dojoBtn && selectBtn) {
        selectBtn.textContent = o.hideSelectToScenario ? '📜 シナリオ一覧へ' : '👥 キャラ選択へ';
        if (o.showDojo) {
            dojoBtn.classList.remove('hidden');
            selectBtn.classList.remove('col-span-2');
        } else {
            dojoBtn.classList.add('hidden');
            selectBtn.classList.add('col-span-2');
        }
    }
    el.classList.remove('hidden');
}

function resultOverlayNextStage() {
    const ctxData = resultOverlayContext || {};
    hideMatchResultOverlay();
    if (typeof ctxData.scenarioNextEpIdx === 'number' && typeof BABScenario !== 'undefined') {
        BABScenario.nextEpisodeFromOverlay();
        return;
    }
    const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
    if (typeof ctxData.nextStageIdx === 'number' && ctxData.nextStageIdx < curLadder.length) {
        if (typeof setActiveChallengeStageIndex === 'function') setActiveChallengeStageIndex(ctxData.nextStageIdx);
        else challengeStageIndex = ctxData.nextStageIdx;
        selectedP2Id = curLadder[ctxData.nextStageIdx];
    }
    launchMatchCore();
}

function resultOverlayRematch() {
    const ctxData = resultOverlayContext || {};
    hideMatchResultOverlay();
    if (ctxData.rematchType === 'scenario' && typeof BABScenario !== 'undefined') {
        BABScenario.rematchCurrentEpisode();
        return;
    }
    const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
    if (ctxData.rematchType === 'survival') {
        const pool = getSurvivalAllowedPool();
        selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
    } else if (ctxData.rematchType === 'challenge' && typeof ctxData.rematchStageIdx === 'number') {
        if (typeof setActiveChallengeStageIndex === 'function') setActiveChallengeStageIndex(ctxData.rematchStageIdx);
        else challengeStageIndex = ctxData.rematchStageIdx;
        selectedP2Id = curLadder[Math.min(ctxData.rematchStageIdx, curLadder.length - 1)];
    }
    launchMatchCore();
}

function resultOverlayOpenDojo() {
    hideMatchResultOverlay();
    openCharacterSelect();
    openProgressionModal('shop');
}

function resultOverlayGoSelect() {
    const ctxData = resultOverlayContext || {};
    hideMatchResultOverlay();
    if (ctxData.hideSelectToScenario && typeof BABScenario !== 'undefined') {
        BABScenario.returnToScenarioList();
        return;
    }
    openCharacterSelect();
}

let gameMode = 'challenge'; // 'challenge' | 'survival' | 'vs' | 'training'
let selectedP1Id = 'ryuji';
let selectedP2Id = 'takeshi';
let selectedStage = 'alley';
let selectedStageChoice = 'alley'; // 'alley' | 'gym' | 'hospital' | 'livehouse' | 'desktop' | 'random'
const PLAYABLE_STAGE_IDS = ['alley', 'gym', 'hospital', 'livehouse', 'desktop'];
const STAGE_LABELS = {
    alley: '🧱路地裏',
    gym: '🏋️ジム',
    hospital: '🏥病院',
    livehouse: '🎸ライブ',
    desktop: '💻PC',
    random: '🎲おまかせ'
};

function pickThematicStageForChar(charId) {
    if (['incho', 'matron', 'sayuri', 'stretcher', 'roentgen', 'drskull', 'bacteria', 'pulserobo', 'drgenom', 'drpest', 'drkirameki'].includes(charId)) return 'hospital';
    if (['hellshred', 'slotjack', 'melo', 'mokugyo', 'amaterasu', 'sanpachi', 'circusjoker', 'puppetmaestro', 'ringmaster', 'roulettequeen', 'eldorado'].includes(charId)) return 'livehouse';
    if (['error98', 'bitbraver', 'tanaka', 'bsodzero', 'brokerleak'].includes(charId)) return 'desktop';
    if (['gallo', 'gigapump', 'takeshi', 'totonoi', 'vulcan', 'unko'].includes(charId)) return 'gym';
    return 'alley';
}

function resolveStageForMatch() {
    if (gameMode === 'scenario' && typeof BABScenario !== 'undefined') {
        const scEp = BABScenario.getActiveEpisode();
        if (scEp && scEp.stage && PLAYABLE_STAGE_IDS.includes(scEp.stage)) return scEp.stage;
        return 'alley';
    }
    if (gameMode === 'challenge' && selectedStageChoice === 'random') {
        return pickThematicStageForChar(selectedP2Id);
    }
    if (selectedStageChoice === 'random') {
        return PLAYABLE_STAGE_IDS[Math.floor(Math.random() * PLAYABLE_STAGE_IDS.length)];
    }
    return PLAYABLE_STAGE_IDS.includes(selectedStageChoice) ? selectedStageChoice : 'alley';
}

function syncStageSelectorUI() {
    ['alley', 'gym', 'hospital', 'livehouse', 'desktop', 'random'].forEach(st => {
        const btn = document.getElementById('cs-stage-' + st);
        if (!btn) return;
        btn.className = (selectedStageChoice === st)
            ? 'px-1.5 py-1 rounded-lg text-[9.5px] sm:text-[10.5px] font-black bg-amber-500 text-black shadow cursor-pointer whitespace-nowrap transition-all'
            : 'px-1.5 py-1 rounded-lg text-[9.5px] sm:text-[10.5px] font-bold bg-zinc-900/90 border border-zinc-700 text-zinc-300 hover:bg-zinc-800 cursor-pointer whitespace-nowrap transition-all';
    });
}

let cpuDifficulty = 'normal';
let customTitlePhoto = null;

let currentRound = 1;
let p1RoundWins = 0;
let p2RoundWins = 0;
let challengeContinuesUsed = 0;
let survivalWaveTookDamage = false;
let lastSurvivalBossId = null;
function recordSurvivalP1Damaged() {
    if (gameMode === 'survival' && gameState === 'playing') {
        survivalWaveTookDamage = true;
    }
}
let lockedPreviewP1 = null;
let lockedPreviewP2 = null;
let challengeMatchMetrics = {
    justGuards: 0,
    maxCombo: 0,
    p1TookDamage: false,
    lastFinishSuper: false,
    guardBreaks: 0,
    usedLight: false,
    usedHeavy: false,
    usedSpecial: false,
    usedSuper: false,
    totalHits: 0,
    counterHits: 0,
    hadPerfectRound: false,
    guards: 0
};
let intrusionState = {
    active: false,
    pending: false,
    isSurvivalExBoss: false,
    charId: null,
    bannerText: '',
    subText: '',
    stageIdx: 0,
    timer: 0,
    maxTimer: 140,
    timeoutId: null
};
let player1 = new Fighter('ryuji', true);
let player2 = new Fighter('takeshi', false);
let roundTimer = 99;
let frameCounter = 0;
let hitStopFrames = 0;
let superFreezeFrames = 0;
let superFreezeMax = 24;
let superAttacker = null;
let shakeTime = 0;
let shakeMag = 0;
let koSlowMoFrames = 0;
let screenFlashTimer = 0;
let screenFlashMax = 1;
let screenFlashColor = '#ffffff';
let cameraBounceY = 0;
let bannerMessage = '';
let bannerTimer = 0;
let dramaticKoState = {
    active: false,
    timer: 0,
    maxTimer: 112,
    focusX: 450,
    focusY: 330,
    targetZoom: 1.32,
    currentZoom: 1.0,
    isDramatic: false,
    badge: 'K.O.!!',
    moveName: '',
    attackerName: '',
    accentColor: '#fde047',
    subColor: '#ef4444'
};

function isDramaticCinemaHolding() {
    return (
        typeof gameState !== 'undefined' &&
        gameState === 'ko' &&
        dramaticKoState &&
        dramaticKoState.active &&
        dramaticKoState.timer > 24
    );
}

function syncDramaticKoCinemaClass() {
    if (typeof document === 'undefined' || !document.body) return;
    const hold = isDramaticCinemaHolding();
    if (document.body.classList.contains('dramatic-ko-cinema') !== hold) {
        document.body.classList.toggle('dramatic-ko-cinema', hold);
    }
}

function resetVisualEffectsState() {
    koSlowMoFrames = 0;
    screenFlashTimer = 0;
    screenFlashMax = 1;
    cameraBounceY = 0;
    dramaticKoState.active = false;
    dramaticKoState.timer = 0;
    dramaticKoState.currentZoom = 1.0;
    dramaticKoState.isDramatic = false;
    dramaticKoState.moveName = '';
    syncDramaticKoCinemaClass();
    if (typeof impactEffects !== 'undefined') impactEffects = [];
}

function clearLockedPreviews() {
    lockedPreviewP1 = null;
    lockedPreviewP2 = null;
}

function resetChallengeMatchMetrics() {
    challengeMatchMetrics.justGuards = 0;
    challengeMatchMetrics.maxCombo = 0;
    challengeMatchMetrics.p1TookDamage = false;
    challengeMatchMetrics.lastFinishSuper = false;
    challengeMatchMetrics.guardBreaks = 0;
    challengeMatchMetrics.usedLight = false;
    challengeMatchMetrics.usedHeavy = false;
    challengeMatchMetrics.usedSpecial = false;
    challengeMatchMetrics.usedSuper = false;
    challengeMatchMetrics.totalHits = 0;
    challengeMatchMetrics.counterHits = 0;
    challengeMatchMetrics.hadPerfectRound = false;
    challengeMatchMetrics.guards = 0;
}

function recordChallengeGuard() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.guards++;
    }
}

function recordChallengeHit() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.totalHits++;
    }
}

function recordChallengeCounterHit() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.counterHits++;
    }
}

function recordChallengeGuardBreak() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.guardBreaks++;
    }
}

function recordChallengeMoveUsed(baseType) {
    if (gameMode !== 'challenge' || gameState !== 'playing' || intrusionState.active) return;
    if (baseType === 'light') challengeMatchMetrics.usedLight = true;
    else if (baseType === 'heavy') challengeMatchMetrics.usedHeavy = true;
    else if (baseType === 'special') challengeMatchMetrics.usedSpecial = true;
    else if (baseType === 'super') challengeMatchMetrics.usedSuper = true;
}

function recordChallengeJustGuard() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.justGuards++;
    }
}

function recordChallengeCombo(hits) {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        if (hits > challengeMatchMetrics.maxCombo) challengeMatchMetrics.maxCombo = hits;
    }
}

function recordChallengeP1Damaged() {
    if (gameMode === 'challenge' && gameState === 'playing' && !intrusionState.active) {
        challengeMatchMetrics.p1TookDamage = true;
    }
}

function recordChallengeRoundFinish(isSuperKill) {
    if (gameMode === 'challenge' && !intrusionState.active) {
        challengeMatchMetrics.lastFinishSuper = !!isSuperKill;
    }
}

function clearIntrusionState() {
    if (intrusionState.timeoutId) {
        clearTimeout(intrusionState.timeoutId);
        intrusionState.timeoutId = null;
    }
    intrusionState.active = false;
    intrusionState.pending = false;
    intrusionState.isSurvivalExBoss = false;
    intrusionState.charId = null;
    intrusionState.bannerText = '';
    intrusionState.subText = '';
    intrusionState.stageIdx = 0;
    intrusionState.timer = 0;
    const modal = document.getElementById('intrusion-continue-modal');
    if (modal) modal.classList.add('hidden');
}

function evaluateChallengeIntrusionTrigger(clearedStageNum, defeatedCharId) {
    if (gameMode !== 'challenge' || intrusionState.active) return null;

    // 2周目（裏チャレンジ）プレイ中は2周目専用の隠し乱入テーブルのみ判定！
    if (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) {
        if (defeatedCharId === 'kokuryu' && !vsUnlocked.senju && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('senju')) && !challengeMatchMetrics.p1TookDamage && player1 && player1.hp >= player1.maxHp) {
            return {
                charId: 'senju',
                bannerText: '🙏 究極神罰降臨!!：巨像・千手観音 顕現!!',
                subText: 'NO-DAMAGE KOKURYU — ULTIMATE SECRET BOSS',
                stageIdx: CHALLENGE_LADDER.length
            };
        }
        if (clearedStageNum >= 6 && !vsUnlocked.masaki && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('masaki')) && ((player1 && (player1.hp / Math.max(1, player1.maxHp)) >= 0.60) || challengeMatchMetrics.counterHits >= 1)) {
            return {
                charId: 'masaki',
                bannerText: '⚾ 裏・熱血乱入!!：剛速球・マサキ 登板!!',
                subText: '165KM/H GYRO FASTBALL INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 9 && !vsUnlocked.matryona && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('matryona')) && ((player1 && (player1.hp / Math.max(1, player1.maxHp)) <= 0.50) || challengeMatchMetrics.maxCombo >= 5)) {
            return {
                charId: 'matryona',
                bannerText: '🪆 パカッと裏乱入!!：入れ子怪人 マトリョーナ 出現!!',
                subText: '5-STAGE NESTING DOLL INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 12 && !vsUnlocked.drgenom && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('drgenom')) && (challengeMatchMetrics.guardBreaks >= 1 || challengeMatchMetrics.totalHits >= 10)) {
            return {
                charId: 'drgenom',
                bannerText: '🩺 倫理規定違反!!：闇医者 Dr.ゲノム ＆ キメラ0号 乱入!!',
                subText: 'FORBIDDEN CHIMERA OPERATION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 14 && !vsUnlocked.circusjoker && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('circusjoker')) && (challengeMatchMetrics.maxCombo >= 6 || (player1 && (player1.hp / Math.max(1, player1.maxHp)) <= 0.40))) {
            return {
                charId: 'circusjoker',
                bannerText: '🎪 カオス乱入!!：玉乗り道化師 サーカス・ジョーカー 登場!!',
                subText: 'RANDOM CHAOS JUGGLING INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 16 && !vsUnlocked.mokugyo && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('mokugyo')) && (challengeMatchMetrics.justGuards >= 1 || challengeMatchMetrics.guards >= 3)) {
            return {
                charId: 'mokugyo',
                bannerText: '🔔 煩悩粉砕LIVE!!：DJ和尚・モクギョ 降臨!!',
                subText: '108 BONNOU BEAT INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 18 && !vsUnlocked.puppetmaestro && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('puppetmaestro')) && (challengeMatchMetrics.guardBreaks >= 2 || roundTimer >= 75)) {
            return {
                charId: 'puppetmaestro',
                bannerText: '🎭 呪いの開演!!：腹話術師 パペット・マエストロ 登場!!',
                subText: 'CURSED MARIONETTE THEATER INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 21 && !vsUnlocked.roulettequeen && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('roulettequeen')) && (challengeMatchMetrics.counterHits >= 2 || challengeMatchMetrics.totalHits >= 14)) {
            return {
                charId: 'roulettequeen',
                bannerText: '🎰 紅女帝乱入!!：ルーレット・クイーン 降臨!!',
                subText: 'VIP CASINO ROULETTE INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 25 && !vsUnlocked.zeta00 && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('zeta00')) && (challengeContinuesUsed === 0 || challengeMatchMetrics.lastFinishSuper)) {
            return {
                charId: 'zeta00',
                bannerText: '👽 ── 第三種接近遭遇 ──：観測者グレイ (CODE: ZETA-00)',
                subText: 'SIGNAL LOST... UNKNOWN AERIAL PHENOMENON DETECTED',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 23 && !vsUnlocked.kanibbean && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('kanibbean')) && ((challengeMatchMetrics.usedLight && challengeMatchMetrics.usedHeavy && challengeMatchMetrics.usedSpecial) || (p1RoundWins >= 2 && p2RoundWins === 0))) {
            return {
                charId: 'kanibbean',
                bannerText: '🏴‍☠️🦀 紅海賊団襲来!!：パイレーツ・オブ・カニビアン 乱入!!',
                subText: 'PIRATES OF KANIBBEAN — BROADSIDES READY',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        if (clearedStageNum >= 20 && !vsUnlocked.manhole && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('manhole')) && (challengeMatchMetrics.lastFinishSuper || roundTimer >= 70)) {
            return {
                charId: 'manhole',
                bannerText: '🕳️ 地下迷宮より急襲!!：マンホール・ジャック 出現!!',
                subText: 'UNDERGROUND SEWER GATOR INTRUSION',
                stageIdx: Math.min(CHALLENGE_LADDER.length - 1, clearedStageNum)
            };
        }
        return null;
    }
    if (defeatedCharId === 'maou' && !vsUnlocked.azazel && (challengeMatchMetrics.lastFinishSuper || challengeContinuesUsed === 0)) {
        return {
            charId: 'azazel',
            bannerText: 'WARNING!! 終末の審判：アザゼル',
            stageIdx: CHALLENGE_LADDER.length - 1
        };
    }
    if (clearedStageNum >= 5 && !vsUnlocked.aiki && player1 && (player1.hp / Math.max(1, player1.maxHp)) <= 0.30) {
        return {
            charId: 'aiki',
            bannerText: '電話に出ろ…乱入者：AIKI',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 7 && !vsUnlocked.bitbraver && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('bitbraver')) && challengeMatchMetrics.usedLight && challengeMatchMetrics.usedHeavy && challengeMatchMetrics.usedSpecial && challengeMatchMetrics.usedSuper) {
        return {
            charId: 'bitbraver',
            bannerText: 'ERROR 0x08：異世界のバグ勇者 ドット・ブレイバー 乱入!!',
            subText: 'しらない カセットが ささりました',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 8 && !vsUnlocked.mofumofu && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('mofumofu')) && (challengeMatchMetrics.maxCombo >= 5 || !challengeMatchMetrics.usedSuper)) {
        return {
            charId: 'mofumofu',
            bannerText: '🎀 ご当地キャラ乱入！：モフモフ様 が あらわれた！',
            subText: '…セナカ ノ チャック ヲ ミルナ',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 10 && !vsUnlocked.musashi && (challengeMatchMetrics.maxCombo >= 10 || (!challengeMatchMetrics.p1TookDamage && player1 && player1.hp >= player1.maxHp))) {
        return {
            charId: 'musashi',
            bannerText: 'ERROR // 機密プロトコル：零式 起動',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 11 && !vsUnlocked.kouramaru && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('kouramaru')) && (challengeMatchMetrics.guards >= 3 || roundTimer <= 80)) {
        return {
            charId: 'kouramaru',
            bannerText: 'WARNING // 鉄壁の甲羅：甲羅丸 参戦!!（※割れ注意）',
            subText: 'SHIELD TURTLE INTRUSION',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 12 && !vsUnlocked.hellshred && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('hellshred')) && (challengeMatchMetrics.totalHits >= 15 || challengeMatchMetrics.lastFinishSuper)) {
        return {
            charId: 'hellshred',
            bannerText: 'WARNING // 爆音乱入LIVE：ヘル・シュレッド 開演!!',
            subText: 'LIVE STAGE CRASH!!',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 14 && !vsUnlocked.kurogane && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('kurogane')) && (challengeMatchMetrics.guardBreaks >= 2 || roundTimer >= 70)) {
        return {
            charId: 'kurogane',
            bannerText: 'WARNING // 戦場制圧作戦：鬼軍曹クロガネ 降下!!',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 15 && !vsUnlocked.karin && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('karin')) && (roundTimer >= 80 || (p1RoundWins >= 2 && p2RoundWins === 0))) {
        return {
            charId: 'karin',
            bannerText: '🍜 熱々出前乱入！：爆走バイト・カリン 到着!!',
            subText: '3 MINUTES DELIVERY RUSH',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 16 && !vsUnlocked.error98 && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('error98')) && (challengeMatchMetrics.counterHits >= 2 || (player1 && (player1.hp / Math.max(1, player1.maxHp)) >= 0.70))) {
        return {
            charId: 'error98',
            bannerText: 'FATAL ERROR 0x98：システム異常『エラー98』強制起動!!',
            subText: 'DO NOT LOOK AT THE HIDDEN FILE',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 17 && !vsUnlocked.sachiko && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('sachiko')) && ((player1 && (player1.hp / Math.max(1, player1.maxHp)) <= 0.50) || challengeMatchMetrics.guardBreaks >= 1)) {
        return {
            charId: 'sachiko',
            bannerText: '🛍️ タイムセール乱入！：特売ハンター・サチコ 参戦!!',
            subText: 'HALF-PRICE BARGAIN BATTLE',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 18 && !vsUnlocked.father && (challengeMatchMetrics.justGuards >= 2 || (p1RoundWins >= 2 && p2RoundWins === 0))) {
        return {
            charId: 'father',
            bannerText: '黙示録ノ使徒：ヨハネ 降臨',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 19 && !vsUnlocked.tanaka && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('tanaka')) && ((p1RoundWins >= 2 && p2RoundWins >= 1) || roundTimer <= 75)) {
        return {
            charId: 'tanaka',
            bannerText: '💼 深夜24時超過！：残業戦士・タナカ 乱入!!',
            subText: 'OVERTIME LIMIT EXCEEDED',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 20 && !vsUnlocked.cinemanoir && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('cinemanoir')) && ((p1RoundWins >= 2 && p2RoundWins >= 1) || challengeMatchMetrics.hadPerfectRound)) {
        return {
            charId: 'cinemanoir',
            bannerText: 'SPECIAL SCENE：無声映画の怪人『シネマ・ノワール』開演!!',
            subText: 'ACTION — SILENT FILM REEL',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 21 && !vsUnlocked.melo && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('melo')) && (challengeMatchMetrics.totalHits >= 12 || challengeMatchMetrics.maxCombo >= 6)) {
        return {
            charId: 'melo',
            bannerText: '🎤 ゲリラLIVE開演！：爆レス天使・メロ 降臨!!',
            subText: 'ENCORE STAGE INTRUSION',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    if (clearedStageNum >= 23 && !vsUnlocked.mira && (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered('mira')) && (challengeMatchMetrics.lastFinishSuper || (challengeMatchMetrics.counterHits >= 1 && challengeMatchMetrics.guardBreaks >= 1))) {
        return {
            charId: 'mira',
            bannerText: '📸 緊急生配信！：バズ姫・ミラ 乱入!!',
            subText: '1M FOLLOWERS VIRAL STREAM',
            stageIdx: Math.min(CHALLENGE_STAGE_SCALING.length - 1, clearedStageNum)
        };
    }
    return null;
}

function startIntrusionWarningCutin(trigger) {
    if (!trigger || !trigger.charId) return;
    hideMatchResultOverlay();
    if (intrusionState.timeoutId) {
        clearTimeout(intrusionState.timeoutId);
        intrusionState.timeoutId = null;
    }
    intrusionState.pending = false;
    intrusionState.active = true;
    intrusionState.charId = trigger.charId;
    intrusionState.bannerText = trigger.bannerText || '';
    intrusionState.subText = trigger.subText || '';
    intrusionState.stageIdx = typeof trigger.stageIdx === 'number' ? trigger.stageIdx : challengeStageIndex;
    intrusionState.isSurvivalExBoss = !!trigger.isSurvivalExBoss;
    intrusionState.maxTimer = 140;
    intrusionState.timer = 140;
    gameState = 'intrusion_warning';
    sfx.init();
    sfx.superFlash();
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#ffffff', 14);
}

function launchIntrusionBattle() {
    hideMatchResultOverlay();
    if (!intrusionState.charId) {
        clearIntrusionState();
        openCharacterSelect();
        return;
    }
    const modal = document.getElementById('intrusion-continue-modal');
    if (modal) modal.classList.add('hidden');
    intrusionState.pending = false;
    intrusionState.active = true;
    intrusionState.timer = 0;
    selectedP2Id = intrusionState.charId;
    launchMatchCore(true);
}

function openIntrusionContinueModal() {
    hideMatchResultOverlay();
    const modal = document.getElementById('intrusion-continue-modal');
    if (!modal) {
        giveUpIntrusionBattle();
        return;
    }
    const intrName = CHAR_DISPLAY_NAMES[intrusionState.charId] || intrusionState.charId || '乱入者';
    const tEl = document.getElementById('intrusion-continue-title');
    const dEl = document.getElementById('intrusion-continue-desc');
    if (tEl) tEl.textContent = `『${intrName}』に敗北...`;
    if (dEl) dEl.textContent = (intrusionState.isSurvivalExBoss && intrusionState.charId === 'hyakki')
        ? `コンティニューして究極隠し大ボス『${intrName}』へ再挑戦できます！撃破すれば『看護師長』がプレイアブル解放されます！`
        : `コンティニューして乱入戦へ再挑戦できます！撃破すれば『${intrName}』が即座にプレイアブル解放されます。`;
    modal.classList.remove('hidden');
}

function continueIntrusionBattle() {
    sfx.init();
    sfx.superFlash();
    challengeContinuesUsed++;
    const modal = document.getElementById('intrusion-continue-modal');
    if (modal) modal.classList.add('hidden');
    launchIntrusionBattle();
}

function giveUpIntrusionBattle() {
    sfx.init();
    sfx.block();
    const wasSurvEx = !!intrusionState.isSurvivalExBoss;
    clearIntrusionState();
    if (wasSurvEx && gameMode === 'survival') {
        saveGameProgress();
        showMatchResultOverlay({
            kicker: 'SURVIVAL EX BOSS DEFEAT',
            kickerTone: 'rose',
            title: `💀 究極大ボス『百鬼夜行』に敗北… (記録 ${survivalStreak}連勝)`,
            sub: `最高記録：${bestSurvivalStreak}連勝（50戦目ヘリオスをノーダメージ撃破で再び顕現！）`,
            showDojo: true,
            rematchType: 'survival'
        });
        return;
    }
    openCharacterSelect();
}

const keys = { left: false, right: false, up: false, down: false, special: false, guard: false };
let lastFrameTime = performance.now();

function getCharFilterCategory(id) {
    const regDef = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) ? BABCharRegistry.get(id) : null;
    if ((typeof isIntrusionCharId === 'function' && isIntrusionCharId(id)) || (regDef && String(regDef.unlockTag || '').includes('乱入'))) {
        return 'intrusion';
    }
    if (['maou', 'kokuryu', 'venus', 'abyss', 'helios'].includes(id) || (typeof isPasscodeOnlyChar === 'function' && isPasscodeOnlyChar(id)) || (regDef && regDef.type === 'boss')) {
        return 'boss';
    }
    return 'normal';
}

function applyCharFilterToCards() {
    const counts = { all: ALL_CHAR_IDS.length, normal: 0, boss: 0, intrusion: 0 };
    let visibleCount = 0;
    for (let i = 0; i < ALL_CHAR_IDS.length; i++) {
        const id = ALL_CHAR_IDS[i];
        const cat = getCharFilterCategory(id);
        counts[cat] = (counts[cat] || 0) + 1;
        const match = (activeCharFilter === 'all') || (cat === activeCharFilter);
        if (match) visibleCount++;
        const p1Card = document.getElementById('p1-card-' + id);
        const p2Card = document.getElementById('p2-card-' + id);
        if (p1Card) p1Card.classList.toggle('char-filter-hidden', !match);
        if (p2Card) p2Card.classList.toggle('char-filter-hidden', !match);
    }
    const labels = {
        all: `すべて(${counts.all})`,
        normal: `通常(${counts.normal})`,
        boss: `ボス(${counts.boss})`,
        intrusion: `隠し乱入(${counts.intrusion})`
    };
    ['all', 'normal', 'boss', 'intrusion'].forEach(key => {
        const btn = document.getElementById('filter-tab-' + key);
        if (!btn) return;
        btn.textContent = labels[key];
        btn.className = (activeCharFilter === key)
            ? 'py-1 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-black bg-amber-500 text-black shadow cursor-pointer whitespace-nowrap truncate'
            : 'py-1 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer whitespace-nowrap truncate';
    });
    const c1 = document.getElementById('p1-filter-count');
    const c2 = document.getElementById('p2-filter-count');
    if (c1) c1.textContent = `表示: ${visibleCount}体`;
    if (c2) c2.textContent = `表示: ${visibleCount}体`;
}

function setCharFilter(filterKey) {
    if (!['all', 'normal', 'boss', 'intrusion'].includes(filterKey)) return;
    sfx.init();
    sfx.block();
    activeCharFilter = filterKey;
    applyCharFilterToCards();
}

function syncSelectSideTabUI() {
    const onlineActive = isOnlineActive();
    const lockP2 = onlineActive || gameMode === 'training';
    if (lockP2) activeSelectSide = 'p1';

    const p1Box = document.getElementById('p1-select-box');
    const p2Box = document.getElementById('p2-select-box');
    if (p1Box) p1Box.classList.toggle('select-side-hidden', activeSelectSide !== 'p1');
    if (p2Box) p2Box.classList.toggle('select-side-hidden', lockP2 || activeSelectSide !== 'p2');

    const tabP1 = document.getElementById('tab-select-p1');
    const tabP2 = document.getElementById('tab-select-p2');
    const tabP2Label = document.getElementById('tab-select-p2-label');
    const randP2Btn = document.getElementById('btn-random-p2');

    if (tabP2Label) {
        const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
        const loopTag = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) ? '裏S' : 'S';
        tabP2Label.textContent = gameMode === 'training'
            ? '🧸 人形'
            : (gameMode === 'challenge' ? `🟥 ${loopTag}${curStIdx + 1}` : '🟥 CPU');
    }
    if (tabP1) {
        tabP1.className = (activeSelectSide === 'p1')
            ? 'py-1.5 px-2 rounded-xl border-2 border-sky-400 bg-sky-950/90 text-sky-200 font-black text-[11px] sm:text-xs flex items-center justify-between gap-1 cursor-pointer transition-all shadow whitespace-nowrap min-w-0'
            : 'py-1.5 px-2 rounded-xl border-2 border-zinc-700 bg-zinc-950/90 text-zinc-400 font-bold text-[11px] sm:text-xs flex items-center justify-between gap-1 cursor-pointer transition-all hover:text-zinc-200 whitespace-nowrap min-w-0';
    }
    if (tabP2) {
        tabP2.classList.toggle('hidden', onlineActive);
        if (gameMode === 'training') {
            tabP2.className = 'py-1.5 px-2 rounded-xl border-2 border-zinc-800 bg-zinc-950/60 text-zinc-500 font-bold text-[11px] sm:text-xs flex items-center justify-between gap-1 opacity-75 cursor-not-allowed whitespace-nowrap min-w-0';
        } else {
            tabP2.className = (activeSelectSide === 'p2')
                ? 'py-1.5 px-2 rounded-xl border-2 border-red-400 bg-red-950/90 text-red-200 font-black text-[11px] sm:text-xs flex items-center justify-between gap-1 cursor-pointer transition-all shadow whitespace-nowrap min-w-0'
                : 'py-1.5 px-2 rounded-xl border-2 border-zinc-700 bg-zinc-950/90 text-zinc-400 font-bold text-[11px] sm:text-xs flex items-center justify-between gap-1 cursor-pointer transition-all hover:text-zinc-200 whitespace-nowrap min-w-0';
        }
    }
    if (randP2Btn) {
        randP2Btn.classList.toggle('hidden', lockP2);
    }
}

function switchSelectSideTab(side) {
    if (isOnlineActive() || gameMode === 'training') return;
    sfx.init();
    sfx.block();
    activeSelectSide = (side === 'p2') ? 'p2' : 'p1';
    syncSelectSideTabUI();
}

function selectRandomCharacter(side) {
    const onlineActive = isOnlineActive();
    if (side === 'p2') {
        if (onlineActive || gameMode === 'training') return;
        if (gameMode === 'challenge') {
            const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
            const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
            const stagePool = curLadder.map((_, i) => i).filter(i => isChallengeStageSelectable(i));
            if (stagePool.length === 0) return;
            const filtered = stagePool.length > 1 ? stagePool.filter(i => i !== curStIdx) : stagePool;
            const pickedIdx = filtered[Math.floor(Math.random() * filtered.length)];
            selectChallengeStage(pickedIdx);
            return;
        }
        let pool = gameMode === 'survival'
            ? getSurvivalAllowedPool(1).filter(id => vsUnlocked[id] && !['maou', 'venus', 'abyss', 'helios', 'hyakki', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron', ...SECRET_ONLY_IDS].includes(id))
            : ALL_CHAR_IDS.filter(id => isCharUnlockedForCurrentMode(id, false));
        if (pool.length === 0) pool = ['takeshi'];
        const choices = pool.length > 1 ? pool.filter(id => id !== selectedP2Id) : pool;
        const picked = choices[Math.floor(Math.random() * choices.length)];
        selectP2(picked);
        return;
    }

    const pool = ALL_CHAR_IDS.filter(id => onlineActive ? isCharUnlockedOnMyDevice(id) : isCharUnlockedForCurrentMode(id, false));
    if (pool.length === 0) return;
    const currentId = onlineActive ? myOnlineCharId : selectedP1Id;
    const choices = pool.length > 1 ? pool.filter(id => id !== currentId) : pool;
    const picked = choices[Math.floor(Math.random() * choices.length)];
    selectP1(picked);
}

function rebuildChallengeLadderDOM() {
    const ladderBar = document.getElementById('challenge-ladder-bar');
    if (!ladderBar) return;
    const ladder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
    const isL2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());
    const wasHidden = ladderBar.classList.contains('hidden');
    ladderBar.className = `${wasHidden ? 'hidden ' : ''}w-full bg-zinc-950/90 border ${isL2 ? 'border-rose-500/75' : 'border-amber-500/60'} rounded-xl p-1 grid grid-cols-7 sm:grid-cols-9 lg:grid-cols-14 gap-1 text-[9px] flex-shrink-0`;
    ladderBar.innerHTML = ladder.map((cid, idx) => {
        const isBoss = idx === ladder.length - 1;
        const lbl = isBoss ? (isL2 ? '裏BOSS' : 'BOSS') : ((isL2 ? '裏S' : 'S') + (idx + 1));
        return `<button type="button" onclick="selectChallengeStage(${idx})" id="ladder-step-${idx}" class="text-center py-1 px-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 ${isBoss ? 'font-black' : 'font-bold'} whitespace-nowrap truncate cursor-pointer active:scale-95 transition-transform">${lbl}</button>`;
    }).join('');
}

function switchChallengeLoop(loopNum) {
    sfx.init();
    if (loopNum === 2 && !(typeof isChallengeLoop2Unlocked === 'function' && isChallengeLoop2Unlocked())) {
        sfx.block();
        const toast = document.getElementById('secret-notice-toast');
        if (toast) {
            toast.textContent = '🔒 チャレンジ2周目（裏・全28戦）は、1周目のSTAGE 27（魔王ラセツ）を撃破すると解禁されます！';
            toast.classList.remove('hidden');
            if (typeof secretToastTimer !== 'undefined' && secretToastTimer) clearTimeout(secretToastTimer);
            secretToastTimer = setTimeout(() => toast.classList.add('hidden'), 3600);
        }
        return;
    }
    sfx.superFlash();
    challengeLoop = (loopNum === 2) ? 2 : 1;
    const ladder = getActiveChallengeLadder();
    let latestReach = 0;
    for (let i = 0; i < ladder.length; i++) {
        if (isChallengeStageSelectable(i)) latestReach = i;
    }
    if (!isChallengeStageSelectable(getActiveChallengeStageIndex())) {
        setActiveChallengeStageIndex(latestReach);
    }
    selectedP2Id = ladder[getActiveChallengeStageIndex()];
    if (selectedStageChoice === 'random') {
        selectedStage = pickThematicStageForChar(selectedP2Id);
    }
    rebuildChallengeLadderDOM();
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
    updateBPDisplays();
    saveGameProgress();
}

function buildCharacterSelectDOM() {
    rebuildChallengeLadderDOM();

    ['p1', 'p2'].forEach(side => {
        const grid = document.getElementById(side + '-card-grid');
        if (!grid) return;
        grid.className = 'char-grid-scroll grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 gap-1 flex-1 min-h-0 overflow-y-auto pr-0.5';
        grid.innerHTML = ALL_CHAR_IDS.map(id => {
            const fnName = side === 'p1' ? 'selectP1' : 'selectP2';
            const lockedDesc = isPasscodeOnlyChar(id) ? '🔑解放暗号で出現' : 'チャレンジで解放';
            return `<button type="button" onclick="${fnName}('${id}')" id="${side}-card-${id}" class="p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer">
                <div id="${side}-role-${id}" class="text-[9px] font-bold text-zinc-500">🔒 SECRET</div>
                <div id="${side}-name-${id}" class="text-[10px] font-black text-white leading-tight truncate">？？？</div>
                <div id="${side}-desc-${id}" class="text-[8px] text-zinc-400 leading-tight mt-0.5 truncate">${lockedDesc}</div>
            </button>`;
        }).join('');
    });
}

function getLockedCardLabels(id) {
    if (id === 'matron') {
        return { role: '👓 ???', desc: '👹サバ50大ボス撃破/暗号' };
    }
    if (id === 'hyakki') {
        return { role: '👹 ???', desc: 'サバ50ヘリオス無傷で顕現' };
    }
    if (isPasscodeOnlyChar(id)) {
        return { role: '🔑 SECRET', desc: '🔑解放暗号で出現' };
    }
    if ((typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(id)) {
        const iconMap = {
            azazel: '🪽 ???', kurogane: '🎖️ ???', bitbraver: '👾 ???', hellshred: '🎸 ???',
            error98: '💻 ???', cinemanoir: '🎞️ ???', mofumofu: '🎀 ???', kouramaru: '🐢 ???',
            karin: '🍜 ???', sachiko: '🛍️ ???', tanaka: '💼 ???', melo: '🎤 ???', mira: '📸 ???',
            masaki: '⚾ ???', matryona: '🪆 ???', drgenom: '🩺 ???', circusjoker: '🎪 ???', mokugyo: '🔔 ???', puppetmaestro: '🎭 ???', manhole: '🕳️ ???', roulettequeen: '🎰 ???',
            kanibbean: '🦀 ???', zeta00: '👽 ???', senju: '🙏 ???'
        };
        const iconRole = iconMap[id] || '🚨 ???';
        return {
            role: iconRole,
            desc: '🚨隠し乱入で解放'
        };
    }
    if (id === 'locker404') {
        const lIdx = (typeof CHALLENGE_LADDER !== 'undefined' && Array.isArray(CHALLENGE_LADDER)) ? CHALLENGE_LADDER.indexOf('locker404') : -1;
        return { role: '🚪 ???', desc: `S${lIdx !== -1 ? lIdx + 1 : 25}撃破で解放` };
    }
    if (id === 'kokuryu') return { role: '🐉 ???', desc: '裏S28撃破で解放' };
    if (id === 'amaterasu') return { role: '☀️ ???', desc: '📜シナリオ『神々の襲来』で解放' };
    if (id === 'drpest') return { role: '🐦‍⬛ ???', desc: '📜シナリオ『深夜病棟』で解放' };
    if (id === 'megamart') return { role: '🛒 ???', desc: '📜シナリオ『商店街大特売』で解放' };
    if (id === 'bsodzero') return { role: '💻 ???', desc: '📜シナリオ『電脳バグ大戦』で解放' };
    if (id === 'vulcan') return { role: '🌋 ???', desc: '📜シナリオ『筋肉源泉』で解放' };
    if (id === 'hakuryu') return { role: '🐉 ???', desc: '📜シナリオ最終章『路地裏の伝説』で解放' };
    if (id === 'sanpachi') return { role: '🎙️ ???', desc: '📜シナリオ『AIKI外伝』第1話で解放' };
    if (id === 'yamakage') return { role: '📰 ???', desc: '📜シナリオ『AIKI外伝』第2話で解放' };
    if (id === 'unko') return { role: '♨️ ???', desc: '📜シナリオ『AIKI外伝』第3話で解放' };
    if (id === 'drkirameki') return { role: '✨ ???', desc: '📜シナリオ『AIKI外伝』第4話で解放' };
    if (id === 'brokerleak') return { role: '🕵️ ???', desc: '📜シナリオ『AIKI外伝』最終話で解放' };
    if (id === 'ringmaster') return { role: '🎩 ???', desc: '📜シナリオ『呪いサーカス』最終話で解放' };
    if (id === 'eldorado') return { role: '🏴‍☠️ ???', desc: '📜シナリオ『黄金の万馬券争奪戦』最終話で解放' };
    if (id === 'maou') return { role: '🔒 SECRET', desc: 'サバイバル20連勝' };
    if (id === 'venus') return { role: '🔒 SECRET', desc: 'サバイバル30戦目' };
    if (id === 'abyss') return { role: '🔒 SECRET', desc: 'サバイバル40戦目' };
    if (id === 'helios') return { role: '🔒 SECRET', desc: 'サバイバル50戦目' };
    return { role: '🔒 SECRET', desc: 'チャレンジで解放' };
}

function setLockedPreview(side, charId) {
    if (!ALL_CHAR_IDS.includes(charId)) return;
    if (side === 'p1') {
        lockedPreviewP1 = new Fighter(charId, true);
        lockedPreviewP1.x = 325;
        lockedPreviewP1.facing = 1;
        const prevP1 = document.getElementById('preview-p1-name');
        const prevP1Arch = document.getElementById('preview-p1-archetype');
        if (prevP1) prevP1.textContent = 'P1: ？？？';
        if (prevP1Arch) {
            prevP1Arch.textContent = charId === 'azazel' ? '🪽 ？？？' : '🔒 SECRET';
            prevP1Arch.title = typeof getCharRumorHint === 'function' ? getCharRumorHint(charId) : '';
        }
    } else {
        lockedPreviewP2 = new Fighter(charId, false);
        lockedPreviewP2.x = 575;
        lockedPreviewP2.facing = -1;
        const prevP2 = document.getElementById('preview-p2-name');
        const prevP2Arch = document.getElementById('preview-p2-archetype');
        if (prevP2) prevP2.textContent = 'CPU: ？？？';
        if (prevP2Arch) {
            prevP2Arch.textContent = charId === 'azazel' ? '🪽 ？？？' : '🔒 SECRET';
            prevP2Arch.title = typeof getCharRumorHint === 'function' ? getCharRumorHint(charId) : '';
        }
    }
    const statComp = document.getElementById('preview-stat-comparison');
    if (statComp && typeof getCharRumorHint === 'function') {
        statComp.textContent = `💬 噂：${getCharRumorHint(charId)}`;
        statComp.className = 'text-[9px] sm:text-[11px] font-bold text-amber-300 text-center truncate max-w-full';
    }
}

function hoverCharCard() {
    // Intentionally disabled: cursor movement must never override the confirmed character preview.
}

function refreshCharacterCardsUI() {
    const titleEl = document.getElementById('select-mode-title');
    const subEl = document.getElementById('select-mode-subtitle');
    const loopBar = document.getElementById('challenge-loop-bar');
    const ladderBar = document.getElementById('challenge-ladder-bar');
    const cpuLabel = document.getElementById('cpu-box-label');
    const onlineActive = isOnlineActive();
    const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
    const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
    const curBestMap = (typeof getActiveChallengeStageBestDiff === 'function') ? getActiveChallengeStageBestDiff() : challengeStageBestDiff;
    const isL2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());

    if (loopBar) loopBar.classList.toggle('hidden', gameMode !== 'challenge' || onlineActive);

    if (gameMode === 'challenge') {
        const l1Btn = document.getElementById('btn-challenge-loop-1');
        const l2Btn = document.getElementById('btn-challenge-loop-2');
        const l2Unlocked = (typeof isChallengeLoop2Unlocked === 'function' && isChallengeLoop2Unlocked());
        if (l1Btn) {
            l1Btn.className = !isL2
                ? 'py-1 px-2 rounded-lg text-[10px] sm:text-[11px] font-black bg-amber-500 text-black shadow cursor-pointer whitespace-nowrap'
                : 'py-1 px-2 rounded-lg text-[10px] sm:text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer whitespace-nowrap';
        }
        if (l2Btn) {
            l2Btn.textContent = l2Unlocked
                ? '🐉 2周目（裏・全28戦／BP1.5倍）'
                : '🔒 2周目（裏・魔王撃破で解禁）';
            l2Btn.className = isL2
                ? 'py-1 px-2 rounded-lg text-[10px] sm:text-[11px] font-black bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow cursor-pointer whitespace-nowrap'
                : (l2Unlocked
                    ? 'py-1 px-2 rounded-lg text-[10px] sm:text-[11px] font-black bg-rose-950/90 border border-rose-500/70 text-rose-200 hover:bg-rose-900 cursor-pointer whitespace-nowrap'
                    : 'py-1 px-2 rounded-lg text-[10px] sm:text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-500 opacity-75 cursor-not-allowed whitespace-nowrap');
        }

        if (ladderBar && ladderBar.children.length !== curLadder.length) {
            rebuildChallengeLadderDOM();
        }
        const st = (typeof getActiveChallengeScaling === 'function')
            ? getActiveChallengeScaling(curStIdx)
            : CHALLENGE_STAGE_SCALING[Math.min(curStIdx, CHALLENGE_STAGE_SCALING.length - 1)];
        const stageNum = curStIdx + 1;
        if (titleEl) {
            titleEl.textContent = isL2
                ? `🐉 裏CHALLENGE - STAGE ${stageNum}/${curLadder.length} (BP1.5倍)`
                : `🏆 CHALLENGE - STAGE ${stageNum}/${curLadder.length}`;
        }
        if (subEl) {
            subEl.textContent = isL2
                ? '敵強化＆報酬BP1.5倍・2周目限定乱入＆STAGE28裏ボス黒龍！'
                : '勝利で対戦相手を解放＆次ステージが開きます';
            subEl.className = isL2
                ? 'text-[10px] sm:text-xs text-rose-300 font-black leading-tight'
                : 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight';
        }
        if (ladderBar) ladderBar.classList.remove('hidden');
        if (cpuLabel) {
            cpuLabel.textContent = `🟥 ${isL2 ? '裏' : ''}STAGE ${stageNum} 対戦相手（推奨強化Lv.${st.recLv}・切替可）`;
        }

        curLadder.forEach((cid, idx) => {
            const stepEl = document.getElementById('ladder-step-' + idx);
            if (!stepEl) return;
            const stageTitle = idx === curLadder.length - 1 ? (isL2 ? '裏BOSS' : 'BOSS') : `${isL2 ? '裏S' : 'S'}${idx + 1}`;
            const bestStageRank = curBestMap[idx] || 0;
            const cleared = isL2
                ? ((cid === 'kokuryu' ? challengeLoop2BossCleared : false) || bestStageRank > 0)
                : ((cid === 'maou' ? challengeBossCleared : challengeUnlocked[cid]) || bestStageRank > 0);
            const isCurrent = idx === curStIdx;
            const selectable = isChallengeStageSelectable(idx);
            const shortName = (typeof CHALLENGE_STAGE_SHORT_NAMES !== 'undefined' && CHALLENGE_STAGE_SHORT_NAMES[cid])
                || (cid === 'kokuryu' ? '黒龍' : (CHAR_DISPLAY_NAMES[cid] || cid));
            const shownName = selectable ? shortName : '？？？';
            stepEl.textContent = `${stageTitle}:${cleared ? '✅' : (isCurrent ? '🔥' : (selectable ? '⚔️' : '🔒'))}${shownName}`;
            stepEl.className = isCurrent
                ? 'text-center py-1 px-1 rounded-lg bg-amber-500/30 border-2 border-amber-400 text-amber-200 font-black shadow whitespace-nowrap truncate cursor-pointer active:scale-95 transition-transform'
                : (cleared
                    ? 'text-center py-1 px-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-500/80 text-emerald-300 font-bold whitespace-nowrap truncate cursor-pointer active:scale-95 transition-transform'
                    : (selectable
                        ? 'text-center py-1 px-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/80 text-rose-200 font-bold whitespace-nowrap truncate cursor-pointer active:scale-95 transition-transform'
                        : 'text-center py-1 px-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-500 font-bold whitespace-nowrap truncate opacity-55 cursor-not-allowed'));
        });
    } else if (gameMode === 'survival') {
        if (titleEl) titleEl.textContent = `🔥 SURVIVAL 【最高:${bestSurvivalStreak}連勝】`;
        if (subEl) {
            subEl.textContent = '20〜50戦目固定ボス・30戦目〜隠し乱入・60戦目以降10戦毎ボスクラス降臨！';
            subEl.className = 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight';
        }
        if (ladderBar) ladderBar.classList.add('hidden');
        if (cpuLabel) cpuLabel.textContent = '🟥 最初の対戦相手（連勝ごとに強化）';
    } else if (gameMode === 'training' && !onlineActive) {
        if (titleEl) titleEl.textContent = '🥋 TRAINING MODE';
        if (subEl) {
            subEl.textContent = '全キャラ使用可・相手は固定の「にこにこ人形」';
            subEl.className = 'text-[10px] sm:text-xs text-emerald-300 font-bold leading-tight';
        }
        if (ladderBar) ladderBar.classList.add('hidden');
    } else {
        if (titleEl) titleEl.textContent = onlineActive ? '🌐 ONLINE VS MODE' : '⚔️ FREE VS MODE';
        if (subEl) {
            if (onlineActive) {
                subEl.textContent = onlineUseUpgrades
                    ? '🔥【ホスト設定：強化反映あり】道場強化Lv＆闘気オーラが反映！'
                    : '⚖️【ホスト設定：強化反映なし】全員標準ステータスで公平勝負！';
                subEl.className = onlineUseUpgrades
                    ? 'text-[10px] sm:text-xs text-amber-300 font-black leading-tight'
                    : 'text-[10px] sm:text-xs text-sky-300 font-bold leading-tight';
            } else {
                subEl.textContent = '道場強化なし・全キャラ標準ステータスで公平勝負！';
                subEl.className = 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight';
            }
        }
        if (ladderBar) ladderBar.classList.add('hidden');
        if (cpuLabel) cpuLabel.textContent = '🟥 CPU（対戦相手の敵キャラ）';
    }

    const onBar = document.getElementById('online-select-bar');
    const fightBtn = document.getElementById('btn-start-game');

    if (onlineActive) {
        setOpponentSelectBoxVisibility(true);
        syncMoveLabelDictionaryForRole();

        if (onBar) {
            onBar.classList.remove('hidden');
            const roleRoomEl = document.getElementById('online-bar-role-room');
            if (roleRoomEl) {
                roleRoomEl.textContent = `${onlineRole === 'host' ? '👑あなたは1Pホスト(左)' : '⚡あなたは2Pゲスト(右)'} [ROOM:${onlineRoomCode}]`;
            }
            const peerStEl = document.getElementById('online-bar-peer-status');
            if (peerStEl) {
                const oppName = CHAR_DISPLAY_NAMES[remotePeerCharId] || 'B-PAN';
                peerStEl.textContent = `相手(${oppName}): ${remoteReadyState ? '✅準備OK!' : '⏳選択中...'}`;
                peerStEl.className = remoteReadyState
                    ? 'text-[10px] text-amber-300 font-black animate-pulse'
                    : 'text-[10px] text-emerald-200 font-bold';
            }
            updateOnlineRuleButtonsUI();
        }

        const p1SelectHeader = document.getElementById('p1-select-header');
        if (p1SelectHeader) {
            p1SelectHeader.textContent = onlineRole === 'host' ? '🟦 1P ホスト（自分のキャラ）' : '🟥 2P ゲスト（自分のキャラ）';
        }

        ALL_CHAR_IDS.forEach(id => {
            const meta = CHAR_CARD_META[id];
            const unlockedOnMine = isCharUnlockedOnMyDevice(id);
            const p1Card = document.getElementById('p1-card-' + id);
            const p1Role = document.getElementById('p1-role-' + id);
            const p1Name = document.getElementById('p1-name-' + id);
            const p1Desc = document.getElementById('p1-desc-' + id);
            if (!p1Card || !p1Role || !p1Name || !p1Desc || !meta) return;

            if (unlockedOnMine) {
                const totalLv = (typeof getCharDisplayLevel === 'function') ? getCharDisplayLevel(id, true) : 1;
                p1Role.textContent = meta.role + (onlineUseUpgrades && totalLv > 1 ? (totalLv > 100 ? ' 🔥Lv.' + totalLv : ' ★Lv.' + totalLv) : '');
                p1Role.className = 'text-[9px] font-bold ' + meta.color;
                p1Name.textContent = meta.name;
                p1Desc.textContent = meta.desc;
                p1Card.title = meta.desc;
                p1Card.className = (id === myOnlineCharId)
                    ? 'p-1.5 rounded-lg border-2 border-emerald-400 bg-emerald-950/85 text-left transition-all shadow cursor-pointer'
                    : 'p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer';
            } else {
                const lockedLbl = getLockedCardLabels(id);
                p1Role.textContent = lockedLbl.role;
                p1Role.className = id === 'azazel' ? 'text-[9px] font-bold text-amber-300' : 'text-[9px] font-bold text-zinc-500';
                p1Name.textContent = '？？？';
                p1Desc.textContent = lockedLbl.desc;
                p1Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : lockedLbl.desc;
                p1Card.className = id === 'azazel'
                    ? 'p-1.5 rounded-lg border-2 border-amber-500/40 bg-zinc-950/90 text-left transition-all opacity-65 hover:opacity-90 cursor-not-allowed'
                    : 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/90 text-left transition-all opacity-55 hover:opacity-80 cursor-not-allowed';
            }
        });

        if (fightBtn) {
            if (myReadyState && !remoteReadyState) {
                fightBtn.textContent = '✅ 準備完了！ 相手のスタートボタン押下を待っています...';
                fightBtn.className = 'w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wider bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg cursor-pointer animate-pulse border-2 border-emerald-200 flex items-center justify-center gap-2';
            } else if (!myReadyState && remoteReadyState) {
                fightBtn.textContent = '🔥 相手が準備完了！押すと対戦スタート！！';
                fightBtn.className = 'w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wider bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 text-white shadow-lg cursor-pointer animate-bounce border-2 border-amber-200 flex items-center justify-center gap-2';
            } else {
                fightBtn.textContent = '🌐 対戦スタート（両方が押すと開始！）';
                fightBtn.className = 'w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wider bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white shadow-lg cursor-pointer border-2 border-amber-200 flex items-center justify-center gap-2';
            }
        }
        syncSelectSideTabUI();
        applyCharFilterToCards();
        return;
    }

    setOpponentSelectBoxVisibility(gameMode === 'training');
    if (onBar) onBar.classList.add('hidden');

    const p1SelectHeader = document.getElementById('p1-select-header');
    if (p1SelectHeader) p1SelectHeader.textContent = '🟦 PLAYER 1（自分のキャラ）';

    if (fightBtn) {
        fightBtn.innerHTML = gameMode === 'training'
            ? '<span>🥋 TRAINING START（練習開始！）</span>'
            : '<span>⚡ FIGHT START（試合開始！）⚡</span>';
        fightBtn.className = 'w-full py-2.5 sm:py-3 px-4 rounded-xl font-black text-sm sm:text-lg tracking-wider bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white shadow-[0_0_22px_rgba(239,68,68,0.7)] active:scale-95 transition-transform border-2 border-amber-200 flex items-center justify-center gap-2 cursor-pointer';
    }

    ALL_CHAR_IDS.forEach(id => {
        const meta = CHAR_CARD_META[id];

        // P1 Card
        const p1Unlocked = isCharUnlockedForCurrentMode(id, false);
        const p1Card = document.getElementById('p1-card-' + id);
        const p1Role = document.getElementById('p1-role-' + id);
        const p1Name = document.getElementById('p1-name-' + id);
        const p1Desc = document.getElementById('p1-desc-' + id);
        if (p1Card && p1Role && p1Name && p1Desc) {
            if (p1Unlocked) {
                const totalLv = (typeof getCharDisplayLevel === 'function') ? getCharDisplayLevel(id, true) : 1;
                p1Role.textContent = meta.role + (gameMode !== 'vs' && totalLv > 1 ? (totalLv > 100 ? ' 🔥Lv.' + totalLv : ' ★Lv.' + totalLv) : '');
                p1Role.className = 'text-[9px] font-bold ' + meta.color;
                p1Name.textContent = meta.name;
                p1Desc.textContent = meta.desc;
                p1Card.title = meta.desc;
                p1Card.className = (id === selectedP1Id)
                    ? 'p-1.5 rounded-lg border-2 border-sky-400 bg-sky-950/80 text-left transition-all shadow cursor-pointer'
                    : 'p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer';
            } else {
                const lockedLbl = getLockedCardLabels(id);
                p1Role.textContent = lockedLbl.role;
                p1Role.className = id === 'azazel' ? 'text-[9px] font-bold text-amber-300' : 'text-[9px] font-bold text-zinc-500';
                p1Name.textContent = '？？？';
                p1Desc.textContent = lockedLbl.desc;
                p1Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : lockedLbl.desc;
                p1Card.className = id === 'azazel'
                    ? 'p-1.5 rounded-lg border-2 border-amber-500/40 bg-zinc-950/90 text-left transition-all opacity-65 hover:opacity-90 cursor-not-allowed'
                    : 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/90 text-left transition-all opacity-55 hover:opacity-80 cursor-not-allowed';
            }
        }

        // CPU (P2) Card
        const p2Card = document.getElementById('p2-card-' + id);
        const p2Role = document.getElementById('p2-role-' + id);
        const p2Name = document.getElementById('p2-name-' + id);
        const p2Desc = document.getElementById('p2-desc-' + id);
        if (p2Card && p2Role && p2Name && p2Desc) {
            if ((isPasscodeOnlyChar(id) || id === 'kinokobaa' || id === 'darkunko' || id === 'vargos' || id === 'mother_kinoko') && (gameMode === 'challenge' || gameMode === 'survival')) {
                const isMgReward = (id === 'kinokobaa' || id === 'darkunko' || id === 'vargos' || id === 'mother_kinoko');
                const specialOwned = isMgReward
                    ? !!(vsUnlocked[id] || challengeUnlocked[id])
                    : !!(isSecretPassUnlocked || vsUnlocked[id] || challengeUnlocked[id]);
                p2Role.textContent = specialOwned ? (id === 'mother_kinoko' ? '🍄💀 自機専用' : (id === 'vargos' ? '🐉 自機専用' : (id === 'darkunko' ? '👹 自機専用' : (id === 'kinokobaa' ? '🍄 自機専用' : '⚔️ 自機専用')))) : (id === 'mother_kinoko' ? '🏆 RPG100%特典' : (id === 'vargos' ? '⚔️ RPGクリア特典' : (id === 'darkunko' ? '🧖 魔界サウナ特典' : (id === 'kinokobaa' ? '🍄 ミニゲーム特典' : '👓 SECRET'))));
                p2Role.className = 'text-[9px] font-bold text-zinc-500';
                p2Name.textContent = specialOwned ? meta.name : '？？？';
                p2Desc.textContent = isMgReward ? '敵出現なし(ミニゲーム解放)' : '敵出現なし(自機専用)';
                p2Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : '敵出現なし(自機専用)';
                p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-40 cursor-not-allowed';
            } else if (gameMode === 'challenge') {
                if (id === 'venus' || id === 'abyss' || id === 'helios' || id === 'hyakki') {
                    const isBosUnlocked = !!vsUnlocked[id];
                    if (isBosUnlocked) {
                        p2Role.textContent = id === 'hyakki' ? '👹 隠し大ボス(サバ50)' : (id === 'helios' ? '☀️ 恒星(サバ限定)' : (id === 'abyss' ? '🕳️ 暗黒天体(サバ)' : '🪐 金星(サバ限定)'));
                        p2Role.className = 'text-[9px] font-bold ' + meta.color;
                        p2Name.textContent = meta.name;
                        p2Desc.textContent = 'サバイバル限定';
                        p2Card.title = meta.desc;
                    } else {
                        p2Role.textContent = '🔒 SECRET';
                        p2Role.className = 'text-[9px] font-bold text-zinc-500';
                        p2Name.textContent = '？？？';
                        p2Desc.textContent = id === 'hyakki' ? 'サバ50無傷で顕現' : (id === 'helios' ? 'サバイバル50戦目' : (id === 'abyss' ? 'サバイバル40戦目' : 'サバイバル30戦目'));
                        p2Card.title = p2Desc.textContent;
                    }
                    p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-40 cursor-not-allowed';
                } else if ((typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(id)) {
                    if (vsUnlocked[id] || challengeUnlocked[id]) {
                        p2Role.textContent = meta.role;
                        p2Role.className = 'text-[9px] font-bold ' + meta.color;
                        p2Name.textContent = meta.name;
                        p2Desc.textContent = '🚨 乱入解放済';
                        p2Card.title = meta.desc;
                    } else {
                        const lockedLbl = getLockedCardLabels(id);
                        p2Role.textContent = lockedLbl.role;
                        p2Role.className = id === 'azazel' ? 'text-[9px] font-bold text-amber-300' : 'text-[9px] font-bold text-rose-400';
                        p2Name.textContent = '？？？';
                        p2Desc.textContent = '🚨 乱入枠';
                        p2Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : lockedLbl.desc;
                    }
                    p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-50 cursor-not-allowed';
                } else {
                    const ladderIdx = curLadder.indexOf(id);
                    const isTargetBoss = (id === selectedP2Id);
                    const isStageSelectable = (ladderIdx !== -1 && isChallengeStageSelectable(ladderIdx)) || id === 'ryuji';
                    const revealed = isTargetBoss || isStageSelectable || !!vsUnlocked[id];
                    if (revealed) {
                        p2Role.textContent = meta.role;
                        p2Role.className = 'text-[9px] font-bold ' + meta.color;
                        p2Name.textContent = meta.name;
                        p2Desc.textContent = isTargetBoss ? (`🔥S${ladderIdx + 1}選択中`) : (ladderIdx !== -1 ? (`S${ladderIdx + 1}挑戦可`) : meta.desc);
                        p2Card.title = meta.desc;
                        p2Card.className = isTargetBoss
                            ? 'p-1.5 rounded-lg border-2 border-red-500 bg-red-950/80 text-left transition-all shadow cursor-pointer'
                            : 'p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer';
                    } else {
                        const lockedLbl = getLockedCardLabels(id);
                        p2Role.textContent = lockedLbl.role;
                        p2Role.className = 'text-[9px] font-bold text-zinc-500';
                        p2Name.textContent = '？？？';
                        p2Desc.textContent = ladderIdx !== -1 ? `S${ladderIdx + 1}未到達` : '次戦以降';
                        p2Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : lockedLbl.desc;
                        p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-40 cursor-not-allowed';
                    }
                }
            } else {
                const p2Unlocked = isCharUnlockedForCurrentMode(id, false);
                if (p2Unlocked) {
                    p2Role.textContent = meta.role;
                    p2Role.className = 'text-[9px] font-bold ' + meta.color;
                    p2Name.textContent = meta.name;
                    p2Desc.textContent = meta.desc;
                    p2Card.title = meta.desc;
                    p2Card.className = (id === selectedP2Id)
                        ? 'p-1.5 rounded-lg border-2 border-red-500 bg-red-950/80 text-left transition-all shadow cursor-pointer'
                        : 'p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer';
                } else {
                    const lockedLbl = getLockedCardLabels(id);
                    p2Role.textContent = lockedLbl.role;
                    p2Role.className = id === 'azazel' ? 'text-[9px] font-bold text-amber-300' : 'text-[9px] font-bold text-zinc-500';
                    p2Name.textContent = '？？？';
                    p2Desc.textContent = lockedLbl.desc;
                    p2Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : lockedLbl.desc;
                    p2Card.className = id === 'azazel'
                        ? 'p-1.5 rounded-lg border-2 border-amber-500/40 bg-zinc-950/90 text-left transition-all opacity-65 hover:opacity-90 cursor-not-allowed'
                        : 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/90 text-left transition-all opacity-55 hover:opacity-80 cursor-not-allowed';
                }
            }
        }
    });

    syncSelectSideTabUI();
    applyCharFilterToCards();
    syncStageSelectorUI();
}

function syncSelectPreviewFighters() {
    player1 = new Fighter(selectedP1Id, true);
    player2 = new Fighter(gameMode === 'training' ? SMILE_DUMMY_ID : selectedP2Id, false);
    player1.x = 325;
    player2.x = 575;

    const onlineActive = isOnlineActive();
    const p1Tag = document.getElementById('p1-char-tag');
    const p2Tag = document.getElementById('p2-char-tag');
    const prevP1 = document.getElementById('preview-p1-name');
    const prevP2 = document.getElementById('preview-p2-name');
    const prevP1Arch = document.getElementById('preview-p1-archetype');
    const prevP2Arch = document.getElementById('preview-p2-archetype');
    const statComp = document.getElementById('preview-stat-comparison');

    const p1Meta = getCharacterArchetypeMeta(selectedP1Id);
    const p2Meta = getCharacterArchetypeMeta(selectedP2Id);
    const myOnlineMeta = getCharacterArchetypeMeta(myOnlineCharId || 'ryuji');

    if (p1Tag) p1Tag.textContent = onlineActive
        ? (CHAR_DISPLAY_NAMES[myOnlineCharId] || '龍')
        : (CHAR_DISPLAY_NAMES[selectedP1Id] || '龍');
    if (p2Tag) p2Tag.textContent = CHAR_DISPLAY_NAMES[selectedP2Id] || 'B-PAN';
    if (gameMode === 'training' && !onlineActive) {
        if (p2Tag) p2Tag.textContent = SMILE_DUMMY_NAME;
        if (statComp) {
            statComp.textContent = '🥋 練習：KOなし・時間無制限・強化無効（相手：にこにこ人形）';
            statComp.className = 'text-[9px] sm:text-[11px] font-bold text-emerald-300 text-center leading-snug max-w-full';
        }
    }
    if (prevP1) prevP1.textContent = `${onlineActive ? '1P' : 'P1'}: ${CHAR_DISPLAY_NAMES[selectedP1Id]}`;
    if (prevP2) prevP2.textContent = (gameMode === 'training' && !onlineActive)
        ? `DUMMY: ${SMILE_DUMMY_NAME}`
        : `${onlineActive ? '2P' : 'CPU'}: ${CHAR_DISPLAY_NAMES[selectedP2Id]}`;
    if (prevP1Arch) {
        prevP1Arch.textContent = p1Meta.shortLabel;
        prevP1Arch.title = `${p1Meta.label}: ${p1Meta.desc}`;
        prevP1Arch.style.color = p1Meta.badgeColor;
        prevP1Arch.style.backgroundColor = p1Meta.badgeBg;
        prevP1Arch.style.borderColor = p1Meta.borderColor;
    }
    if (prevP2Arch) {
        prevP2Arch.textContent = (gameMode === 'training' && !onlineActive) ? '🧸 人形' : p2Meta.shortLabel;
        prevP2Arch.title = `${p2Meta.label}: ${p2Meta.desc}`;
        prevP2Arch.style.color = p2Meta.badgeColor;
        prevP2Arch.style.backgroundColor = p2Meta.badgeBg;
        prevP2Arch.style.borderColor = p2Meta.borderColor;
    }

    if (statComp && !(gameMode === 'training' && !onlineActive)) {
        const p1Stats = computeFighterCombatStats(selectedP1Id, true);
        const p2Stats = computeFighterCombatStats(selectedP2Id, false);
        const aikiShNote = (selectedP1Id === 'aiki' && typeof isAikiShurabaMentalUnlocked === 'function' && isAikiShurabaMentalUnlocked())
            ? (gameMode === 'vs' && !onlineActive
                ? ' ｜ ※修羅場メンタル(フリー戦は無効)'
                : (typeof aikiShurabaMentalEnabled === 'undefined' || aikiShurabaMentalEnabled ? ' ｜ 🔥修羅場メンタル:ON' : ' ｜ ⚪修羅場メンタル:OFF'))
            : '';
        if (onlineActive) {
            const ruleLabel = onlineUseUpgrades ? '🔥強化反映あり' : '⚖️強化反映なし(公平)';
            statComp.textContent = `${ruleLabel} ｜ 1P(HP:${p1Stats.maxHp}/攻${Math.round(p1Stats.atkMult * 100)}%) vs 2P(HP:${p2Stats.maxHp}/攻${Math.round(p2Stats.atkMult * 100)}%)`;
            statComp.className = onlineUseUpgrades
                ? 'text-[9px] sm:text-xs font-black text-amber-300 text-center leading-snug max-w-full'
                : 'text-[9px] sm:text-xs font-bold text-sky-300 text-center leading-snug max-w-full';
        } else if (gameMode === 'vs') {
            statComp.textContent = `⚖️ 公平戦(強化無)：P1(HP:${p1Stats.maxHp}/攻${Math.round(p1Stats.atkMult * 100)}%) vs CPU(HP:${p2Stats.maxHp}/攻${Math.round(p2Stats.atkMult * 100)}%)${aikiShNote}`;
            statComp.className = 'text-[9px] sm:text-[11px] font-bold text-amber-200 text-center leading-snug max-w-full';
        } else if (gameMode === 'challenge') {
            const isL2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());
            const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
            const unlockNote = (selectedP2Id === 'kokuryu')
                ? (vsUnlocked.kokuryu ? '🔓裏ボス解放済' : '👑撃破で黒龍即解放＋2000BP!')
                : (selectedP2Id === 'maou'
                    ? '※魔王ラセツはサバイバル20連勝で解放'
                    : (isL2 ? '🔥報酬BP1.5倍・2周目限定乱入あり' : (vsUnlocked[selectedP2Id] ? '🔓解放済' : '🔓勝利で解放＆次開放')));
            statComp.textContent = `💪 P1(HP:${p1Stats.maxHp}/攻${Math.round(p1Stats.atkMult * 100)}%) vs ${isL2 ? '裏' : ''}S${curStIdx + 1}(HP:${p2Stats.maxHp}/推奨Lv.${p2Stats.recLv}) ｜ ${unlockNote}${aikiShNote}`;
            statComp.className = isL2
                ? 'text-[9px] sm:text-[11px] font-black text-rose-200 text-center leading-snug max-w-full'
                : 'text-[9px] sm:text-[11px] font-bold text-amber-200 text-center leading-snug max-w-full';
        } else {
            statComp.textContent = `🔥 P1強化有効 (HP:${p1Stats.maxHp}/攻${Math.round(p1Stats.atkMult * 100)}%) — 連勝ごとに敵が強化！${aikiShNote}`;
            statComp.className = 'text-[9px] sm:text-[11px] font-bold text-amber-200 text-center leading-snug max-w-full';
        }
    }

    if (onlineActive) {
        enforceMyControlPanelDOM();
    }
}

function openMode(mode) {
    cpuDifficulty = 'normal';
    gameMode = mode;
    survivalStreak = 0;
    lastSurvivalBossId = null;
    clearIntrusionState();
    clearLockedPreviews();
    if (mode === 'challenge') challengeContinuesUsed = 0;

    if (!isOnlineActive()) {
        setOpponentSelectBoxVisibility(false);
        syncMoveLabelDictionaryForRole();
    }

    if (mode === 'challenge') {
        const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
        let latestReach = 0;
        for (let i = 0; i < curLadder.length; i++) {
            if (isChallengeStageSelectable(i)) latestReach = i;
        }
        const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
        if (!isChallengeStageSelectable(curStIdx)) {
            if (typeof setActiveChallengeStageIndex === 'function') setActiveChallengeStageIndex(latestReach);
            else challengeStageIndex = latestReach;
        }
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        selectedP2Id = curLadder[(typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex];
    } else if (mode === 'survival') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        const pool = getSurvivalAllowedPool();
        const isHiddenLocked = (typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!pool.includes(selectedP2Id) || !vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', 'hyakki', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    } else if (mode === 'training') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
    } else {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        if (!isCharUnlockedForCurrentMode(selectedP2Id, false)) selectedP2Id = 'takeshi';
    }

    if (mode === 'challenge') {
        selectedStageChoice = 'random';
        selectedStage = pickThematicStageForChar(selectedP2Id);
    }
    openCharacterSelect();
}

function openCharacterSelect() {
    hideMatchResultOverlay();
    sfx.init();
    sfx.whoosh();
    gameState = 'select';
    sfx.stopBGM();
    clearIntrusionState();
    clearLockedPreviews();

    if (gameMode === 'challenge') {
        const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
        const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        selectedP2Id = curLadder[Math.min(curStIdx, curLadder.length - 1)];
        rebuildChallengeLadderDOM();
    } else if (gameMode === 'survival') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        const pool = getSurvivalAllowedPool();
        const isHiddenLocked = (typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!pool.includes(selectedP2Id) || !vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', 'hyakki', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    } else if (gameMode === 'training') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
    } else if (!isOnlineActive()) {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        if (!isCharUnlockedForCurrentMode(selectedP2Id, false)) selectedP2Id = 'takeshi';
    }

    if (isOnlineActive() || gameMode === 'training') activeSelectSide = 'p1';

    showTrainingUI(false);
    document.getElementById('title-screen').classList.add('hidden');
    const homeEl = document.getElementById('home-screen');
    if (homeEl) homeEl.classList.add('hidden');
    const topHud = document.getElementById('top-hud-bar');
    if (topHud) topHud.classList.add('hidden');
    document.getElementById('char-select-screen').classList.remove('hidden');
    document.getElementById('controller-deck').classList.add('hidden');
    document.getElementById('btn-char-select-top').classList.add('hidden');
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
    resizeCanvas();
}

function backToSelect() {
    if (gameMode === 'scenario' && typeof BABScenario !== 'undefined') {
        BABScenario.returnToScenarioList();
        return;
    }
    clearBattleFieldHazards();
    const discBtn = document.getElementById('btn-online-battle-disconnect');
    if (discBtn) discBtn.classList.add('hidden');

    if (isOnlineActive()) {
        myReadyState = false;
        remoteReadyState = false;
        lastMatchLaunchTimestamp = 0;
        clearLaunchRetryTimers();
        if (!isHandlingRematchPacket) {
            sendOnlinePacket({ type: 'rematch' });
        }
    }

    if (gameMode === 'survival') {
        const pool = getSurvivalAllowedPool();
        const isHiddenLocked = (typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!pool.includes(selectedP2Id) || !vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', 'hyakki', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    }

    openCharacterSelect();

    if (isOnlineActive()) {
        startSelectHeartbeat();
        refreshCharacterCardsUI();
    }
}

function selectP1(charId) {
    sfx.init();
    if (isPasscodeOnlyChar(charId) && !isSecretPassUnlocked && !vsUnlocked[charId] && !challengeUnlocked[charId]) {
        sfx.block();
        showSecretToast(charId);
        return;
    }
    if (isOnlineActive()) {
        if (!isCharUnlockedOnMyDevice(charId)) {
            sfx.block();
            showSecretToast(charId);
            return;
        }
        lockedPreviewP1 = null;
        playCharSelectVoice(charId);
        myOnlineCharId = charId;
        myReadyState = false;
        lastMatchLaunchTimestamp = 0;
        if (onlineRole === 'host') {
            selectedP1Id = myOnlineCharId;
            selectedP2Id = remotePeerCharId;
        } else {
            selectedP1Id = remotePeerCharId;
            selectedP2Id = myOnlineCharId;
        }
        syncMoveLabelDictionaryForRole();
        refreshCharacterCardsUI();
        syncSelectPreviewFighters();
        enforceMyControlPanelDOM();
        sendOnlinePacket(getMyCharPacket('char_select', false));
        return;
    }
    if (!isCharUnlockedForCurrentMode(charId, false)) {
        sfx.block();
        showSecretToast(charId);
        return;
    }
    lockedPreviewP1 = null;
    playCharSelectVoice(charId);
    selectedP1Id = charId;
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
}

function selectP2(charId) {
    sfx.init();
    if (isOnlineActive()) {
        selectP1(charId);
        return;
    }
    if ((isPasscodeOnlyChar(charId) || charId === 'kinokobaa' || charId === 'darkunko' || charId === 'vargos' || charId === 'mother_kinoko') && (gameMode === 'challenge' || gameMode === 'survival')) {
        sfx.block();
        showSecretToast(charId);
        return;
    }
    if (isPasscodeOnlyChar(charId) && !isSecretPassUnlocked && !vsUnlocked[charId] && !challengeUnlocked[charId]) {
        sfx.block();
        showSecretToast(charId);
        return;
    }
    if (gameMode === 'challenge') {
        if (charId === 'venus' || charId === 'abyss' || charId === 'helios' || charId === 'hyakki') {
            sfx.block();
            showSecretToast(charId);
            return;
        }
        if ((typeof isIntrusionCharId === 'function' ? isIntrusionCharId : (typeof isHiddenIntrusionChar === 'function' ? isHiddenIntrusionChar : () => false))(charId)) {
            sfx.block();
            showSecretToast(charId);
            return;
        }
        const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
        const ladderIdx = curLadder.indexOf(charId);
        if (ladderIdx !== -1) {
            selectChallengeStage(ladderIdx);
        } else {
            sfx.block();
        }
        return;
    }
    if (!isCharUnlockedForCurrentMode(charId, false)) {
        sfx.block();
        showSecretToast(charId);
        return;
    }
    lockedPreviewP2 = null;
    playCharSelectVoice(charId);
    selectedP2Id = charId;
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
}

function selectChallengeStage(stageIdx) {
    sfx.init();
    if (gameMode !== 'challenge') return;
    const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
    if (!isChallengeStageSelectable(stageIdx)) {
        sfx.block();
        const targetId = curLadder[stageIdx];
        showSecretToast(targetId || null);
        return;
    }
    lockedPreviewP2 = null;
    if (typeof setActiveChallengeStageIndex === 'function') setActiveChallengeStageIndex(stageIdx);
    else challengeStageIndex = stageIdx;
    selectedP2Id = curLadder[stageIdx];
    playCharSelectVoice(selectedP2Id);
    if (selectedStageChoice === 'random') {
        selectedStage = pickThematicStageForChar(selectedP2Id);
    }
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
    saveGameProgress();
}

function selectStage(st) {
    sfx.init();
    sfx.block();
    if (!['alley', 'gym', 'hospital', 'livehouse', 'desktop', 'random'].includes(st)) st = 'alley';
    selectedStageChoice = st;
    selectedStage = (st === 'random')
        ? (gameMode === 'challenge' ? pickThematicStageForChar(selectedP2Id) : PLAYABLE_STAGE_IDS[Math.floor(Math.random() * PLAYABLE_STAGE_IDS.length)])
        : st;
    syncStageSelectorUI();
}

function setDifficulty(level) {
    sfx.init();
    sfx.block();
    cpuDifficulty = 'normal';
    ['easy', 'normal', 'hard'].forEach(l => {
        const el = document.getElementById('diff-' + l);
        if (!el) return;
        el.className = (l === cpuDifficulty)
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-black shadow cursor-pointer'
            : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-400 cursor-pointer';
    });
    if (gameState === 'select') {
        refreshCharacterCardsUI();
        syncSelectPreviewFighters();
    }
}

function selectBGMTrack(trackNum) {
    sfx.init();
    sfx.bgmTrack = trackNum;
    [1, 2, 3].forEach(n => {
        const el = document.getElementById('bgm-sel-' + n);
        if (!el) return;
        el.className = (n === trackNum)
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-black cursor-pointer'
            : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-400 cursor-pointer';
    });
    updateBGMButtonLabel();
    sfx.startBGM();
}

function updateBGMButtonLabel() {
    const btn = document.getElementById('btn-bgm');
    if (!btn) return;
    const labels = { 0: '🔇OFF', 1: '🎵BGM1', 2: '🎵BGM2', 3: '🎵BGM3' };
    btn.textContent = labels[sfx.bgmTrack] || labels[1];
}

// ===================================================================
// 練習モード（TRAINING）
// ===================================================================
const trainingState = {
    dummyMode: 'stand',     // 'stand' | 'guard' | 'attack'
    selfHpPct: 100,         // 100 | 30 | 10
    superMax: true,         // 超必殺ゲージ常時MAX
    autoHeal: true,         // 人形HP自動回復
    showInputHistory: true, // 入力履歴（キーディスプレイ）表示
    showComboTracker: true, // コンボつながりトラッカー表示
    guideOpen: false,
    confirmed: {},          // variant -> true（✓確認済み）
    log: null,              // 直近技リアルタイム表示 {name, variant, badge, hitDmg, comboHits, comboTotal, timer}
    demo: {
        active: false,
        stepIdx: 0,
        phase: 'idle', // 'idle' | 'prep' | 'exec' | 'waitHit' | 'outro'
        timer: 0,
        waitHitFrames: 0,
        postHitDelay: 0,
        savedDummyMode: 'stand',
        steps: []
    },
    comboTracker: {
        active: false,
        steps: [],
        totalHits: 0,
        totalDmg: 0,
        status: 'idle',
        endReason: '',
        isNewBest: false,
        holdTimer: 0,
        idleDropFrames: 0,
        endedBySuper: false,
        endedByDown: false,
        bestHits: 0,
        bestDmg: 0,
        bestSteps: []
    },
    healDelay: 0,
    atkTimer: 90,
    hpIdle: 0,
    lastSelfHp: 0
};
let trainingBarVisible = false;

function isTrainingMode() {
    return gameMode === 'training';
}

function showTrainingUI(show) {
    const bar = document.getElementById('training-bar');
    if (bar) bar.classList.toggle('hidden', !show);
    if (!show) {
        const panel = document.getElementById('training-guide-panel');
        if (panel) panel.classList.add('hidden');
        trainingState.guideOpen = false;
    }
    if (trainingBarVisible !== !!show) {
        trainingBarVisible = !!show;
        if (typeof resizeCanvas === 'function') resizeCanvas();
    }
}

const TRAINING_VARIANT_SHORT_CMD = {
    light: '弱',
    light2: '弱',
    light3: '弱',
    comboHeavy: '強',
    chainLight: '弱',
    chainLow: '↓強',
    chainFwd: '→強',
    comboFinish: '強',
    heavy: '強',
    heavy2: '強',
    fwdHeavy: '→強',
    lowLight: '↓弱',
    lowHeavy: '↓強',
    airLight: '空弱',
    airHeavy: '空強',
    wakeupAtk: '起反',
    special: '崩',
    super: '超必'
};

function resetTrainingComboTracker(clearBest = false) {
    const ct = trainingState.comboTracker;
    if (!ct) return;
    ct.active = false;
    ct.steps = [];
    ct.totalHits = 0;
    ct.totalDmg = 0;
    ct.status = 'idle';
    ct.endReason = '';
    ct.isNewBest = false;
    ct.holdTimer = 0;
    ct.idleDropFrames = 0;
    ct.endedBySuper = false;
    ct.endedByDown = false;
    if (clearBest) {
        ct.bestHits = 0;
        ct.bestDmg = 0;
        ct.bestSteps = [];
    }
}

function trainingClearBestCombo() {
    if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
    resetTrainingComboTracker(true);
    if (typeof spawnCallout === 'function') {
        spawnCallout('🗑 コンボBEST記録をリセットしました', V_WIDTH / 2, 165, '#fde047');
    }
}

function finalizeTrainingCombo(reason) {
    const ct = trainingState.comboTracker;
    if (!ct || !ct.active) return;
    ct.active = false;
    ct.idleDropFrames = 0;
    ct.holdTimer = 420; // コンボ終了後も約7秒間しっかり表示を維持

    if (reason === 'super' || ct.endedBySuper) {
        ct.status = 'finished_super';
        ct.endReason = '🔥 SUPER〆完走!!';
    } else if (reason === 'down' || ct.endedByDown) {
        ct.status = 'finished_down';
        ct.endReason = '🏁 DOWN〆完走!!';
    } else if (reason === 'blocked') {
        ct.status = 'dropped';
        ct.endReason = '🛡 ガードで途切れ';
    } else {
        ct.status = 'dropped';
        ct.endReason = ct.totalHits >= 2 ? '⚠ ここで途切れ' : '単発ヒット';
    }

    if (ct.totalHits > ct.bestHits || (ct.totalHits === ct.bestHits && ct.totalDmg > ct.bestDmg)) {
        ct.bestHits = ct.totalHits;
        ct.bestDmg = ct.totalDmg;
        ct.bestSteps = ct.steps.map(s => ({ cmd: s.cmd, name: s.name, variant: s.variant }));
        ct.isNewBest = ct.totalHits >= 2;
    } else {
        ct.isNewBest = false;
    }
}

const TRAINING_DEMO_DEFAULT_STEPS = [
    { type: 'light', variant: 'light',       down: false, fwd: false, relDir: 5, delayAfterHit: 5 },
    { type: 'light', variant: 'light2',      down: false, fwd: false, relDir: 5, delayAfterHit: 5 },
    { type: 'heavy', variant: 'comboHeavy',  down: false, fwd: false, relDir: 5, delayAfterHit: 6 },
    { type: 'light', variant: 'chainLight',  down: false, fwd: false, relDir: 5, delayAfterHit: 5 },
    { type: 'heavy', variant: 'chainLow',    down: true,  fwd: false, relDir: 2, delayAfterHit: 6 },
    { type: 'heavy', variant: 'chainFwd',    down: false, fwd: true,  relDir: 6, delayAfterHit: 6 },
    { type: 'heavy', variant: 'comboFinish', down: false, fwd: false, relDir: 5, delayAfterHit: 6 },
    { type: 'super', variant: 'super',       down: false, fwd: false, relDir: 5, delayAfterHit: 0 }
];

function trainingToggleDemo() {
    if (!isTrainingMode() || gameState !== 'playing') return;
    if (trainingState.demo && trainingState.demo.active) {
        trainingStopDemo(true);
    } else {
        trainingStartDemo();
    }
}

function trainingStartDemo() {
    if (!isTrainingMode() || gameState !== 'playing' || !player1 || !player2) return;
    const dm = trainingState.demo;
    if (!dm) return;

    dm.savedDummyMode = trainingState.dummyMode;
    trainingState.dummyMode = 'stand';

    trainingPositionReset(false);
    resetTrainingComboTracker(false);

    // 全キャラの弱攻撃が確実に届くクリーンな開始間合いへ配置
    player1.x = 395;
    player1.facing = 1;
    player2.x = 495;
    player2.facing = -1;
    player1.meter = 100;
    player1.breakCooldown = 0;
    player2.hp = player2.maxHp;
    player2.displayHp = player2.maxHp;
    player2.guardHold = false;

    dm.active = true;
    dm.stepIdx = 0;
    dm.phase = 'prep';
    dm.timer = 18;
    dm.waitHitFrames = 0;
    dm.postHitDelay = 0;
    dm.steps = TRAINING_DEMO_DEFAULT_STEPS.slice();

    if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.whoosh(); }
    if (typeof spawnCallout === 'function') {
        spawnCallout(`🎬 ${CHAR_DISPLAY_NAMES[player1.id] || player1.id} お手本7段コンボ再生!!`, V_WIDTH / 2, 172, '#38bdf8');
    }
    syncTrainingBarUI();
}

function trainingStopDemo(announce = false) {
    const dm = trainingState.demo;
    if (!dm || !dm.active) return;
    dm.active = false;
    dm.phase = 'idle';
    dm.stepIdx = 0;
    dm.timer = 0;
    dm.waitHitFrames = 0;
    dm.postHitDelay = 0;
    if (dm.savedDummyMode) {
        trainingState.dummyMode = dm.savedDummyMode;
    }
    if (announce && typeof spawnCallout === 'function') {
        spawnCallout('⏹ お手本再生を終了（操作可能）', V_WIDTH / 2, 172, '#fde047');
    }
    syncTrainingBarUI();
}

function updateTrainingDemo() {
    const dm = trainingState.demo;
    if (!dm || !dm.active || !isTrainingMode() || gameState !== 'playing' || !player1 || !player2) return;

    const p = player1;
    const d = player2;
    p.meter = 100;
    p.breakCooldown = 0;

    if (dm.phase === 'prep') {
        dm.timer--;
        p.vx = 0;
        p.guardHold = false;
        if (dm.timer <= 0) {
            dm.phase = 'exec';
        }
        return;
    }

    if (dm.phase === 'outro') {
        dm.timer--;
        if (dm.timer <= 0) {
            trainingStopDemo(true);
        }
        return;
    }

    if (dm.phase === 'exec') {
        if (dm.stepIdx >= dm.steps.length) {
            dm.phase = 'outro';
            dm.timer = 70;
            return;
        }
        const stp = dm.steps[dm.stepIdx];
        p.inputDown = !!stp.down;
        p.inputForward = !!stp.fwd;
        p.inputBack = false;
        p.guardHold = false;

        if (stp.relDir !== 5) {
            recordSfDirection(stp.relDir, false);
        }
        recordSfButton(stp.type, null, null);

        if (stp.type === 'super' && d && (d.state === 'knockdown' || d.state === 'wakeup')) {
            d.invincibleTimer = 0;
            d.state = 'hit';
            d.stateTimer = Math.max(d.stateTimer || 0, 40);
        }
        const started = p.startAttack(stp.type, stp.variant);
        if (!started) {
            dm.phase = 'outro';
            dm.timer = 45;
            return;
        }
        dm.phase = 'waitHit';
        dm.waitHitFrames = 0;
        dm.postHitDelay = stp.delayAfterHit || 5;
        return;
    }

    if (dm.phase === 'waitHit') {
        dm.waitHitFrames++;
        const stp = dm.steps[dm.stepIdx];
        if (stp && stp.type === 'super') {
            // 7段目ダウン中の相手にも超必殺が確実にヒットするよう、お手本再生中のみダウン無敵を一時解除して追撃
            if (d && (d.state === 'knockdown' || d.state === 'wakeup')) {
                d.invincibleTimer = 0;
                d.state = 'hit';
                d.stateTimer = Math.max(d.stateTimer || 0, 36);
            }
            if (p.state !== 'attack' || dm.waitHitFrames > 165) {
                dm.stepIdx++;
                dm.phase = 'outro';
                dm.timer = 75;
            }
            return;
        }

        if (p.hasHit && !p.wasEvaded) {
            if (dm.postHitDelay > 0) {
                dm.postHitDelay--;
            } else {
                dm.stepIdx++;
                dm.phase = dm.stepIdx < dm.steps.length ? 'exec' : 'outro';
                if (dm.phase === 'outro') dm.timer = 65;
            }
            return;
        }

        // 万一当たらなかった・途中で終わった場合は安全に終了
        if (p.state !== 'attack' || dm.waitHitFrames > 36) {
            dm.phase = 'outro';
            dm.timer = 45;
        }
    }
}

function trainingBeginSession() {
    trainingState.confirmed = {};
    trainingState.log = null;
    if (trainingState.demo) trainingState.demo.active = false;
    resetTrainingComboTracker(true);
    trainingState.healDelay = 0;
    trainingState.atkTimer = 90;
    trainingState.hpIdle = 0;
    trainingPositionReset(false);
    trainingApplySelfHp(trainingState.selfHpPct, true);
    showTrainingUI(true);
    syncTrainingBarUI();
    renderTrainingGuide();
}

function trainingPositionReset(announce = true) {
    if (!player1 || !player2) return;
    clearBattleFieldHazards();
    const fighters = [player1, player2];
    fighters.forEach(f => {
        f.y = GROUND_Y; f.vx = 0; f.vy = 0;
        f.state = 'idle'; f.stateTimer = 0;
        f.attackType = null; f.attackVariant = null; f.attackFrame = 0;
        f.hasHit = false;
        f.buriedTimer = 0; f.buryImmuneTimer = 0; f.buryCooldownTimer = 0;
        f.knockdownTimer = 0; f.knockdownElapsed = 0; f.knockdownLanded = false; f.wakeupTimer = 0;
        f.guardHold = false; f.guardStunTimer = 0; f.dizzyTimer = 0; f.invincibleTimer = 0;
        f.consecutiveHits = 0; f.comboCount = 0; f.comboDamage = 0; f.comboTimer = 0;
        f.recoveryPenalty = 0; f.freezeTimer = 0; f.freezeMashable = false; f.freezeSource = null; f.freezeMashShake = 0; f.vendingIceHitCount = 0; f.timeStopTimer = 0; f.zeroGravityTimer = 0;
        f.isFlying = false; f.moveToast = null; f._swallowedTimer = 0;
        if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(f.id)) {
            BABCharRegistry.runOnReset(f);
        }
    });
    player1.x = 275; player1.facing = 1;
    player2.x = 625; player2.facing = -1;
    player2.hp = player2.maxHp; player2.displayHp = player2.maxHp;
    trainingState.healDelay = 0;
    if (announce && typeof spawnCallout === 'function') spawnCallout('📍 位置リセット', V_WIDTH / 2, 160, '#34d399');
}

// 自キャラHPの即時切替（腫れ・ピンチ表情は HP% から導出されるので即座に反映される）
function trainingApplySelfHp(pct, silent = false) {
    trainingState.selfHpPct = pct;
    if (isTrainingMode() && player1) {
        const hp = Math.max(1, Math.round(player1.maxHp * pct / 100));
        player1.hp = hp;
        player1.displayHp = hp;
        trainingState.hpIdle = 0;
        trainingState.lastSelfHp = hp;
        if (!silent && typeof spawnCallout === 'function') {
            spawnCallout(`❤️ 自分のHP ${pct}%`, V_WIDTH / 2, 160, pct <= 30 ? '#f87171' : '#34d399');
        }
    }
    syncTrainingBarUI();
}

function trainingSetDummyMode(m) {
    trainingState.dummyMode = m;
    trainingState.atkTimer = 70;
    if (player2) player2.guardHold = false;
    syncTrainingBarUI();
}

function trainingToggle(key) {
    if (key === 'superMax') trainingState.superMax = !trainingState.superMax;
    else if (key === 'autoHeal') trainingState.autoHeal = !trainingState.autoHeal;
    else if (key === 'showInputHistory') trainingState.showInputHistory = !trainingState.showInputHistory;
    else if (key === 'showComboTracker') trainingState.showComboTracker = !trainingState.showComboTracker;
    syncTrainingBarUI();
}

function trainingToggleGuide() {
    trainingState.guideOpen = !trainingState.guideOpen;
    const panel = document.getElementById('training-guide-panel');
    if (panel) panel.classList.toggle('hidden', !trainingState.guideOpen);
    syncTrainingBarUI();
    if (trainingState.guideOpen) renderTrainingGuide();
    if (typeof resizeCanvas === 'function') resizeCanvas();
}

// その場でキャラ切替（試合を続行したまま自キャラだけ入れ替える）
function trainingSwapCharacter(charId) {
    if (trainingState.demo && trainingState.demo.active) trainingStopDemo(false);
    if (!ALL_CHAR_IDS.includes(charId)) return false;
    if (!isCharUnlockedForCurrentMode(charId, false)) {
        sfx.block();
        if (typeof showSecretToast === 'function') showSecretToast(charId);
        return false;
    }
    selectedP1Id = charId;
    if (isTrainingMode() && gameState === 'playing') {
        clearBattleFieldHazards();
        player1 = new Fighter(charId, true);
        trainingState.confirmed = {};
        trainingState.log = null;
        resetTrainingComboTracker(true);
        trainingPositionReset(false);
        trainingApplySelfHp(trainingState.selfHpPct, true);
        updateControllerMoveLabels(charId);
        syncTrainingBarUI();
        renderTrainingGuide();
        if (typeof spawnCallout === 'function') spawnCallout(`🔄 ${CHAR_DISPLAY_NAMES[charId]} に変更`, V_WIDTH / 2, 160, '#38bdf8');
    }
    return true;
}

function trainingCycleCharacter(dir) {
    const pool = ALL_CHAR_IDS.filter(id => isCharUnlockedForCurrentMode(id, false));
    const list = pool.length ? pool : ['ryuji'];
    const i = Math.max(0, list.indexOf(selectedP1Id));
    const n = list.length;
    return trainingSwapCharacter(list[(i + dir + n) % n]);
}

function trainingOnMoveStart(fighter, variant, move) {
    if (!isTrainingMode() || !fighter || !fighter.isP1 || !move) return;
    const badge = getMoveBadgeInfo(move, variant);
    trainingState.log = {
        name: move.name,
        variant: variant,
        badge: badge.key,
        hitDmg: 0,
        comboHits: fighter.comboCount || 0,
        comboTotal: fighter.comboDamage || 0,
        timer: 260
    };
    if (!trainingState.confirmed[variant]) {
        trainingState.confirmed[variant] = true;
        renderTrainingGuide();
    }
}

function trainingOnHit(attacker, defender, dmg, move, hitMeta) {
    if (!isTrainingMode() || !attacker || !attacker.isP1) return;
    const meta = hitMeta || {};
    const ct = trainingState.comboTracker;
    const variant = (move && move.variant) || attacker.attackVariant || attacker.attackType || 'light';
    const moveName = (move && move.name) || (trainingState.log && trainingState.log.name) || variant;
    const badgeKey = (typeof getMoveBadgeInfo === 'function' && move) ? getMoveBadgeInfo(move, variant).key : (meta.isSuper ? 'SUPER' : (meta.isGuardCrush ? 'BREAK' : 'HIGH'));
    const shortCmd = TRAINING_VARIANT_SHORT_CMD[variant] || '技';

    if (ct) {
        // 本当につながったか判定（すでにコンボ継続中 かつ 相手がヒット硬直/拘束状態、または〆からの超必殺追撃）
        const continuesCombo = !!(ct.active && (meta.wasInHitstun || meta.isSuperIntermediate || (meta.isSuper && attacker._superChaseKnockdown)));
        if (!continuesCombo) {
            if (ct.active) finalizeTrainingCombo('dropped');
            // 新しいコンボ開始：カウンターも1から綺麗に再集計
            attacker.comboCount = 1;
            attacker.comboDamage = dmg;
            ct.active = true;
            ct.steps = [];
            ct.totalHits = 0;
            ct.totalDmg = 0;
            ct.status = 'active';
            ct.endReason = '';
            ct.isNewBest = false;
            ct.endedBySuper = false;
            ct.endedByDown = false;
        }
        ct.idleDropFrames = 0;
        ct.holdTimer = 420;
        ct.totalHits = attacker.comboCount;
        ct.totalDmg = attacker.comboDamage;
        if (meta.isSuper) ct.endedBySuper = true;

        // 多段超必殺の途中ヒットは同じステップにまとめて見やすく集計（それ以外は1ヒット＝1カード）
        const prevStep = ct.steps.length > 0 ? ct.steps[ct.steps.length - 1] : null;
        if (prevStep && meta.isSuper && prevStep.variant === 'super') {
            prevStep.dmg += dmg;
            prevStep.subHits = (prevStep.subHits || 1) + 1;
        } else {
            ct.steps.push({
                stepNum: ct.steps.length + 1,
                variant: variant,
                cmd: shortCmd,
                name: moveName,
                dmg: dmg,
                subHits: 1,
                badge: badgeKey,
                isJustLink: !!meta.isJustLink,
                isCmd: !!meta.isCmd
            });
            if (ct.steps.length > 12) ct.steps.shift();
        }

        if (ct.totalHits > ct.bestHits || (ct.totalHits === ct.bestHits && ct.totalDmg > ct.bestDmg)) {
            ct.bestHits = ct.totalHits;
            ct.bestDmg = ct.totalDmg;
            ct.bestSteps = ct.steps.map(s => ({ cmd: s.cmd, name: s.name, variant: s.variant }));
            ct.isNewBest = ct.totalHits >= 2;
        }
    }

    const lg = trainingState.log;
    if (lg) {
        lg.hitDmg = dmg;
        lg.comboHits = attacker.comboCount;
        lg.comboTotal = attacker.comboDamage;
        lg.timer = 260;
    }
}

function trainingOnHitResult(attacker, defender, hitResult, isSuperFinal) {
    if (!isTrainingMode() || !attacker || !attacker.isP1) return;
    const ct = trainingState.comboTracker;
    if (!ct || !ct.active) return;
    if (isSuperFinal) ct.endedBySuper = true;
    if (hitResult === 'knockdown') ct.endedByDown = true;
}

function trainingOnBlocked(attacker, defender) {
    if (!isTrainingMode() || !attacker || !attacker.isP1) return;
    const ct = trainingState.comboTracker;
    if (ct && ct.active) {
        finalizeTrainingCombo('blocked');
    }
    attacker.comboCount = 0;
    attacker.comboDamage = 0;
    attacker.comboTimer = 0;
}

function updateTrainingMode() {
    if (!isTrainingMode() || gameState !== 'playing' || !player1 || !player2) return;
    const st = trainingState;
    if (st.demo && st.demo.active) updateTrainingDemo();
    const p = player1, d = player2;
    roundTimer = 99;

    if (st.superMax) {
        p.meter = 100;
        p.breakCooldown = 0;
    }
    if (st.log && st.log.timer > 0) st.log.timer--;

    // 自HP：被弾後しばらくしたら選択中の%へ戻す
    if (p.hp < st.lastSelfHp) st.hpIdle = 0; else st.hpIdle++;
    st.lastSelfHp = p.hp;
    const targetHp = Math.max(1, Math.round(p.maxHp * st.selfHpPct / 100));
    if (p.hp < targetHp && st.hpIdle >= 150) {
        p.hp = targetHp; p.displayHp = targetHp; st.lastSelfHp = targetHp;
    }

    const dIdle = (d.state === 'idle' || d.state === 'walk' || d.state === 'crouch' || d.state === 'attack') &&
        (d.buriedTimer || 0) <= 0 && (d.freezeTimer || 0) <= 0 && (d.timeStopTimer || 0) <= 0 && (d.dizzyTimer || 0) <= 0 && (d.zeroGravityTimer || 0) <= 0;

    // コンボつながりトラッカーの終了・途切れ自動確定
    const ct = st.comboTracker;
    if (ct) {
        if (ct.active) {
            if (d.state === 'knockdown' || d.state === 'wakeup') {
                const demoSuperPending = !!(st.demo && st.demo.active && st.demo.stepIdx < st.demo.steps.length && st.demo.steps[st.demo.stepIdx].type === 'super');
                const manualSuperCancelWindow = !!(d.state === 'knockdown' && (d.knockdownElapsed || 0) <= 14 && p.meter >= 100 && ((p.state === 'attack' && p.hasHit) || (p.chainWindowTimer || 0) > 6));
                if (!demoSuperPending && !manualSuperCancelWindow && (p.state !== 'attack' || p.attackType !== 'super')) {
                    finalizeTrainingCombo(ct.endedBySuper ? 'super' : 'down');
                }
            } else if (dIdle) {
                ct.idleDropFrames++;
                if (ct.idleDropFrames >= 2) {
                    finalizeTrainingCombo(ct.endedBySuper ? 'super' : (ct.endedByDown ? 'down' : 'dropped'));
                    p.comboCount = 0;
                    p.comboDamage = 0;
                    p.comboTimer = 0;
                }
            } else {
                ct.idleDropFrames = 0;
            }
        } else if (ct.holdTimer > 0) {
            ct.holdTimer--;
        }
    }

    // 人形HP自動回復（コンボ終了後に全回復）
    if (st.autoHeal && d.hp < d.maxHp && p.comboCount === 0 && dIdle) {
        st.healDelay++;
        if (st.healDelay >= 30) {
            d.hp = d.maxHp; d.displayHp = d.maxHp; d.consecutiveHits = 0; st.healDelay = 0;
        }
    } else {
        st.healDelay = 0;
    }

    // ダルマ復帰：ダウンしても素早く笑顔で起き上がる
    if (d.state === 'knockdown' && d.isGrounded && d.knockdownElapsed >= 16 && d.knockdownTimer > 1) {
        d.knockdownTimer = 1;
        d.invincibleTimer = Math.min(d.invincibleTimer || 0, WAKEUP_INVULN_FRAMES);
    }

    // 人形の挙動
    d.inputDown = false; d.inputForward = false; d.inputBack = false;
    if (d.timeStopTimer > 0 || d.freezeTimer > 0 || (d.buriedTimer || 0) > 0) { d.guardHold = false; return; }
    const dist = Math.abs(p.x - d.x);
    if (st.dummyMode === 'guard') {
        d.guardHold = (d.state === 'idle' || d.state === 'walk') && d.isGrounded;
    } else {
        d.guardHold = false;
    }
    if (st.dummyMode === 'attack') {
        if (dIdle && d.isGrounded) {
            if (dist > 150) {
                d.vx = d.facing * 2.2; d.state = 'walk';
            } else if (d.state === 'walk') {
                d.vx = 0; d.state = 'idle';
            }
            st.atkTimer--;
            if (st.atkTimer <= 0 && dist < 190 && d.state !== 'crouch') {
                d.vx = 0;
                d.startAttack(Math.random() < 0.6 ? 'light' : 'heavy');
                st.atkTimer = 80 + Math.floor(Math.random() * 90);
            }
        }
    } else if (d.state === 'walk') {
        d.vx = 0; d.state = 'idle';
    }
}

function _trainBtnCls(active, tone) {
    const t = tone || 'emerald';
    return active
        ? `px-1.5 py-0.5 rounded bg-${t}-500 text-black font-black text-[10px] whitespace-nowrap cursor-pointer`
        : 'px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-600 text-zinc-300 font-bold text-[10px] whitespace-nowrap cursor-pointer';
}

function syncTrainingBarUI() {
    const st = trainingState;
    const set = (id, active, tone) => {
        const el = document.getElementById(id);
        if (el) el.className = _trainBtnCls(active, tone);
    };
    set('btn-train-dummy-stand', st.dummyMode === 'stand');
    set('btn-train-dummy-guard', st.dummyMode === 'guard', 'sky');
    set('btn-train-dummy-attack', st.dummyMode === 'attack', 'rose');
    set('btn-train-hp-100', st.selfHpPct === 100);
    set('btn-train-hp-30', st.selfHpPct === 30, 'amber');
    set('btn-train-hp-10', st.selfHpPct === 10, 'rose');
    set('btn-train-super', st.superMax, 'amber');
    set('btn-train-heal', st.autoHeal);
    set('btn-train-input-hist', st.showInputHistory, 'amber');
    set('btn-train-combo-track', st.showComboTracker, 'emerald');
    const demoBtn = document.getElementById('btn-train-demo');
    if (demoBtn) {
        const dOn = !!(st.demo && st.demo.active);
        demoBtn.className = _trainBtnCls(dOn, 'rose');
        demoBtn.textContent = dOn ? '⏹お手本停止' : '🎬お手本再生';
    }
    set('btn-train-guide', st.guideOpen, 'sky');
    const ch = document.getElementById('training-char-name');
    if (ch) ch.textContent = CHAR_DISPLAY_NAMES[selectedP1Id] || selectedP1Id;
}

const TRAINING_BADGE_CLASS = {
    HIGH: 'bg-sky-400', MID: 'bg-amber-400', LOW: 'bg-emerald-400', BREAK: 'bg-fuchsia-400', SUPER: 'bg-rose-400'
};

function renderTrainingGuide() {
    const body = document.getElementById('training-guide-body');
    if (!body) return;
    const id = (player1 && player1.id) || selectedP1Id;
    const rows = buildMoveGuide(id);
    const sampleComboMap = {
        ryuji:   '🔥 龍おすすめ7段：弱→弱→強(ボディ)→弱(エルボー)→↓強(すくい蹴り)→→強(飛び膝)→強(回転ソバット)→超必殺',
        takeshi: '🥊 B-PANおすすめ7段：弱→弱→強(レバー)→弱(フック)→↓強(ガゼル)→→強(デンプシー)→強(ハリケーンアッパー)→超必殺',
        aiki:    '🍲 AIKIおすすめ7段：弱→弱→強(熱々鍋)→弱(ジム連撃)→↓強(スコップすくい)→→強(サウナ熱波)→強(特盛鍋フルスイング)→超必殺',
        musashi: '⚔️ ムサシおすすめ7段：弱→弱→強(袈裟斬り)→弱(逆手一閃)→↓強(蒼炎斬り上げ)→→強(残像連斬)→強(零式十文字斬り)→超必殺',
        sayuri:  '💉 SAYURIおすすめ7段：弱→弱→強(点滴払い)→弱(聴診器連打)→↓強(すくい上げ)→→強(緊急突貫)→強(特大注射器〆)→超必殺',
        hanako:  '🔪 HANAKOおすすめ7段：弱→弱→強(包丁乱舞)→弱(背後引っ掻き)→↓強(井戸すくい)→→強(TV突撃)→強(最終放送圧殺〆)→超必殺',
        keita:   '🏇 ギャンブル兄やん7段：弱→弱→強(万馬券ボディ)→弱(高速ワンツー)→↓強(前蹄かき上げ)→→強(ギャロップ)→強(G1スタンプ〆)→超必殺',
        ume:     '🍵 ウメ婆おすすめ7段：弱→弱→強(木杖払い)→弱(湯呑み連打)→↓強(木杖フック)→→強(爆走シルバーカー)→強(毒霧ホームラン〆)→超必殺',
        tyrant:  '🧬 タイラントおすすめ7段：弱→弱→強(横なぎ鞭)→弱(高速長腕)→↓強(長脚すくい)→→強(鮮魚バタつき)→強(全肢クラッシュ〆)→超必殺',
        gallo:   '🐓 Chickenlegおすすめ7段：弱→弱→強(ボディプッシュ)→弱(クチバシ連打)→↓強(デッドリフト)→→強(ランジ突貫)→強(満塁バーベル〆)→超必殺',
        incho:   '💰 成金院長おすすめ7段：弱→弱→強(札束ビンタ)→弱(小銭ばら撒き)→↓強(黄金すくい)→→強(VIPタックル)→強(黄金高級車〆)→超必殺',
        gensan:  '🍜 源さんおすすめ7段：弱→弱→強(ラー油浴びせ)→弱(おたま連打)→↓強(強火チャーハン)→→強(屋台突撃)→強(大炎上フランベ〆)→超必殺',
        baby:    '🧟 ベイビーおすすめ7段：弱→弱→強(大包丁横なぎ)→弱(ハイハイ連打)→↓強(包丁すくい)→→強(チェーンソー突貫)→強(凶器ミキサー〆)→超必殺',
        kraken:    '🗑️ クラーケンおすすめ7段：弱→弱→強(イカスミ噴射)→弱(多脚ビンタ)→↓強(深海巻き上げ)→→強(ドラム缶ローリング)→強(8本触手嵐〆)→超必殺',
        drskull:   '🦴 Dr.スカルおすすめ7段：弱→弱→強(大腿骨薙ぎ)→弱(肋骨連打)→↓強(ボーンすくい)→→強(頭蓋突進)→強(肋骨ブーメラン〆)→超必殺',
        totonoi:   '🧖‍♂️ トトノイ親方7段：弱→弱→強(灼熱ロウリュ)→弱(タオル連打)→↓強(熱気すくい)→→強(熱波ダッシュ)→強(極冷水風呂・昇天〆)→超必殺',
        stretcher: '🛏️ 零号室おすすめ7段：弱→弱→強(ステンレス柵)→弱(拘束ベルト連打)→↓強(油圧ジャッキ)→→強(サイレン突貫)→強(壁激突クラッシュ〆)→超必殺',
        bacteria:  '🦠 バクテリア7段：弱→弱→強(触手ラップ)→弱(毒針連打)→↓強(地下胞子リフト)→→強(群体突貫)→強(バイオドレイン吸収〆)→超必殺',
        roentgen:  '🩻 Dr.レントゲン7段：弱→弱→強(X線透視パルス)→弱(盾連打)→↓強(低角スキャン)→→強(防護服タックル)→強(放射線バースト〆)→超必殺',
        traffic:   '🚦 トラフィック7段：弱→弱→強(大盾バッシュ)→弱(止まれ連突き)→↓強(標識すくい)→→強(青信号突貫)→強(強制赤信号雷撃〆)→超必殺',
        slotjack:  '🎰 スロット・ジャック7段：弱→弱→強(コイン散弾)→弱(メダル連射)→↓強(777噴水)→→強(レバー突撃)→強(ジャックポット大放出〆)→超必殺',
        pulserobo: '🤖 パルス・ロボ7段：弱→弱→強(レールガン)→弱(スパーク連打)→↓強(磁気リフト)→→強(ブースター突貫)→強(360J除細動〆)→超必殺',
        phantom:   '👻 ファントム7段：弱→弱→強(幻影波動)→弱(不可視連撃)→↓強(空間リフト)→→強(残像ワープ斬)→強(異次元崩壊〆)→超必殺',
        doppel:    '🃏 ドッペル7段：弱→弱→強(見えない壁)→弱(影分身カード)→↓強(影すくい)→→強(二重突進斬)→強(影分身挟撃〆)→超必殺',
        gigapump:  '💪 ギガ・パンプ7段：弱→弱→強(剛腕ラリアット)→弱(高速ポージング)→↓強(1000kg上げ)→→強(鋼鉄タックル)→強(マッスル大噴火〆)→超必殺',
        chronos:   '🕰️ クロノス7段：弱→弱→強(振り子薙ぎ)→弱(高速秒針)→↓強(逆回転歯車)→→強(時空加速突き)→強(エターナルクロック〆)→超必殺',
        vending:   '🥫 暴走自販機7段：弱→弱→強(熱冷連射)→弱(缶マシンガン)→↓強(氷結缶アッパー)→→強(800kg突進)→強(777大噴火〆)→超必殺',
        locker404: '🚪 ロッカー404 7段：弱→弱→強(鉄扉スイング)→弱(紅眼引っ掻き)→↓強(遺失物すくい)→→強(ノイズ突撃)→強(404異空間封印〆)→超必殺',
        dragon:    '🐉 ドラゴン7段：弱→弱→強(顎門噛み砕き)→弱(灼熱鉤爪)→↓強(大竜尾すくい)→→強(紅蓮翼ブレス)→強(焦土メガブレス〆)→超必殺',
        bitbraver: '👾 ドット・ブレイバー7段：弱→弱→強(ピクセル盾)→弱(はやぶさ斬)→↓強(ピクセル斬り上げ)→→強(LV UP突撃)→強(勇者ブレード〆)→超必殺',
        mofumofu:  '🎀 モフモフ7段：弱→弱→強(ヒップアタック)→弱(肉球ラッシュ)→↓強(綿ぼこり上げ)→→強(撮影禁止突進)→強(チャック全開〆)→超必殺',
        kouramaru: '🐢 甲羅丸7段：弱→弱→強(甲羅スマッシュ)→弱(亀甲連打)→↓強(低空スピン)→→強(弾丸ローリング)→強(トルネード甲羅〆)→超必殺',
        hellshred: '🎸 ヘル・シュレッド7段：弱→弱→強(ギター横薙ぎ)→弱(高速リフ)→↓強(重低音煽り)→→強(ステージダイブ)→強(アンコール爆音〆)→超必殺',
        kurogane:  '🎖️ クロガネ7段：弱→弱→強(銃床バッシュ)→弱(CQC連撃)→↓強(手榴弾リフト)→→強(銃剣突撃)→強(戦車砲大斉射〆)→超必殺',
        karin:     '🍜 カリン7段：弱→弱→強(おかもち払い)→弱(3分高速連打)→↓強(ママチャリウィリー)→→強(全開配達突進)→強(特盛出前完了〆)→超必殺',
        error98:   '💻 エラー98 7段：弱→弱→強(警告ウィンドウ)→弱(高速[×]連打)→↓強(ごみ箱すくい)→→強(無限エラー突撃)→強(ブルースクリーン〆)→超必殺',
        sachiko:   '🛍️ サチコ7段：弱→弱→強(買い物カゴ)→弱(半額シール連打)→↓強(エコバッグ上げ)→→強(特売ダッシュ)→強(全品50%OFF圧殺〆)→超必殺',
        father:     '✝️ ヨハネ神父7段：弱→弱→強(悪魔獄炎叩き)→弱(神魔連撃)→↓強(黒炎すくい)→→強(聖十字突貫波)→強(神魔同時審判〆)→超必殺',
        tanaka:     '💼 タナカ7段：弱→弱→強(ビジネスバッグ)→弱(徹夜タイプ連打)→↓強(未保存紙束上げ)→→強(終電突撃)→強(24:00強制退社〆)→超必殺',
        cinemanoir: '🎞️ シネマ・ノワール7段：弱→弱→強(フィルム薙ぎ)→弱(コマ送り連打)→↓強(2秒前逆再生)→→強(スポットライト突撃)→強(THE END封印〆)→超必殺',
        melo:       '🎤 メロ7段：弱→弱→強(ロマンス薙ぎ)→弱(高速推しコール)→↓強(サンダースネイク)→→強(ファンサ突進)→強(爆レスLIVEフィナーレ〆)→超必殺',
        mira:       '📸 ミラ7段：弱→弱→強(リングライト)→弱(いいね連打)→↓強(ローアングル煽り)→→強(生配信ダッシュ)→強(100万再生バズ〆)→超必殺',
        masaki:     '⚾ 剛速球・マサキ7段：弱→弱→強(165km剛速球)→弱(千本ノック)→↓強(ヘッドスライディング)→→強(盗塁突貫)→強(サヨナラ満塁弾〆)→超必殺',
        matryona:    '🪆 マトリョーナ7段：弱→弱→強(外殻頭突き)→弱(極小プチ連打)→↓強(脱皮すくい)→→強(入れ子スピン)→強(五重マトリョーシカ〆)→超必殺',
        drgenom:     '🩺 Dr.ゲノム7段：弱→弱→強(遺伝子注入)→弱(キメラ引っ掻き)→↓強(解剖すくい)→→強(キメラ捕食突貫)→強(完全解放オペ〆)→超必殺',
        circusjoker: '🎪 ジョーカー7段：弱→弱→強(ハンマー中継)→弱(ピン連打)→↓強(びっくり箱)→→強(火の輪突撃)→強(ファイヤーサーカス〆)→超必殺',
        mokugyo:       '🔔 DJ和尚7段：弱→弱→強(重低音スクラッチ)→弱(108ビート連打)→↓強(錫杖ドロップ)→→強(ターンテーブル突貫)→強(不動明王成仏〆)→超必殺',
        puppetmaestro: '🎭 マエストロ7段：弱→弱→強(操り糸スイング)→弱(高速連噛み)→↓強(足元吊り上げ)→→強(ギニョール突貫)→強(主客逆転傀儡劇〆)→超必殺',
        manhole:       '🕳️ マンホール7段：弱→弱→強(鉄蓋ディスク)→弱(スパナ連打)→↓強(高圧スチーム上げ)→→強(鉄蓋サーフィン)→強(蒸気ワニ大噴火〆)→超必殺',
        roulettequeen: '🎰 クイーン7段：弱→弱→強(ロイヤル斬)→弱(トランプ連斬)→↓強(チップタワー上げ)→→強(VIP突撃)→強(ALL IN 00〆)→超必殺',
        kanibbean:     '🦀 カニビアン7段：弱→弱→強(4本腕連撃)→弱(二丁拳銃連射)→↓強(錨すくい)→→強(大砲推進突貫)→強(沸騰全門砲撃〆)→超必殺',
        zeta00:        '👽 ゼータ00 7段：弱→弱→強(サーチライト)→弱(プラズマ連射)→↓強(トラクターリフト)→→強(亜光速UFO突貫)→強(マザーシップ砲撃〆)→超必殺',
        sanpachi:      '🎤 サンパチ7段：弱→弱→強(黄金ツッコミ)→弱(38高速連打)→↓強(ズッコケ跳ね上げ)→→強(舞台ダッシュ)→強(赤ランプ大オチ〆)→超必殺',
        yamakage:      '📰 ヤマカゲ7段：弱→弱→強(山影スコップ)→弱(泥掘り返し)→↓強(KEEP OUT上げ)→→強(速報突貫)→強(山霧ストロボ封鎖〆)→超必殺',
        unko:          '♨️ UNKO7段：弱→弱→強(修羅場ビンタ)→弱(タオル連打)→↓強(木桶すくい)→→強(修羅場突進)→強(巨大鼻ロウリュ噴射〆)→超必殺',
        drkirameki:    '✨ Dr.キラメキ7段：弱→弱→強(ダイヤ斬)→弱(プッシャー連突き)→↓強(糸リフト上げ)→→強(キラメキ突貫)→強(黄金比レーザー〆)→超必殺',
        maou:          '👹 魔王ラセツ7段：弱→弱→強(大金棒横薙ぎ)→弱(黒雷魔爪連打)→↓強(業火すくい)→→強(黒雷突貫)→強(獄炎黒雷メテオ〆)→超必殺',
        azazel:        '🪽 アザゼル7段：弱→弱→強(黙示録の槍)→弱(漆黒フェザー連斬)→↓強(堕天魔陣上げ)→→強(ウイング突貫)→強(終末の審判〆)→超必殺',
        kokuryu:       '🐉 黒龍7段：弱→弱→強(剛掌ボディ)→弱(超速黒金連打)→↓強(昇龍脚上げ)→→強(黒龍閃突貫)→強(黒金龍昇天〆)→超必殺',
        senju:         '🙏 千手観音7段：弱→弱→強(多重掌底波)→弱(百烈掌打)→↓強(蓮華座上げ)→→強(光背突貫)→強(黄金大合掌〆)→超必殺',
        hyakki:        '👹 百鬼夜行7段：弱→弱→強(百鬼の顎)→弱(妖魔乱舞)→↓強(逢魔すくい)→→強(万魔大行進)→強(大百鬼呑み込み〆)→超必殺',
        amaterasu:     '☀️ アマテラス7段：弱→弱→強(日輪衝撃波)→弱(ペンライト連打)→↓強(朝焼けリフト)→→強(ステージダイブ)→強(神域アンコール〆)→超必殺',
        drpest:        '🐦‍⬛ Dr.ペスト7段：弱→弱→強(6腕同時切開)→弱(骨鋸＆メス連撃)→↓強(疫病毒霧上げ)→→強(疫病カラス突貫)→強(緊急全摘出〆)→超必殺',
        megamart:      '🛒 メガマート7段：弱→弱→強(定価3倍バーコード)→弱(レシート連射)→↓強(鉄カートすくい)→→強(定価死守突貫)→強(閉店大暴走〆)→超必殺',
        bsodzero:      '💻 BSOD-ZERO 7段：弱→弱→強(砂時計ダンプ)→弱(カーソル翼連斬)→↓強(ごみ箱デフラグ)→→強(強制終了突貫)→強(完全フォーマット〆)→超必殺',
        vulcan:        '🌋 ヴァルカン7段：弱→弱→強(溶岩ダンベル薙)→弱(黒曜石連打)→↓強(溶岩リフト)→→強(火山神ブル突貫)→強(極熱ロウリュ大噴火〆)→超必殺',
        hakuryu:       '🐉 白龍7段：弱→弱→強(白銀掌底)→弱(超速白銀連打)→↓強(白龍昇脚)→→強(初代閃光突貫)→強(純白神龍昇天〆)→超必殺',
        brokerleak:    '🕵️ ブローカー7段：弱→弱→強(高圧スキャン)→弱(スキミング連打)→↓強(光ファイバー上げ)→→強(スパム拡散突貫)→強(ダークウェブ公開〆)→超必殺',
        ringmaster:    '🎩 団長7段：弱→弱→強(烈火ムチ打ち)→弱(黒革連撃)→↓強(燃える火の輪上げ)→→強(炎ライオン突貫)→強(閉園拒否フィナーレ〆)→超必殺',
        eldorado:      '🏴‍☠️ エルドラド7段：弱→弱→強(財宝一閃)→弱(純金連斬)→↓強(金貨の津波上げ)→→強(ミミック突貫)→強(黄金郷大崩壊〆)→超必殺',
        venus:         '🪐 ヴィーナス7段：弱→弱→強(濃硫酸スイング)→弱(衛星メテオ連打)→↓強(90気圧間欠泉)→→強(超重力コロナ突貫)→強(金星大気崩壊〆)→超必殺',
        abyss:         '🕳️ アビス7段：弱→弱→強(ブラックホール圧殺)→弱(降着円盤連打)→↓強(反重力リフト)→→強(光速吸引突貫)→強(ゼログラビティ大崩壊〆)→超必殺',
        helios:        '☀️ ヘリオス7段：弱→弱→強(太陽風プラズマ)→弱(超速フレア連射)→↓強(プロミネンス噴上)→→強(コロナ突貫)→強(スーパーノヴァ〆)→超必殺',
        matron:        '👓 看護師長7段：弱→弱→強(総回診カルテ)→弱(赤ペン添削連打)→↓強(報告書突き上げ)→→強(緊急総回診突貫)→強(絶対指導インシデント嵐〆)→超必殺',
        kinokobaa:     '🍄 キノコばぁ7段：弱→弱→強(文句具現化打)→弱(クレーム連打)→↓強(胞子ニョキ上げ)→→強(激おこ突貫)→強(わからんわ大噴火〆)→超必殺',
        darkunko:      '👹 闇落ちUNKO7段：弱→弱→強(狂気噛みつき)→弱(4本腕爪)→↓強(窃盗HP吸収)→→強(噛みつき突貫)→強(叩き潰し大窃盗〆)→超必殺',
        vargos:        '🐉 魔王ヴァルゴス7段：弱→弱→強(ルーン突き)→弱(黒曜連斬)→↓強(いてつく波動)→→強(魔竜ダイブ)→強(アビス滅界〆)→超必殺',
        mother_kinoko: '🍄💀 マザー・キノコ婆7段：弱→弱→強(四腕なぎ払い)→弱(四腕引っ掻き)→↓強(地下菌糸吸収)→→強(ゾンビ突貫)→強(パンデミック〆)→超必殺'
    };
    const sampleCombo = sampleComboMap[id]
        || '🔥 おすすめ多段コンボ：弱→弱→強(中継)→弱→↓＋強(浮かせ)→→＋強→強(〆) ／ 強→強(2段〆)';
    const head = `<div class="font-black text-amber-300 text-[11px] mb-1">📋 ${CHAR_DISPLAY_NAMES[id] || id} の技＆コンボ（出すと ✓）</div>`
        + `<div class="text-[10px] font-black text-yellow-200 bg-amber-950/70 border border-amber-400/50 rounded px-2 py-1 mb-1">${sampleCombo}</div>`;
    body.innerHTML = head + rows.map(r => {
        const ok = !!trainingState.confirmed[r.variant];
        return `<div class="flex items-center gap-1 py-0.5 border-b border-zinc-800 ${ok ? 'text-emerald-200' : 'text-zinc-300'}">`
            + `<span class="w-3 text-emerald-400 font-black">${ok ? '✓' : ''}</span>`
            + `<span class="px-1 rounded text-black font-black text-[9px] ${TRAINING_BADGE_CLASS[r.badge] || 'bg-zinc-400'}">${r.badge}</span>`
            + `<span class="text-sky-200 font-bold whitespace-nowrap">${r.cmd}</span>`
            + `<span class="flex-1 min-w-0 truncate font-bold">${r.name}</span>`
            + `<span class="text-amber-300 font-black">${r.damage}${r.knockdown ? '↓' : ''}</span></div>`;
    }).join('');
}

function launchMatchCore(keepIntrusion = false) {
    hideMatchResultOverlay();
    sfx.init();
    sfx.superFlash();
    sfx.bgmTrack = uiSettings.bgmTrack;
    updateBGMButtonLabel();

    clearBattleFieldHazards();
    clearLockedPreviews();
    if (!keepIntrusion) {
        clearIntrusionState();
    } else {
        const contModal = document.getElementById('intrusion-continue-modal');
        if (contModal) contModal.classList.add('hidden');
    }
    resetChallengeMatchMetrics();
    if (typeof resetVisualEffectsState === 'function') resetVisualEffectsState();
    currentRound = 1;
    p1RoundWins = 0;
    p2RoundWins = 0;
    if (gameMode === 'survival' && !keepIntrusion) { survivalStreak = 0; lastSurvivalBossId = null; }
    survivalWaveTookDamage = false;

    if (!isOnlineActive()) {
        selectedStage = (intrusionState.active && intrusionState.charId === 'hyakki') ? 'alley' : resolveStageForMatch();
    } else {
        selectedStage = 'alley';
    }
    if (typeof attackClashCooldown !== 'undefined') attackClashCooldown = 0;

    player1 = new Fighter(selectedP1Id, true);
    player2 = new Fighter(gameMode === 'training' ? SMILE_DUMMY_ID : selectedP2Id, false);
    if (gameMode === 'scenario' && typeof BABScenario !== 'undefined') {
        const scEp = BABScenario.getActiveEpisode();
        if (scEp && scEp.bossHpMult && scEp.bossHpMult > 1) {
            player2.maxHp = Math.round(player2.maxHp * scEp.bossHpMult);
            player2.hp = player2.maxHp;
            player2.displayHp = player2.maxHp;
        }
    }
    updateControllerMoveLabels(isOnlineActive() && onlineRole === 'guest' ? selectedP2Id : selectedP1Id);
    if (!isOnlineActive() && typeof recordCharMatchStart === 'function') {
        recordCharMatchStart(selectedP1Id);
    }
    if (typeof startPreMatchBanter === 'function') {
        if (gameMode !== 'training') startPreMatchBanter(player1.id, player2.id);
        else if (typeof clearPreMatchBanter === 'function') clearPreMatchBanter();
    }

    resetP1DashAndCommandState();
    roundTimer = 99;
    particles = [];
    callouts = [];
    gameState = 'playing';
    bannerMessage = isOnlineActive()
        ? '🌐 ONLINE VS — FIGHT!!'
        : (gameMode === 'challenge'
            ? (intrusionState.active
                ? `🚨 WARNING!! 乱入戦：${CHAR_DISPLAY_NAMES[selectedP2Id] || selectedP2Id} — FIGHT!!`
                : `${(typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) ? '🐉 裏STAGE' : 'STAGE'} ${((typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex) + 1} — FIGHT!!`)
            : (gameMode === 'scenario' && typeof BABScenario !== 'undefined' && BABScenario.getActiveEpisode()
                ? `📜 第${BABScenario.getActiveEpisode().num}話『${BABScenario.getActiveEpisode().title}』— FIGHT!!`
                : (gameMode === 'survival'
                    ? (intrusionState.active && intrusionState.charId === 'hyakki'
                        ? '👹 EX BOSS 降臨!!『百鬼夜行・大妖魔』— FIGHT!!'
                        : '🔥 SURVIVAL 第1戦 — FIGHT!!')
                    : 'FREE VS — FIGHT!!')));
    bannerTimer = 85;
    if (gameMode === 'training') {
        bannerMessage = '🥋 TRAINING — にこにこ人形で技を試そう！';
        trainingBeginSession();
    } else {
        showTrainingUI(false);
    }

    document.getElementById('title-screen').classList.add('hidden');
    const homeEl = document.getElementById('home-screen');
    if (homeEl) homeEl.classList.add('hidden');
    document.getElementById('char-select-screen').classList.add('hidden');
    const topHud = document.getElementById('top-hud-bar');
    if (topHud) topHud.classList.remove('hidden');
    document.getElementById('controller-deck').classList.remove('hidden');
    document.getElementById('btn-char-select-top').classList.remove('hidden');
    if (sfx.bgmTrack > 0) sfx.startBGM();
    else sfx.stopBGM();
    resizeCanvas();
}

function startGame() {
    if (isOnlineActive()) {
        selectedStage = 'alley';
        sfx.init();
        if (remoteReadyState) {
            myReadyState = true;
            sfx.superFlash();
            sendOnlinePacket(getMyCharPacket('ready_sync', true));
            refreshCharacterCardsUI();
            checkAndTriggerBothReadyLaunch(true);
            return;
        }
        myReadyState = !myReadyState;
        if (myReadyState) sfx.superFlash();
        else sfx.block();

        sendOnlinePacket(getMyCharPacket('ready_sync', myReadyState));
        refreshCharacterCardsUI();
        checkAndTriggerBothReadyLaunch(false);
        return;
    }

    const discBtn = document.getElementById('btn-online-battle-disconnect');
    if (discBtn) discBtn.classList.add('hidden');

    if (gameMode === 'survival') {
        const pool = getSurvivalAllowedPool(1);
        if (!pool.includes(selectedP2Id) || !vsUnlocked[selectedP2Id] || ['maou', 'venus', 'abyss', 'helios', 'hyakki', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    }

    launchMatchCore();
}

function returnToTitle() {
    hideMatchResultOverlay();
    closeSettingsModal();
    closeEncyclopediaModal();
    closeRumorBoardModal();
    if (typeof BABScenario !== 'undefined') {
        BABScenario.closeScenarioModal();
        BABScenario.hideDialogueOverlay();
        if (typeof BABScenario.closeRewardModal === 'function') BABScenario.closeRewardModal(true);
    }
    clearBattleFieldHazards();
    clearLockedPreviews();
    clearIntrusionState();
    const contModal = document.getElementById('intrusion-continue-modal');
    if (contModal) contModal.classList.add('hidden');
    if (typeof resetVisualEffectsState === 'function') resetVisualEffectsState();
    const discBtn = document.getElementById('btn-online-battle-disconnect');
    if (discBtn) discBtn.classList.add('hidden');
    gameState = 'title';
    showTrainingUI(false);
    sfx.stopBGM();
    document.getElementById('char-select-screen').classList.add('hidden');
    document.getElementById('controller-deck').classList.add('hidden');
    document.getElementById('btn-char-select-top').classList.add('hidden');
    setTitlePhase('home');
    resizeCanvas();
}

const p1DashState = {
    prevDir: 0,
    lastPressDir: 0,
    lastPressFrame: -999,
    lastReleaseDir: 0,
    lastReleaseFrame: -999,
    activeDashDir: 0,
    backstepFrames: 0
};

// ストリートファイター風コマンド入力バッファ（相対テンキー 1〜9 / 5=ニュートラル）
const sfInputBuffer = [];
const sfInputLog = [];
const sfCommandBanner = {
    label: '',
    sub: '',
    color: '#fde047',
    timer: 0,
    maxTimer: 76
};
let _sfLastRecordedDir = 5;
let _sfLastGuardState = false;
if (typeof window !== 'undefined') {
    window.BABInputHistory = sfInputLog;
    window.BABCommandBanner = sfCommandBanner;
}

function triggerSfCommandBanner(cmdMeta) {
    if (!cmdMeta) return;
    sfCommandBanner.label = cmdMeta.label || '⚡ COMMAND!!';
    const dPct = Math.round(((cmdMeta.dmgMult || 1) - 1) * 100);
    const mPct = Math.round(((cmdMeta.mtrMult || 1) - 1) * 100);
    sfCommandBanner.sub = mPct > 0 ? `DMG +${dPct}% ／ ゲージ +${mPct}%` : `COMMAND BONUS DMG +${dPct}%`;
    sfCommandBanner.color = cmdMeta.color || '#fde047';
    sfCommandBanner.maxTimer = 78;
    sfCommandBanner.timer = 78;
}

function playJustLinkSE(stepCount) {
    if (typeof sfx === 'undefined' || !sfx || sfx.seEnabled === false) return;
    try {
        if (!sfx.ctx && typeof sfx.init === 'function') sfx.init();
        const ac = sfx.ctx;
        if (!ac) return;
        if (ac.state === 'suspended') ac.resume();
        const now = ac.currentTime;
        const baseF = 740 + Math.min(6, stepCount || 0) * 110;
        [baseF, baseF * 1.25].forEach((f, idx) => {
            const t0 = now + idx * 0.022;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(f, t0);
            o.frequency.exponentialRampToValueAtTime(f * 1.08, t0 + 0.09);
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(0.11, t0 + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
            o.connect(g); g.connect(ac.destination);
            o.start(t0); o.stop(t0 + 0.12);
        });
    } catch (_) {}
}

function playSfCommandSE(code) {
    if (typeof sfx === 'undefined' || !sfx || sfx.seEnabled === false) return;
    try {
        if (!sfx.ctx && typeof sfx.init === 'function') sfx.init();
        const ac = sfx.ctx;
        if (!ac) return;
        if (ac.state === 'suspended') ac.resume();
        const now = ac.currentTime;
        const chords = {
            QCF: [880, 1318.5, 1760],
            DP:  [783.99, 1174.66, 1567.98, 2093.0],
            QCB: [659.25, 987.77, 1479.98],
            SA:  [587.33, 880, 1174.66, 1760, 2349.32]
        };
        const freqs = chords[code] || chords.QCF;
        freqs.forEach((f, idx) => {
            const t0 = now + idx * 0.024;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = idx % 2 === 0 ? 'triangle' : 'sine';
            o.frequency.setValueAtTime(f, t0);
            o.frequency.exponentialRampToValueAtTime(f * 1.06, t0 + 0.14);
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(0.14, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
            o.connect(g); g.connect(ac.destination);
            o.start(t0); o.stop(t0 + 0.19);
        });
    } catch (_) {}
}

function resetP1DashAndCommandState() {
    p1DashState.prevDir = 0;
    p1DashState.lastPressDir = 0;
    p1DashState.lastPressFrame = -999;
    p1DashState.lastReleaseDir = 0;
    p1DashState.lastReleaseFrame = -999;
    p1DashState.activeDashDir = 0;
    p1DashState.backstepFrames = 0;
    sfInputBuffer.length = 0;
    sfInputLog.length = 0;
    sfCommandBanner.timer = 0;
    _sfLastRecordedDir = 5;
    _sfLastGuardState = false;
}

function getRelativeNumpadDir(facing, effUp, effDown, effLeft, effRight) {
    const f = (facing === -1) ? -1 : 1;
    const hRaw = (effRight ? 1 : 0) - (effLeft ? 1 : 0);
    const vRaw = (effUp ? 1 : 0) - (effDown ? 1 : 0);
    const hRel = hRaw * f; // +1 = 前(6), -1 = 後(4), 0 = 中央(5)
    if (vRaw < 0) return hRel < 0 ? 1 : (hRel > 0 ? 3 : 2);
    if (vRaw > 0) return hRel < 0 ? 7 : (hRel > 0 ? 9 : 8);
    return hRel < 0 ? 4 : (hRel > 0 ? 6 : 5);
}

function recordSfDirection(relDir, tickHold = true) {
    const now = (typeof frameCounter !== 'undefined') ? frameCounter : 0;
    while (sfInputBuffer.length > 0 && (now - sfInputBuffer[0].frame) > 48) {
        sfInputBuffer.shift();
    }
    if (relDir !== _sfLastRecordedDir) {
        _sfLastRecordedDir = relDir;
        sfInputBuffer.push({ dir: relDir, frame: now });
        if (sfInputBuffer.length > 36) sfInputBuffer.shift();
        if (relDir !== 5) {
            sfInputLog.push({ kind: 'dir', dir: relDir, frames: 1, frame: now });
            if (sfInputLog.length > 16) sfInputLog.shift();
        }
    } else if (tickHold && relDir !== 5 && sfInputLog.length > 0) {
        const last = sfInputLog[sfInputLog.length - 1];
        if (last && last.kind === 'dir' && last.dir === relDir && last.frames < 99) {
            last.frames++;
        }
    }
}

function recordSfButton(btnType, cmdCode, cmdColor) {
    const now = (typeof frameCounter !== 'undefined') ? frameCounter : 0;
    sfInputLog.push({
        kind: 'btn',
        btn: btnType,
        cmdCode: cmdCode || null,
        cmdColor: cmdColor || null,
        dir: _sfLastRecordedDir,
        frames: 1,
        frame: now
    });
    if (sfInputLog.length > 16) sfInputLog.shift();
}

function matchSfMotionSequence(seq, maxWindowFrames, maxEndAgeFrames) {
    const now = (typeof frameCounter !== 'undefined') ? frameCounter : 0;
    if (!seq || seq.length === 0 || sfInputBuffer.length === 0) return null;
    let needIdx = seq.length - 1;
    const matchedFrames = new Array(seq.length);
    for (let i = sfInputBuffer.length - 1; i >= 0; i--) {
        const entry = sfInputBuffer[i];
        if (needIdx === seq.length - 1) {
            if ((now - entry.frame) > maxEndAgeFrames) return null;
        }
        if ((now - entry.frame) > maxWindowFrames) return null;
        if (entry.dir === seq[needIdx]) {
            matchedFrames[needIdx] = entry.frame;
            needIdx--;
            if (needIdx < 0) {
                return {
                    startFrame: matchedFrames[0],
                    endFrame: matchedFrames[seq.length - 1],
                    frames: matchedFrames
                };
            }
        }
    }
    return null;
}

function detectStreetFighterCommand(buttonType, fighter) {
    if (!fighter || !fighter.isGrounded) return null;
    if (fighter.state === 'knockdown' || fighter.state === 'wakeup' || fighter.isFlying) return null;
    if (buttonType !== 'heavy' && buttonType !== 'light') return null;

    // 1. スーパーアーツ（2回転：↓↘→↓↘→ ＋ 強 or 弱、ゲージ100%時）
    if (fighter.meter >= 100) {
        const saHit = matchSfMotionSequence([2, 3, 6, 2, 3, 6], 38, 12) ||
            matchSfMotionSequence([2, 6, 2, 6], 34, 10);
        if (saHit) {
            sfInputBuffer.length = 0;
            return {
                type: 'super',
                variantHint: 'super',
                cmdMeta: {
                    code: 'SA',
                    label: '⚡ COMMAND SA!! (+12%)',
                    dmgMult: 1.12,
                    mtrMult: 1.0,
                    color: '#fef08a'
                }
            };
        }
    }

    if (buttonType !== 'heavy') return null;

    // コンボ連携中（ヒット直後または連携猶予中）は方向付き多段コンボ（↓+強・→+強等）を優先し、波動/昇龍/竜巻への暴発を防止（SAのみ常時許可）
    const inActiveComboChain = ((fighter.state === 'attack' && fighter.hasHit && !fighter.wasEvaded) || (fighter.chainWindowTimer || 0) > 0);
    if (inActiveComboChain) return null;

    // 2. 昇龍拳コマンド（→ ↓ ↘ ＋ 強 ／ 簡易：素早い → ↓ → ＋ 強）：前タップ→下→斜め下前/前がタイトに繋がったとき発動（歩き→波動の誤爆は防止）
    const dpStrict = matchSfMotionSequence([6, 2, 3], 22, 11);
    const dpEasy = matchSfMotionSequence([6, 2, 6], 16, 9);
    const dpMatched = (dpStrict && (dpStrict.frames[1] - dpStrict.frames[0]) <= 13 && (dpStrict.frames[2] - dpStrict.frames[1]) <= 12)
        ? dpStrict
        : ((dpEasy && (dpEasy.frames[1] - dpEasy.frames[0]) <= 9 && (dpEasy.frames[2] - dpEasy.frames[1]) <= 9) ? dpEasy : null);
    if (dpMatched) {
        const latestDir = sfInputBuffer.length > 0 ? sfInputBuffer[sfInputBuffer.length - 1].dir : 5;
        if (latestDir === 3 || latestDir === 6) {
            sfInputBuffer.length = 0;
            return {
                type: 'heavy',
                variantHint: 'fwdHeavy',
                cmdMeta: {
                    code: 'DP',
                    label: '⚡ 昇龍COMMAND!! (+15%)',
                    dmgMult: 1.15,
                    mtrMult: 1.25,
                    color: '#fb923c'
                }
            };
        }
    }

    // 3. 波動拳コマンド（↓ ↘ → ＋ 強）：前押しっぱなしでも fwdHeavy に化けず強／飛び道具を強化発動！
    const qcfHit = matchSfMotionSequence([2, 3, 6], 18, 10) ||
        matchSfMotionSequence([2, 6], 16, 9);
    if (qcfHit) {
        sfInputBuffer.length = 0;
        return {
            type: 'heavy',
            variantHint: 'heavy',
            cmdMeta: {
                code: 'QCF',
                label: '⚡ 波動COMMAND!! (+15%)',
                dmgMult: 1.15,
                mtrMult: 1.25,
                color: '#38bdf8'
            }
        };
    }

    // 4. 竜巻コマンド（↓ ↙ ← ＋ 強）：崩し／特殊技を強化発動（CT回復時のみ）
    if ((fighter.breakCooldown || 0) <= 0) {
        const qcbHit = matchSfMotionSequence([2, 1, 4], 18, 10) ||
            matchSfMotionSequence([2, 4], 16, 9);
        if (qcbHit) {
            sfInputBuffer.length = 0;
            return {
                type: 'special',
                variantHint: 'special',
                cmdMeta: {
                    code: 'QCB',
                    label: '⚡ 竜巻COMMAND!! (+15%)',
                    dmgMult: 1.15,
                    mtrMult: 1.25,
                    color: '#e879f9'
                }
            };
        }
    }

    return null;
}

function spawnDashDustBurst(fighter, moveDir, count) {
    if (!fighter || typeof pushParticle !== 'function') return;
    const n = count || 6;
    for (let i = 0; i < n; i++) {
        pushParticle({
            x: fighter.x - moveDir * (10 + Math.random() * 18),
            y: fighter.y - 4 - Math.random() * 14,
            vx: -moveDir * (2.2 + Math.random() * 3.4),
            vy: -0.8 - Math.random() * 2.0,
            color: i % 2 === 0 ? 'rgba(226, 232, 240, 0.78)' : 'rgba(253, 224, 71, 0.62)',
            size: 3.4 + Math.random() * 3.2,
            life: 14 + Math.floor(Math.random() * 6),
            maxLife: 20
        });
    }
}

function triggerAttack(type) {
    if (gameState !== 'playing') return;
    if (isTrainingMode() && trainingState.demo && trainingState.demo.active) {
        trainingStopDemo(false);
    }
    if (isOnlineActive()) {
        executeOnlineLocalAttack(type);
        return;
    }
    const dirs = syncFighterDirectionalInputs(player1, keys, false);
    recordSfDirection(getRelativeNumpadDir(player1.facing, dirs.effUp, dirs.effDown, dirs.effLeft, dirs.effRight), false);
    // 黒龍：▼＋崩しボタン長押しで『帝王の見切り構え』へ移行（単発崩しは通常の『龍気爆破』）
    if (type === 'special' && player1 && player1.id === 'kokuryu' && player1.inputDown && player1.isGrounded) {
        recordSfButton(type, null, null);
        if (typeof window.startKokuryuStance === 'function' && window.startKokuryuStance(player1, false)) {
            return;
        }
        return;
    }
    const sfCmd = detectStreetFighterCommand(type, player1);
    if (sfCmd) {
        recordSfButton(sfCmd.type, sfCmd.cmdMeta.code, sfCmd.cmdMeta.color);
        if (player1.startAttack(sfCmd.type, sfCmd.variantHint, sfCmd.cmdMeta)) {
            return;
        }
    }
    recordSfButton(type, null, null);
    player1.startAttack(type);
}

function handleRoundEnd(roundWinner, dramaticInfo = null) {
    const onlineActive = isOnlineActive();
    if (onlineActive && !isApplyingRemoteRoundEnd && roundWinner && player1 && player2) {
        sendOnlinePacket({
            type: 'round_end_sync',
            winnerIsP1: !!roundWinner.isP1,
            p1Hp: Math.round(player1.hp),
            p2Hp: Math.round(player2.hp)
        });
    }

    gameState = 'ko';
    sfx.koSound();

    const koLoser = (roundWinner && roundWinner.isP1) ? player2 : player1;
    const dInfo = dramaticInfo || {};
    let dBadge = 'K.O.!!';
    let dAccent = '#fde047';
    let dSub = '#ef4444';
    let dZoom = 1.24;
    let dDramatic = false;
    let dSlow = 40;
    let dStop = 7;

    if (dInfo.isSuperKill) {
        dDramatic = true;
        dBadge = '⚡ SUPER DRAMATIC FINISH!! ⚡';
        dAccent = '#fde047';
        dSub = '#ec4899';
        dZoom = 1.44;
        dSlow = 60;
        dStop = 10;
    } else if (dInfo.isWallBounceKill) {
        dDramatic = true;
        dBadge = '🧱 WALL COMBO DRAMATIC FINISH!!';
        dAccent = '#fb923c';
        dSub = '#ef4444';
        dZoom = 1.42;
        dSlow = 56;
        dStop = 10;
    } else if (dInfo.isComboFinishKill) {
        dDramatic = true;
        dBadge = '🔥 7-HIT DRAMATIC FINISH!! 🔥';
        dAccent = '#38bdf8';
        dSub = '#facc15';
        dZoom = 1.40;
        dSlow = 54;
        dStop = 9;
    } else if (dInfo.isComebackKill) {
        dDramatic = true;
        dBadge = '💥 COMEBACK DRAMATIC FINISH!! 💥';
        dAccent = '#f43f5e';
        dSub = '#fde047';
        dZoom = 1.40;
        dSlow = 54;
        dStop = 9;
    } else if (dInfo.isCounterKill) {
        dDramatic = true;
        dBadge = '⚔️ COUNTER DRAMATIC FINISH!! ⚔️';
        dAccent = '#fde047';
        dSub = '#f97316';
        dZoom = 1.38;
        dSlow = 50;
        dStop = 9;
    }

    const focusRawX = (koLoser && roundWinner)
        ? (koLoser.x * 0.58 + roundWinner.x * 0.42)
        : (typeof dInfo.hitX === 'number' ? dInfo.hitX : V_WIDTH * 0.5);
    const focusRawY = koLoser
        ? Math.min(GROUND_Y - 108, Math.max(165, koLoser.y - 118))
        : (typeof dInfo.hitY === 'number' ? dInfo.hitY : GROUND_Y - 120);

    dramaticKoState.active = true;
    dramaticKoState.maxTimer = dDramatic ? 104 : 76;
    dramaticKoState.timer = dramaticKoState.maxTimer;
    dramaticKoState.focusX = Math.max(150, Math.min(V_WIDTH - 150, focusRawX));
    dramaticKoState.focusY = Math.max(150, Math.min(GROUND_Y - 72, focusRawY));
    dramaticKoState.targetZoom = dZoom;
    dramaticKoState.currentZoom = 1.06;
    dramaticKoState.isDramatic = dDramatic;
    dramaticKoState.badge = dBadge;
    dramaticKoState.moveName = dInfo.moveName || '';
    dramaticKoState.attackerName = dInfo.attackerName || (roundWinner ? roundWinner.name : '');
    dramaticKoState.accentColor = dAccent;
    dramaticKoState.subColor = dSub;

    koSlowMoFrames = dSlow;
    hitStopFrames = Math.max(hitStopFrames, dStop);
    shakeTime = Math.max(shakeTime, dDramatic ? 30 : 24);
    shakeMag = Math.max(shakeMag, dDramatic ? 20 : 16);
    if (dDramatic && typeof sfx !== 'undefined' && typeof sfx.superFlash === 'function') {
        sfx.superFlash();
    }
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash(dDramatic ? dAccent : '#ffffff', dDramatic ? 20 : 16);
    if (koLoser) {
        if (typeof spawnImpactRing === 'function') {
            spawnImpactRing(koLoser.x, koLoser.y - 95, '#ffffff', dAccent, dDramatic ? 210 : 165, dDramatic ? 9 : 7, 26);
            spawnImpactRing(koLoser.x, koLoser.y - 95, dSub, '#fb923c', dDramatic ? 155 : 120, 6, 22);
            if (dDramatic) {
                spawnImpactRing(koLoser.x, koLoser.y - 95, dAccent, '#ffffff', 110, 4.5, 18);
            }
        }
        if (dDramatic && typeof spawnCounterCross === 'function') {
            spawnCounterCross(koLoser.x, koLoser.y - 95, dAccent, 125);
        }
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('ko', koLoser.x, koLoser.y - 95, roundWinner ? roundWinner.facing : 1);
        }
        spawnHitSparks(koLoser.x, koLoser.y - 95, dAccent, dDramatic ? 34 : 22);
    }

    if (roundWinner.isP1 && player1.hp >= player1.maxHp) {
        lifetimeStats.perfectRounds++;
        if (gameMode === 'challenge' && !intrusionState.active) {
            challengeMatchMetrics.hadPerfectRound = true;
        }
    }

    if (gameMode === 'survival') {
        // サバイバル究極隠し大ボス『百鬼夜行・大妖魔』戦の決着処理！
        if (intrusionState.active && intrusionState.isSurvivalExBoss && intrusionState.charId === 'hyakki') {
            if (roundWinner.isP1) {
                const newlyMatron = !vsUnlocked.matron || !challengeUnlocked.matron;
                challengeUnlocked.matron = true;
                vsUnlocked.matron = true;
                challengeUnlocked.hyakki = true;
                vsUnlocked.hyakki = true;
                clearIntrusionState();
                survivalStreak++;
                lifetimeStats.totalWins++;
                if (typeof recordCharMatchWin === 'function') recordCharMatchWin(player1.id);
                if (survivalStreak > bestSurvivalStreak) bestSurvivalStreak = survivalStreak;
                sfx.superFlash();
                awardBP(3500, 'ULTIMATE HYAKKI YAGYO CLEAR');
                if (typeof spawnCallout === 'function') {
                    spawnCallout('🔓 究極解放：看護師長 ＆ 百鬼夜行・大妖魔!!', V_WIDTH / 2, 145, '#fde047');
                }
                bannerMessage = newlyMatron
                    ? '👹 究極隠し大ボス『百鬼夜行・大妖魔』撃破!! (+3500BP)\n🔓『看護師長』＆『百鬼夜行・大妖魔』プレイアブル解放!!'
                    : '👹 究極隠し大ボス『百鬼夜行・大妖魔』撃破!! (+3500BP)\n✨ 完全回復 ➔ サバイバル続行！';
                bannerTimer = 250;
                checkTrophies();
                updateTitleUnlockStatus();
                saveGameProgress();
                // 撃破のご褒美としてHP全回復して次ウェーブへ！
                player1.hp = player1.maxHp;
                player1.displayHp = player1.maxHp;
                setTimeout(() => {
                    if (gameState === 'ko') startNextSurvivalOpponent();
                }, 3200);
            } else {
                awardBP(120, 'EX BOSS CHALLENGE BONUS');
                bannerMessage = '💀 究極大ボス『百鬼夜行』に敗北… コンティニュー可能！';
                bannerTimer = 190;
                setTimeout(() => {
                    if (gameState === 'ko' && intrusionState.active) openIntrusionContinueModal();
                }, 1500);
            }
            return;
        }

        const currentWave = survivalStreak + 1;
        const defeatedVenusInSurvival  = (roundWinner.isP1 && player2.id === 'venus'  && currentWave >= 30);
        const defeatedAbyssInSurvival  = (roundWinner.isP1 && player2.id === 'abyss'  && currentWave >= 40);
        const defeatedHeliosInSurvival = (roundWinner.isP1 && player2.id === 'helios' && currentWave >= 50);
        const defeatedHighBossInSurvival = (roundWinner.isP1 && currentWave >= 60 && currentWave % 10 === 0);
        const heliosNoDamageWin = (roundWinner.isP1 && player2.id === 'helios' && !survivalWaveTookDamage && (currentWave === 50 || !vsUnlocked.hyakki));
        const prevBestStreak = bestSurvivalStreak;

        if (roundWinner.isP1) {
            survivalStreak++;
            lifetimeStats.totalWins++;
            if (typeof recordCharMatchWin === 'function') recordCharMatchWin(player1.id);
            if (survivalStreak > bestSurvivalStreak) bestSurvivalStreak = survivalStreak;
            const bonusBp = 80 + survivalStreak * 25;

            if (survivalStreak >= 20 && (!challengeUnlocked.maou || !vsUnlocked.maou)) {
                challengeUnlocked.maou = true;
                vsUnlocked.maou = true;
                sfx.superFlash();
                awardBP(bonusBp + 500, '20連勝達成＆魔王解放ボーナス');
                updateTitleUnlockStatus();
                bannerMessage = '👑 20連勝達成!! 🔓『魔王ラセツ』プレイアブル解放!!\n体力25%回復 ➔ 次の刺客が出現！';
                bannerTimer = 190;
            } else {
                awardBP(bonusBp, `${survivalStreak}連勝ボーナス`);
                bannerMessage = `🔥 ${survivalStreak}連勝突破!! (+${bonusBp} BP)\n体力25%回復 ➔ 次の刺客が出現！`;
                bannerTimer = 150;
            }

            const newlyUnlockedAura = AURA_CATALOG.find(a => a.reqStreak > 0 && prevBestStreak < a.reqStreak && bestSurvivalStreak >= a.reqStreak);
            if (newlyUnlockedAura) {
                spawnCallout(`✨ オーラ購入権解放：${newlyUnlockedAura.name}!!`, V_WIDTH / 2, 145, '#facc15');
            }

            if (defeatedVenusInSurvival) {
                const newlyUnlockedV = !challengeUnlocked.venus || !vsUnlocked.venus;
                challengeUnlocked.venus = true;
                vsUnlocked.venus = true;
                sfx.superFlash();
                awardBP(1000, 'ヴィーナス撃破ボーナス');
                checkTrophies();
                updateTitleUnlockStatus();
                saveGameProgress();
                if (newlyUnlockedV) {
                    bannerMessage = '🪐 30戦目ヴィーナス撃破!! (+1000 BP)\n🔓『ヴィーナス』プレイアブル解放!!';
                    bannerTimer = 210;
                }
            }
            if (defeatedAbyssInSurvival) {
                const newlyUnlockedA = !challengeUnlocked.abyss || !vsUnlocked.abyss;
                challengeUnlocked.abyss = true;
                vsUnlocked.abyss = true;
                sfx.superFlash();
                awardBP(1500, 'アビス撃破ボーナス');
                checkTrophies();
                updateTitleUnlockStatus();
                saveGameProgress();
                if (newlyUnlockedA) {
                    bannerMessage = '🕳️ 40戦目アビス撃破!! (+1500 BP)\n🔓『アビス』プレイアブル解放!!';
                    bannerTimer = 220;
                }
            }
            if (defeatedHeliosInSurvival) {
                const newlyUnlockedH = !challengeUnlocked.helios || !vsUnlocked.helios;
                challengeUnlocked.helios = true;
                vsUnlocked.helios = true;
                sfx.superFlash();
                awardBP(2000, 'ヘリオス撃破ボーナス');
                checkTrophies();
                updateTitleUnlockStatus();
                saveGameProgress();
                if (newlyUnlockedH) {
                    bannerMessage = '☀️ 50戦目ヘリオス撃破!! (+2000 BP)\n🔓『ヘリオス』プレイアブル解放!!';
                    bannerTimer = 230;
                }
            }

            if (defeatedHighBossInSurvival) {
                sfx.superFlash();
                awardBP(500, `${currentWave}戦目ボスクラス撃破ボーナス`);
                bannerMessage = `👑 ${currentWave}戦目・ボスクラス『${player2.name}』撃破!! (+${bonusBp + 500} BP)
体力回復 ➔ さらなる強敵へ！`;
                bannerTimer = 195;
            }

            if (heliosNoDamageWin) {
                bannerMessage = '☀️✨ ヘリオスをノーダメージ撃破!!\n👹 闇が開く…究極隠し大ボス『百鬼夜行・大妖魔』顕現!!';
                bannerTimer = 220;
                intrusionState.pending = true;
                intrusionState.isSurvivalExBoss = true;
                intrusionState.charId = 'hyakki';
                intrusionState.bannerText = '👹 逢魔が時…究極隠し大ボス『百鬼夜行・大妖魔』顕現!!';
                intrusionState.subText = 'HELIOS NO-DAMAGE CLEAR — 撃破で『看護師長』プレイアブル解放!!';
                intrusionState.timeoutId = setTimeout(() => {
                    if (gameState === 'ko' && intrusionState.pending) {
                        startIntrusionWarningCutin({
                            charId: 'hyakki',
                            isSurvivalExBoss: true,
                            bannerText: '👹 逢魔が時…究極隠し大ボス『百鬼夜行・大妖魔』顕現!!',
                            subText: 'HELIOS NO-DAMAGE CLEAR — 撃破で『看護師長』解放!!'
                        });
                    }
                }, 1600);
            } else {
                setTimeout(() => {
                    if (gameState === 'ko') startNextSurvivalOpponent();
                }, 2500);
            }
        } else {
            lifetimeStats.totalMatches++;
            saveGameProgress();
            bannerMessage = `💀 サバイバル終了：記録 ${survivalStreak}連勝\n(最高:${bestSurvivalStreak}連勝 / 20連勝で魔王ラセツ解放)`;
            bannerTimer = 200;
            scheduleMatchResultOverlay({
                kicker: 'SURVIVAL OVER',
                kickerTone: 'rose',
                title: `💀 サバイバル終了：記録 ${survivalStreak}連勝`,
                sub: `最高記録：${bestSurvivalStreak}連勝（20連勝で魔王ラセツ解放）\nこのまま即リマッチまたは道場で強化できます！`,
                showDojo: true,
                rematchType: 'survival',
                victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(player2.id, player1.id) : ''
            }, 1650);
        }
        return;
    }

    if (roundWinner.isP1) {
        p1RoundWins++;
        if (!onlineActive) {
            const rBp = (gameMode === 'challenge' && typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) ? 60 : 40;
            awardBP(rBp, rBp > 40 ? '裏ROUND WIN' : 'ROUND WIN');
        }
    } else {
        p2RoundWins++;
    }

    if (p1RoundWins >= 2 || p2RoundWins >= 2) {
        const matchWinner = p1RoundWins >= 2 ? player1 : player2;
        if (!onlineActive) {
            lifetimeStats.totalMatches++;
            if (matchWinner.isP1) {
                lifetimeStats.totalWins++;
                if (typeof recordCharMatchWin === 'function') recordCharMatchWin(player1.id);
            }
        } else {
            myReadyState = false;
            remoteReadyState = false;
            lastMatchLaunchTimestamp = 0;
            clearLaunchRetryTimers();
        }

        if (gameMode === 'scenario' && typeof BABScenario !== 'undefined' && BABScenario.onMatchEnd(matchWinner.isP1)) {
            return;
        } else if (gameMode === 'challenge') {
            if (intrusionState.active) {
                if (matchWinner.isP1) {
                    const unlockedIntrId = intrusionState.charId;
                    const intrName = CHAR_DISPLAY_NAMES[unlockedIntrId] || String(unlockedIntrId || '').toUpperCase();
                    if (unlockedIntrId) {
                        challengeUnlocked[unlockedIntrId] = true;
                        vsUnlocked[unlockedIntrId] = true;
                    }
                    clearIntrusionState();
                    sfx.superFlash();
                    const intrBp = unlockedIntrId === 'senju' ? 1500 : 650;
                    awardBP(intrBp, unlockedIntrId === 'senju' ? 'ULTIMATE BOSS SENJU CLEAR' : 'HIDDEN INTRUDER CLEAR');
                    if (typeof spawnCallout === 'function') {
                        spawnCallout(`🔓 隠しキャラ解放：${intrName}!!`, V_WIDTH / 2, 145, '#fde047');
                    }
                    bannerMessage = unlockedIntrId === 'senju'
                        ? `🙏 究極隠しボス『千手観音』撃破!! (+${intrBp}BP)\n🔓『千手観音』プレイアブル解放!!`
                        : `🚨 乱入者撃破!! (+${intrBp}BP)\n🔓『${intrName}』プレイアブル解放!!`;
                    bannerTimer = 220;
                    if (typeof checkTrophies === 'function') checkTrophies();
                    updateTitleUnlockStatus();
                    saveGameProgress();
                    if (typeof BABScenario !== 'undefined' && typeof BABScenario.checkScenarioUnlocks === 'function') {
                        BABScenario.checkScenarioUnlocks({ deferModal: true });
                    }
                    scheduleMatchResultOverlay({
                        kicker: 'INTRUDER DEFEATED',
                        kickerTone: 'amber',
                        title: `🚨 乱入者『${intrName}』撃破!!`,
                        sub: `🔓『${intrName}』がプレイアブル解放されました！ (+${intrBp} BP)`,
                        victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(player1.id, unlockedIntrId) : '',
                        hideRematch: true
                    }, 2200);
                } else {
                    awardBP(40, 'INTRUSION BONUS');
                    bannerMessage = '💀 乱入者に敗北... コンティニュー可能！';
                    bannerTimer = 190;
                    setTimeout(() => {
                        if (gameState === 'ko' && intrusionState.active) openIntrusionContinueModal();
                    }, 1500);
                }
            } else if (matchWinner.isP1) {
                const isL2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());
                const curLadder = (typeof getActiveChallengeLadder === 'function') ? getActiveChallengeLadder() : CHALLENGE_LADDER;
                const curBestMap = (typeof getActiveChallengeStageBestDiff === 'function') ? getActiveChallengeStageBestDiff() : challengeStageBestDiff;
                const clearedStageIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
                const defeatedCharId = curLadder[clearedStageIdx];
                const unlockedName = CHAR_DISPLAY_NAMES[defeatedCharId] || defeatedCharId.toUpperCase();
                const curDiffRank = DIFF_RANK_MAP[cpuDifficulty] || 2;
                const curDiffMeta = DIFF_META_BY_RANK[curDiffRank];

                const prevStageRank = curBestMap[clearedStageIdx] || 0;
                if (curDiffRank > prevStageRank) {
                    curBestMap[clearedStageIdx] = curDiffRank;
                }

                const isFinalStageOfLoop = (clearedStageIdx === curLadder.length - 1);
                if (isL2 && defeatedCharId === 'kokuryu') {
                    const newlyUnlockedBoss = !vsUnlocked.kokuryu;
                    challengeLoop2BossCleared = true;
                    challengeUnlocked.kokuryu = true;
                    vsUnlocked.kokuryu = true;
                    const bossBp = 1200;
                    awardBP(bossBp, '裏FINAL BOSS 黒龍 CLEAR');
                    bannerMessage = newlyUnlockedBoss
                        ? `🐉 2周目（裏）全28戦 完全制覇!! (+${bossBp}BP)\n🔓 裏ボス『黒龍』プレイアブル解放!!`
                        : `🐉 裏ボス『黒龍』撃破!! (+${bossBp}BP)\n裏・路地裏の頂点に君臨!!`;
                } else if (!isL2 && defeatedCharId === 'maou') {
                    const firstTimeUnlockLoop2 = !challengeBossCleared;
                    challengeBossCleared = true;
                    const prevFullRank = challengeFullClearBestDiff;
                    if (curDiffRank > prevFullRank) challengeFullClearBestDiff = curDiffRank;
                    const diffBonusBp = curDiffRank === 3 ? 800 : (curDiffRank === 2 ? 600 : 450);
                    awardBP(diffBonusBp, `FINAL BOSS (${curDiffMeta.label}) CLEAR`);
                    const bestMeta = DIFF_META_BY_RANK[challengeFullClearBestDiff];
                    bannerMessage = firstTimeUnlockLoop2
                        ? `👑 チャレンジ1周目 全27戦制覇!! (+${diffBonusBp}BP)\n🔥【2周目（裏・全28戦／報酬BP1.5倍）】解禁!!`
                        : `👑 チャレンジ【${curDiffMeta.short}】全ステージ制覇!! (+${diffBonusBp}BP)\n(現在最高制覇記録：${bestMeta.short})`;
                } else {
                    const reqDiffRank = CHAR_UNLOCK_REQ_DIFF[defeatedCharId] || 1;
                    const baseStageBp = 180 + clearedStageIdx * 40 + (curDiffRank - 1) * 35;
                    const stageBp = isL2 ? Math.round(baseStageBp * 1.5) : baseStageBp;
                    awardBP(stageBp, isL2 ? `裏STAGE CLEAR (1.5倍)` : `STAGE CLEAR (${curDiffMeta.label})`);

                    if (clearedStageIdx < curLadder.length - 1) {
                        if (typeof setActiveChallengeStageIndex === 'function') setActiveChallengeStageIndex(clearedStageIdx + 1);
                        else challengeStageIndex = clearedStageIdx + 1;
                    }
                    const bestStageMeta = DIFF_META_BY_RANK[curBestMap[clearedStageIdx] || curDiffRank];

                    if (isL2) {
                        bannerMessage = `🐉 裏STAGE ${clearedStageIdx + 1} 突破!! (+${stageBp}BP / 1.5倍)\n『${unlockedName}』撃破!!`;
                    } else if (curDiffRank >= reqDiffRank) {
                        const wasAlreadyUnlocked = challengeUnlocked[defeatedCharId] && vsUnlocked[defeatedCharId];
                        challengeUnlocked[defeatedCharId] = true;
                        vsUnlocked[defeatedCharId] = true;
                        bannerMessage = wasAlreadyUnlocked
                            ? `🏆 STAGE CLEAR!! 【${bestStageMeta.short}】(+${stageBp}BP)\n『${unlockedName}』撃破!!`
                            : `🏆 STAGE CLEAR!! 【${bestStageMeta.short}】(+${stageBp}BP)\n🔓『${unlockedName}』プレイアブル解放!!`;
                    } else {
                        const reqDiffMeta = DIFF_META_BY_RANK[reqDiffRank];
                        bannerMessage = vsUnlocked[defeatedCharId]
                            ? `🏆 STAGE CLEAR!! 【${bestStageMeta.short}】(+${stageBp}BP)\n『${unlockedName}』撃破!!`
                            : `🏆 STAGE突破!! 【${curDiffMeta.short}】(+${stageBp}BP)\n🔒『${unlockedName}』解放には【${reqDiffMeta.short}】以上での勝利が必要！`;
                    }
                }
                bannerTimer = 210;
                if (typeof checkTrophies === 'function') checkTrophies();
                updateTitleUnlockStatus();
                saveGameProgress();
                if (typeof BABScenario !== 'undefined' && typeof BABScenario.checkScenarioUnlocks === 'function') {
                    BABScenario.checkScenarioUnlocks({ deferModal: true });
                }

                const nextIdxNow = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
                const intrTrigger = evaluateChallengeIntrusionTrigger(clearedStageIdx + 1, defeatedCharId);
                if (intrTrigger) {
                    intrusionState.pending = true;
                    intrusionState.charId = intrTrigger.charId;
                    intrusionState.bannerText = intrTrigger.bannerText;
                    intrusionState.stageIdx = intrTrigger.stageIdx;
                    intrusionState.timeoutId = setTimeout(() => {
                        if (gameState === 'ko' && intrusionState.pending) {
                            startIntrusionWarningCutin(intrTrigger);
                        }
                    }, 1450);
                } else {
                    scheduleMatchResultOverlay({
                        kicker: isFinalStageOfLoop ? (isL2 ? 'LOOP 2 ALL CLEAR!!' : 'ALL STAGES CLEAR!!') : `${isL2 ? '裏' : ''}STAGE ${clearedStageIdx + 1} CLEAR`,
                        kickerTone: 'amber',
                        title: defeatedCharId === 'kokuryu'
                            ? '🐉 裏ボス黒龍撃破！2周目完全制覇!!'
                            : (defeatedCharId === 'maou' && !isL2 ? '👑 魔王ラセツ撃破！2周目解禁!!' : `🏆 ${unlockedName} 撃破!!`),
                        sub: bannerMessage,
                        nextStageIdx: isFinalStageOfLoop ? null : nextIdxNow,
                        rematchStageIdx: clearedStageIdx,
                        rematchType: 'challenge',
                        rematchLabel: `🔁 ${isL2 ? '裏' : ''}STAGE ${clearedStageIdx + 1} をもう1戦`,
                        victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(player1.id, defeatedCharId) : ''
                    }, 1800);
                }
            } else {
                const isL2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());
                const curStIdx = (typeof getActiveChallengeStageIndex === 'function') ? getActiveChallengeStageIndex() : challengeStageIndex;
                challengeContinuesUsed++;
                awardBP(isL2 ? 55 : 35, 'FIGHT BONUS');
                bannerMessage = `💀 敗北... (${p1RoundWins}-${p2RoundWins})\n💪道場でキャラを強化して再挑戦しよう！`;
                bannerTimer = 190;
                scheduleMatchResultOverlay({
                    kicker: 'DEFEAT',
                    kickerTone: 'rose',
                    title: `💀 ${isL2 ? '裏' : ''}STAGE ${curStIdx + 1} 敗北… (${p1RoundWins} - ${p2RoundWins})`,
                    sub: '💪 道場でステータスを強化して再挑戦するか、即リマッチできます！',
                    showDojo: true,
                    rematchStageIdx: curStIdx,
                    rematchType: 'challenge',
                    victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(player2.id, player1.id) : ''
                }, 1650);
            }
        } else {
            if (!onlineActive) {
                if (matchWinner.isP1) awardBP(100, 'VS MATCH WIN');
                else awardBP(25, 'VS BONUS');
            }
            bannerMessage = `🏆 ${matchWinner.name} MATCH WIN!!\n(${p1RoundWins} - ${p2RoundWins})`;
            bannerTimer = 190;
            if (onlineActive) {
                setTimeout(() => {
                    if (gameState === 'ko') backToSelect();
                }, 3400);
            } else {
                scheduleMatchResultOverlay({
                    kicker: matchWinner.isP1 ? 'VICTORY' : 'DEFEAT',
                    kickerTone: matchWinner.isP1 ? 'sky' : 'rose',
                    title: `🏆 ${matchWinner.name} MATCH WIN!!`,
                    sub: `SCORE: ${p1RoundWins} - ${p2RoundWins}（${matchWinner.isP1 ? '+100 BP獲得！' : '+25 BP獲得！'}）`,
                    rematchType: 'vs',
                    victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(matchWinner.id, (matchWinner.isP1 ? player2.id : player1.id)) : ''
                }, 1650);
            }
        }
    } else {
        const nextRoundNum = currentRound + 1;
        bannerMessage = `ROUND ${currentRound}: ${roundWinner.name} WIN!\n(${p1RoundWins} - ${p2RoundWins})`;
        bannerTimer = 150;
        setTimeout(() => {
            if (gameState === 'ko') startNextRound(nextRoundNum);
        }, 2600);
    }
}

function startNextSurvivalOpponent() {
    survivalWaveTookDamage = false;
    const keepHp = Math.min(player1.maxHp, player1.hp + Math.floor(player1.maxHp * 0.28));
    const keepMeter = player1.meter;

    const nextWaveNumber = survivalStreak + 1;
    const pool = getSurvivalAllowedPool(nextWaveNumber);
    const prevCpuId = player2 ? player2.id : selectedP2Id;
    let nextCpuId;
    let isHighBossWave = false;
    let isIntrusionWave = false;

    if (nextWaveNumber === 20) {
        nextCpuId = 'maou';
        lastSurvivalBossId = 'maou';
    } else if (nextWaveNumber === 30) {
        nextCpuId = 'venus';
        lastSurvivalBossId = 'venus';
    } else if (nextWaveNumber === 40) {
        nextCpuId = 'abyss';
        lastSurvivalBossId = 'abyss';
    } else if (nextWaveNumber === 50) {
        nextCpuId = 'helios';
        lastSurvivalBossId = 'helios';
    } else if (nextWaveNumber >= 60 && nextWaveNumber % 10 === 0) {
        // 60・70・80・90戦目以降：ボスクラスの敵が連続被りなしで降臨！（看護師長・キノコばぁ除外）
        const bossPool = (typeof getSurvivalBossPool === 'function')
            ? getSurvivalBossPool()
            : ['maou', 'venus', 'abyss', 'helios'];
        const candidates = bossPool.length > 1
            ? bossPool.filter(cid => cid !== lastSurvivalBossId && cid !== prevCpuId)
            : bossPool;
        const pickList = candidates.length > 0 ? candidates : bossPool;
        nextCpuId = pickList[Math.floor(Math.random() * pickList.length)];
        lastSurvivalBossId = nextCpuId;
        isHighBossWave = true;
    } else if (nextWaveNumber >= 31) {
        // 30戦目以降（31戦目〜）：隠し乱入キャラが通常ウェーブへ合流！（約45%で乱入刺客が出現）
        const intrPool = (typeof getSurvivalIntrusionPool === 'function') ? getSurvivalIntrusionPool() : [];
        const useIntrusion = intrPool.length > 0 && Math.random() < 0.45;
        const srcPool = useIntrusion ? intrPool : pool;
        const candidates = srcPool.length > 1 ? srcPool.filter(cid => cid !== prevCpuId) : srcPool;
        const pickList = candidates.length > 0 ? candidates : srcPool;
        nextCpuId = pickList[Math.floor(Math.random() * pickList.length)];
        isIntrusionWave = intrPool.includes(nextCpuId);
    } else {
        const candidates = pool.length > 1 ? pool.filter(cid => cid !== prevCpuId) : pool;
        const pickList = candidates.length > 0 ? candidates : pool;
        nextCpuId = pickList[Math.floor(Math.random() * pickList.length)];
    }

    // 最終安全ガード：看護師長とキノコばぁはサバイバルの敵として絶対に出現させない
    if ((typeof isSurvivalExcludedEnemy === 'function' && isSurvivalExcludedEnemy(nextCpuId)) || nextCpuId === 'matron' || nextCpuId === 'kinokobaa' || nextCpuId === 'darkunko' || nextCpuId === 'vargos' || nextCpuId === 'mother_kinoko') {
        nextCpuId = 'takeshi';
    }

    selectedP2Id = nextCpuId;
    player1.reset(240, 1);
    player1.hp = keepHp;
    player1.displayHp = keepHp;
    player1.meter = keepMeter;
    if (selectedStageChoice === 'random') {
        selectedStage = pickThematicStageForChar(selectedP2Id);
    }
    if (typeof attackClashCooldown !== 'undefined') attackClashCooldown = 0;
    player2 = new Fighter(selectedP2Id, false);
    player2.name = CHAR_DISPLAY_NAMES[selectedP2Id] || player2.name;

    updateControllerMoveLabels(player1.id);
    if (typeof startPreMatchBanter === 'function') {
        startPreMatchBanter(player1.id, player2.id);
    }

    resetP1DashAndCommandState();
    roundTimer = 99;
    particles = [];
    callouts = [];
    clearBattleFieldHazards();
    if (typeof resetVisualEffectsState === 'function') resetVisualEffectsState();
    gameState = 'playing';

    if (nextWaveNumber === 50 && nextCpuId === 'helios') {
        bannerMessage = '☀️ 50戦目・究極恒星『ヘリオス』降臨!!\n※ノーダメージ勝利で究極隠し大ボス『百鬼夜行』出現!!';
        bannerTimer = 160;
        sfx.heliosFlareSound();
    } else if (nextWaveNumber === 40 && nextCpuId === 'abyss') {
        bannerMessage = '🕳️ 40戦目・暗黒天体『アビス』降臨!!\n撃破すればプレイアブル解放!!';
        bannerTimer = 150;
        sfx.abyssGravitySound();
    } else if (nextWaveNumber === 30 && nextCpuId === 'venus') {
        bannerMessage = '🪐 30戦目・超強敵『ヴィーナス』降臨!!\n撃破すればプレイアブル解放!!';
        bannerTimer = 140;
        sfx.venusSound();
    } else if (nextWaveNumber === 20 && nextCpuId === 'maou') {
        bannerMessage = '👹 20戦目・宿命の決戦『魔王ラセツ』降臨!!\n勝利すれば20連勝達成＆魔王解放!!';
        bannerTimer = 140;
        sfx.demonRoar();
    } else if (isHighBossWave) {
        bannerMessage = `👑 第${nextWaveNumber}戦・ボスクラス強敵『${player2.name}』降臨!!\n撃破で高難度ボスボーナス(+500 BP)!!`;
        bannerTimer = 150;
        if (nextCpuId === 'helios' && typeof sfx.heliosFlareSound === 'function') sfx.heliosFlareSound();
        else if (nextCpuId === 'abyss' && typeof sfx.abyssGravitySound === 'function') sfx.abyssGravitySound();
        else if (nextCpuId === 'venus' && typeof sfx.venusSound === 'function') sfx.venusSound();
        else if (typeof sfx.demonRoar === 'function') sfx.demonRoar();
        else sfx.superFlash();
    } else if (isIntrusionWave) {
        bannerMessage = `🚨 第${nextWaveNumber}戦・隠し乱入刺客『${player2.name}』襲来!!`;
        bannerTimer = 105;
        sfx.superFlash();
    } else {
        bannerMessage = `🔥 第${nextWaveNumber}戦 VS ${player2.name}!!`;
        bannerTimer = 85;
        sfx.superFlash();
    }
}

function startNextRound(roundNum) {
    const onlineActive = isOnlineActive();
    if (onlineActive && onlineRole === 'host') {
        sendOnlinePacket({ type: 'round_next' });
    }
    if (onlineActive) {
        syncMoveLabelDictionaryForRole();
    }

    const validRound = (typeof roundNum === 'number' && !Number.isNaN(roundNum))
        ? roundNum
        : ((p1RoundWins || 0) + (p2RoundWins || 0) + 1);
    currentRound = validRound;

    const p1MeterKeep = player1.meter;
    const p2MeterKeep = player2.meter;
    player1.reset(240, 1);
    player2.reset(onlineActive ? 720 : 660, -1);
    player1.meter = p1MeterKeep;
    player2.meter = p2MeterKeep;

    if (onlineActive && onlineUseUpgrades) {
        player1.auraId = (onlineRole === 'host') ? equippedAuraId : remotePeerAuraId;
        player2.auraId = (onlineRole === 'guest') ? equippedAuraId : remotePeerAuraId;
    }

    clearBattleFieldHazards();
    if (typeof resetVisualEffectsState === 'function') resetVisualEffectsState();
    resetP1DashAndCommandState();
    roundTimer = 99;
    particles = [];
    callouts = [];
    gameState = 'playing';

    const rLabel = currentRound === 3 ? 'FINAL ROUND' : `ROUND ${currentRound}`;
    bannerMessage = `${rLabel} — FIGHT!!`;
    bannerTimer = 85;
    sfx.superFlash();

    if (onlineActive) {
        enforceMyControlPanelDOM();
    }
}

function handlePlayerInput() {
    if (gameState !== 'playing') return;
    if (isOnlineActive()) return;
    if (isTrainingMode() && trainingState.demo && trainingState.demo.active) {
        if (keys.left || keys.right || keys.up || keys.down || keys.special || keys.guard) {
            trainingStopDemo(false);
        } else {
            return;
        }
    }
    if (player1.state === 'hit' || player1.state === 'dizzy' || player1.state === 'ko') {
        player1.guardHold = false;
        player1.inputDown = false;
        player1.inputForward = false;
        player1.inputBack = false;
        return;
    }
    if (player1.timeStopTimer > 0 || player1.freezeTimer > 0 || player1.zeroGravityTimer > 0 || player1.buriedTimer > 0) return;

    const { effUp, effDown, effLeft, effRight } = syncFighterDirectionalInputs(player1, keys, false);

    if (sfCommandBanner.timer > 0) sfCommandBanner.timer--;
    const backGuardMode = (typeof uiSettings === 'undefined' || uiSettings.backGuardEnabled !== false);
    const manualGuardHeld = !!keys.guard;
    if (manualGuardHeld !== _sfLastGuardState) {
        _sfLastGuardState = manualGuardHeld;
        if (manualGuardHeld) recordSfButton('guard', null, '#34d399');
    }
    player1.manualCrouchGuard = backGuardMode ? true : manualGuardHeld;

    // 毎フレームのスト風相対方向記録（攻撃硬直中や起き上がり前の先行入力も受付）
    const relDir = getRelativeNumpadDir(player1.facing, effUp, effDown, effLeft, effRight);
    recordSfDirection(relDir, true);

    // 1タップ→長押し高速ダッシュ／バックステップのエッジ判定（PC・スマホ両対応）
    const curHoriz = (effLeft && !effRight) ? -1 : (effRight && !effLeft) ? 1 : 0;
    const prevHoriz = p1DashState.prevDir;
    if (curHoriz !== prevHoriz) {
        if (prevHoriz !== 0) {
            p1DashState.lastReleaseDir = prevHoriz;
            p1DashState.lastReleaseFrame = frameCounter;
        }
        if (curHoriz === 0) {
            p1DashState.activeDashDir = 0;
            p1DashState.backstepFrames = 0;
            player1.isDashing = false;
            player1.dashDir = 0;
        } else {
            const tapGap = frameCounter - p1DashState.lastReleaseFrame;
            const firstTapHold = p1DashState.lastReleaseFrame - p1DashState.lastPressFrame;
            const isDoubleTapHold = (p1DashState.lastReleaseDir === curHoriz && tapGap >= 1 && tapGap <= 18 && firstTapHold <= 24);
            if (isDoubleTapHold && player1.isGrounded && player1.state !== 'attack' && player1.state !== 'knockdown' && player1.state !== 'wakeup' && !effDown && player1.guardStunTimer <= 0) {
                p1DashState.activeDashDir = curHoriz;
                const isBackDash = (curHoriz === -player1.facing);
                p1DashState.backstepFrames = isBackDash ? 7 : 0;
                player1.isDashing = true;
                player1.dashDir = curHoriz;
                if (!isBackDash) player1.dashMomentumTimer = 14;
                sfx.whoosh();
                spawnDashDustBurst(player1, curHoriz, isBackDash ? 7 : 6);
            } else {
                p1DashState.activeDashDir = 0;
                p1DashState.backstepFrames = 0;
                player1.isDashing = false;
                player1.dashDir = 0;
            }
            p1DashState.lastPressDir = curHoriz;
            p1DashState.lastPressFrame = frameCounter;
        }
        p1DashState.prevDir = curHoriz;
    }

    if (player1.state === 'knockdown') {
        player1.guardHold = false;
        player1.isDashing = false;
        p1DashState.activeDashDir = 0;
        if (player1.inputBack) {
            player1.tryBackRoll(player2);
        }
        return;
    }
    if (player1.state === 'wakeup') {
        player1.guardHold = false;
        player1.isDashing = false;
        p1DashState.activeDashDir = 0;
        return;
    }

    if (player1.id === 'dragon') {
        if (effUp && player1.flightFuel > 0) {
            if (player1.isGrounded) {
                player1.y -= 6;
                player1.vy = -10.5;
                sfx.whoosh();
            }
            player1.isFlying = true;
            if (player1.state !== 'attack') player1.state = 'jump';
        } else {
            player1.isFlying = false;
        }
    }

    if (player1.id === 'kokuryu' && player1.customState && player1.customState.stanceActive) {
        if (!keys.special) {
            if (typeof window.endKokuryuStance === 'function') window.endKokuryuStance(player1, 55);
        } else {
            player1.vx = 0;
            player1.guardHold = false;
            player1.isDashing = false;
            p1DashState.activeDashDir = 0;
            return;
        }
    }

    if (player1.state === 'attack') return;

    if (player1.guardStunTimer > 0) {
        player1.vx = 0;
        player1.isDashing = false;
        p1DashState.activeDashDir = 0;
        if (effDown && player1.isGrounded) {
            player1.state = 'crouch';
            player1.guardHold = false;
        } else {
            player1.guardHold = true;
            if (player1.isGrounded) player1.state = 'idle';
        }
        return;
    }

    if (effDown && player1.isGrounded) {
        player1.state = 'crouch';
        player1.guardHold = false;
        player1.isDashing = false;
        p1DashState.activeDashDir = 0;
        player1.vx = 0;
        return;
    }

    const isDashingNow = (curHoriz !== 0 && curHoriz === p1DashState.activeDashDir && player1.isGrounded);
    const isForwardDash = isDashingNow && (curHoriz === player1.facing);
    const isBackDash = isDashingNow && (curHoriz === -player1.facing);

    // ガード判定：スト風(ON)=後ろ入れ自動ガード ／ ガードボタン式(OFF)=ガードボタン長押し中のみ防御（移動停止）
    if (backGuardMode) {
        player1.guardHold = !!(player1.inputBack && player1.isGrounded && !effUp && (!isBackDash || p1DashState.backstepFrames <= 0));
    } else {
        player1.guardHold = !!(manualGuardHeld && player1.isGrounded && !effUp);
        if (player1.guardHold) {
            player1.vx = 0;
            player1.isDashing = false;
            p1DashState.activeDashDir = 0;
            player1.state = 'idle';
            return;
        }
    }

    const addonWalk = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.getWalkSpeed(player1.id, false) : null;
    let baseWalkSpd = addonWalk !== null
        ? addonWalk
        : (player1.id === 'baby'
            ? 8.6
            : (player1.id === 'musashi'
                ? 7.4
                : (player1.id === 'dragon'
                    ? (player1.isFlying ? 7.4 : 6.2)
                    : (player1.id === 'bacteria' ? 5.8 : 6.4))));
    if ((player1.inkBlindTimer || 0) > 0) baseWalkSpd *= 0.72;
    if (player1.id === 'traffic' && player1.trafficColor === 'green') baseWalkSpd *= 1.35;

    let walkSpd = baseWalkSpd;
    if (isForwardDash) {
        walkSpd = baseWalkSpd * 1.72;
        player1.isDashing = true;
        player1.dashDir = curHoriz;
        player1.dashMomentumTimer = 10;
        if (frameCounter % 4 === 0) spawnDashDustBurst(player1, curHoriz, 2);
    } else if (isBackDash) {
        if (p1DashState.backstepFrames > 0) {
            p1DashState.backstepFrames--;
            walkSpd = baseWalkSpd * 1.95;
        } else {
            walkSpd = baseWalkSpd * 1.55;
        }
        player1.isDashing = true;
        player1.dashDir = curHoriz;
        if (frameCounter % 4 === 0) spawnDashDustBurst(player1, curHoriz, 2);
    } else {
        player1.isDashing = false;
        player1.dashDir = 0;
        if (player1.inputBack && player1.isGrounded) walkSpd = baseWalkSpd * 0.85;
    }

    if (effUp && player1.isGrounded && player1.id !== 'dragon') {
        const addonJumpVy = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.getJumpVy(player1.id) : null;
        player1.vy = addonJumpVy !== null ? addonJumpVy : (player1.id === 'baby' ? -18.4 : -17.2);
        player1.state = 'jump';
        player1.guardHold = false;
        if (isForwardDash) {
            player1.vx = curHoriz * baseWalkSpd * 1.35;
        }
        player1.isDashing = false;
        p1DashState.activeDashDir = 0;
        sfx.whoosh();
    }
    if (effLeft) {
        player1.vx = -walkSpd;
        if (player1.isGrounded) player1.state = 'walk';
    } else if (effRight) {
        player1.vx = walkSpd;
        if (player1.isGrounded) player1.state = 'walk';
    } else {
        player1.vx = 0;
        if (player1.isGrounded) player1.state = 'idle';
    }
}

function computeDpadDirsFromVector(dx, dy, radius = 72) {
    const dist = Math.hypot(dx, dy);
    const deadR = Math.max(8, (radius || 72) * 0.14);
    if (dist < deadR) {
        return { up: false, down: false, left: false, right: false };
    }
    const deg = Math.atan2(dy, dx) * (180 / Math.PI);
    return {
        right: Math.abs(deg) <= 67.5,
        left:  Math.abs(deg) >= 112.5,
        down:  deg >= 22.5 && deg <= 157.5,
        up:    deg <= -22.5 && deg >= -157.5
    };
}

function setupControls() {
    if (typeof window !== 'undefined') {
        window.__dpadTouchManaged = true;
    }
    const dirBtns = {
        up: document.getElementById('btn-up'),
        down: document.getElementById('btn-down'),
        left: document.getElementById('btn-left'),
        right: document.getElementById('btn-right')
    };
    let lastTouchTime = 0;
    let dpadTouchId = null;
    let dpadPointerId = null;

    const applyDpadState = (next) => {
        ['up', 'down', 'left', 'right'].forEach(d => {
            const val = !!(next && next[d]);
            keys[d] = val;
            if (typeof myLocalPad !== 'undefined' && myLocalPad) myLocalPad[d] = val;
            const el = dirBtns[d];
            if (el) el.classList.toggle('pressed', val);
        });
    };

    const comboGuidePopover = document.getElementById('combo-guide-popover');
    const comboGuideToggle = document.getElementById('btn-combo-guide-toggle');
    if (comboGuideToggle && comboGuidePopover) {
        comboGuideToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            comboGuidePopover.classList.toggle('hidden');
        });
    }
    const hideComboGuide = () => {
        if (comboGuidePopover && !comboGuidePopover.classList.contains('hidden')) {
            comboGuidePopover.classList.add('hidden');
        }
    };

    const dpadZone = document.getElementById('dpad-zone');
    if (dpadZone) {
        const updateFromPoint = (clientX, clientY) => {
            const rect = dpadZone.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            const radius = Math.max(24, Math.min(rect.width, rect.height) * 0.5);
            applyDpadState(computeDpadDirsFromVector(clientX - cx, clientY - cy, radius));
        };

        dpadZone.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            hideComboGuide();
            lastTouchTime = performance.now();
            if (dpadTouchId === null && e.changedTouches && e.changedTouches.length > 0) {
                const t = e.changedTouches[0];
                dpadTouchId = t.identifier;
                updateFromPoint(t.clientX, t.clientY);
            }
        }, { passive: false });

        dpadZone.addEventListener('touchmove', (e) => {
            if (e.cancelable) e.preventDefault();
            lastTouchTime = performance.now();
            if (dpadTouchId === null || !e.changedTouches) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === dpadTouchId) {
                    updateFromPoint(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
                    break;
                }
            }
        }, { passive: false });

        const releaseTouch = (e) => {
            if (e.cancelable) e.preventDefault();
            lastTouchTime = performance.now();
            if (!e.changedTouches) {
                dpadTouchId = null;
                applyDpadState({ up: false, down: false, left: false, right: false });
                return;
            }
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === dpadTouchId) {
                    dpadTouchId = null;
                    applyDpadState({ up: false, down: false, left: false, right: false });
                    break;
                }
            }
        };
        dpadZone.addEventListener('touchend', releaseTouch, { passive: false });
        dpadZone.addEventListener('touchcancel', releaseTouch, { passive: false });

        // Smooth mouse / pen pointer slide across the enlarged D-pad zone
        dpadZone.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch') return;
            if (performance.now() - lastTouchTime < 450) return;
            e.preventDefault();
            hideComboGuide();
            dpadPointerId = e.pointerId;
            if (dpadZone.setPointerCapture) {
                try { dpadZone.setPointerCapture(e.pointerId); } catch (_) {}
            }
            updateFromPoint(e.clientX, e.clientY);
        });
        dpadZone.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || dpadPointerId !== e.pointerId) return;
            e.preventDefault();
            updateFromPoint(e.clientX, e.clientY);
        });
        const releasePointer = (e) => {
            if (e.pointerType === 'touch' || dpadPointerId !== e.pointerId) return;
            dpadPointerId = null;
            if (dpadZone.releasePointerCapture) {
                try { dpadZone.releasePointerCapture(e.pointerId); } catch (_) {}
            }
            applyDpadState({ up: false, down: false, left: false, right: false });
        };
        dpadZone.addEventListener('pointerup', releasePointer);
        dpadZone.addEventListener('pointercancel', releasePointer);
    }

    const atkTouchCooldown = {};
    ['light', 'heavy', 'special', 'super'].forEach(act => {
        const btn = document.getElementById('btn-' + act);
        if (!btn) return;
        const fire = () => {
            hideComboGuide();
            if (act === 'special') keys.special = true;
            if (gameState === 'playing') triggerAttack(act);
            btn.classList.add('pressed');
            if (act !== 'special') {
                setTimeout(() => btn.classList.remove('pressed'), 105);
            }
        };
        const releaseSpecial = () => {
            if (act === 'special') {
                keys.special = false;
                btn.classList.remove('pressed');
            }
        };
        btn.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            const now = performance.now();
            lastTouchTime = now;
            if (now - (atkTouchCooldown[act] || 0) < 32) return;
            atkTouchCooldown[act] = now;
            fire();
        }, { passive: false });
        btn.addEventListener('touchend', releaseSpecial, { passive: true });
        btn.addEventListener('touchcancel', releaseSpecial, { passive: true });
        btn.addEventListener('mousedown', (e) => {
            if (performance.now() - lastTouchTime < 450) return;
            e.preventDefault();
            fire();
        });
        btn.addEventListener('mouseup', releaseSpecial);
        btn.addEventListener('mouseleave', releaseSpecial);
    });

    const guardBtnEl = document.getElementById('btn-guard');
    if (guardBtnEl) {
        const setGuardDown = (e) => {
            if (e && e.cancelable) e.preventDefault();
            keys.guard = true;
            guardBtnEl.classList.add('pressed');
        };
        const setGuardUp = (e) => {
            if (e && e.cancelable) e.preventDefault();
            keys.guard = false;
            guardBtnEl.classList.remove('pressed');
        };
        guardBtnEl.addEventListener('touchstart', setGuardDown, { passive: false });
        guardBtnEl.addEventListener('touchend', setGuardUp, { passive: false });
        guardBtnEl.addEventListener('touchcancel', setGuardUp, { passive: false });
        guardBtnEl.addEventListener('mousedown', setGuardDown);
        guardBtnEl.addEventListener('mouseup', setGuardUp);
        guardBtnEl.addEventListener('mouseleave', setGuardUp);
    }

    window.addEventListener('mouseup', () => {
        keys.special = false;
        keys.guard = false;
        const spBtn = document.getElementById('btn-special');
        if (spBtn) spBtn.classList.remove('pressed');
        const gdBtn = document.getElementById('btn-guard');
        if (gdBtn) gdBtn.classList.remove('pressed');
    });

    window.addEventListener('blur', () => {
        dpadTouchId = null;
        dpadPointerId = null;
        keys.special = false;
        keys.guard = false;
        applyDpadState({ up: false, down: false, left: false, right: false });
    });
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                dpadTouchId = null;
                dpadPointerId = null;
                keys.special = false;
                applyDpadState({ up: false, down: false, left: false, right: false });
            }
        });
    }

    window.addEventListener('keydown', e => {
        if (gameState === 'title' && (titlePhase === 'op' || titlePhase === 'splash') && !e.repeat) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTitleScreenInteraction();
                return;
            }
        }
        if (e.key >= '0' && e.key <= '9' && (gameState === 'title' || gameState === 'select')) {
            secretInputBuffer = (secretInputBuffer + e.key).slice(-4);
            updateSecretDisplay();
            if (secretInputBuffer.length === 4 && computeCodeDigest(secretInputBuffer) === SECRET_HASH_TARGET) {
                unlockAllCharactersBySecret();
                secretInputBuffer = '';
            }
        }
        if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = true;
        if (e.key === 'd' || e.key === 'ArrowRight') keys.right = true;
        if (e.key === 'w' || e.key === 'ArrowUp') keys.up = true;
        if (e.key === 's' || e.key === 'ArrowDown') keys.down = true;
        if (e.key === 'Shift' || e.key === 'g' || e.key === 'G') {
            keys.guard = true;
            const gdBtn = document.getElementById('btn-guard');
            if (gdBtn) gdBtn.classList.add('pressed');
        }
        if (gameState === 'playing' && !isOnlineActive() && !e.repeat) {
            const k = e.key.toLowerCase();
            if (k === 'j' || k === 'z') triggerAttack('light');
            if (k === 'k' || k === 'x') triggerAttack('heavy');
            if (k === 'l' || k === 'c') { keys.special = true; triggerAttack('special'); }
            if (k === 'u' || k === 'v' || e.key === ' ') triggerAttack('super');
        }
    });

    window.addEventListener('keyup', e => {
        if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = false;
        if (e.key === 'd' || e.key === 'ArrowRight') keys.right = false;
        if (e.key === 'w' || e.key === 'ArrowUp') keys.up = false;
        if (e.key === 's' || e.key === 'ArrowDown') keys.down = false;
        if (e.key === 'Shift' || e.key === 'g' || e.key === 'G') {
            keys.guard = false;
            const gdBtn = document.getElementById('btn-guard');
            if (gdBtn) gdBtn.classList.remove('pressed');
        }
        const k = e.key.toLowerCase();
        if (k === 'l' || k === 'c') keys.special = false;
    });

    const titleScreenEl = document.getElementById('title-screen');
    if (titleScreenEl) {
        titleScreenEl.addEventListener('click', (e) => {
            e.preventDefault();
            handleTitleScreenInteraction();
        });
    }

    const btnRenderHud = document.getElementById('btn-render-mode');
    if (btnRenderHud) btnRenderHud.addEventListener('click', toggleRenderMode);
    const btnRenderTitle = document.getElementById('btn-render-mode-title');
    if (btnRenderTitle) btnRenderTitle.addEventListener('click', toggleRenderMode);
    document.getElementById('btn-moves').addEventListener('click', () => {
        if (typeof BABCharRegistry !== 'undefined') BABCharRegistry.syncMovesModalDOM();
        document.getElementById('moves-modal').classList.remove('hidden');
    });
    document.getElementById('btn-close-moves').addEventListener('click', () => {
        document.getElementById('moves-modal').classList.add('hidden');
    });
    document.getElementById('btn-bgm').addEventListener('click', () => {
        setSettingsBGM((uiSettings.bgmTrack + 1) % 4);
    });
    document.getElementById('btn-sound').addEventListener('click', () => {
        setSettingsSE(!uiSettings.seEnabled);
    });
    document.getElementById('btn-menu').addEventListener('click', () => {
        if (isOnlineActive()) {
            disconnectOnlineAndExit();
        } else {
            returnToTitle();
        }
    });
    document.getElementById('btn-char-select-top').addEventListener('click', () => {
        if (isOnlineActive()) {
            backToSelect();
        } else {
            openCharacterSelect();
        }
    });
}

function getScene2dMode() {
    if (typeof window === 'undefined' || !window.location || !window.location.search) return null;
    const m = /[?&]scene2d=(heavyHit|down|pinch)(?:&|$)/.exec(window.location.search);
    return m ? m[1] : null;
}

function updateScene2dStaging(sceneMode) {
    if (!sceneMode || gameState !== 'playing' || !player1 || !player2) return false;
    bannerTimer = 0;
    if (sceneMode === 'heavyHit') {
        if (!window._scene2dInit) {
            player1.x = 392; player1.y = GROUND_Y; player1.facing = 1;
            player2.x = 464; player2.y = GROUND_Y; player2.facing = -1;
            player1.inputForward = true;
            player1.startAttack('heavy');
            window._scene2dInit = 'running';
            window._scene2dPostHit = 0;
        }
        if (player1.hasHit) {
            hitStopFrames = 0;
            if ((window._scene2dPostHit || 0) >= 2) return true;
            window._scene2dPostHit = (window._scene2dPostHit || 0) + 1;
        }
        return false;
    }
    if (sceneMode === 'down') {
        if (!window._scene2dInit) {
            player1.hp = Math.round(player1.maxHp * 0.52);
            player1.displayHp = player1.hp;
            player1.x = 450; player1.facing = 1;
            player2.x = 575; player2.facing = -1;
            player1.enterKnockdown(player2, true);
            player1.y = GROUND_Y; player1.vy = 0; player1.vx = 0;
            player1.knockdownLanded = true;
            player1.knockdownElapsed = 24;
            player1.animTime = 2;
            callouts.length = 0;
            window._scene2dInit = 'frozen';
        }
        return true;
    }
    if (sceneMode === 'pinch') {
        player1.hp = Math.floor(player1.maxHp * 0.24);
        player1.displayHp = player1.hp;
        player2.hp = Math.floor(player2.maxHp * 0.26);
        player2.displayHp = player2.hp;
        player1.x = 382; player1.facing = 1;
        player2.x = 518; player2.facing = -1;
        return false;
    }
    return false;
}

function stepSimulation() {
    frameCounter++;
    if (shakeTime > 0) shakeTime--;
    if (screenFlashTimer > 0) screenFlashTimer--;
    if (Math.abs(cameraBounceY) > 0.25) cameraBounceY *= -0.52;
    else cameraBounceY = 0;

    if (gameState === 'title' || gameState === 'select') {
        if (typeof window !== 'undefined') window._scene2dInit = null;
        return;
    }

    if (gameState === 'intrusion_warning') {
        if (intrusionState.timer > 0) intrusionState.timer--;
        if (intrusionState.timer <= 0) launchIntrusionBattle();
        return;
    }

    const scene2dMode = getScene2dMode();
    if (updateScene2dStaging(scene2dMode)) return;

    if (dramaticKoState && dramaticKoState.active) {
        if (dramaticKoState.timer > 0) {
            dramaticKoState.timer--;
            const elapsed = dramaticKoState.maxTimer - dramaticKoState.timer;
            if (elapsed <= 14) {
                const tIn = elapsed / 14;
                const easeOut = 1 - Math.pow(1 - tIn, 3);
                dramaticKoState.currentZoom = 1.0 + (dramaticKoState.targetZoom - 1.0) * easeOut;
            } else if (dramaticKoState.timer <= 28) {
                const tOut = dramaticKoState.timer / 28;
                const easeBack = tOut * tOut * (3 - 2 * tOut);
                dramaticKoState.currentZoom = 1.0 + (dramaticKoState.targetZoom - 1.0) * easeBack;
            } else {
                dramaticKoState.currentZoom = dramaticKoState.targetZoom;
            }
        } else {
            dramaticKoState.active = false;
            dramaticKoState.currentZoom = 1.0;
        }
    }

    const isKoSlowFrame = (gameState === 'ko' && koSlowMoFrames > 0);
    if (isKoSlowFrame) koSlowMoFrames--;
    const allowKoStep = !isKoSlowFrame || (koSlowMoFrames > 26 ? (koSlowMoFrames % 4 === 0) : (koSlowMoFrames % 2 === 0));

    if (superFreezeFrames > 0) {
        superFreezeFrames--;
    } else if (hitStopFrames > 0) {
        hitStopFrames--;
    } else if (allowKoStep) {
        if (gameState === 'playing') {
            if (gameMode === 'challenge' && player1 && player1.hp < player1.maxHp) {
                recordChallengeP1Damaged();
            }
            if (gameMode !== 'training' && frameCounter % 60 === 0 && roundTimer > 0) {
                roundTimer--;
                if (roundTimer === 0) {
                    const winner = player1.hp >= player2.hp ? player1 : player2;
                    recordChallengeRoundFinish(false);
                    handleRoundEnd(winner);
                }
            }
            const isCloseupPreview = typeof window !== 'undefined' && window.location && window.location.search
                && /[?&]closeup=(p1|p2|both)(?:&|$)/.test(window.location.search);
            handlePlayerInput();
            if (gameMode === 'training') updateTrainingMode();
            else if (!isCloseupPreview && !scene2dMode) updateCPU();
        }
        if (gameState === 'playing' && typeof checkAttackClash === 'function') {
            checkAttackClash(player1, player2);
        }
        player1.update(player2);
        player2.update(player1);

        const minDist = 52;
        const dx = player2.x - player1.x;
        if (Math.abs(dx) < minDist && Math.abs(player1.y - player2.y) < 65) {
            const push = (minDist - Math.abs(dx)) / 2;
            const dir = dx >= 0 ? 1 : -1;
            player1.x = Math.max(STAGE_LEFT, player1.x - dir * push);
            player2.x = Math.min(STAGE_RIGHT, player2.x + dir * push);
        }

        if (typeof impactEffects !== 'undefined') {
            for (let i = impactEffects.length - 1; i >= 0; i--) {
                const fx = impactEffects[i];
                if (fx.kind === 'dust') {
                    fx.x += fx.vx;
                    fx.y += fx.vy;
                }
                fx.life--;
                if (fx.life <= 0) impactEffects.splice(i, 1);
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.45;
            p.life--;
            if (p.life <= 0) particles.splice(i, 1);
        }
        if (typeof MAX_PARTICLES !== 'undefined' && particles.length > MAX_PARTICLES) {
            particles.splice(0, particles.length - MAX_PARTICLES);
        }
    }

    for (let i = callouts.length - 1; i >= 0; i--) {
        const c = callouts[i];
        c.y -= 1.25;
        c.life--;
        if (c.life <= 0) callouts.splice(i, 1);
    }
    syncDramaticKoCinemaClass();
    if (bannerTimer > 0 && !isDramaticCinemaHolding()) bannerTimer--;
    if (typeof tickPreMatchBanter === 'function') tickPreMatchBanter();
}

function gameLoop(now = performance.now()) {
    requestAnimationFrame(gameLoop);
    const elapsed = now - lastFrameTime;
    lastFrameTime = now;
    const targetSteps = Math.max(1, Math.min(2, Math.round(elapsed / 16.67)));
    for (let s = 0; s < targetSteps; s++) stepSimulation();

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / V_WIDTH, canvas.height / V_HEIGHT);
    const offsetX = (canvas.width - V_WIDTH * scale) / 2;
    const offsetY = (canvas.height - V_HEIGHT * scale) / 2;

    if (is3DModeActive()) {
        if (canvas3d && canvas3d.classList.contains('hidden')) canvas3d.classList.remove('hidden');
        renderer3D.render({
            gameState,
            selectedStage,
            player1,
            player2,
            frameCounter,
            superFreezeFrames,
            superAttacker,
            shakeTime,
            shakeMag,
            cameraBounceY,
            koSlowMoFrames
        });

        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        if (gameState === 'playing' || gameState === 'ko') {
            drawSuperFreezeOverlay(ctx);
            if (typeof drawDramaticKoOverlay === 'function') drawDramaticKoOverlay(ctx);
            if (typeof drawCalloutsOnly === 'function') drawCalloutsOnly(ctx);
            else drawParticlesAndCallouts(ctx);

            if (screenFlashTimer > 0) {
                ctx.save();
                ctx.globalAlpha = Math.min(0.45, (screenFlashTimer / Math.max(1, screenFlashMax)) * 0.45);
                ctx.fillStyle = screenFlashColor || '#ffffff';
                ctx.fillRect(-30, -30, V_WIDTH + 60, V_HEIGHT + 60);
                ctx.restore();
            }

            if (!isDramaticCinemaHolding()) {
                drawHUD(ctx);
                drawCenterBanner(ctx);
            }
            if (typeof drawPreMatchBanter === 'function') drawPreMatchBanter(ctx);
        } else if (gameState === 'select') {
            player1.animTime = frameCounter;
            player2.animTime = frameCounter;
        } else if (gameState === 'intrusion_warning') {
            if (typeof drawIntrusionWarningOverlay === 'function') drawIntrusionWarningOverlay(ctx);
        }

        ctx.restore();
        if (isOnlineActive()) {
            enforceMyControlPanelDOM();
        }
        return;
    }

    if (canvas3d && !canvas3d.classList.contains('hidden')) canvas3d.classList.add('hidden');

    ctx.fillStyle = '#090a0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (gameState === 'title') {
        if (titlePhase === 'op') {
            const opElapsed = now - opStartTime;
            if (opElapsed >= OP_DURATION_MS) {
                setTitlePhase('splash');
                if (typeof drawTitleSceneResponsive === 'function') {
                    drawTitleSceneResponsive(ctx, canvas.width, canvas.height, dpr, frameCounter);
                } else {
                    ctx.translate(offsetX, offsetY);
                    ctx.scale(scale, scale);
                    drawTitlePhotoRecreation(ctx, frameCounter);
                }
            } else if (typeof drawCinematicOpening === 'function') {
                drawCinematicOpening(ctx, canvas.width, canvas.height, dpr, opElapsed, frameCounter);
            }
        } else {
            if (typeof drawTitleSceneResponsive === 'function') {
                drawTitleSceneResponsive(ctx, canvas.width, canvas.height, dpr, frameCounter);
            } else {
                ctx.translate(offsetX, offsetY);
                ctx.scale(scale, scale);
                drawAlleyStage(ctx, 0, 0, 0);
                drawTitlePhotoRecreation(ctx, frameCounter);
            }
        }
        ctx.restore();
        return;
    }

    if (gameState === 'select') {
        if (typeof drawAlleyFullBleedBackdrop === 'function') {
            drawAlleyFullBleedBackdrop(ctx, canvas.width, canvas.height, frameCounter, {
                lightLevel: 0.85,
                neonAlpha: 0.85,
                sparkIntensity: 0.25
            });
        }
        const p1Preview = lockedPreviewP1 || player1;
        const p2Preview = lockedPreviewP2 || player2;
        p1Preview.animTime = frameCounter;
        p2Preview.animTime = frameCounter;

        const anchorEl = document.getElementById('cs-preview-anchor');
        const cRect = canvas.getBoundingClientRect();
        const aRect = anchorEl ? anchorEl.getBoundingClientRect() : null;
        let ax = 0, ay = 0, aw = canvas.width, ah = canvas.height;
        if (aRect && cRect && cRect.width > 0 && cRect.height > 0 && aRect.width > 40 && aRect.height > 40) {
            const rx = canvas.width / cRect.width;
            const ry = canvas.height / cRect.height;
            ax = (aRect.left - cRect.left) * rx;
            ay = (aRect.top - cRect.top) * ry;
            aw = aRect.width * rx;
            ah = aRect.height * ry;
        }
        const pairMidX = (p1Preview.x + p2Preview.x) * 0.5;
        const pairSpan = Math.max(360, Math.abs(p2Preview.x - p1Preview.x) + 150);
        const pScale = Math.min(aw / pairSpan, (ah * 0.78) / 225);
        const targetCenterX = ax + aw * 0.5;
        const targetGroundY = ay + ah * 0.93;

        ctx.save();
        const spotG = ctx.createRadialGradient(targetCenterX, targetGroundY, 6, targetCenterX, targetGroundY, aw * 0.44);
        spotG.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
        spotG.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
        spotG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spotG;
        ctx.beginPath();
        ctx.ellipse(targetCenterX, targetGroundY, aw * 0.44, Math.max(14, ah * 0.09), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(targetCenterX - pairMidX * pScale, targetGroundY - GROUND_Y * pScale);
        ctx.scale(pScale, pScale);
        if (lockedPreviewP2 && typeof drawLockedFighterSilhouette === 'function') {
            drawLockedFighterSilhouette(ctx, p2Preview, frameCounter);
        } else {
            p2Preview.draw(ctx);
        }
        if (lockedPreviewP1 && typeof drawLockedFighterSilhouette === 'function') {
            drawLockedFighterSilhouette(ctx, p1Preview, frameCounter);
        } else {
            p1Preview.draw(ctx);
        }
        ctx.restore();
        ctx.restore();
        if (isOnlineActive()) enforceMyControlPanelDOM();
        return;
    }

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    let camX = 0;
    let camY = cameraBounceY || 0;
    if (shakeTime > 0) {
        camX += (Math.random() * 2 - 1) * shakeMag;
        camY += (Math.random() * 2 - 1) * shakeMag;
    }
    const superDark = superFreezeFrames > 0 ? 1 : 0;

    const closeup2dMatch = (typeof window !== 'undefined' && window.location && window.location.search)
        ? /[?&]closeup=(p1|p2|both)(?:&|$)/.exec(window.location.search)
        : null;
    const activeCloseup2d = (closeup2dMatch && (gameState === 'playing' || gameState === 'ko')) ? closeup2dMatch[1] : null;
    const activeScene2d = ((gameState === 'playing' || gameState === 'ko') && !activeCloseup2d) ? getScene2dMode() : null;

    ctx.save();
    if (activeCloseup2d) {
        if (activeCloseup2d === 'both') {
            const mx = (player1.x + player2.x) * 0.5;
            const my = (Math.min(GROUND_Y, player1.y) + Math.min(GROUND_Y, player2.y)) * 0.5 - 180;
            ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.52);
            ctx.scale(2.35, 2.35);
            ctx.translate(-mx, -my);
        } else {
            const tf = activeCloseup2d === 'p2' ? player2 : player1;
            const fx = tf.x + tf.facing * 6;
            const fy = Math.min(GROUND_Y, tf.y) - 156;
            ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.54);
            ctx.scale(2.95, 2.95);
            ctx.translate(-fx, -fy);
        }
    } else if (activeScene2d) {
        if (activeScene2d === 'heavyHit') {
            ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.57);
            ctx.scale(1.85, 1.85);
            ctx.translate(-448, -(GROUND_Y - 142));
        } else if (activeScene2d === 'down') {
            ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.62);
            ctx.scale(1.85, 1.85);
            ctx.translate(-(player1.x - 10), -(GROUND_Y - 62));
        } else if (activeScene2d === 'pinch') {
            ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.57);
            ctx.scale(2.05, 2.05);
            ctx.translate(-450, -(GROUND_Y - 150));
        }
    } else if (gameState === 'ko' && dramaticKoState && dramaticKoState.active && dramaticKoState.currentZoom > 1.005) {
        const dz = dramaticKoState.currentZoom;
        const halfW = (V_WIDTH * 0.5) / dz;
        const halfH = (V_HEIGHT * 0.5) / dz;
        const fx = Math.max(halfW, Math.min(V_WIDTH - halfW, dramaticKoState.focusX));
        const fy = Math.max(halfH, Math.min(V_HEIGHT - halfH, dramaticKoState.focusY));
        ctx.translate(V_WIDTH * 0.5, V_HEIGHT * 0.5);
        ctx.scale(dz, dz);
        ctx.translate(-fx, -fy);
    }

    if (typeof drawBattleStage === 'function') drawBattleStage(ctx, selectedStage, camX, camY, superDark);
    else if (selectedStage === 'gym') drawGymStage(ctx, camX, camY, superDark);
    else drawAlleyStage(ctx, camX, camY, superDark);

    ctx.save();
    ctx.translate(camX * 0.45, camY * 0.45);
    player2.draw(ctx);
    player1.draw(ctx);
    ctx.restore();

    drawParticlesAndCallouts(ctx);
    ctx.restore();

    if (gameState === 'intrusion_warning') {
        if (typeof drawIntrusionWarningOverlay === 'function') drawIntrusionWarningOverlay(ctx);
        ctx.restore();
        return;
    }

    drawSuperFreezeOverlay(ctx);
    if (typeof drawDramaticKoOverlay === 'function') drawDramaticKoOverlay(ctx);

    if (screenFlashTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, (screenFlashTimer / Math.max(1, screenFlashMax)) * 0.45);
        ctx.fillStyle = screenFlashColor || '#ffffff';
        ctx.fillRect(-30, -30, V_WIDTH + 60, V_HEIGHT + 60);
        ctx.restore();
    }

    if (!activeCloseup2d) {
        if (!isDramaticCinemaHolding()) {
            drawHUD(ctx);
            drawCenterBanner(ctx);
        }
        if (typeof drawPreMatchBanter === 'function') drawPreMatchBanter(ctx);
    }

    ctx.restore();

    if (isOnlineActive()) {
        enforceMyControlPanelDOM();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    cpuDifficulty = 'normal';
    selectedStage = 'alley';
    loadUISettings();
    if (typeof BABCharRegistry !== 'undefined') BABCharRegistry.syncAll();
    buildCharacterSelectDOM();
    loadGameProgress();
    updateTitleUnlockStatus();
    refreshCharacterCardsUI();
    renderMode = '2d';
    if (ALLOW_3D_MODE && typeof renderer3D !== 'undefined' && canvas3d) {
        renderer3D.init(canvas3d);
        if (renderer3D.ready) renderMode = '3d';
    }
    ['btn-render-mode', 'btn-render-mode-title'].forEach(function (bid) {
        const el = document.getElementById(bid);
        if (el && !ALLOW_3D_MODE && el.classList) el.classList.add('hidden');
    });
    updateRenderModeToggleUI();
    applyUISettings();
    resizeCanvas();
    setupControls();
    bindOnlinePadEvents();
    opStartTime = performance.now();
    setTitlePhase('op');
    setTimeout(resizeCanvas, 60);
    gameLoop();
});
