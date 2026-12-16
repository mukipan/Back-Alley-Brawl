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
let gameMode = 'challenge'; // 'challenge' | 'survival' | 'vs' | 'training'
let selectedP1Id = 'ryuji';
let selectedP2Id = 'takeshi';
let selectedStage = 'alley';
let cpuDifficulty = 'normal';
let customTitlePhoto = null;

let currentRound = 1;
let p1RoundWins = 0;
let p2RoundWins = 0;
let challengeContinuesUsed = 0;
let lockedPreviewP1 = null;
let lockedPreviewP2 = null;
let challengeMatchMetrics = {
    justGuards: 0,
    maxCombo: 0,
    p1TookDamage: false,
    lastFinishSuper: false
};
let intrusionState = {
    active: false,
    pending: false,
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

function resetVisualEffectsState() {
    koSlowMoFrames = 0;
    screenFlashTimer = 0;
    screenFlashMax = 1;
    cameraBounceY = 0;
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
    if (clearedStageNum >= 10 && !vsUnlocked.musashi && (challengeMatchMetrics.maxCombo >= 10 || (!challengeMatchMetrics.p1TookDamage && player1 && player1.hp >= player1.maxHp))) {
        return {
            charId: 'musashi',
            bannerText: 'ERROR // 機密プロトコル：零式 起動',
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
    return null;
}

function startIntrusionWarningCutin(trigger) {
    if (!trigger || !trigger.charId) return;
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
    intrusionState.maxTimer = 140;
    intrusionState.timer = 140;
    gameState = 'intrusion_warning';
    sfx.init();
    sfx.superFlash();
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#ffffff', 14);
}

function launchIntrusionBattle() {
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
    const modal = document.getElementById('intrusion-continue-modal');
    if (!modal) {
        giveUpIntrusionBattle();
        return;
    }
    const intrName = CHAR_DISPLAY_NAMES[intrusionState.charId] || intrusionState.charId || '乱入者';
    const tEl = document.getElementById('intrusion-continue-title');
    const dEl = document.getElementById('intrusion-continue-desc');
    if (tEl) tEl.textContent = `『${intrName}』に敗北...`;
    if (dEl) dEl.textContent = `コンティニューして乱入戦へ再挑戦できます！撃破すれば『${intrName}』が即座にプレイアブル解放されます。`;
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
    clearIntrusionState();
    openCharacterSelect();
}

const keys = { left: false, right: false, up: false, down: false };
let lastFrameTime = performance.now();

function buildCharacterSelectDOM() {
    const ladderBar = document.getElementById('challenge-ladder-bar');
    if (ladderBar) {
        ladderBar.className = 'hidden w-full max-w-4xl mx-auto mt-1.5 bg-zinc-950/90 border border-amber-500/60 rounded-xl p-1.5 sm:p-2 grid grid-cols-7 sm:grid-cols-13 gap-1 text-[9px] sm:text-[10px] flex-shrink-0';
        ladderBar.innerHTML = CHALLENGE_LADDER.map((cid, idx) => {
            const isBoss = idx === CHALLENGE_LADDER.length - 1;
            return `<button type="button" onclick="selectChallengeStage(${idx})" id="ladder-step-${idx}" class="text-center py-1 px-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 ${isBoss ? 'font-black' : 'font-bold'} whitespace-nowrap truncate cursor-pointer active:scale-95 transition-transform">${isBoss ? 'BOSS' : 'S' + (idx + 1)}</button>`;
        }).join('');
    }

    ['p1', 'p2'].forEach(side => {
        const grid = document.getElementById(side + '-card-grid');
        if (!grid) return;
        grid.className = 'char-grid-scroll grid grid-cols-5 sm:grid-cols-6 gap-1 max-h-[155px] sm:max-h-[185px] overflow-y-auto pr-0.5';
        grid.innerHTML = ALL_CHAR_IDS.map(id => {
            const fnName = side === 'p1' ? 'selectP1' : 'selectP2';
            const lockedDesc = isPasscodeOnlyChar(id) ? '🔑解放暗号で出現' : 'チャレンジで解放';
            return `<button type="button" onclick="${fnName}('${id}')" onmouseenter="hoverCharCard('${side}', '${id}')" id="${side}-card-${id}" class="p-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900/80 text-left transition-all opacity-80 hover:opacity-100 cursor-pointer">
                <div id="${side}-role-${id}" class="text-[9px] font-bold text-zinc-500">🔒 SECRET</div>
                <div id="${side}-name-${id}" class="text-[10px] font-black text-white leading-tight truncate">？？？</div>
                <div id="${side}-desc-${id}" class="text-[8px] text-zinc-400 leading-tight mt-0.5 truncate">${lockedDesc}</div>
            </button>`;
        }).join('');
    });
}

function getLockedCardLabels(id) {
    if (isPasscodeOnlyChar(id)) {
        return { role: '🔑 SECRET', desc: '🔑解放暗号で出現' };
    }
    if (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(id)) {
        return {
            role: id === 'azazel' ? '🪽 ???' : '🚨 ???',
            desc: '🚨隠し乱入で解放'
        };
    }
    if (id === 'locker404') return { role: '🚪 ???', desc: 'S26撃破で解放' };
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
        lockedPreviewP1.x = 275;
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
        lockedPreviewP2.x = 625;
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
        statComp.className = 'text-[10px] sm:text-[11px] font-bold text-amber-300';
    }
}

function hoverCharCard(side, charId) {
    if (gameState !== 'select') return;
    const onlineActive = isOnlineActive();
    let isLocked = false;
    if (side === 'p1' || onlineActive) {
        isLocked = onlineActive ? !isCharUnlockedOnMyDevice(charId) : !isCharUnlockedForCurrentMode(charId, false);
    } else if (gameMode === 'challenge') {
        const ladderIdx = CHALLENGE_LADDER.indexOf(charId);
        if (isPasscodeOnlyChar(charId)) {
            isLocked = !isSecretPassUnlocked;
        } else if (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(charId)) {
            isLocked = !(vsUnlocked[charId] || challengeUnlocked[charId]);
        } else if (charId === 'venus' || charId === 'abyss' || charId === 'helios') {
            isLocked = !vsUnlocked[charId];
        } else {
            const stageOk = ladderIdx !== -1 && isChallengeStageSelectable(ladderIdx);
            isLocked = !(stageOk || !!vsUnlocked[charId] || charId === 'ryuji');
        }
    } else {
        isLocked = !isCharUnlockedForCurrentMode(charId, false);
    }
    if (isLocked) {
        setLockedPreview(side, charId);
    } else if ((side === 'p1' && lockedPreviewP1) || (side === 'p2' && lockedPreviewP2)) {
        if (side === 'p1') lockedPreviewP1 = null;
        else lockedPreviewP2 = null;
        if (typeof syncSelectPreviewFighters === 'function') syncSelectPreviewFighters();
    }
}

function refreshCharacterCardsUI() {
    const titleEl = document.getElementById('select-mode-title');
    const subEl = document.getElementById('select-mode-subtitle');
    const ladderBar = document.getElementById('challenge-ladder-bar');
    const cpuLabel = document.getElementById('cpu-box-label');
    const onlineActive = isOnlineActive();

    if (gameMode === 'challenge') {
        const st = CHALLENGE_STAGE_SCALING[Math.min(challengeStageIndex, CHALLENGE_STAGE_SCALING.length - 1)];
        const stageNum = challengeStageIndex + 1;
        if (titleEl) titleEl.textContent = `🏆 CHALLENGE MODE - STAGE ${stageNum} / ${CHALLENGE_LADDER.length}`;
        if (subEl) {
            subEl.textContent = '勝利すると対戦相手がプレイアブル解放され、次のステージのシークレットが開きます！';
            subEl.className = 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight truncate';
        }
        if (ladderBar) ladderBar.classList.remove('hidden');
        if (cpuLabel) cpuLabel.textContent = `🟥 STAGE ${stageNum} 対戦相手（推奨強化Lv.${st.recLv}・ステージ切替可）`;

        CHALLENGE_LADDER.forEach((cid, idx) => {
            const stepEl = document.getElementById('ladder-step-' + idx);
            if (!stepEl) return;
            const stageTitle = idx === CHALLENGE_LADDER.length - 1 ? 'BOSS' : `S${idx + 1}`;
            const bestStageRank = challengeStageBestDiff[idx] || 0;
            const cleared = (cid === 'maou' ? challengeBossCleared : challengeUnlocked[cid]) || bestStageRank > 0;
            const isCurrent = idx === challengeStageIndex;
            const selectable = isChallengeStageSelectable(idx);
            const shownName = selectable ? (CHALLENGE_STAGE_SHORT_NAMES[cid] || cid) : '？？？';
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
        if (titleEl) titleEl.textContent = `🔥 SURVIVAL MODE - 百人組手 【最高記録:${bestSurvivalStreak}連勝】`;
        if (subEl) {
            subEl.textContent = '20戦目ラセツ・30戦目ヴィーナス・40戦目アビス・50戦目ヘリオス降臨！撃破で解放！';
            subEl.className = 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight truncate';
        }
        if (ladderBar) ladderBar.classList.add('hidden');
        if (cpuLabel) cpuLabel.textContent = '🟥 最初の対戦相手（連勝ごとに強化）';
    } else if (gameMode === 'training' && !onlineActive) {
        if (titleEl) titleEl.textContent = '🥋 TRAINING MODE - 練習（全キャラ使用可）';
        if (subEl) {
            subEl.textContent = '自分のキャラを選んで FIGHT START！相手は固定の「にこにこ人形」です';
            subEl.className = 'text-[10px] sm:text-xs text-emerald-300 font-bold leading-tight truncate';
        }
        if (ladderBar) ladderBar.classList.add('hidden');
    } else {
        if (titleEl) titleEl.textContent = onlineActive ? '🌐 ONLINE VS MODE - 通信対戦' : '⚔️ FREE VS MODE - フリー対戦（キャラ強化なし・公平ルール）';
        if (subEl) {
            if (onlineActive) {
                subEl.textContent = onlineUseUpgrades
                    ? '🔥【ホスト設定：強化反映あり】お互いの道場強化Lv＆闘気オーラが反映されます！'
                    : '⚖️【ホスト設定：強化反映なし】道場の強化レベルは反映されず、全キャラ標準ステータスで戦います！';
                subEl.className = onlineUseUpgrades
                    ? 'text-[10px] sm:text-xs text-amber-300 font-black'
                    : 'text-[10px] sm:text-xs text-sky-300 font-bold';
            } else {
                subEl.textContent = '道場の強化レベルは反映されず、全キャラ標準ステータスで純粋な腕前を競います！';
                subEl.className = 'text-[10px] sm:text-xs text-zinc-300 font-bold leading-tight truncate';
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
                const up = charUpgrades[id] || { atk: 1, hp: 1, mtr: 1 };
                const totalLv = up.atk + up.hp + up.mtr - 2;
                p1Role.textContent = meta.role + (onlineUseUpgrades && totalLv > 1 ? ' ★Lv.' + totalLv : '');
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
                fightBtn.className = 'w-full py-3 px-6 rounded-xl font-black text-sm sm:text-base tracking-wider bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg cursor-pointer animate-pulse border-2 border-emerald-200 flex items-center justify-center gap-2';
            } else if (!myReadyState && remoteReadyState) {
                fightBtn.textContent = '🔥 相手が準備完了しています！押すと対戦スタート！！';
                fightBtn.className = 'w-full py-3 px-6 rounded-xl font-black text-sm sm:text-base tracking-wider bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 text-white shadow-lg cursor-pointer animate-bounce border-2 border-amber-200 flex items-center justify-center gap-2';
            } else {
                fightBtn.textContent = '🌐 対戦スタート（両方が押すとバトル開始！）';
                fightBtn.className = 'w-full py-3 px-6 rounded-xl font-black text-sm sm:text-base tracking-wider bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white shadow-lg cursor-pointer border-2 border-amber-200 flex items-center justify-center gap-2';
            }
        }
        return;
    }

    setOpponentSelectBoxVisibility(gameMode === 'training');
    if (onBar) onBar.classList.add('hidden');

    const p1SelectHeader = document.getElementById('p1-select-header');
    if (p1SelectHeader) p1SelectHeader.textContent = '🟦 PLAYER 1（自分のキャラ）';

    if (fightBtn) {
        fightBtn.innerHTML = gameMode === 'training'
            ? '<span>🥋 TRAINING START（このキャラで練習開始！）</span>'
            : '<span>⚡ FIGHT START（このカードで試合開始！）⚡</span>';
        fightBtn.className = 'w-full py-3 px-6 rounded-xl font-black text-base sm:text-xl tracking-wider bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white shadow-[0_0_25px_rgba(239,68,68,0.75)] active:scale-95 transition-transform border-2 border-amber-200 flex items-center justify-center gap-2 cursor-pointer';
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
                const up = charUpgrades[id] || { atk: 1, hp: 1, mtr: 1 };
                const totalLv = up.atk + up.hp + up.mtr - 2;
                p1Role.textContent = meta.role + (gameMode !== 'vs' && totalLv > 1 ? ' ★Lv.' + totalLv : '');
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
            if (isPasscodeOnlyChar(id) && (gameMode === 'challenge' || gameMode === 'survival')) {
                p2Role.textContent = isSecretPassUnlocked ? '⚔️ 自機専用' : '🔑 SECRET';
                p2Role.className = 'text-[9px] font-bold text-zinc-500';
                p2Name.textContent = isSecretPassUnlocked ? meta.name : '？？？';
                p2Desc.textContent = '敵出現なし(自機専用)';
                p2Card.title = typeof getCharRumorHint === 'function' ? ('💬 噂：' + getCharRumorHint(id)) : '敵出現なし(自機専用)';
                p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-40 cursor-not-allowed';
            } else if (gameMode === 'challenge') {
                if (id === 'venus' || id === 'abyss' || id === 'helios') {
                    const isBosUnlocked = !!vsUnlocked[id];
                    if (isBosUnlocked) {
                        p2Role.textContent = id === 'helios' ? '☀️ 恒星(サバ限定)' : (id === 'abyss' ? '🕳️ 暗黒天体(サバ)' : '🪐 金星(サバ限定)');
                        p2Role.className = 'text-[9px] font-bold ' + meta.color;
                        p2Name.textContent = meta.name;
                        p2Desc.textContent = 'サバイバル限定';
                        p2Card.title = meta.desc;
                    } else {
                        p2Role.textContent = '🔒 SECRET';
                        p2Role.className = 'text-[9px] font-bold text-zinc-500';
                        p2Name.textContent = '？？？';
                        p2Desc.textContent = id === 'helios' ? 'サバイバル50戦目' : (id === 'abyss' ? 'サバイバル40戦目' : 'サバイバル30戦目');
                        p2Card.title = p2Desc.textContent;
                    }
                    p2Card.className = 'p-1.5 rounded-lg border-2 border-zinc-800 bg-zinc-950/80 text-left transition-all opacity-40 cursor-not-allowed';
                } else if (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(id)) {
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
                    const ladderIdx = CHALLENGE_LADDER.indexOf(id);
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
}

function syncSelectPreviewFighters() {
    player1 = new Fighter(selectedP1Id, true);
    player2 = new Fighter(gameMode === 'training' ? SMILE_DUMMY_ID : selectedP2Id, false);
    player1.x = 275;
    player2.x = 625;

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
        ? `${onlineRole === 'host' ? '1P(左): ' : '2P(右): '}${CHAR_DISPLAY_NAMES[myOnlineCharId] || '龍'} (${myOnlineMeta.shortLabel})`
        : `${CHAR_DISPLAY_NAMES[selectedP1Id]} (${p1Meta.shortLabel})`;
    if (p2Tag) p2Tag.textContent = `${CHAR_DISPLAY_NAMES[selectedP2Id]} (${p2Meta.shortLabel})`;
    if (gameMode === 'training' && !onlineActive) {
        if (p2Tag) p2Tag.textContent = SMILE_DUMMY_NAME;
        if (prevP2) prevP2.textContent = `DUMMY: ${SMILE_DUMMY_NAME}`;
        if (statComp) {
            statComp.textContent = '🥋 練習モード：KOなし・時間無制限・強化は反映されません（にこにこ人形が相手）';
            statComp.className = 'text-[10px] sm:text-[11px] font-bold text-emerald-300 whitespace-nowrap';
        }
    }
    if (prevP1) prevP1.textContent = `${onlineActive ? '1P' : 'P1'}: ${CHAR_DISPLAY_NAMES[selectedP1Id]}`;
    if (prevP2) prevP2.textContent = `${onlineActive ? '2P' : 'CPU'}: ${CHAR_DISPLAY_NAMES[selectedP2Id]}`;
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
        if (onlineActive) {
            const ruleLabel = onlineUseUpgrades ? '🔥ホスト設定：強化反映あり' : '⚖️ホスト設定：強化反映なし(公平)';
            statComp.textContent = `${ruleLabel} ｜ 1P(HP:${p1Stats.maxHp}/攻撃${Math.round(p1Stats.atkMult * 100)}%) vs 2P(HP:${p2Stats.maxHp}/攻撃${Math.round(p2Stats.atkMult * 100)}%)`;
            statComp.className = onlineUseUpgrades
                ? 'text-[10px] sm:text-xs font-black text-amber-300 whitespace-nowrap'
                : 'text-[10px] sm:text-xs font-bold text-sky-300 whitespace-nowrap';
        } else if (gameMode === 'vs') {
            statComp.textContent = `⚖️ フリー対戦（強化無効）：P1 (HP:${p1Stats.maxHp}/攻撃${Math.round(p1Stats.atkMult * 100)}%) vs CPU (HP:${p2Stats.maxHp}/攻撃${Math.round(p2Stats.atkMult * 100)}%)`;
            statComp.className = 'text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap';
        } else if (gameMode === 'challenge') {
            const unlockNote = (selectedP2Id === 'maou')
                ? '※魔王ラセツはサバイバル20連勝で解放'
                : (vsUnlocked[selectedP2Id] ? '🔓キャラ解放済' : '🔓勝利すればキャラ解放＆次ステージ開放！');
            statComp.textContent = `💪 P1(HP:${p1Stats.maxHp}/攻撃${Math.round(p1Stats.atkMult * 100)}%) vs 敵S${challengeStageIndex + 1}(HP:${p2Stats.maxHp}/攻撃${Math.round(p2Stats.atkMult * 100)}%/推奨Lv.${p2Stats.recLv}) ｜ ${unlockNote}`;
            statComp.className = 'text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap';
        } else {
            statComp.textContent = `🔥 P1強化有効 (HP:${p1Stats.maxHp}/攻撃${Math.round(p1Stats.atkMult * 100)}%) — 連勝ごとに敵のHPと攻撃力が上昇！`;
            statComp.className = 'text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap';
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
    clearIntrusionState();
    clearLockedPreviews();
    if (mode === 'challenge') challengeContinuesUsed = 0;

    if (!isOnlineActive()) {
        setOpponentSelectBoxVisibility(false);
        syncMoveLabelDictionaryForRole();
    }

    if (mode === 'challenge') {
        let latestReach = 0;
        for (let i = 0; i < CHALLENGE_LADDER.length; i++) {
            if (isChallengeStageSelectable(i)) latestReach = i;
        }
        if (!isChallengeStageSelectable(challengeStageIndex)) {
            challengeStageIndex = latestReach;
        }
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        selectedP2Id = CHALLENGE_LADDER[challengeStageIndex];
    } else if (mode === 'survival') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        const pool = getSurvivalAllowedPool();
        const isHiddenLocked = typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    } else if (mode === 'training') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
    } else {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        if (!isCharUnlockedForCurrentMode(selectedP2Id, false)) selectedP2Id = 'takeshi';
    }

    selectedStage = 'alley';
    openCharacterSelect();
}

function openCharacterSelect() {
    sfx.init();
    sfx.whoosh();
    gameState = 'select';
    sfx.stopBGM();
    clearIntrusionState();
    clearLockedPreviews();

    if (gameMode === 'challenge') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        selectedP2Id = CHALLENGE_LADDER[challengeStageIndex];
    } else if (gameMode === 'survival') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        const pool = getSurvivalAllowedPool();
        const isHiddenLocked = typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    } else if (gameMode === 'training') {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
    } else if (!isOnlineActive()) {
        if (!isCharUnlockedForCurrentMode(selectedP1Id, false)) selectedP1Id = 'ryuji';
        if (!isCharUnlockedForCurrentMode(selectedP2Id, false)) selectedP2Id = 'takeshi';
    }

    showTrainingUI(false);
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('char-select-screen').classList.remove('hidden');
    document.getElementById('controller-deck').classList.add('hidden');
    document.getElementById('btn-char-select-top').classList.add('hidden');
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
    resizeCanvas();
}

function backToSelect() {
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
        const isHiddenLocked = typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(selectedP2Id) && !(vsUnlocked[selectedP2Id] || challengeUnlocked[selectedP2Id]);
        if (!vsUnlocked[selectedP2Id] || isHiddenLocked || ['maou', 'venus', 'abyss', 'helios', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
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
    if (isPasscodeOnlyChar(charId) && !isSecretPassUnlocked) {
        sfx.block();
        setLockedPreview('p1', charId);
        showSecretToast(charId);
        return;
    }
    if (isOnlineActive()) {
        if (!isCharUnlockedOnMyDevice(charId)) {
            sfx.block();
            setLockedPreview('p1', charId);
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
        setLockedPreview('p1', charId);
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
    if (isPasscodeOnlyChar(charId) && (gameMode === 'challenge' || gameMode === 'survival' || !isSecretPassUnlocked)) {
        sfx.block();
        setLockedPreview('p2', charId);
        showSecretToast(charId);
        return;
    }
    if (gameMode === 'challenge') {
        if (charId === 'venus' || charId === 'abyss' || charId === 'helios') {
            sfx.block();
            if (!vsUnlocked[charId]) setLockedPreview('p2', charId);
            showSecretToast(charId);
            return;
        }
        if (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(charId)) {
            sfx.block();
            if (!(vsUnlocked[charId] || challengeUnlocked[charId])) setLockedPreview('p2', charId);
            showSecretToast(charId);
            return;
        }
        const ladderIdx = CHALLENGE_LADDER.indexOf(charId);
        if (ladderIdx !== -1) {
            selectChallengeStage(ladderIdx);
        } else {
            sfx.block();
        }
        return;
    }
    if (!isCharUnlockedForCurrentMode(charId, false)) {
        sfx.block();
        setLockedPreview('p2', charId);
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
    if (!isChallengeStageSelectable(stageIdx)) {
        sfx.block();
        const targetId = CHALLENGE_LADDER[stageIdx];
        if (targetId) setLockedPreview('p2', targetId);
        showSecretToast(targetId || null);
        return;
    }
    lockedPreviewP2 = null;
    challengeStageIndex = stageIdx;
    selectedP2Id = CHALLENGE_LADDER[challengeStageIndex];
    playCharSelectVoice(selectedP2Id);
    selectedStage = 'alley';
    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
    saveGameProgress();
}

function selectStage(st) {
    sfx.init();
    sfx.block();
    selectedStage = 'alley';
    ['alley', 'gym'].forEach(s => {
        const el = document.getElementById('stage-' + s);
        if (!el) return;
        el.className = (s === selectedStage)
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-black shadow cursor-pointer'
            : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-400 cursor-pointer';
    });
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
    guideOpen: false,
    confirmed: {},          // variant -> true（✓確認済み）
    log: null,              // 直近技リアルタイム表示 {name, variant, badge, hitDmg, comboHits, comboTotal, timer}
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

function trainingBeginSession() {
    trainingState.confirmed = {};
    trainingState.log = null;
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
        f.recoveryPenalty = 0; f.freezeTimer = 0; f.timeStopTimer = 0; f.zeroGravityTimer = 0;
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

function trainingOnHit(attacker, defender, dmg) {
    if (!isTrainingMode() || !attacker || !attacker.isP1) return;
    const lg = trainingState.log;
    if (!lg) return;
    lg.hitDmg = dmg;
    lg.comboHits = attacker.comboCount;
    lg.comboTotal = attacker.comboDamage;
    lg.timer = 260;
}

function updateTrainingMode() {
    if (!isTrainingMode() || gameState !== 'playing' || !player1 || !player2) return;
    const st = trainingState;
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

    const dIdle = (d.state === 'idle' || d.state === 'walk' || d.state === 'crouch') && (d.buriedTimer || 0) <= 0;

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
    const head = `<div class="font-black text-amber-300 text-[11px] mb-1">📋 ${CHAR_DISPLAY_NAMES[id] || id} の技＆コンボ（出すと ✓）</div>`;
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
    sfx.init();
    sfx.superFlash();
    if (sfx.bgmTrack === 0) sfx.bgmTrack = 1;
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
    if (gameMode === 'survival') survivalStreak = 0;

    player1 = new Fighter(selectedP1Id, true);
    player2 = new Fighter(gameMode === 'training' ? SMILE_DUMMY_ID : selectedP2Id, false);
    updateControllerMoveLabels(isOnlineActive() && onlineRole === 'guest' ? selectedP2Id : selectedP1Id);

    roundTimer = 99;
    particles = [];
    callouts = [];
    gameState = 'playing';
    bannerMessage = isOnlineActive()
        ? '🌐 ONLINE VS — FIGHT!!'
        : (gameMode === 'challenge'
            ? (intrusionState.active
                ? `🚨 WARNING!! 乱入戦：${CHAR_DISPLAY_NAMES[selectedP2Id] || selectedP2Id} — FIGHT!!`
                : `STAGE ${challengeStageIndex + 1} — FIGHT!!`)
            : (gameMode === 'survival' ? '🔥 SURVIVAL 第1戦 — FIGHT!!' : 'FREE VS — FIGHT!!'));
    bannerTimer = 85;
    if (gameMode === 'training') {
        bannerMessage = '🥋 TRAINING — にこにこ人形で技を試そう！';
        trainingBeginSession();
    } else {
        showTrainingUI(false);
    }

    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('char-select-screen').classList.add('hidden');
    document.getElementById('controller-deck').classList.remove('hidden');
    document.getElementById('btn-char-select-top').classList.remove('hidden');
    sfx.startBGM();
    resizeCanvas();
}

function startGame() {
    selectedStage = 'alley';
    if (isOnlineActive()) {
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
        const pool = getSurvivalAllowedPool();
        if (!vsUnlocked[selectedP2Id] || ['maou', 'venus', 'abyss', 'helios', ...SECRET_ONLY_IDS].includes(selectedP2Id)) {
            selectedP2Id = pool[Math.floor(Math.random() * pool.length)];
        }
    }

    launchMatchCore();
}

function returnToTitle() {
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
    updateTitleUnlockStatus();
    document.getElementById('title-screen').classList.remove('hidden');
    document.getElementById('char-select-screen').classList.add('hidden');
    document.getElementById('controller-deck').classList.add('hidden');
    document.getElementById('btn-char-select-top').classList.add('hidden');
    resizeCanvas();
}

function triggerAttack(type) {
    if (gameState !== 'playing') return;
    if (isOnlineActive()) {
        executeOnlineLocalAttack(type);
        return;
    }
    syncFighterDirectionalInputs(player1, keys, false);
    player1.startAttack(type);
}

function handleRoundEnd(roundWinner) {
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
    koSlowMoFrames = 36;
    hitStopFrames = Math.max(hitStopFrames, 6);
    shakeTime = Math.max(shakeTime, 24);
    shakeMag = Math.max(shakeMag, 16);
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#ffffff', 16);
    const koLoser = (roundWinner && roundWinner.isP1) ? player2 : player1;
    if (koLoser) {
        if (typeof spawnImpactRing === 'function') {
            spawnImpactRing(koLoser.x, koLoser.y - 95, '#ffffff', '#fde047', 165, 7, 22);
            spawnImpactRing(koLoser.x, koLoser.y - 95, '#ef4444', '#fb923c', 120, 5, 18);
        }
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('ko', koLoser.x, koLoser.y - 95, roundWinner ? roundWinner.facing : 1);
        }
        spawnHitSparks(koLoser.x, koLoser.y - 95, '#fde047', 22);
    }

    if (roundWinner.isP1 && player1.hp >= player1.maxHp) {
        lifetimeStats.perfectRounds++;
    }

    if (gameMode === 'survival') {
        const currentWave = survivalStreak + 1;
        const defeatedVenusInSurvival  = (roundWinner.isP1 && player2.id === 'venus'  && currentWave >= 30);
        const defeatedAbyssInSurvival  = (roundWinner.isP1 && player2.id === 'abyss'  && currentWave >= 40);
        const defeatedHeliosInSurvival = (roundWinner.isP1 && player2.id === 'helios' && currentWave >= 50);
        const prevBestStreak = bestSurvivalStreak;

        if (roundWinner.isP1) {
            survivalStreak++;
            lifetimeStats.totalWins++;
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

            setTimeout(() => {
                if (gameState === 'ko') startNextSurvivalOpponent();
            }, 2500);
        } else {
            lifetimeStats.totalMatches++;
            saveGameProgress();
            bannerMessage = `💀 サバイバル終了：記録 ${survivalStreak}連勝\n(最高:${bestSurvivalStreak}連勝 / 20連勝で魔王ラセツ解放)`;
            bannerTimer = 200;
            setTimeout(() => {
                if (gameState === 'ko') openCharacterSelect();
            }, 3400);
        }
        return;
    }

    if (roundWinner.isP1) {
        p1RoundWins++;
        if (!onlineActive) awardBP(40, 'ROUND WIN');
    } else {
        p2RoundWins++;
    }

    if (p1RoundWins >= 2 || p2RoundWins >= 2) {
        const matchWinner = p1RoundWins >= 2 ? player1 : player2;
        if (!onlineActive) {
            lifetimeStats.totalMatches++;
            if (matchWinner.isP1) lifetimeStats.totalWins++;
        } else {
            myReadyState = false;
            remoteReadyState = false;
            lastMatchLaunchTimestamp = 0;
            clearLaunchRetryTimers();
        }

        if (gameMode === 'challenge') {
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
                    awardBP(650, 'HIDDEN INTRUDER CLEAR');
                    if (typeof spawnCallout === 'function') {
                        spawnCallout(`🔓 隠しキャラ解放：${intrName}!!`, V_WIDTH / 2, 145, '#fde047');
                    }
                    bannerMessage = `🚨 乱入者撃破!! (+650BP)\n🔓『${intrName}』プレイアブル解放!!`;
                    bannerTimer = 220;
                    if (typeof checkTrophies === 'function') checkTrophies();
                    updateTitleUnlockStatus();
                    saveGameProgress();
                    setTimeout(() => {
                        if (gameState === 'ko') openCharacterSelect();
                    }, 3600);
                } else {
                    awardBP(40, 'INTRUSION BONUS');
                    bannerMessage = '💀 乱入者に敗北... コンティニュー可能！';
                    bannerTimer = 190;
                    setTimeout(() => {
                        if (gameState === 'ko' && intrusionState.active) openIntrusionContinueModal();
                    }, 1500);
                }
            } else if (matchWinner.isP1) {
                const defeatedCharId = CHALLENGE_LADDER[challengeStageIndex];
                const clearedStageIdx = challengeStageIndex;
                const unlockedName = CHAR_DISPLAY_NAMES[defeatedCharId] || defeatedCharId.toUpperCase();
                const curDiffRank = DIFF_RANK_MAP[cpuDifficulty] || 2;
                const curDiffMeta = DIFF_META_BY_RANK[curDiffRank];

                const prevStageRank = challengeStageBestDiff[clearedStageIdx] || 0;
                if (curDiffRank > prevStageRank) {
                    challengeStageBestDiff[clearedStageIdx] = curDiffRank;
                }

                if (defeatedCharId === 'maou') {
                    challengeBossCleared = true;
                    const prevFullRank = challengeFullClearBestDiff;
                    if (curDiffRank > prevFullRank) challengeFullClearBestDiff = curDiffRank;
                    const diffBonusBp = curDiffRank === 3 ? 800 : (curDiffRank === 2 ? 600 : 450);
                    awardBP(diffBonusBp, `FINAL BOSS (${curDiffMeta.label}) CLEAR`);
                    const bestMeta = DIFF_META_BY_RANK[challengeFullClearBestDiff];
                    bannerMessage = `👑 チャレンジ【${curDiffMeta.short}】全ステージ制覇!! (+${diffBonusBp}BP)\n(現在最高制覇記録：${bestMeta.short})`;
                } else {
                    const reqDiffRank = CHAR_UNLOCK_REQ_DIFF[defeatedCharId] || 1;
                    const stageBp = 180 + clearedStageIdx * 40 + (curDiffRank - 1) * 35;
                    awardBP(stageBp, `STAGE CLEAR (${curDiffMeta.label})`);

                    if (challengeStageIndex < CHALLENGE_LADDER.length - 1) {
                        challengeStageIndex++;
                    }
                    const bestStageMeta = DIFF_META_BY_RANK[challengeStageBestDiff[clearedStageIdx] || curDiffRank];

                    if (curDiffRank >= reqDiffRank) {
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
                    setTimeout(() => {
                        if (gameState === 'ko') openCharacterSelect();
                    }, 3600);
                }
            } else {
                challengeContinuesUsed++;
                awardBP(35, 'FIGHT BONUS');
                bannerMessage = `💀 敗北... (${p1RoundWins}-${p2RoundWins})\n💪道場でキャラを強化して再挑戦しよう！`;
                bannerTimer = 190;
                setTimeout(() => {
                    if (gameState === 'ko') openCharacterSelect();
                }, 3400);
            }
        } else {
            if (!onlineActive) {
                if (matchWinner.isP1) awardBP(100, 'VS MATCH WIN');
                else awardBP(25, 'VS BONUS');
            }
            bannerMessage = `🏆 ${matchWinner.name} MATCH WIN!!\n(${p1RoundWins} - ${p2RoundWins})`;
            bannerTimer = 190;
            setTimeout(() => {
                if (gameState === 'ko') {
                    if (isOnlineActive()) backToSelect();
                    else openCharacterSelect();
                }
            }, 3400);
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
    const keepHp = Math.min(player1.maxHp, player1.hp + Math.floor(player1.maxHp * 0.28));
    const keepMeter = player1.meter;

    const pool = getSurvivalAllowedPool();
    const nextWaveNumber = survivalStreak + 1;
    let nextCpuId;

    if (nextWaveNumber === 20) nextCpuId = 'maou';
    else if (nextWaveNumber === 30) nextCpuId = 'venus';
    else if (nextWaveNumber === 40) nextCpuId = 'abyss';
    else if (nextWaveNumber === 50) nextCpuId = 'helios';
    else nextCpuId = pool[Math.floor(Math.random() * pool.length)];

    selectedP2Id = nextCpuId;
    player1.reset(240, 1);
    player1.hp = keepHp;
    player1.displayHp = keepHp;
    player1.meter = keepMeter;
    player2 = new Fighter(selectedP2Id, false);
    player2.name = CHAR_DISPLAY_NAMES[selectedP2Id] || player2.name;

    updateControllerMoveLabels(player1.id);

    roundTimer = 99;
    particles = [];
    callouts = [];
    clearBattleFieldHazards();
    if (typeof resetVisualEffectsState === 'function') resetVisualEffectsState();
    gameState = 'playing';

    if (nextCpuId === 'helios') {
        bannerMessage = '☀️ 50戦目・究極恒星『ヘリオス』降臨!!\n撃破すればプレイアブル解放!!';
        bannerTimer = 160;
        sfx.heliosFlareSound();
    } else if (nextCpuId === 'abyss') {
        bannerMessage = '🕳️ 40戦目・暗黒天体『アビス』降臨!!\n撃破すればプレイアブル解放!!';
        bannerTimer = 150;
        sfx.abyssGravitySound();
    } else if (nextCpuId === 'venus') {
        bannerMessage = '🪐 30戦目・超強敵『ヴィーナス』降臨!!\n撃破すればプレイアブル解放!!';
        bannerTimer = 140;
        sfx.venusSound();
    } else if (nextCpuId === 'maou') {
        bannerMessage = '👹 20戦目・宿命の決戦『魔王ラセツ』降臨!!\n勝利すれば20連勝達成＆魔王解放!!';
        bannerTimer = 140;
        sfx.demonRoar();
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
    if (player1.state === 'hit' || player1.state === 'dizzy' || player1.state === 'ko') {
        player1.guardHold = false;
        player1.inputDown = false;
        player1.inputForward = false;
        player1.inputBack = false;
        return;
    }
    if (player1.timeStopTimer > 0 || player1.freezeTimer > 0 || player1.zeroGravityTimer > 0 || player1.buriedTimer > 0) return;

    const { effUp, effDown, effLeft, effRight } = syncFighterDirectionalInputs(player1, keys, false);

    if (player1.state === 'knockdown') {
        player1.guardHold = false;
        if (player1.inputBack) {
            player1.tryBackRoll(player2);
        }
        return;
    }
    if (player1.state === 'wakeup') {
        player1.guardHold = false;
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

    if (player1.state === 'attack') return;

    if (player1.guardStunTimer > 0) {
        player1.vx = 0;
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
        player1.vx = 0;
        return;
    }

    player1.guardHold = !!(player1.inputBack && player1.isGrounded && !effUp);

    const addonWalk = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.getWalkSpeed(player1.id, false) : null;
    let walkSpd = addonWalk !== null
        ? addonWalk
        : (player1.id === 'baby'
            ? 8.6
            : (player1.id === 'musashi'
                ? 7.4
                : (player1.id === 'dragon'
                    ? (player1.isFlying ? 7.4 : 6.2)
                    : (player1.id === 'bacteria' ? 5.8 : 6.4))));
    if ((player1.inkBlindTimer || 0) > 0) walkSpd *= 0.72;
    if (player1.id === 'traffic' && player1.trafficColor === 'green') walkSpd *= 1.35;
    if (player1.inputBack && player1.isGrounded) walkSpd *= 0.85;

    if (effUp && player1.isGrounded && player1.id !== 'dragon') {
        const addonJumpVy = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.getJumpVy(player1.id) : null;
        player1.vy = addonJumpVy !== null ? addonJumpVy : (player1.id === 'baby' ? -18.4 : -17.2);
        player1.state = 'jump';
        player1.guardHold = false;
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
            if (gameState === 'playing') triggerAttack(act);
            btn.classList.add('pressed');
            setTimeout(() => btn.classList.remove('pressed'), 105);
        };
        btn.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            const now = performance.now();
            lastTouchTime = now;
            if (now - (atkTouchCooldown[act] || 0) < 32) return;
            atkTouchCooldown[act] = now;
            fire();
        }, { passive: false });
        btn.addEventListener('mousedown', (e) => {
            if (performance.now() - lastTouchTime < 450) return;
            e.preventDefault();
            fire();
        });
    });

    window.addEventListener('blur', () => {
        dpadTouchId = null;
        dpadPointerId = null;
        applyDpadState({ up: false, down: false, left: false, right: false });
    });
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                dpadTouchId = null;
                dpadPointerId = null;
                applyDpadState({ up: false, down: false, left: false, right: false });
            }
        });
    }

    window.addEventListener('keydown', e => {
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
        if (gameState === 'playing' && !isOnlineActive() && !e.repeat) {
            const k = e.key.toLowerCase();
            if (k === 'j' || k === 'z') triggerAttack('light');
            if (k === 'k' || k === 'x') triggerAttack('heavy');
            if (k === 'l' || k === 'c') triggerAttack('special');
            if (k === 'u' || k === 'v' || e.key === ' ') triggerAttack('super');
        }
    });

    window.addEventListener('keyup', e => {
        if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = false;
        if (e.key === 'd' || e.key === 'ArrowRight') keys.right = false;
        if (e.key === 'w' || e.key === 'ArrowUp') keys.up = false;
        if (e.key === 's' || e.key === 'ArrowDown') keys.down = false;
    });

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
        sfx.init();
        sfx.bgmTrack = (sfx.bgmTrack + 1) % 4;
        updateBGMButtonLabel();
        if (sfx.bgmTrack === 0) sfx.stopBGM();
        else sfx.startBGM();
    });
    document.getElementById('btn-sound').addEventListener('click', e => {
        sfx.seEnabled = !sfx.seEnabled;
        e.currentTarget.textContent = sfx.seEnabled ? '🔊SE' : '🔇SE';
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

    const isKoSlowFrame = (gameState === 'ko' && koSlowMoFrames > 0);
    if (isKoSlowFrame) koSlowMoFrames--;

    if (superFreezeFrames > 0) {
        superFreezeFrames--;
    } else if (hitStopFrames > 0) {
        hitStopFrames--;
    } else if (!isKoSlowFrame || (koSlowMoFrames % 3 === 0)) {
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
    if (bannerTimer > 0) bannerTimer--;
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
            if (typeof drawCalloutsOnly === 'function') drawCalloutsOnly(ctx);
            else drawParticlesAndCallouts(ctx);

            if (screenFlashTimer > 0) {
                ctx.save();
                ctx.globalAlpha = Math.min(0.45, (screenFlashTimer / Math.max(1, screenFlashMax)) * 0.45);
                ctx.fillStyle = screenFlashColor || '#ffffff';
                ctx.fillRect(-30, -30, V_WIDTH + 60, V_HEIGHT + 60);
                ctx.restore();
            }

            drawHUD(ctx);
            drawCenterBanner(ctx);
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
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    let camX = 0;
    let camY = cameraBounceY || 0;
    if (shakeTime > 0) {
        camX += (Math.random() * 2 - 1) * shakeMag;
        camY += (Math.random() * 2 - 1) * shakeMag;
    }
    const superDark = superFreezeFrames > 0 ? 1 : 0;

    if (gameState === 'title') {
        drawAlleyStage(ctx, camX, camY, 0);
        drawTitlePhotoRecreation(ctx, frameCounter);
        ctx.restore();
        return;
    }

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
    }

    if (selectedStage === 'gym') drawGymStage(ctx, camX, camY, superDark);
    else drawAlleyStage(ctx, camX, camY, superDark);

    if (gameState === 'select') {
        const p1Preview = lockedPreviewP1 || player1;
        const p2Preview = lockedPreviewP2 || player2;
        p1Preview.animTime = frameCounter;
        p2Preview.animTime = frameCounter;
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

    if (screenFlashTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, (screenFlashTimer / Math.max(1, screenFlashMax)) * 0.45);
        ctx.fillStyle = screenFlashColor || '#ffffff';
        ctx.fillRect(-30, -30, V_WIDTH + 60, V_HEIGHT + 60);
        ctx.restore();
    }

    if (!activeCloseup2d) {
        drawHUD(ctx);
        drawCenterBanner(ctx);
    }

    ctx.restore();

    if (isOnlineActive()) {
        enforceMyControlPanelDOM();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    cpuDifficulty = 'normal';
    selectedStage = 'alley';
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
    resizeCanvas();
    setupControls();
    bindOnlinePadEvents();
    setTimeout(resizeCanvas, 60);
    gameLoop();
});
