'use strict';

if (typeof window.Peer === 'undefined') {
    const fallbackScript = document.createElement('script');
    fallbackScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js';
    document.head.appendChild(fallbackScript);
}

const ROOM_PREFIX = 'rojiura-brawl-v30-room-';
const ALLOWED_PACKET_TYPES = [
    'hello', 'rule_sync', 'char_select', 'ready_sync', 'launch_match',
    'pad', 'attack', 'backroll', 'p2_sync', 'match_state', 'hit_sync', 'round_end_sync',
    'round_next', 'rematch', 'bye'
];
const ALLOWED_MOVES = ['light', 'heavy', 'special', 'super'];
const ALLOWED_VARIANTS = (typeof ALL_MOVE_VARIANTS !== 'undefined')
    ? ALL_MOVE_VARIANTS
    : ['light', 'light2', 'light3', 'comboHeavy', 'heavy', 'fwdHeavy', 'lowLight', 'lowHeavy', 'airLight', 'airHeavy', 'wakeupAtk', 'special', 'super'];
const ALLOWED_AURAS = ['none', 'blue', 'emerald', 'purple', 'crimson', 'gold'];
const ALLOWED_STATES = ['idle', 'walk', 'jump', 'crouch', 'attack', 'hit', 'ko', 'dizzy', 'knockdown', 'wakeup'];
const ALLOWED_HIT_RESULTS = ['hit', 'knockdown', 'guard', 'just_guard', 'crush'];
const ALLOWED_WAKEUP_TYPES = ['stand', 'roll'];

let isOnlineMode = false;
let onlineRole = null; // 'host' (1P・左側) | 'guest' (2P・右側)
let onlineRoomCode = '';
let onlineUseUpgrades = false;
let peerInstance = null;
let peerConn = null;
let onlineConnected = false;
let selectSyncInterval = null;
let launchRetryTimers = [];

let myOnlineCharId = 'ryuji';
let remotePeerCharId = 'takeshi';
let remotePeerUpgrades = { atk: 1, hp: 1, mtr: 1 };
let remotePeerAuraId = 'none';
let myReadyState = false;
let remoteReadyState = false;

let lastMatchLaunchTimestamp = 0;
let wasInSelectScreenLastFrame = false;

let myLocalPad = { left: false, right: false, up: false, down: false };
let remoteOnlinePad = { left: false, right: false, up: false, down: false };
let lastSentPad = { left: false, right: false, up: false, down: false };

let isExecutingRemoteAttack = false;
let isReroutingGuestAttack = false;
let isApplyingRemoteRoundEnd = false;
let isHandlingRematchPacket = false;
let onlinePadEventsBound = false;

function isOnlineActive() {
    return !!(isOnlineMode && onlineConnected);
}

function isCurrentlyInMatchLaunchCooldown() {
    return (performance.now() - lastMatchLaunchTimestamp) < 1200;
}

function isSelectScreenVisibleNow() {
    const cs = document.getElementById('char-select-screen');
    return !!(cs && !cs.classList.contains('hidden'));
}

function clampNumber(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
}

function clampInt(val, min, max, fallback) {
    return Math.round(clampNumber(val, min, max, fallback));
}

function sanitizeUpgrades(rawUpg) {
    if (!rawUpg || typeof rawUpg !== 'object') return { atk: 1, hp: 1, mtr: 1 };
    return {
        atk: clampInt(rawUpg.atk, 1, MAX_UPG_LV, 1),
        hp:  clampInt(rawUpg.hp,  1, MAX_UPG_LV, 1),
        mtr: clampInt(rawUpg.mtr, 1, MAX_UPG_LV, 1)
    };
}

function sanitizeSafePosition(f, defaultX) {
    if (!f || typeof f !== 'object') return null;
    const st = String(f.state || 'idle');
    const av = f.attackVariant ? String(f.attackVariant) : '';
    const wt = f.wakeupType ? String(f.wakeupType) : '';
    return {
        x: clampNumber(f.x, STAGE_LEFT, STAGE_RIGHT, defaultX || 240),
        y: clampNumber(f.y, -500, GROUND_Y, GROUND_Y),
        vx: clampNumber(f.vx, -40, 40, 0),
        vy: clampNumber(f.vy, -40, 40, 0),
        facing: f.facing === -1 ? -1 : 1,
        hp: clampNumber(f.hp, 0, 25000, 1000),
        maxHp: clampNumber(f.maxHp, 100, 25000, 1000),
        meter: clampNumber(f.meter, 0, 100, 0),
        state: ALLOWED_STATES.includes(st) ? st : 'idle',
        isBlocking: !!f.isBlocking,
        guardHold: !!(f.guardHold !== undefined ? f.guardHold : f.isBlocking),
        attackVariant: ALLOWED_VARIANTS.includes(av) ? av : null,
        wakeupType: ALLOWED_WAKEUP_TYPES.includes(wt) ? wt : null,
        invincibleTimer: clampInt(f.invincibleTimer, 0, 120, 0),
        knockdownTimer: clampInt(f.knockdownTimer, 0, 120, 0),
        wakeupTimer: clampInt(f.wakeupTimer, 0, 60, 0)
    };
}

function sanitizePacket(rawInput) {
    let raw = rawInput;
    if (typeof rawInput === 'string') {
        try { raw = JSON.parse(rawInput); } catch (e) { return null; }
    }
    if (!raw || typeof raw !== 'object') return null;
    const type = String(raw.type || '');
    if (!ALLOWED_PACKET_TYPES.includes(type)) return null;

    const clean = { type };

    if (type === 'hello' || type === 'char_select' || type === 'ready_sync' || type === 'launch_match') {
        const cid = String(raw.charId || 'ryuji');
        clean.charId = ALL_CHAR_IDS.includes(cid) ? cid : 'ryuji';
        const p1c = String(raw.p1CharId || 'ryuji');
        const p2c = String(raw.p2CharId || 'takeshi');
        clean.p1CharId = ALL_CHAR_IDS.includes(p1c) ? p1c : 'ryuji';
        clean.p2CharId = ALL_CHAR_IDS.includes(p2c) ? p2c : 'takeshi';
        clean.upgrades = sanitizeUpgrades(raw.upgrades);
        const aid = String(raw.auraId || 'none');
        clean.auraId = ALLOWED_AURAS.includes(aid) ? aid : 'none';
        clean.useUpgrades = !!raw.useUpgrades;
        clean.ready = !!raw.ready;
    } else if (type === 'rule_sync') {
        clean.useUpgrades = !!raw.useUpgrades;
    } else if (type === 'pad') {
        clean.left  = !!raw.left;
        clean.right = !!raw.right;
        clean.up    = !!raw.up;
        clean.down  = !!raw.down;
    } else if (type === 'attack') {
        const mv = String(raw.moveType || 'light');
        if (!ALLOWED_MOVES.includes(mv)) return null;
        clean.moveType = mv;
        const vr = String(raw.variant || mv);
        clean.variant = (ALLOWED_VARIANTS.includes(vr) && getMoveVariantBaseType(vr) === mv) ? vr : mv;
    } else if (type === 'backroll') {
        clean.awayDir = raw.awayDir === -1 ? -1 : 1;
    } else if (type === 'p2_sync') {
        const pos = sanitizeSafePosition(raw.fighter, 720);
        if (!pos) return null;
        clean.fighter = pos;
    } else if (type === 'match_state') {
        const p1Pos = sanitizeSafePosition(raw.p1, 240);
        const p2Pos = sanitizeSafePosition(raw.p2, 720);
        if (!p1Pos || !p2Pos) return null;
        clean.roundTimer = clampInt(raw.roundTimer, 0, 99, 99);
        clean.currentRound = clampInt(raw.currentRound, 1, 9, 1);
        clean.p1Wins = clampInt(raw.p1Wins, 0, 5, 0);
        clean.p2Wins = clampInt(raw.p2Wins, 0, 5, 0);
        clean.p1 = p1Pos;
        clean.p2 = p2Pos;
    } else if (type === 'hit_sync') {
        clean.targetIsP1 = !!raw.targetIsP1;
        clean.hp = clampNumber(raw.hp, 0, 25000, 1000);
        clean.attackerMeter = clampNumber(raw.attackerMeter, 0, 100, 0);
        clean.defenderMeter = clampNumber(raw.defenderMeter, 0, 100, 0);
        clean.vx = clampNumber(raw.vx, -40, 40, 0);
        clean.vy = clampNumber(raw.vy, -40, 40, 0);
        clean.stateTimer = clampInt(raw.stateTimer, 0, 150, 18);
        const hr = String(raw.hitResult || 'hit');
        clean.hitResult = ALLOWED_HIT_RESULTS.includes(hr) ? hr : 'hit';
        clean.attackerStagger = clampInt(raw.attackerStagger, 0, 60, 0);
    } else if (type === 'round_end_sync') {
        clean.winnerIsP1 = !!raw.winnerIsP1;
        clean.p1Hp = clampNumber(raw.p1Hp, 0, 25000, 0);
        clean.p2Hp = clampNumber(raw.p2Hp, 0, 25000, 0);
    }
    return clean;
}

function sendOnlinePacket(payload) {
    if (!peerConn || !onlineConnected) return;
    try {
        peerConn.send(JSON.stringify(payload));
    } catch (e) {}
}

function sendOnlineHitSync(attacker, defender, stateTimer, hitResult = 'hit') {
    if (!isOnlineActive() || !attacker || !defender) return;
    const isMyAttack = (onlineRole === 'host' && attacker.isP1) || (onlineRole === 'guest' && !attacker.isP1);
    const isMyJustGuard = (hitResult === 'just_guard') && ((onlineRole === 'host' && defender.isP1) || (onlineRole === 'guest' && !defender.isP1));
    if (!isMyAttack && !isMyJustGuard) return;
    sendOnlinePacket({
        type: 'hit_sync',
        targetIsP1: !!defender.isP1,
        hp: Math.round(defender.hp),
        attackerMeter: Math.round(attacker.meter * 10) / 10,
        defenderMeter: Math.round(defender.meter * 10) / 10,
        vx: Math.round(defender.vx * 10) / 10,
        vy: Math.round(defender.vy * 10) / 10,
        stateTimer: stateTimer || 18,
        hitResult,
        attackerStagger: hitResult === 'just_guard' ? JUST_GUARD_STAGGER : 0
    });
}

function generateSecure6DigitCode() {
    if (window.crypto && window.crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return String(100000 + (arr[0] % 900000));
    }
    return String(Math.floor(100000 + Math.random() * 900000));
}

function isCharUnlockedOnMyDevice(charId) {
    if (isPasscodeOnlyChar(charId)) return !!isSecretPassUnlocked;
    return !!(vsUnlocked[charId] || challengeUnlocked[charId]);
}

function syncMoveLabelDictionaryForRole() {
    if (isOnlineActive()) {
        let myId = ALL_CHAR_IDS.includes(myOnlineCharId) ? myOnlineCharId : 'ryuji';
        if (onlineRole === 'guest' && typeof player2 !== 'undefined' && player2 && ALL_CHAR_IDS.includes(player2.id)) {
            myId = player2.id;
        } else if (onlineRole === 'host' && typeof player1 !== 'undefined' && player1 && ALL_CHAR_IDS.includes(player1.id)) {
            myId = player1.id;
        }
        const myLabels = SAVED_CHAR_MOVE_LABELS[myId];
        if (myLabels) {
            ALL_CHAR_IDS.forEach(id => {
                CHAR_MOVE_BUTTON_LABELS[id] = {
                    light:   myLabels.light,
                    heavy:   myLabels.heavy,
                    special: myLabels.special
                };
            });
        }
    } else {
        ALL_CHAR_IDS.forEach(id => {
            if (SAVED_CHAR_MOVE_LABELS[id]) {
                CHAR_MOVE_BUTTON_LABELS[id] = {
                    light:   SAVED_CHAR_MOVE_LABELS[id].light,
                    heavy:   SAVED_CHAR_MOVE_LABELS[id].heavy,
                    special: SAVED_CHAR_MOVE_LABELS[id].special
                };
            }
        });
    }
}

function enforceMyControlPanelDOM() {
    if (!isOnlineActive()) return;

    const inSelectNow = isSelectScreenVisibleNow();
    if (inSelectNow && !wasInSelectScreenLastFrame) {
        lastMatchLaunchTimestamp = 0;
        myReadyState = false;
        remoteReadyState = false;
        clearLaunchRetryTimers();
        startSelectHeartbeat();
        if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
    }
    wasInSelectScreenLastFrame = inSelectNow;

    syncMoveLabelDictionaryForRole();

    const myFighter = (onlineRole === 'host') ? player1 : player2;
    const myCharId = (myFighter && ALL_CHAR_IDS.includes(myFighter.id)) ? myFighter.id : myOnlineCharId;
    const myLabels = SAVED_CHAR_MOVE_LABELS[myCharId];

    const lblLight = document.getElementById('label-light');
    const lblHeavy = document.getElementById('label-heavy');
    const lblSpec = document.getElementById('special-cd-label');
    if (myLabels && myFighter) {
        if (lblLight && myFighter.infectedSealedMove !== 'light') lblLight.textContent = myLabels.light;
        if (lblHeavy && myFighter.infectedSealedMove !== 'heavy') lblHeavy.textContent = myLabels.heavy;
        if (lblSpec && myFighter.breakCooldown <= 0 && myFighter.infectedSealedMove !== 'special') {
            lblSpec.textContent = myLabels.special;
        }
    }

    const superBtn = document.getElementById('btn-super');
    const superTxt = document.getElementById('super-status-text');
    if (superBtn && myFighter) {
        const pct = Math.floor(Math.max(0, Math.min(100, Number(myFighter.meter) || 0)));
        const superSealed = (myFighter.infectionTimer || 0) > 0 && myFighter.infectedSealedMove === 'super';
        const canSuper = (pct >= 100 && !superSealed);
        superBtn.classList.toggle('super-ready', canSuper);
        superBtn.classList.toggle('opacity-75', !canSuper);
        if (superTxt) {
            superTxt.textContent = superSealed ? '🦠感染封印中!' : `${pct}%`;
        }
    }
}

function detectClickedAttackMoveType(targetEl) {
    if (!targetEl || !targetEl.closest) return null;
    const deck = document.getElementById('controller-deck');
    if (!deck || !deck.contains(targetEl)) return null;

    if (targetEl.closest('#btn-super'))   return 'super';
    if (targetEl.closest('#btn-special')) return 'special';
    if (targetEl.closest('#btn-heavy'))   return 'heavy';
    if (targetEl.closest('#btn-light'))   return 'light';
    return null;
}

function bindOnlinePadEvents() {
    if (onlinePadEventsBound) return;
    onlinePadEventsBound = true;

    const btnMap = [
        { id: 'btn-left',  key: 'left' },
        { id: 'btn-right', key: 'right' },
        { id: 'btn-up',    key: 'up' },
        { id: 'btn-down',  key: 'down' }
    ];
    btnMap.forEach(item => {
        const el = document.getElementById(item.id);
        if (!el) return;
        const setPress = (val) => { myLocalPad[item.key] = val; };
        el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && window.__dpadTouchManaged) return; setPress(true); });
        el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch' && window.__dpadTouchManaged) return; setPress(false); });
        el.addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch' && window.__dpadTouchManaged) return; setPress(false); });
        el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch' && window.__dpadTouchManaged) return; setPress(false); });
        el.addEventListener('touchstart', () => { if (!window.__dpadTouchManaged) setPress(true); }, { passive: true });
        el.addEventListener('touchend', () => { if (!window.__dpadTouchManaged) setPress(false); }, { passive: true });
        el.addEventListener('touchcancel', () => { if (!window.__dpadTouchManaged) setPress(false); }, { passive: true });
        el.addEventListener('mousedown', () => { if (!window.__dpadTouchManaged) setPress(true); });
        el.addEventListener('mouseup', () => { if (!window.__dpadTouchManaged) setPress(false); });
    });

    let lastPointerOrTouchTime = 0;
    let lastAtkEventTime = 0;
    let lastAtkMoveType = '';
    const globalAttackInterceptor = (e) => {
        if (!isOnlineActive() || gameState !== 'playing') return;
        const mType = detectClickedAttackMoveType(e.target);
        if (!mType) return;

        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();

        const now = performance.now();
        if (e.type === 'pointerdown' || e.type === 'touchstart') {
            lastPointerOrTouchTime = now;
            if (now - lastAtkEventTime < 40 && mType === lastAtkMoveType) return;
        } else {
            // touch/pointer直後の合成 mousedown / click を抑止
            if (now - lastPointerOrTouchTime < 400) return;
            if (now - lastAtkEventTime < 40 && mType === lastAtkMoveType) return;
        }
        lastAtkEventTime = now;
        lastAtkMoveType = mType;

        executeOnlineLocalAttack(mType);
    };

    window.addEventListener('pointerdown', globalAttackInterceptor, { capture: true, passive: false });
    window.addEventListener('touchstart',  globalAttackInterceptor, { capture: true, passive: false });
    window.addEventListener('mousedown',   globalAttackInterceptor, { capture: true, passive: false });
    window.addEventListener('click',       globalAttackInterceptor, { capture: true, passive: false });

    window.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') myLocalPad.left  = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') myLocalPad.right = true;
        if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') myLocalPad.up    = true;
        if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') myLocalPad.down  = true;

        if (isOnlineActive() && gameState === 'playing' && !e.repeat) {
            const k = e.key.toLowerCase();
            if (k === 'j' || k === 'z') {
                e.stopImmediatePropagation();
                executeOnlineLocalAttack('light');
            } else if (k === 'k' || k === 'x') {
                e.stopImmediatePropagation();
                executeOnlineLocalAttack('heavy');
            } else if (k === 'l' || k === 'c') {
                e.stopImmediatePropagation();
                executeOnlineLocalAttack('special');
            } else if (k === 'u' || k === 'i' || k === 'v' || k === ' ' || e.key === 'Enter') {
                e.stopImmediatePropagation();
                executeOnlineLocalAttack('super');
            }
        }
    }, true);

    window.addEventListener('keyup', e => {
        if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') myLocalPad.left  = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') myLocalPad.right = false;
        if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') myLocalPad.up    = false;
        if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') myLocalPad.down  = false;
    }, true);
}

function performMoveOnFighter(targetF, moveType, variantHint = null, isRemoteForced = false) {
    if (!targetF || targetF.hp <= 0 || gameState !== 'playing') return false;
    if ((targetF.timeStopTimer || 0) > 0 || (targetF.freezeTimer || 0) > 0 || (targetF.zeroGravityTimer || 0) > 0 || (targetF.buriedTimer || 0) > 0) return false;
    if (targetF.state === 'hit' || targetF.state === 'ko' || targetF.state === 'dizzy') return false;

    if (moveType === 'super') {
        if ((targetF.infectionTimer || 0) > 0 && targetF.infectedSealedMove === 'super') {
            sfx.block();
            return false;
        }
        if (targetF.state === 'knockdown' || targetF.state === 'wakeup') return false;
        if (targetF.state === 'attack' && targetF.attackType === 'super') return false;
        if (targetF.state === 'attack') {
            targetF.state = 'idle';
            targetF.attackFrame = 0;
        }
        targetF.meter = 100;
        let ok = targetF._executeAttackCore('super', 'super', isRemoteForced);
        if (!ok) {
            targetF.state = 'attack';
            targetF.attackType = 'super';
            targetF.attackVariant = 'super';
            targetF.attackFrame = 0;
            targetF.hasHit = false;
            sfx.superFlash();
            triggerSuperFreeze(targetF);
            ok = true;
        }
        targetF.meter = 0;
        return ok;
    }
    return targetF._executeAttackCore(moveType, variantHint, isRemoteForced);
}

function executeOnlineLocalAttack(moveType) {
    if (!isOnlineActive() || gameState !== 'playing') return;
    sfx.init();
    const myFighter = (onlineRole === 'host') ? player1 : player2;
    if (!myFighter || myFighter.hp <= 0) return;

    if (moveType === 'super') {
        if ((Number(myFighter.meter) || 0) < 99.5 || ((myFighter.infectionTimer || 0) > 0 && myFighter.infectedSealedMove === 'super')) {
            sfx.block();
            return;
        }
    }

    syncFighterDirectionalInputs(myFighter, myLocalPad, true);

    isExecutingRemoteAttack = true;
    let started = false;
    try {
        started = performMoveOnFighter(myFighter, moveType, null, false);
    } finally {
        isExecutingRemoteAttack = false;
    }

    if (started) {
        sendOnlinePacket({ type: 'attack', moveType, variant: myFighter.attackVariant || moveType });
        enforceMyControlPanelDOM();
    }
}

function handleOnlineStartAttack(fighter, type, variantHint = null) {
    if (isExecutingRemoteAttack) {
        return fighter._executeAttackCore(type, variantHint, false);
    }

    if (onlineRole === 'guest' && fighter.isP1) {
        if (!isReroutingGuestAttack) {
            isReroutingGuestAttack = true;
            try {
                executeOnlineLocalAttack(type);
            } finally {
                isReroutingGuestAttack = false;
            }
        }
        return false;
    }

    const isMyAssignedFighter = (onlineRole === 'host' && fighter.isP1) || (onlineRole === 'guest' && !fighter.isP1);
    if (isMyAssignedFighter) {
        syncFighterDirectionalInputs(fighter, myLocalPad, true);
        isExecutingRemoteAttack = true;
        let ok = false;
        try {
            ok = performMoveOnFighter(fighter, type, variantHint, false);
        } finally {
            isExecutingRemoteAttack = false;
        }
        if (ok) {
            sendOnlinePacket({ type: 'attack', moveType: type, variant: fighter.attackVariant || type });
        }
        return ok;
    }

    return false;
}

function setOpponentSelectBoxVisibility(hideOpponentBox) {
    const p2Box = document.getElementById('p2-select-box');
    if (p2Box) {
        p2Box.classList.toggle('hidden', !!hideOpponentBox);
    }
}

function setLobbyStatusText(text, colorCls) {
    const el = document.getElementById('online-lobby-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'text-center text-xs font-bold min-h-[20px] ' + (colorCls || 'text-amber-300');
}

function setOnlineUpgradeRule(useUpg) {
    if (isOnlineActive() && onlineRole !== 'host') return;
    sfx.init();
    sfx.block();
    onlineUseUpgrades = !!useUpg;
    updateOnlineRuleButtonsUI();
    if (onlineConnected && onlineRole === 'host') {
        sendOnlinePacket({ type: 'rule_sync', useUpgrades: onlineUseUpgrades });
        if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
        if (typeof syncSelectPreviewFighters === 'function') syncSelectPreviewFighters();
    }
}

function toggleOnlineUpgradeRule() {
    if (onlineRole !== 'host') return;
    setOnlineUpgradeRule(!onlineUseUpgrades);
}

function updateOnlineRuleButtonsUI() {
    const fairBtn = document.getElementById('lobby-rule-fair');
    const upgBtn  = document.getElementById('lobby-rule-upg');
    if (fairBtn && upgBtn) {
        if (!onlineUseUpgrades) {
            fairBtn.className = 'py-1.5 px-2 rounded-xl font-black text-xs border-2 border-emerald-400 bg-emerald-950/80 text-emerald-200 cursor-pointer';
            upgBtn.className  = 'py-1.5 px-2 rounded-xl font-bold text-xs border-2 border-zinc-700 bg-zinc-900 text-zinc-400 cursor-pointer';
        } else {
            fairBtn.className = 'py-1.5 px-2 rounded-xl font-bold text-xs border-2 border-zinc-700 bg-zinc-900 text-zinc-400 cursor-pointer';
            upgBtn.className  = 'py-1.5 px-2 rounded-xl font-black text-xs border-2 border-amber-400 bg-amber-950/80 text-amber-200 cursor-pointer';
        }
    }

    const barRuleBtn = document.getElementById('online-bar-rule-btn');
    const guestNotice = document.getElementById('online-rule-guest-notice');
    if (!barRuleBtn || !guestNotice) return;

    if (onlineRole === 'host') {
        guestNotice.classList.add('hidden');
        barRuleBtn.classList.remove('hidden');
        if (onlineUseUpgrades) {
            barRuleBtn.textContent = '👑 ホスト設定中：【🔥 強化反映あり（育成Lv＆オーラ有効）】 ➔ タップで「強化なし」へ切替';
            barRuleBtn.className = 'w-full py-1 px-3 rounded-lg border-2 border-amber-400 bg-amber-950/90 hover:bg-amber-900 text-amber-200 font-black text-[11px] sm:text-xs cursor-pointer shadow';
        } else {
            barRuleBtn.textContent = '👑 ホスト設定中：【⚖️ 強化反映なし（標準ステータス・公平対戦）】 ➔ タップで「強化あり」へ切替';
            barRuleBtn.className = 'w-full py-1 px-3 rounded-lg border-2 border-sky-400 bg-sky-950/90 hover:bg-sky-900 text-sky-200 font-black text-[11px] sm:text-xs cursor-pointer shadow';
        }
    } else {
        barRuleBtn.classList.add('hidden');
        guestNotice.classList.remove('hidden');
        if (onlineUseUpgrades) {
            guestNotice.textContent = '📢 ホスト設定ルール：【🔥 強化反映あり（お互いの道場強化Lv＆闘気オーラが反映されます）】';
            guestNotice.className = 'w-full py-1 px-2.5 rounded-lg border-2 border-amber-400 bg-amber-950/90 text-amber-200 text-center font-black text-[11px] sm:text-xs shadow';
        } else {
            guestNotice.textContent = '📢 ホスト設定ルール：【⚖️ 強化反映なし（強化は無効・標準ステータスでの公平対戦です）】';
            guestNotice.className = 'w-full py-1 px-2.5 rounded-lg border-2 border-sky-400 bg-sky-950/90 text-sky-200 text-center font-black text-[11px] sm:text-xs shadow';
        }
    }
}

function openOnlineLobbyModal() {
    if (typeof gameMode !== 'undefined' && gameMode === 'training') gameMode = 'vs';
    sfx.init();
    sfx.block();
    bindOnlinePadEvents();
    updateOnlineRuleButtonsUI();
    const modal = document.getElementById('online-lobby-modal');
    if (modal) modal.classList.remove('hidden');
}

function copyOnlineRoomCode() {
    if (!onlineRoomCode) return;
    const onCopied = () => {
        setLobbyStatusText('📋 ルーム番号「' + onlineRoomCode + '」をコピーしました！友人の入室を待っています...', 'text-emerald-300');
    };
    const fallbackCopy = () => {
        try {
            const ta = document.createElement('textarea');
            ta.value = onlineRoomCode;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            onCopied();
        } catch (err) {
            setLobbyStatusText('📋 ルーム番号は「' + onlineRoomCode + '」です（手動で共有してください）', 'text-amber-300');
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(onlineRoomCode).then(onCopied).catch(fallbackCopy);
    } else {
        fallbackCopy();
    }
}

function clearLaunchRetryTimers() {
    while (launchRetryTimers.length > 0) {
        clearTimeout(launchRetryTimers.pop());
    }
}

function stopSelectHeartbeat() {
    if (selectSyncInterval) {
        clearInterval(selectSyncInterval);
        selectSyncInterval = null;
    }
}

function startSelectHeartbeat() {
    stopSelectHeartbeat();
    selectSyncInterval = setInterval(() => {
        if (isOnlineActive() && isSelectScreenVisibleNow() && !isCurrentlyInMatchLaunchCooldown()) {
            sendOnlinePacket(getMyCharPacket('char_select', myReadyState));
            checkAndTriggerBothReadyLaunch(false);
        }
    }, 300);
}

function cleanupPeerConnection() {
    stopSelectHeartbeat();
    clearLaunchRetryTimers();
    onlineConnected = false;
    isOnlineMode = false;
    onlineRole = null;
    onlineRoomCode = '';
    myReadyState = false;
    remoteReadyState = false;
    lastMatchLaunchTimestamp = 0;
    wasInSelectScreenLastFrame = false;
    myLocalPad = { left: false, right: false, up: false, down: false };
    remoteOnlinePad = { left: false, right: false, up: false, down: false };
    syncMoveLabelDictionaryForRole();
    if (peerConn) {
        try { peerConn.close(); } catch (e) {}
        peerConn = null;
    }
    if (peerInstance) {
        try { peerInstance.destroy(); } catch (e) {}
        peerInstance = null;
    }
    setOpponentSelectBoxVisibility(false);
    const onBar = document.getElementById('online-select-bar');
    if (onBar) onBar.classList.add('hidden');
    const discBtn = document.getElementById('btn-online-battle-disconnect');
    if (discBtn) discBtn.classList.add('hidden');
    const hostBox = document.getElementById('host-room-box');
    if (hostBox) hostBox.classList.add('hidden');
}

function disconnectOnlineAndExit() {
    sfx.init();
    sfx.block();
    if (peerConn && onlineConnected) {
        sendOnlinePacket({ type: 'bye' });
    }
    cleanupPeerConnection();
    const modal = document.getElementById('online-lobby-modal');
    if (modal) modal.classList.add('hidden');
    if (typeof returnToTitle === 'function') returnToTitle();
}

function createOnlineRoom() {
    sfx.init();
    sfx.superFlash();
    if (typeof window.Peer === 'undefined') {
        setLobbyStatusText('⚠️ 通信ライブラリの読み込み中です。2秒後にもう一度押してください。', 'text-rose-400');
        return;
    }
    cleanupPeerConnection();
    onlineRole = 'host';
    onlineRoomCode = generateSecure6DigitCode();
    const fullPeerId = ROOM_PREFIX + onlineRoomCode;

    const hostBox = document.getElementById('host-room-box');
    const codeDisp = document.getElementById('host-room-code-display');
    if (hostBox && codeDisp) {
        hostBox.classList.remove('hidden');
        codeDisp.textContent = onlineRoomCode;
    }
    setLobbyStatusText('⏳ 部屋を作成中...（番号: ' + onlineRoomCode + '）', 'text-amber-300');

    peerInstance = new Peer(fullPeerId, { debug: 0 });
    peerInstance.on('open', () => {
        setLobbyStatusText('🟢 待機中！友人が「' + onlineRoomCode + '」を入力すると自動でキャラ選択へ進みます', 'text-emerald-300');
    });
    peerInstance.on('connection', conn => {
        if (peerConn) {
            conn.close();
            return;
        }
        peerConn = conn;
        setupDataConnectionHandlers(conn);
    });
    peerInstance.on('error', err => {
        if (err && err.type === 'unavailable-id') {
            createOnlineRoom();
            return;
        }
        setLobbyStatusText('❌ 通信エラーが発生しました。もう一度部屋を作り直してください。', 'text-rose-400');
    });
}

function joinOnlineRoom() {
    sfx.init();
    sfx.superFlash();
    if (typeof window.Peer === 'undefined') {
        setLobbyStatusText('⚠️ 通信ライブラリの読み込み中です。2秒後にもう一度押してください。', 'text-rose-400');
        return;
    }
    const inputEl = document.getElementById('guest-room-input');
    const code = inputEl ? String(inputEl.value || '').replace(/[^0-9]/g, '') : '';
    if (code.length !== 6) {
        sfx.hitLight();
        setLobbyStatusText('⚠️ 6桁の数字ルーム番号を正しく入力してください', 'text-rose-400');
        return;
    }

    cleanupPeerConnection();
    onlineRole = 'guest';
    onlineRoomCode = code;
    setLobbyStatusText('⏳ ルーム「' + code + '」へ接続しています...', 'text-sky-300');

    peerInstance = new Peer({ debug: 0 });
    peerInstance.on('open', () => {
        const conn = peerInstance.connect(ROOM_PREFIX + code, { reliable: true });
        peerConn = conn;
        setupDataConnectionHandlers(conn);
    });
    peerInstance.on('error', () => {
        setLobbyStatusText('❌ ルーム「' + code + '」が見つからないか、接続できませんでした。', 'text-rose-400');
    });
}

function getMyCharPacket(typeStr, readyFlag) {
    const cid = ALL_CHAR_IDS.includes(myOnlineCharId) ? myOnlineCharId : 'ryuji';
    const myUpg = (charUpgrades && charUpgrades[cid]) ? charUpgrades[cid] : { atk: 1, hp: 1, mtr: 1 };
    const p1c = (onlineRole === 'host') ? cid : remotePeerCharId;
    const p2c = (onlineRole === 'host') ? remotePeerCharId : cid;
    return {
        type: typeStr,
        charId: cid,
        p1CharId: p1c,
        p2CharId: p2c,
        upgrades: { atk: myUpg.atk || 1, hp: myUpg.hp || 1, mtr: myUpg.mtr || 1 },
        auraId: (typeof equippedAuraId !== 'undefined' && equippedAuraId) ? equippedAuraId : 'none',
        useUpgrades: !!onlineUseUpgrades,
        ready: !!readyFlag
    };
}

function checkAndTriggerBothReadyLaunch(forceImmediate) {
    if (!isOnlineActive()) return;
    if (!forceImmediate && (!isSelectScreenVisibleNow() || isCurrentlyInMatchLaunchCooldown())) return;
    if (myReadyState && remoteReadyState) {
        lastMatchLaunchTimestamp = performance.now();
        const launchPkt = getMyCharPacket('launch_match', true);
        sendOnlinePacket(launchPkt);
        clearLaunchRetryTimers();
        launchRetryTimers.push(setTimeout(() => sendOnlinePacket(launchPkt), 100));
        launchRetryTimers.push(setTimeout(() => sendOnlinePacket(launchPkt), 250));
        executeOnlineMatchStart();
    }
}

function onConnectionOpened() {
    if (onlineConnected) return;
    onlineConnected = true;
    isOnlineMode = true;
    myReadyState = false;
    remoteReadyState = false;
    lastMatchLaunchTimestamp = 0;
    sfx.superFlash();

    const modal = document.getElementById('online-lobby-modal');
    if (modal) modal.classList.add('hidden');

    myOnlineCharId = (onlineRole === 'host') ? 'ryuji' : 'takeshi';
    remotePeerCharId = (onlineRole === 'host') ? 'takeshi' : 'ryuji';

    openMode('vs');
    isOnlineMode = true;
    setOpponentSelectBoxVisibility(true);

    if (onlineRole === 'host') {
        selectedP1Id = myOnlineCharId;
        selectedP2Id = remotePeerCharId;
    } else {
        selectedP1Id = remotePeerCharId;
        selectedP2Id = myOnlineCharId;
    }

    syncMoveLabelDictionaryForRole();
    sendOnlinePacket(getMyCharPacket('hello', false));
    startSelectHeartbeat();

    refreshCharacterCardsUI();
    syncSelectPreviewFighters();
}

function setupDataConnectionHandlers(conn) {
    if (!conn) return;

    conn.on('open', () => {
        onConnectionOpened();
    });

    conn.on('data', rawData => {
        try {
            if (!onlineConnected) onConnectionOpened();
            const pkt = sanitizePacket(rawData);
            if (!pkt) return;

            if (pkt.type === 'bye') {
                cleanupPeerConnection();
                if (typeof returnToTitle === 'function') returnToTitle();
                alert('🌐 対戦相手が通信を切断し、ルームを退出しました。');
                return;
            }

            if (pkt.type === 'hello' || pkt.type === 'char_select' || pkt.type === 'ready_sync') {
                const charChanged = (remotePeerCharId !== pkt.charId);
                const ruleChanged = (onlineRole === 'guest' && onlineUseUpgrades !== pkt.useUpgrades);
                remotePeerCharId = pkt.charId;
                remotePeerUpgrades = pkt.upgrades;
                remotePeerAuraId = pkt.auraId;

                if (isSelectScreenVisibleNow() || gameState === 'select') {
                    remoteReadyState = !!pkt.ready;
                }

                if (onlineRole === 'guest') {
                    onlineUseUpgrades = pkt.useUpgrades;
                }
                if (onlineRole === 'host') {
                    selectedP1Id = myOnlineCharId;
                    selectedP2Id = remotePeerCharId;
                } else {
                    selectedP1Id = remotePeerCharId;
                    selectedP2Id = myOnlineCharId;
                }
                updateOnlineRuleButtonsUI();
                refreshCharacterCardsUI();
                if ((charChanged || ruleChanged) && isSelectScreenVisibleNow()) {
                    syncSelectPreviewFighters();
                }
                checkAndTriggerBothReadyLaunch(false);
            } else if (pkt.type === 'rule_sync') {
                if (onlineRole === 'guest') {
                    onlineUseUpgrades = pkt.useUpgrades;
                    updateOnlineRuleButtonsUI();
                    refreshCharacterCardsUI();
                    syncSelectPreviewFighters();
                }
            } else if (pkt.type === 'launch_match') {
                if (isSelectScreenVisibleNow() || gameState !== 'playing') {
                    if (!isCurrentlyInMatchLaunchCooldown()) {
                        lastMatchLaunchTimestamp = performance.now();
                        remotePeerCharId = pkt.charId;
                        remotePeerUpgrades = pkt.upgrades;
                        remotePeerAuraId = pkt.auraId;
                        if (onlineRole === 'guest') {
                            onlineUseUpgrades = pkt.useUpgrades;
                            selectedP1Id = remotePeerCharId;
                            selectedP2Id = myOnlineCharId;
                        } else {
                            selectedP1Id = myOnlineCharId;
                            selectedP2Id = remotePeerCharId;
                        }
                        executeOnlineMatchStart();
                    }
                }
            } else if (pkt.type === 'pad') {
                remoteOnlinePad.left  = pkt.left;
                remoteOnlinePad.right = pkt.right;
                remoteOnlinePad.up    = pkt.up;
                remoteOnlinePad.down  = pkt.down;
            } else if (pkt.type === 'attack') {
                if (gameState === 'playing') {
                    const targetF = (onlineRole === 'host') ? player2 : player1;
                    if (targetF && targetF.hp > 0) {
                        isExecutingRemoteAttack = true;
                        try {
                            performMoveOnFighter(targetF, pkt.moveType, pkt.variant || pkt.moveType, true);
                        } finally {
                            isExecutingRemoteAttack = false;
                        }
                    }
                }
            } else if (pkt.type === 'backroll') {
                if (gameState === 'playing') {
                    const targetF = (onlineRole === 'host') ? player2 : player1;
                    if (targetF && targetF.hp > 0 && targetF.state !== 'ko') {
                        targetF.startWakeup('roll', pkt.awayDir);
                        sfx.whoosh();
                        spawnCallout('↩ 後方受け身!!', targetF.x, targetF.y - 140, '#38bdf8');
                    }
                }
            } else if (pkt.type === 'hit_sync') {
                if (gameState === 'playing' && player1 && player2) {
                    const defF = pkt.targetIsP1 ? player1 : player2;
                    const atkF = pkt.targetIsP1 ? player2 : player1;
                    if ((defF.id === 'dragon' && (defF.isFlying || !defF.isGrounded)) || defF.id === 'matron') {
                        return;
                    }
                    const hr = pkt.hitResult || 'hit';
                    if (hr === 'just_guard') {
                        sfx.justGuard();
                        defF.justGuardFlash = 18;
                        defF.guardStunTimer = 0;
                        defF.guardPushVx = 0;
                        defF.meter = Math.max(defF.meter, pkt.defenderMeter);
                        atkF.state = 'hit';
                        atkF.stateTimer = pkt.attackerStagger || JUST_GUARD_STAGGER;
                        atkF.attackType = null;
                        atkF.attackVariant = null;
                        atkF.recoveryPenalty = 0;
                        atkF.chainWindowTimer = 0;
                        atkF.lastChainVariant = null;
                        atkF.vx = -atkF.facing * 9.5;
                        spawnHitSparks((atkF.x + defF.x) / 2, defF.y - 95, '#22d3ee', 20);
                        spawnCallout(`⚡ JUST GUARD!! (弾き+${atkF.stateTimer}F)`, defF.x, defF.y - 170, '#fde047');
                        return;
                    }
                    if (hr === 'guard') {
                        defF.hp = Math.min(defF.hp, pkt.hp);
                        defF.guardStunTimer = pkt.stateTimer || 11;
                        defF.guardPushVx = pkt.vx || 0;
                        atkF.wasBlocked = true;
                        sfx.block();
                        spawnHitSparks(defF.x, defF.y - 90, '#38bdf8', 9);
                    } else if (hr === 'knockdown') {
                        if (pkt.hp <= defF.hp) {
                            defF.hp = pkt.hp;
                            defF.vx = pkt.vx;
                            defF.vy = pkt.vy;
                            if (defF.hp <= 0) {
                                defF.state = 'ko';
                            } else if (defF.state !== 'knockdown') {
                                defF.enterKnockdown(atkF, false);
                            }
                            spawnHitSparks(defF.x, defF.y - 85, '#fb923c', 16);
                        }
                    } else if (hr === 'crush') {
                        if (pkt.hp <= defF.hp) {
                            defF.hp = pkt.hp;
                            defF.vx = pkt.vx;
                            defF.vy = pkt.vy;
                            defF.state = (defF.hp <= 0) ? 'ko' : 'dizzy';
                            defF.dizzyTimer = pkt.stateTimer || 75;
                            sfx.guardCrush();
                            spawnHitSparks(defF.x, defF.y - 90, '#ec4899', 22);
                            spawnCallout('💥 GUARD CRUSH!!', defF.x, defF.y - 165, '#f472b6');
                        }
                    } else if (pkt.hp < defF.hp) {
                        defF.hp = pkt.hp;
                        defF.state = (defF.hp <= 0) ? 'ko' : 'hit';
                        defF.stateTimer = pkt.stateTimer;
                        defF.vx = pkt.vx;
                        defF.vy = pkt.vy;
                        spawnHitSparks(defF.x, defF.y - 85, '#fde047', 12);
                    }
                    if (atkF.state !== 'attack' || atkF.attackType !== 'super') {
                        atkF.meter = Math.max(atkF.meter, pkt.attackerMeter);
                    }
                    if (defF.state !== 'attack' || defF.attackType !== 'super') {
                        defF.meter = Math.max(defF.meter, pkt.defenderMeter);
                    }
                    if (defF.hp <= 0 && gameState === 'playing') {
                        isApplyingRemoteRoundEnd = true;
                        try { handleRoundEnd(atkF); } finally { isApplyingRemoteRoundEnd = false; }
                    }
                }
            } else if (pkt.type === 'round_end_sync') {
                if (gameState === 'playing' && player1 && player2) {
                    player1.hp = pkt.p1Hp;
                    player2.hp = pkt.p2Hp;
                    const winF = pkt.winnerIsP1 ? player1 : player2;
                    const loseF = pkt.winnerIsP1 ? player2 : player1;
                    if (loseF.hp <= 0) loseF.state = 'ko';
                    isApplyingRemoteRoundEnd = true;
                    try {
                        handleRoundEnd(winF);
                    } finally {
                        isApplyingRemoteRoundEnd = false;
                    }
                }
            } else if (pkt.type === 'p2_sync') {
                if (onlineRole === 'host' && player2 && gameState === 'playing') {
                    syncGuestControlledP2ToHost(player2, pkt.fighter);
                }
            } else if (pkt.type === 'match_state') {
                if (onlineRole === 'guest' && player1 && player2) {
                    applyHostMatchStateToGuest(pkt);
                }
            } else if (pkt.type === 'round_next') {
                if (onlineRole === 'guest' && (gameState === 'ko' || gameState === 'round_end' || gameState === 'playing')) {
                    const nextR = (p1RoundWins || 0) + (p2RoundWins || 0) + 1;
                    startNextRound(nextR);
                }
            } else if (pkt.type === 'rematch') {
                lastMatchLaunchTimestamp = 0;
                remoteReadyState = false;
                clearLaunchRetryTimers();
                if (!isSelectScreenVisibleNow()) {
                    myReadyState = false;
                    isHandlingRematchPacket = true;
                    try {
                        backToSelect();
                    } finally {
                        isHandlingRematchPacket = false;
                    }
                } else {
                    refreshCharacterCardsUI();
                }
            }
        } catch (err) {}
    });

    conn.on('close', () => {
        if (isOnlineMode) {
            cleanupPeerConnection();
            if (typeof returnToTitle === 'function') returnToTitle();
            alert('🌐 通信が切断されました。タイトル画面に戻ります。');
        }
    });

    if (conn.open) {
        onConnectionOpened();
    }
}

function executeOnlineMatchStart() {
    stopSelectHeartbeat();
    myReadyState = false;
    remoteReadyState = false;
    wasInSelectScreenLastFrame = false;

    bindOnlinePadEvents();

    const discBtn = document.getElementById('btn-online-battle-disconnect');
    if (discBtn) discBtn.classList.remove('hidden');

    myLocalPad = { left: false, right: false, up: false, down: false };
    remoteOnlinePad = { left: false, right: false, up: false, down: false };
    lastSentPad = { left: false, right: false, up: false, down: false };

    if (onlineRole === 'host') {
        selectedP1Id = myOnlineCharId;
        selectedP2Id = remotePeerCharId;
    } else {
        selectedP1Id = remotePeerCharId;
        selectedP2Id = myOnlineCharId;
    }

    syncMoveLabelDictionaryForRole();
    launchMatchCore();

    if (player1 && player2) {
        player1.x = 240;
        player1.facing = 1;
        player2.x = 720;
        player2.facing = -1;
        player1.name = CHAR_DISPLAY_NAMES[player1.id] || player1.name;
        player2.name = CHAR_DISPLAY_NAMES[player2.id] || player2.name;
        if (onlineUseUpgrades) {
            player1.auraId = (onlineRole === 'host') ? equippedAuraId : remotePeerAuraId;
            player2.auraId = (onlineRole === 'guest') ? equippedAuraId : remotePeerAuraId;
        } else {
            player1.auraId = 'none';
            player2.auraId = 'none';
        }
    }

    enforceMyControlPanelDOM();
    if (typeof resizeCanvas === 'function') {
        resizeCanvas();
        setTimeout(resizeCanvas, 50);
        setTimeout(resizeCanvas, 200);
    }
}

function syncOnlinePadBeforeUpdate() {
    if (myLocalPad.left !== lastSentPad.left || myLocalPad.right !== lastSentPad.right || myLocalPad.up !== lastSentPad.up || myLocalPad.down !== lastSentPad.down) {
        lastSentPad.left  = myLocalPad.left;
        lastSentPad.right = myLocalPad.right;
        lastSentPad.up    = myLocalPad.up;
        lastSentPad.down  = myLocalPad.down;
        sendOnlinePacket({
            type: 'pad',
            left:  !!myLocalPad.left,
            right: !!myLocalPad.right,
            up:    !!myLocalPad.up,
            down:  !!myLocalPad.down
        });
    }
}

function driveFighterWithPad(f, pad, opponent) {
    if (!f || f.hp <= 0 || gameState !== 'playing') return;
    if (f.timeStopTimer > 0 || f.freezeTimer > 0 || f.zeroGravityTimer > 0 || f.buriedTimer > 0) return;

    const { effUp, effDown, effLeft, effRight } = syncFighterDirectionalInputs(f, pad, true);
    const isMyLocalFighter = (onlineRole === 'host' && f.isP1) || (onlineRole === 'guest' && !f.isP1);

    if (f.state === 'knockdown') {
        f.guardHold = false;
        if (f.inputBack && f.tryBackRoll(opponent) && isMyLocalFighter) {
            sendOnlinePacket({ type: 'backroll', awayDir: f.vx >= 0 ? 1 : -1 });
        }
        return;
    }
    if (f.state === 'wakeup') {
        f.guardHold = false;
        return;
    }
    if (f.state === 'hit' || f.state === 'ko' || f.state === 'dizzy' || f.state === 'attack') {
        f.guardHold = false;
        return;
    }

    if (f.guardStunTimer > 0) {
        f.vx = 0;
        if (effDown && f.isGrounded) {
            f.state = 'crouch';
            f.guardHold = false;
        } else {
            f.guardHold = true;
            if (f.isGrounded) f.state = 'idle';
        }
        return;
    }

    f.guardHold = !!(f.inputBack && f.isGrounded && !effUp && !effDown);

    const jumpVel = f.id === 'baby' ? -18.4 : -16.5;
    let moveSpd = 6.5;
    if (f.id === 'baby' || f.id === 'musashi') moveSpd *= 1.15;
    if ((f.inkBlindTimer || 0) > 0) moveSpd *= 0.72;
    if (f.id === 'traffic' && f.trafficColor === 'green') moveSpd *= 1.35;
    if (f.inputBack && f.isGrounded) moveSpd *= 0.85;

    if (f.id === 'dragon') {
        if (effUp && f.flightFuel > 0) {
            if (f.isGrounded) {
                f.y -= 6;
                f.vy = -10.5;
                sfx.whoosh();
            }
            f.isFlying = true;
            f.state = 'jump';
        } else {
            f.isFlying = false;
        }
    } else if (effUp && f.isGrounded) {
        f.vy = jumpVel;
        f.isGrounded = false;
        f.guardHold = false;
        f.state = 'jump';
        sfx.whiff();
    }

    if (effDown && f.isGrounded) {
        f.state = 'crouch';
        f.guardHold = false;
        f.vx = 0;
    } else if (effLeft) {
        f.vx = -moveSpd;
        f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x + f.vx));
        if (f.isGrounded) f.state = 'walk';
    } else if (effRight) {
        f.vx = moveSpd;
        f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x + f.vx));
        if (f.isGrounded) f.state = 'walk';
    } else {
        f.vx = 0;
        if (f.isGrounded) f.state = 'idle';
    }
}

function buildSafePos(f) {
    return {
        x: Math.round(f.x * 10) / 10,
        y: Math.round(f.y * 10) / 10,
        vx: Math.round(f.vx * 10) / 10,
        vy: Math.round(f.vy * 10) / 10,
        facing: f.facing,
        hp: Math.round(f.hp),
        maxHp: Math.round(f.maxHp),
        meter: Math.round(f.meter * 10) / 10,
        state: f.state,
        isBlocking: !!f.isBlocking,
        guardHold: !!f.guardHold,
        attackVariant: f.attackVariant || null,
        wakeupType: f.wakeupType || null,
        invincibleTimer: Math.max(0, Math.round(f.invincibleTimer || 0)),
        knockdownTimer: Math.max(0, Math.round(f.knockdownTimer || 0)),
        wakeupTimer: Math.max(0, Math.round(f.wakeupTimer || 0))
    };
}

function syncGuestControlledP2ToHost(targetP2, snap) {
    if ((targetP2.downSyncGrace || 0) <= 0 && !targetP2.isDown && targetP2.state !== 'hit' && targetP2.state !== 'ko' && targetP2.state !== 'dizzy' && targetP2.guardStunTimer <= 0) {
        if (Math.abs(targetP2.x - snap.x) > 80) {
            targetP2.x = snap.x;
            targetP2.y = snap.y;
        } else {
            targetP2.x += (snap.x - targetP2.x) * 0.75;
            targetP2.y += (snap.y - targetP2.y) * 0.75;
        }
        targetP2.vx = snap.vx;
        targetP2.vy = snap.vy;
        targetP2.guardHold = !!snap.guardHold;
        if (targetP2.state !== 'attack' && snap.state !== 'attack') {
            targetP2.state = snap.state;
            if (snap.state === 'knockdown' || snap.state === 'wakeup') {
                targetP2.wakeupType = snap.wakeupType;
                targetP2.invincibleTimer = Math.max(targetP2.invincibleTimer || 0, snap.invincibleTimer || 0);
                targetP2.knockdownTimer = snap.knockdownTimer || targetP2.knockdownTimer;
                targetP2.wakeupTimer = snap.wakeupTimer || targetP2.wakeupTimer;
            }
        }
    }
    if (targetP2.state !== 'attack' || targetP2.attackType !== 'super') {
        targetP2.meter = Math.max(targetP2.meter, snap.meter);
    }
}

function applyHostMatchStateToGuest(pkt) {
    roundTimer = pkt.roundTimer;
    p1RoundWins = pkt.p1Wins;
    p2RoundWins = pkt.p2Wins;
    currentRound = (pkt.p1Wins || 0) + (pkt.p2Wins || 0) + 1;

    if ((player1.downSyncGrace || 0) <= 0 && player1.state !== 'hit' && player1.state !== 'ko' && player1.guardStunTimer <= 0) {
        if (Math.abs(player1.x - pkt.p1.x) > 80) {
            player1.x = pkt.p1.x;
            player1.y = pkt.p1.y;
        } else {
            player1.x += (pkt.p1.x - player1.x) * 0.75;
            player1.y += (pkt.p1.y - player1.y) * 0.75;
        }
        if (player1.state !== 'attack' && pkt.p1.state !== 'attack') {
            player1.state = pkt.p1.state;
            if (pkt.p1.state === 'knockdown' || pkt.p1.state === 'wakeup') {
                player1.wakeupType = pkt.p1.wakeupType;
                player1.invincibleTimer = Math.max(player1.invincibleTimer || 0, pkt.p1.invincibleTimer || 0);
                player1.knockdownTimer = pkt.p1.knockdownTimer || player1.knockdownTimer;
                player1.wakeupTimer = pkt.p1.wakeupTimer || player1.wakeupTimer;
            }
        }
    }
    player1.facing = pkt.p1.facing;
    player1.maxHp = pkt.p1.maxHp;
    if (pkt.p1.hp < player1.hp) spawnHitSparks(player1.x, player1.y - 85, '#fde047', 8);
    player1.hp = pkt.p1.hp;
    player1.meter = pkt.p1.meter;
    player1.guardHold = !!pkt.p1.guardHold;

    player2.maxHp = pkt.p2.maxHp;
    if (pkt.p2.hp < player2.hp) spawnHitSparks(player2.x, player2.y - 85, '#ef4444', 8);
    player2.hp = pkt.p2.hp;
    if ((player2.downSyncGrace || 0) <= 0 && pkt.p2.state === 'knockdown' && player2.state !== 'knockdown' && player2.state !== 'ko') {
        player2.enterKnockdown(player1, true);
    }
    if (player2.state !== 'attack' || player2.attackType !== 'super') {
        player2.meter = Math.max(player2.meter, pkt.p2.meter);
    }

    enforceMyControlPanelDOM();

    if (gameState === 'playing' && (player1.hp <= 0 || player2.hp <= 0)) {
        const winner = player1.hp <= 0 ? player2 : player1;
        isApplyingRemoteRoundEnd = true;
        try { handleRoundEnd(winner); } finally { isApplyingRemoteRoundEnd = false; }
    }
}

function handleOnlinePostFighterUpdate(fighter, opponent, isImmobilized) {
    if (!isOnlineActive() || gameState !== 'playing') return;

    if (!isImmobilized) {
        if (fighter.isP1) {
            const p1Pad = (onlineRole === 'host') ? myLocalPad : remoteOnlinePad;
            driveFighterWithPad(fighter, p1Pad, opponent);
        } else {
            const p2Pad = (onlineRole === 'host') ? remoteOnlinePad : myLocalPad;
            driveFighterWithPad(fighter, p2Pad, opponent);
        }

        fighter._tickGuardTracking();

        if (opponent && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'ko' && fighter.state !== 'knockdown' && fighter.state !== 'wakeup') {
            fighter.facing = (opponent.x >= fighter.x) ? 1 : -1;
        }
    }

    if (!fighter.isP1) {
        enforceMyControlPanelDOM();
    }

    if (!fighter.isP1 && frameCounter % 2 === 0 && player1 && player2) {
        const safeRoundNum = (p1RoundWins || 0) + (p2RoundWins || 0) + 1;
        if (onlineRole === 'host') {
            sendOnlinePacket({
                type: 'match_state',
                roundTimer: roundTimer,
                currentRound: safeRoundNum,
                p1Wins: p1RoundWins || 0,
                p2Wins: p2RoundWins || 0,
                p1: buildSafePos(player1),
                p2: buildSafePos(player2)
            });
        } else {
            sendOnlinePacket({
                type: 'p2_sync',
                fighter: buildSafePos(player2)
            });
        }
    }
}
