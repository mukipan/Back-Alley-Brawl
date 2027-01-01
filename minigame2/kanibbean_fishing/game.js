'use strict';
(function () {
    const MAIN_SAVE_KEY   = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const FISH_SAVE_KEY   = 'back_alley_kanibbean_fishing_save_v1';

    let saveData = null;
    let screenMode = 'menu'; // 'menu' | 'fishing'
    let activeTab = 'spots'; // 'spots' | 'gear' | 'dex' | 'titles'
    let fishSt = null;
    let rafId = null;
    let lastTs = 0;

    // Keyboard state (PC play support)
    const keys = {};

    // =========================================================================
    // 1. SAVE / MAIN-GAME UNLOCK & BP BRIDGE
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (_) { return null; }
    }

    function isKanibbeanUnlocked() {
        try { if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true; } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.kanibbean) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.kanibbean)
        );
    }

    function addMainBP(delta) {
        const d = Math.round(delta || 0);
        if (d <= 0) return null;
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return null;
            const ms = JSON.parse(raw);
            ms.brawlPoints = (Number(ms.brawlPoints) || 0) + d;
            localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(ms));
            return ms.brawlPoints;
        } catch (_) { return null; }
    }

    function makeDefaultSave() {
        return {
            gold: 0,
            gear: { rod: 1, reel: 1, line: 1, sense: 1 },
            unlockedSpots: [true, false, false, false],
            unlockedLures: ['worm'],
            equippedLure: 'worm',
            dex: {},    // { [id]: { count, maxCm, kingCount } }
            titles: {}, // { [id]: true }
            stats: { totalCaught: 0, justHooks: 0, nightCaught: 0, totalGoldEarned: 0 },
            timeSec: 18 // Start in Morning Golden Hour!
        };
    }

    function loadSave() {
        const def = makeDefaultSave();
        try {
            const raw = localStorage.getItem(FISH_SAVE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                def.gold = Math.max(0, Number(p.gold) || 0);
                if (p.gear) {
                    ['rod', 'reel', 'line', 'sense'].forEach((k) => {
                        def.gear[k] = Math.max(1, Math.min(8, Number(p.gear[k]) || 1));
                    });
                }
                if (Array.isArray(p.unlockedSpots)) {
                    for (let i = 0; i < 4; i++) def.unlockedSpots[i] = i === 0 ? true : !!p.unlockedSpots[i];
                }
                if (Array.isArray(p.unlockedLures) && p.unlockedLures.length) {
                    def.unlockedLures = Array.from(new Set(['worm', ...p.unlockedLures]));
                }
                if (p.equippedLure && def.unlockedLures.includes(p.equippedLure)) def.equippedLure = p.equippedLure;
                if (p.dex && typeof p.dex === 'object') def.dex = p.dex;
                if (p.titles && typeof p.titles === 'object') def.titles = p.titles;
                if (p.stats && typeof p.stats === 'object') def.stats = Object.assign(def.stats, p.stats);
                if (typeof p.timeSec === 'number' && isFinite(p.timeSec)) def.timeSec = p.timeSec;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        try { localStorage.setItem(FISH_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getGearStats() {
        const g = saveData.gear;
        return {
            rodPower:    1 + (g.rod - 1) * 0.22,          // Counter stamina drain & tension relief
            reelSpeed:   2.85 + (g.reel - 1) * 0.52,      // m/sec base pull speed
            lineDurMax:  92 + (g.line - 1) * 26,          // Red-zone durability pool
            maxLineBonus:(g.line - 1) * 4,                // Extra meters before spooled
            biteWindow:  0.78 + (g.sense - 1) * 0.06,     // Hook reaction window (sec)
            gaugeSpeed:  Math.max(0.68, 1.18 - (g.sense - 1) * 0.065),
            sizeBonus:   (g.sense - 1) * 0.025
        };
    }

    // =========================================================================
    // 2. SPECIES ROLLER (Spot Grade + Time of Day + Lure + Irregular Surprise!)
    // =========================================================================
    function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function rollSpeciesForShadow(spot, timeInfo) {
        const D = window.KF_DATA;
        const lure = D.getLureById(saveData.equippedLure);
        const w = Object.assign({}, spot.weights);

        w.rare      *= timeInfo.spec.rareBonus * lure.rareMult;
        w.legend    *= timeInfo.spec.rareBonus * lure.rareMult;
        w.phantom   *= timeInfo.spec.phantomBonus * lure.rareMult;
        w.joke      *= lure.jokeMult * (timeInfo.idx === 3 ? 1.25 : 1.0);
        w.stray_high *= timeInfo.spec.rareBonus;

        const keysList = Object.keys(w);
        const total = keysList.reduce((s, k) => s + Math.max(0, w[k]), 0);
        let r = Math.random() * total;
        let bucket = 'normal';
        for (const k of keysList) {
            r -= Math.max(0, w[k]);
            if (r <= 0) { bucket = k; break; }
        }

        const all = D.SPECIES;
        let pool = [];
        let isIrregular = false;

        if (bucket === 'phantom') {
            pool = all.filter((s) => s.tier === 'phantom');
            isIrregular = true;
        } else if (bucket === 'joke') {
            pool = all.filter((s) => s.tier === 'joke');
        } else if (bucket === 'stray_high') {
            // Irregular catch from a HIGHER spot (or deep-sea legend)!
            pool = all.filter((s) => s.spot > spot.idx && (s.tier === 'rare' || s.tier === 'legend'));
            if (!pool.length) pool = all.filter((s) => s.tier === 'legend');
            isIrregular = true;
        } else if (bucket === 'normal') {
            // Even high-grade spots can yield regular normal fish!
            pool = all.filter((s) => s.tier === 'normal');
            if (spot.idx >= 2) isIrregular = false;
        } else if (bucket === 'mid') {
            pool = all.filter((s) => s.tier === 'mid' && s.spot <= Math.min(1, spot.idx));
            if (!pool.length) pool = all.filter((s) => s.tier === 'mid');
        } else if (bucket === 'rare') {
            pool = all.filter((s) => s.tier === 'rare' && s.spot === spot.idx);
            if (!pool.length) pool = all.filter((s) => s.tier === 'rare' && s.spot <= Math.max(1, spot.idx));
        } else {
            pool = all.filter((s) => s.tier === 'legend' && s.spot === spot.idx);
            if (!pool.length) pool = all.filter((s) => s.tier === 'legend' && s.spot <= spot.idx);
        }

        // Bias slightly toward species that prefer the current time-of-day!
        const prefPool = pool.filter((s) => s.prefTime && s.prefTime.includes(timeInfo.spec.id));
        const chosen = (prefPool.length && Math.random() < 0.62) ? pickRandom(prefPool) : pickRandom(pool.length ? pool : all);
        return { species: chosen, isIrregular };
    }

    function createFishShadow(spot, timeInfo, avoidX) {
        const rolled = rollSpeciesForShadow(spot, timeInfo);
        const sp = rolled.species;
        let x = 0.12 + Math.random() * 0.76;
        if (typeof avoidX === 'number' && Math.abs(x - avoidX) < 0.16) {
            x = x > 0.5 ? Math.max(0.12, x - 0.28) : Math.min(0.88, x + 0.28);
        }
        const y = 0.16 + Math.random() * 0.68; // 0=horizon, 1=near pier
        const dir = Math.random() < 0.5 ? 1 : -1;
        return {
            species: sp,
            isIrregular: rolled.isIrregular,
            sizeClass: sp.shadow,
            aura: sp.tier === 'phantom' ? 'gold' : (sp.tier === 'legend' ? 'red' : null),
            x, y,
            vx: dir * (0.018 + Math.random() * 0.022),
            vy: (Math.random() - 0.5) * 0.012,
            ang: dir > 0 ? 0 : Math.PI,
            seed: Math.random() * 10,
            state: 'swim', // 'swim' | 'approach' | 'nibble' | 'scared'
            scared: 0, alpha: 0.78,
            nibbleCount: 0, nibbleTimer: 0
        };
    }

    // =========================================================================
    // 3. FISHING SESSION LIFECYCLE & PHYSICS
    // =========================================================================
    function startFishingAt(spotId) {
        const spot = window.KF_DATA.getSpotById(spotId);
        if (!saveData.unlockedSpots[spot.idx]) return;

        window.KF_AUDIO.unlock();
        window.KF_AUDIO.setBgm('calm');
        screenMode = 'fishing';

        const timeInfo = window.KF_DATA.getTimePhase(saveData.timeSec);
        const shadows = [];
        for (let i = 0; i < 6; i++) shadows.push(createFishShadow(spot, timeInfo));

        fishSt = {
            spot,
            timeSec: saveData.timeSec,
            phase: 'explore', // 'explore' | 'power' | 'casting' | 'wait' | 'bite' | 'cutin' | 'fight' | 'modal'
            playerX: 0.50,
            playerFacing: 1,
            aimAngle: 0, // -40 .. +40 deg
            castPower: 0.45,
            castDir: 1,
            castT: 0,
            castStartX: 0.5, castStartY: 0.96,
            castEndX: 0.5, castEndY: 0.45,
            bobberX: 0.5, bobberY: 0.45, bobberArcZ: 0,
            nibbleDip: 0,
            waitTimer: 0,
            biteTimer: 0, biteMax: 0.85,
            targetShadow: null,
            seaAspect: 1.8,
            _lastBoilSig: '',
            shadows,
            cutin: null,
            fight: null,
            boilGauge: 0,
            boilTimer: 0,
            reelHeld: false,
            stickDx: 0, stickDy: 0,
            stick: { active: false, id: null, ox: 0, oy: 0, cx: 0, cy: 0 },
            haul: [], // Caught items stored in ship hold until Return to Port!
            particles: [],
            floatTexts: [],
            shake: 0,
            creakCd: 0,
            reelSfxCd: 0,
            _rodTipX: 0, _rodTipY: 0
        };

        document.getElementById('menu-screen').classList.add('hidden');
        document.getElementById('fishing-screen').classList.remove('hidden');
        hideAllModals();
        syncCanvasSize();
        syncFishingUi();
    }

    function addSplash(nx, ny, color, count) {
        if (!fishSt) return;
        for (let i = 0; i < (count || 8); i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 0.05 + Math.random() * 0.16;
            fishSt.particles.push({
                x: nx, y: ny,
                vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.08,
                r: 2 + Math.random() * 3.5,
                color: color || '#e0f2fe',
                life: 0.45 + Math.random() * 0.25,
                maxLife: 0.7
            });
        }
    }

    function addFloatText(nx, ny, text, color, size) {
        if (!fishSt) return;
        fishSt.floatTexts.push({ x: nx, y: ny, text, color: color || '#fef08a', size: size || 17, life: 1.55 });
    }

    function resetAllShadowsToSwim(scareShadow) {
        if (!fishSt) return;
        for (const sh of fishSt.shadows) {
            if (scareShadow && sh === scareShadow) {
                sh.state = 'scared';
                sh.scared = 1.45;
                sh.nibbleCount = 0;
                sh.nibbleTimer = 0;
            } else if (sh.state === 'approach' || sh.state === 'nibble') {
                sh.state = 'swim';
                sh.nibbleCount = 0;
                sh.nibbleTimer = 0;
            }
        }
        fishSt.targetShadow = null;
    }

    function clearStickAndInputs() {
        if (!fishSt) return;
        fishSt.stick.active = false;
        fishSt.stick.id = null;
        fishSt.stickDx = 0;
        fishSt.stickDy = 0;
        fishSt.reelHeld = false;
        const actBtn = document.getElementById('btn-action-main');
        if (actBtn) actBtn.classList.remove('pressed');
    }

    function beginFightWith(shadow, isJustHook) {
        const sp = shadow.species;
        const gs = getGearStats();

        // Roll realistic length (cm) & Rank (B / A / S / KING SIZE)
        const rawNorm = Math.min(1, Math.max(0, Math.random() * 0.85 + Math.random() * 0.15 + gs.sizeBonus));
        const cm = Math.round(sp.minCm + (sp.maxCm - sp.minCm) * rawNorm);
        const isKing = rawNorm >= 0.85;
        const rank = isKing ? 'KING' : (rawNorm >= 0.62 ? 'S' : (rawNorm >= 0.34 ? 'A' : 'B'));
        const sizeMult = 0.85 + rawNorm * 0.50;

        const baseDistM = Math.max(9.0, Math.min(fishSt.spot.castMaxM * 0.92, (1 - fishSt.bobberY) * fishSt.spot.castMaxM + 5.5));
        const startDistM = isJustHook ? baseDistM * 0.88 : baseDistM;
        const maxLineM = Math.round(fishSt.spot.maxDepthM + 10 + gs.maxLineBonus);

        const maxStam = Math.round(sp.stamina * (0.92 + rawNorm * 0.28));
        const startStam = isJustHook ? maxStam * 0.78 : maxStam;

        const dir0 = Math.random() < 0.5 ? -1 : 1;
        fishSt.fight = {
            species: sp,
            isIrregular: shadow.isIrregular,
            cm, rank, isKing, sizeMult,
            isJustHook,
            distM: startDistM,
            maxLineM,
            stamina: startStam,
            maxStamina: maxStam,
            tension: 0.42, // Starts safely in sweet green zone!
            lineDur: gs.lineDurMax,
            maxLineDur: gs.lineDurMax,
            slackRisk: 0,
            linePosX: (fishSt.bobberX - 0.5) * 1.4, // -0.95 .. +0.95
            fishPullX: dir0 * 0.85,
            fishPullY: 0.4,
            targetPullX: dir0,
            switchTimer: 1.5 + Math.random() * 1.4,
            enraged: false,
            enrageTimer: 1.8 + Math.random() * 1.6,
            counterGood: false,
            caughtWhileBoiled: false
        };

        if (isJustHook) fishSt.boilGauge = Math.min(100, fishSt.boilGauge + 25);

        // Remove the hooked shadow & cleanly reset ALL other shadows so zero stale nibbles remain!
        const idx = fishSt.shadows.indexOf(shadow);
        if (idx !== -1) fishSt.shadows.splice(idx, 1);
        resetAllShadowsToSwim(null);
        // Keep only the fresh HIT! popup so explore texts never overlap
        fishSt.floatTexts = fishSt.floatTexts.slice(-1);

        // Show dramatic Boss / Rare / Phantom / King Introduction Cut-In!
        if (sp.isBossFish || sp.tier === 'phantom' || isKing || sp.tier === 'legend') {
            fishSt.phase = 'cutin';
            const estCm = Math.max(20, Math.floor(cm / 5) * 5);
            fishSt.cutin = { species: sp, estCm, timer: 1.55, maxTimer: 1.55 };
            window.KF_AUDIO.playCutIn();
            window.KF_AUDIO.setBgm('fight');
        } else {
            fishSt.phase = 'fight';
            window.KF_AUDIO.setBgm('fight');
        }
        syncFishingUi();
    }

    function handlePrimaryButtonDown() {
        if (!fishSt || screenMode !== 'fishing') return;
        window.KF_AUDIO.unlock();

        if (fishSt.phase === 'explore') {
            fishSt.phase = 'power';
            fishSt.castPower = 0.16;
            fishSt.castDir = 1;
            window.KF_AUDIO.playClick(640);
            syncFishingUi();
            return;
        }
        if (fishSt.phase === 'power') {
            // Launch cast!
            const aimNorm = fishSt.aimAngle / 50;
            const pDist = fishSt.castPower;
            fishSt.castStartX = fishSt.playerX;
            fishSt.castStartY = 0.96;
            resetAllShadowsToSwim(null);
            fishSt.castEndX = Math.max(0.08, Math.min(0.92, fishSt.playerX + aimNorm * 0.36 * pDist));
            fishSt.castEndY = Math.max(0.10, Math.min(0.92, 0.94 - pDist * 0.84));
            fishSt.castT = 0;
            fishSt.phase = 'casting';
            window.KF_AUDIO.playCast();
            syncFishingUi();
            return;
        }
        if (fishSt.phase === 'wait') {
            // Pull back early (or premature yank if nibbling!)
            const wasNibble = !!(fishSt.targetShadow && fishSt.targetShadow.state === 'nibble');
            resetAllShadowsToSwim(wasNibble ? fishSt.targetShadow : null);
            if (wasNibble) {
                addFloatText(fishSt.bobberX, 0.45, '💦 早すぎた!! 空振り…', '#fb923c', 16);
                window.KF_AUDIO.playEscape();
            } else {
                addFloatText(fishSt.bobberX, 0.45, '↩ 仕掛けを回収', '#bae6fd', 14);
                window.KF_AUDIO.playClick(520);
            }
            fishSt.phase = 'explore';
            syncFishingUi();
            return;
        }
        if (fishSt.phase === 'bite') {
            if (!fishSt.targetShadow) {
                resetAllShadowsToSwim(null);
                fishSt.phase = 'explore';
                syncFishingUi();
                return;
            }
            // HOOK IT!!
            const elapsed = fishSt.biteMax - fishSt.biteTimer;
            const isJust = elapsed <= 0.32;
            window.KF_AUDIO.playHookSuccess(isJust);
            fishSt.shake = isJust ? 0.55 : 0.30;
            addSplash(fishSt.bobberX, 0.27 + fishSt.bobberY * 0.55, '#fef08a', isJust ? 18 : 10);
            addFloatText(fishSt.bobberX, 0.38, isJust ? '⚡ JUST HOOK!! 完璧なアワセ!!' : '🎣 HIT!! 格闘開始!!', isJust ? '#fde047' : '#86efac', isJust ? 19 : 17);
            if (isJust) saveData.stats.justHooks = (saveData.stats.justHooks || 0) + 1;
            beginFightWith(fishSt.targetShadow, isJust);
            return;
        }
        if (fishSt.phase === 'cutin') {
            fishSt.phase = 'fight';
            fishSt.cutin = null;
            syncFishingUi();
            return;
        }
        if (fishSt.phase === 'fight') {
            fishSt.reelHeld = true;
        }
    }

    function handlePrimaryButtonUp() {
        if (fishSt) fishSt.reelHeld = false;
    }

    function triggerBoilAwaken() {
        if (!fishSt || fishSt.phase === 'modal') return;
        window.KF_AUDIO.unlock();
        if (fishSt.boilTimer > 0) return;
        if (fishSt.phase !== 'fight' || fishSt.boilGauge < 99.5) {
            window.KF_AUDIO.playClick(340);
            if (fishSt.phase === 'fight') {
                addFloatText(0.5, 0.52, `🔥 沸騰ゲージ ${Math.floor(fishSt.boilGauge)}% (100%で発動!)`, '#fed7aa', 13);
            }
            return;
        }
        fishSt.boilGauge = 0;
        fishSt.boilTimer = 4.6;
        fishSt.shake = 0.65;
        window.KF_AUDIO.playBoilAwaken();
        addSplash(0.5, 0.72, '#fb923c', 20);
        addFloatText(0.5, 0.42, '🔥🦀 ボイルド・キャプテン覚醒!! (切断無効＆巻取2.0倍!)', '#fde047', 16);
        syncBoilButton();
    }

    function onCatchSuccess(f) {
        const sp = f.species;
        const timeInfo = window.KF_DATA.getTimePhase(fishSt.timeSec);
        const rankMult = f.rank === 'KING' ? 1.65 : (f.rank === 'S' ? 1.30 : (f.rank === 'A' ? 1.12 : 1.0));
        const goldVal = Math.round(sp.gold * f.sizeMult * rankMult);
        const bpVal   = Math.round(sp.bp * f.sizeMult * rankMult);

        const prev = saveData.dex[sp.id];
        const isNew = !prev;
        const isRecord = !prev || f.cm > prev.maxCm;
        saveData.dex[sp.id] = {
            count: (prev ? prev.count : 0) + 1,
            maxCm: Math.max(prev ? prev.maxCm : 0, f.cm),
            kingCount: (prev ? (prev.kingCount || 0) : 0) + (f.isKing ? 1 : 0)
        };
        saveData.stats.totalCaught = (saveData.stats.totalCaught || 0) + 1;
        if (timeInfo.idx === 3) saveData.stats.nightCaught = (saveData.stats.nightCaught || 0) + 1;
        saveData.timeSec = fishSt.timeSec;

        // Check newly unlocked titles!
        const newTitles = checkNewTitles(sp, f);
        persistSave();

        // Store catch in ship hold for Port Appraisal!
        const entry = {
            species: sp, cm: f.cm, rank: f.rank, isKing: f.isKing,
            gold: goldVal, bp: bpVal, isNew, isRecord, isIrregular: f.isIrregular,
            timeShort: timeInfo.spec.short
        };
        fishSt.haul.push(entry);

        // Respawn a fresh shadow in the sea
        fishSt.shadows.push(createFishShadow(fishSt.spot, timeInfo, fishSt.playerX));

        fishSt.fight = null;
        clearStickAndInputs();
        fishSt.boilTimer = 0;
        fishSt.phase = 'modal';
        window.KF_AUDIO.setBgm('calm');
        window.KF_AUDIO.playCatchFanfare(sp.tier);

        showCatchModal(entry, newTitles);
        syncFishingUi();
    }

    function onFightFailed(reason, isSnap) {
        const sp = fishSt.fight ? fishSt.fight.species : null;
        const timeInfo = window.KF_DATA.getTimePhase(fishSt.timeSec);
        fishSt.shadows.push(createFishShadow(fishSt.spot, timeInfo, fishSt.playerX));
        fishSt.fight = null;
        clearStickAndInputs();
        fishSt.boilTimer = 0;
        fishSt.phase = 'explore';
        fishSt.shake = isSnap ? 0.65 : 0.25;
        window.KF_AUDIO.setBgm('calm');
        if (isSnap) window.KF_AUDIO.playLineSnap();
        else window.KF_AUDIO.playEscape();

        addFloatText(0.5, 0.42, reason, isSnap ? '#fb7185' : '#7dd3fc', 18);
        if (sp && (sp.tier === 'legend' || sp.tier === 'phantom')) {
            addFloatText(0.5, 0.50, `逃がした大物…『${sp.title}』`, '#fde68a', 13);
        }
        syncFishingUi();
    }

    function checkNewTitles(sp, f) {
        const unlocked = [];
        const tryUnlock = (id) => {
            if (saveData.titles[id]) return;
            const tSpec = window.KF_DATA.TITLES.find((x) => x.id === id);
            if (!tSpec) return;
            saveData.titles[id] = true;
            addMainBP(tSpec.bp);
            unlocked.push(tSpec);
        };
        const dexKeys = Object.keys(saveData.dex);
        const kingSpeciesCnt = dexKeys.filter((k) => (saveData.dex[k].kingCount || 0) > 0).length;

        if (saveData.stats.totalCaught >= 1) tryUnlock('first_catch');
        if ((saveData.stats.justHooks || 0) >= 5) tryUnlock('just_hook_5');
        if (f.caughtWhileBoiled) tryUnlock('boil_finish');
        if (kingSpeciesCnt >= 1) tryUnlock('king_size_1');
        if (kingSpeciesCnt >= 8) tryUnlock('king_size_8');
        if (sp.id === 'joke_aiki_pants') tryUnlock('aiki_pants');
        if (sp.id === 'joke_kouramaru')  tryUnlock('koura_get');
        if (sp.id === 'joke_ryuji_jeans') tryUnlock('ryuji_jeans');
        if (sp.id === 'canal_king')  tryUnlock('boss_canal');
        if (sp.id === 'pier_king')   tryUnlock('boss_pier');
        if (sp.id === 'reef_king')   tryUnlock('boss_reef');
        if (sp.id === 'trench_king') tryUnlock('boss_trench');
        if (sp.tier === 'phantom')   tryUnlock('phantom_1');
        if ((saveData.stats.nightCaught || 0) >= 10) tryUnlock('night_angler');
        if (dexKeys.length >= 15) tryUnlock('dex_15');
        if (dexKeys.length >= window.KF_DATA.SPECIES.length) tryUnlock('dex_all');
        return unlocked;
    }

    // =========================================================================
    // 4. FRAME SIMULATION STEP (dt in seconds)
    // =========================================================================
    function stepFishing(dt) {
        if (!fishSt) return;

        // Time-of-Day progresses continuously while fishing! (Morning -> Day -> Evening -> Midnight)
        fishSt.timeSec = (fishSt.timeSec + dt) % window.KF_DATA.TIME_CYCLE_SEC;
        saveData.timeSec = fishSt.timeSec;

        if (fishSt.shake > 0) fishSt.shake = Math.max(0, fishSt.shake - dt * 2.2);
        if (fishSt.creakCd > 0) fishSt.creakCd -= dt;
        if (fishSt.reelSfxCd > 0) fishSt.reelSfxCd -= dt;
        if (fishSt.nibbleDip > 0) fishSt.nibbleDip = Math.max(0, fishSt.nibbleDip - dt * 4.5);

        // Keyboard -> Stick fallback (PC)
        let kDx = 0, kDy = 0;
        if (keys.ArrowLeft || keys.KeyA) kDx -= 1;
        if (keys.ArrowRight || keys.KeyD) kDx += 1;
        if (keys.ArrowUp || keys.KeyW) kDy -= 1;
        if (keys.ArrowDown || keys.KeyS) kDy += 1;
        if (!fishSt.stick.active) {
            fishSt.stickDx = kDx;
            fishSt.stickDy = kDy;
        }

        // Update particles & floatTexts
        for (let i = fishSt.particles.length - 1; i >= 0; i--) {
            const p = fishSt.particles[i];
            p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.38 * dt; p.life -= dt;
            if (p.life <= 0) fishSt.particles.splice(i, 1);
        }
        for (let i = fishSt.floatTexts.length - 1; i >= 0; i--) {
            const tx = fishSt.floatTexts[i];
            tx.y -= 0.045 * dt; tx.life -= dt;
            if (tx.life <= 0) fishSt.floatTexts.splice(i, 1);
        }

        const timeInfo = window.KF_DATA.getTimePhase(fishSt.timeSec);
        const gs = getGearStats();
        const lure = window.KF_DATA.getLureById(saveData.equippedLure);

        // Update swimming shadows (except during fight/modal)
        if (fishSt.phase !== 'fight' && fishSt.phase !== 'cutin' && fishSt.phase !== 'modal') {
            while (fishSt.shadows.length < 6) fishSt.shadows.push(createFishShadow(fishSt.spot, timeInfo, fishSt.playerX));

            for (let i = fishSt.shadows.length - 1; i >= 0; i--) {
                const sh = fishSt.shadows[i];
                if (sh.state === 'scared') {
                    sh.scared -= dt;
                    sh.x += Math.cos(sh.ang) * 0.24 * dt;
                    sh.y += Math.sin(sh.ang) * 0.16 * dt;
                    sh.alpha = Math.max(0, sh.scared / 1.4);
                    if (sh.scared <= 0) fishSt.shadows.splice(i, 1);
                    continue;
                }
                // Safety guard: non-target shadows can NEVER remain stuck in approach/nibble!
                if ((sh.state === 'approach' || sh.state === 'nibble') && (fishSt.phase !== 'wait' || sh !== fishSt.targetShadow)) {
                    if (fishSt.phase !== 'bite' || sh !== fishSt.targetShadow) {
                        sh.state = 'swim';
                        sh.nibbleCount = 0;
                        sh.nibbleTimer = 0;
                    }
                }
                if (sh.state === 'approach' && fishSt.phase === 'wait' && sh === fishSt.targetShadow) {
                    const dx = fishSt.bobberX - sh.x, dy = fishSt.bobberY - sh.y;
                    const dist = Math.hypot(dx, dy) || 0.001;
                    sh.ang = Math.atan2(dy, dx);
                    const spd = 0.095 * timeInfo.spec.biteBonus * lure.biteMult;
                    sh.x += (dx / dist) * spd * dt;
                    sh.y += (dy / dist) * spd * dt;
                    if (dist < 0.026) {
                        sh.state = 'nibble';
                        sh.nibbleCount = 1 + Math.floor(Math.random() * 3); // 1..3前アタリ!
                        sh.nibbleTimer = 0.42 + Math.random() * 0.45;
                    }
                    continue;
                }
                if (sh.state === 'nibble' && fishSt.phase === 'wait' && sh === fishSt.targetShadow) {
                    // Must physically be at the bobber to nibble/bite!
                    if (Math.hypot(fishSt.bobberX - sh.x, fishSt.bobberY - sh.y) > 0.07) {
                        sh.state = 'approach';
                        continue;
                    }
                    sh.nibbleTimer -= dt;
                    if (sh.nibbleTimer <= 0) {
                        if (sh.nibbleCount > 0) {
                            sh.nibbleCount--;
                            sh.nibbleTimer = 0.55 + Math.random() * 0.65;
                            fishSt.nibbleDip = 1.0;
                            window.KF_AUDIO.playNibble();
                            addSplash(fishSt.bobberX, 0.27 + fishSt.bobberY * 0.55, '#bae6fd', 4);
                        } else {
                            // REAL BITE!! Bobber plunges underwater!
                            fishSt.phase = 'bite';
                            fishSt.biteMax = gs.biteWindow;
                            fishSt.biteTimer = gs.biteWindow;
                            window.KF_AUDIO.playBiteAlert();
                            addSplash(fishSt.bobberX, 0.27 + fishSt.bobberY * 0.55, '#ffffff', 12);
                            syncFishingUi();
                        }
                    }
                    continue;
                }
                // Normal leisurely cruising
                sh.x += sh.vx * dt; sh.y += sh.vy * dt;
                if (sh.x < 0.07) { sh.x = 0.07; sh.vx = Math.abs(sh.vx); }
                if (sh.x > 0.93) { sh.x = 0.93; sh.vx = -Math.abs(sh.vx); }
                if (sh.y < 0.14) { sh.y = 0.14; sh.vy = Math.abs(sh.vy); }
                if (sh.y > 0.84) { sh.y = 0.84; sh.vy = -Math.abs(sh.vy); }
                if (Math.random() < 0.4 * dt) {
                    sh.vx += (Math.random() - 0.5) * 0.025;
                    sh.vy += (Math.random() - 0.5) * 0.015;
                }
                sh.ang = Math.atan2(sh.vy, sh.vx);
            }
        }

        // Phase-specific logic
        if (fishSt.phase === 'explore') {
            // Move Kanibbean along pier/deck AND smoothly aim casting direction!
            if (Math.abs(fishSt.stickDx) > 0.10) {
                if (fishSt.stickDy < -0.35) {
                    // Pushing stick UP+Left/Right fine-tunes cast aim angle without moving feet!
                    fishSt.aimAngle = Math.max(-42, Math.min(42, fishSt.aimAngle + fishSt.stickDx * 64 * dt));
                } else {
                    fishSt.playerX = Math.max(0.10, Math.min(0.90, fishSt.playerX + fishSt.stickDx * 0.34 * dt));
                    fishSt.playerFacing = fishSt.stickDx > 0 ? 1 : -1;
                    // Gentle natural aim follow
                    fishSt.aimAngle = Math.max(-36, Math.min(36, fishSt.aimAngle * (1 - 1.5 * dt) + fishSt.stickDx * 14 * dt));
                }
            }
        }
        else if (fishSt.phase === 'power') {
            // Moving Cast Distance Power Gauge!
            fishSt.castPower += fishSt.castDir * gs.gaugeSpeed * dt;
            if (fishSt.castPower >= 0.96) { fishSt.castPower = 0.96; fishSt.castDir = -1; }
            if (fishSt.castPower <= 0.12) { fishSt.castPower = 0.12; fishSt.castDir = 1; }
            // Allow fine-tuning aim angle while charging too!
            if (Math.abs(fishSt.stickDx) > 0.15) {
                fishSt.aimAngle = Math.max(-42, Math.min(42, fishSt.aimAngle + fishSt.stickDx * 48 * dt));
            }
        }
        else if (fishSt.phase === 'casting') {
            fishSt.castT += dt / 0.42;
            const k = Math.min(1, fishSt.castT);
            fishSt.bobberX = fishSt.castStartX + (fishSt.castEndX - fishSt.castStartX) * k;
            fishSt.bobberY = fishSt.castStartY + (fishSt.castEndY - fishSt.castStartY) * k;
            fishSt.bobberArcZ = Math.sin(k * Math.PI) * 78;
            if (k >= 1) {
                fishSt.bobberArcZ = 0;
                fishSt.phase = 'wait';
                fishSt.waitTimer = 0;
                window.KF_AUDIO.playSplash(false);
                addSplash(fishSt.bobberX, 0.27 + fishSt.bobberY * 0.55, '#e0f2fe', 10);
                evaluateCastLanding();
                syncFishingUi();
            }
        }
        else if (fishSt.phase === 'wait') {
            fishSt.waitTimer += dt;
            // If no fish noticed initially, check again ONLY if a cruising fish physically swims near the bobber!
            if (!fishSt.targetShadow && fishSt.waitTimer > 0.8) {
                const asp = fishSt.seaAspect || 1.6;
                let best = null, bestD = 0.22;
                for (const sh of fishSt.shadows) {
                    if (sh.state !== 'swim') continue;
                    const d = Math.hypot((sh.x - fishSt.bobberX) * asp, sh.y - fishSt.bobberY);
                    if (d < bestD) { bestD = d; best = sh; }
                }
                if (best) {
                    best.state = 'approach';
                    fishSt.targetShadow = best;
                    addFloatText(fishSt.bobberX, 0.42, '👀 魚影が寄ってきた…！', '#86efac', 15);
                }
            }
        }
        else if (fishSt.phase === 'bite') {
            fishSt.biteTimer -= dt;
            if (fishSt.biteTimer <= 0) {
                // Missed the hook timing! Reset ALL shadows cleanly!
                resetAllShadowsToSwim(fishSt.targetShadow);
                fishSt.phase = 'explore';
                window.KF_AUDIO.playEscape();
                addFloatText(fishSt.bobberX, 0.44, '💨 アワセ遅れ…エサだけ取られた！', '#fb923c', 16);
                syncFishingUi();
            }
        }
        else if (fishSt.phase === 'cutin' && fishSt.cutin) {
            fishSt.cutin.timer -= dt;
            if (fishSt.cutin.timer <= 0) {
                fishSt.cutin = null;
                fishSt.phase = 'fight';
                syncFishingUi();
            }
        }
        else if (fishSt.phase === 'fight' && fishSt.fight) {
            stepFightPhysics(dt, gs);
        }

        // Update top HUD time/haul badge smoothly
        updateTopHud();
    }

    function evaluateCastLanding() {
        resetAllShadowsToSwim(null);
        const asp = fishSt.seaAspect || 1.6;
        let scaredAny = false;
        let best = null, bestD = 999;

        for (const sh of fishSt.shadows) {
            if (sh.state !== 'swim') continue;
            // Aspect-corrected circular distance so visual proximity matches on BOTH portrait & landscape!
            const d = Math.hypot((sh.x - fishSt.bobberX) * asp, sh.y - fishSt.bobberY);
            if (d < 0.085) {
                // TOO CLOSE! Splashed right on top of the fish -> spooked!
                sh.state = 'scared';
                sh.scared = 1.5;
                sh.ang = Math.atan2(sh.y - fishSt.bobberY, sh.x - fishSt.bobberX);
                scaredAny = true;
            } else if (d < 0.28 && d < bestD) {
                bestD = d;
                best = sh;
            }
        }
        if (scaredAny && !best) {
            addFloatText(fishSt.bobberX, 0.42, '💦 近すぎて魚影が逃げた！', '#fb7185', 16);
        } else if (best) {
            best.state = 'approach';
            fishSt.targetShadow = best;
            addFloatText(fishSt.bobberX, 0.42, '👀 魚影が寄ってきた…！', '#86efac', 15);
        } else {
            addFloatText(fishSt.bobberX, 0.42, '🌊 魚影から遠い…（巻き戻して投げ直し可）', '#bae6fd', 13);
        }
    }

    function stepFightPhysics(dt, gs) {
        const f = fishSt.fight;
        const sp = f.species;
        const boiled = fishSt.boilTimer > 0;
        if (boiled) fishSt.boilTimer = Math.max(0, fishSt.boilTimer - dt);

        // 1. Fish AI: Darts left & right through the sea (submerged line moves wildly!)
        f.switchTimer -= dt;
        if (f.switchTimer <= 0) {
            f.targetPullX = (f.targetPullX >= 0 ? -1 : 1) * (0.65 + Math.random() * 0.35);
            f.switchTimer = Math.max(0.85, (2.25 - sp.switchRate * 0.85) + Math.random() * 1.1);
            addSplash(0.5 + f.linePosX * 0.40, 0.56, '#ffffff', 6);
        }
        f.fishPullX += (f.targetPullX - f.fishPullX) * Math.min(1, dt * 4.8);
        f.linePosX = Math.max(-0.92, Math.min(0.92, f.linePosX + f.fishPullX * sp.speed * 0.42 * dt));
        if (f.linePosX <= -0.90) f.targetPullX = 0.85;
        if (f.linePosX >=  0.90) f.targetPullX = -0.85;

        // Enrage (thrashing burst) vs Calm cycle — genuinely weakens when fish stamina is exhausted!
        const exhausted = f.stamina <= f.maxStamina * 0.12;
        f.enrageTimer -= dt;
        if (f.enrageTimer <= 0) {
            f.enraged = !f.enraged;
            if (f.enraged) {
                f.enrageTimer = exhausted
                    ? (0.68 + Math.min(0.55, sp.power * 0.18))
                    : (1.25 + Math.min(1.35, sp.power * 0.40));
                fishSt.shake = exhausted ? 0.12 : 0.25;
                window.KF_AUDIO.playSplash(!exhausted);
            } else {
                f.enrageTimer = exhausted
                    ? (2.55 + Math.random() * 0.9)
                    : (1.85 + Math.random() * 1.0);
            }
        }

        // 2. Check Opposite-Stick Counter! (Fish goes right -> player leans stick LEFT!)
        const wantDir = f.fishPullX >= 0 ? -1 : 1;
        const stickAlign = fishSt.stickDx * wantDir; // +1 = perfect opposite! -1 = same wrong way!
        f.counterGood = stickAlign >= 0.28;

        // 3. Tension Dynamics (Authentic Tension Tug-of-War!)
        const stamRatio = f.stamina / f.maxStamina;
        const stamFactor = 0.24 + 0.76 * stamRatio; // Exhausted fish truly loses pull strength!
        const fishForce = sp.power * (f.enraged ? 1.52 : 0.80) * stamFactor;
        const rodMitigation = f.counterGood ? (0.62 / Math.pow(gs.rodPower, 0.38)) : (stickAlign < -0.2 ? 1.38 : 1.06);

        let tensionDelta = 0;
        if (fishSt.reelHeld) {
            tensionDelta = (0.30 + fishForce * 0.38 * rodMitigation) * (boiled ? 0.45 : 1.0);
            if (fishSt.reelSfxCd <= 0) { fishSt.reelSfxCd = 0.085; window.KF_AUDIO.playReelTick(); }
        } else {
            tensionDelta = -0.48 + (f.enraged ? fishForce * 0.16 * rodMitigation : 0);
            if (f.counterGood) tensionDelta -= 0.09;
        }
        f.tension = Math.max(0.04, Math.min(1.0, f.tension + tensionDelta * dt));

        // 4. Stamina Drain & Boil Gauge Charging
        if (f.counterGood) {
            f.stamina = Math.max(0, f.stamina - (7.8 * gs.rodPower + (fishSt.reelHeld ? 5.8 : 2.0)) * dt);
            if (!boiled) fishSt.boilGauge = Math.min(100, fishSt.boilGauge + (9.5 + (saveData.gear.reel - 1) * 1.0) * dt);
        } else if (fishSt.reelHeld) {
            f.stamina = Math.max(0, f.stamina - 3.2 * gs.rodPower * dt);
            if (!boiled) fishSt.boilGauge = Math.min(100, fishSt.boilGauge + 4.2 * dt);
        }

        // 5. Distance (m) Progress: Reel pulls in crisply when exhausted or Boiled; Enraged fish drags out!
        const exhaustPullBonus = exhausted ? 1.36 : 1.0;
        const reelPull = fishSt.reelHeld
            ? gs.reelSpeed * exhaustPullBonus * (boiled ? 2.05 : 1.0) * (f.counterGood ? 1.20 : 0.82) * (f.enraged && !boiled ? (exhausted ? 0.65 : 0.38) : 1.0)
            : 0;
        const fishDrag = fishForce * (f.enraged ? 2.35 : 0.92) * (f.counterGood ? 0.62 : 1.25) * (boiled ? 0.22 : 1.0);
        f.distM = Math.max(0, f.distM + (fishDrag - reelPull) * dt);

        // 6. Red Danger Zone (Line Snap!) & Blue Slack Zone (Escape!)
        if (f.tension >= 0.80 && !boiled) {
            const sev = (f.tension - 0.78) / 0.22; // 0..1
            const wear = (26 + sev * 54) * (fishSt.reelHeld ? 1.25 : 0.55);
            f.lineDur -= wear * dt;
            fishSt.shake = Math.max(fishSt.shake, 0.16);
            if (fishSt.creakCd <= 0) { fishSt.creakCd = 0.18; window.KF_AUDIO.playCreak(); }
            if (f.lineDur <= 0) {
                onFightFailed('💥 ブチッ!! 赤ゾーンで引きすぎて糸が切れた!!', true);
                return;
            }
        } else if (f.tension < 0.70) {
            // Slight tension cooling recovers minor stress (cap below max)
            f.lineDur = Math.min(f.maxLineDur, f.lineDur + 4.5 * dt);
        }

        if (f.tension <= 0.16 && !fishSt.reelHeld) {
            f.slackRisk += 0.34 * dt;
            if (f.slackRisk >= 1.0) {
                onFightFailed('💨 糸を緩めすぎた…エサだけ取られて逃げられた！', false);
                return;
            }
        } else {
            f.slackRisk = Math.max(0, f.slackRisk - 0.42 * dt);
        }

        if (f.distM >= f.maxLineM) {
            onFightFailed(`💨 糸が ${f.maxLineM}m 出し切られて逃げられた!!`, false);
            return;
        }

        // 7. VICTORY!! Landed the fish at 0.0m!
        if (f.distM <= 0.05) {
            f.caughtWhileBoiled = boiled;
            onCatchSuccess(f);
            return;
        }

        syncBoilButton();
    }

    // =========================================================================
    // 5. UI RENDERERS (Port Menu, Gear Shop, Catch Modal, Port Appraisal, Dex)
    // =========================================================================
    function hideAllModals() {
        ['catch-modal', 'sell-modal', 'dex-detail-modal'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
    }

    function syncFishingUi() {
        if (!fishSt) return;
        const btn = document.getElementById('btn-action-main');
        const sub = document.getElementById('action-sub-hint');
        const p = fishSt.phase;
        if (btn) {
            if (p === 'explore')      { btn.innerHTML = '🎣<br><span>キャスト</span>'; btn.className = 'act-btn'; }
            else if (p === 'power')   { btn.innerHTML = '🎯<br><span>ここで投げる!</span>'; btn.className = 'act-btn pulse'; }
            else if (p === 'casting') { btn.innerHTML = '🌊<br><span>投入中…</span>'; btn.className = 'act-btn'; }
            else if (p === 'wait')    { btn.innerHTML = '↩<br><span>巻き戻す</span>'; btn.className = 'act-btn calm'; }
            else if (p === 'bite')    { btn.innerHTML = '⚡<br><span>アワセろ!!</span>'; btn.className = 'act-btn bite'; }
            else if (p === 'cutin')   { btn.innerHTML = '▶<br><span>格闘へ!!</span>'; btn.className = 'act-btn bite'; }
            else if (p === 'fight')   { btn.innerHTML = '⚙️<br><span>長押しで巻く</span>'; btn.className = 'act-btn fight'; }
            else                      { btn.innerHTML = '🎣<br><span>待機</span>'; btn.className = 'act-btn'; }
        }
        if (sub) {
            if (p === 'explore')      sub.textContent = '左スライドで移動→魚影の手前を狙ってキャスト！';
            else if (p === 'power')   sub.textContent = '動くゲージを止めて飛距離決定！（近すぎると逃げる）';
            else if (p === 'wait')    sub.textContent = 'ウキがズボッと沈む瞬間を待て！（早押し注意）';
            else if (p === 'bite')    sub.textContent = '今だ!! タイミングよくタップしてアワセろ!!';
            else if (p === 'fight')   sub.textContent = '左スティックを糸の逆へ倒し、赤を避けて長押し巻き上げ！';
            else                      sub.textContent = '';
        }
        syncBoilButton();
        updateTopHud();
    }

    function syncBoilButton() {
        if (!fishSt) return;
        const b = document.getElementById('btn-boil');
        if (!b) return;
        const pct = Math.min(100, Math.floor(fishSt.boilGauge));
        let l1, l2, cls, ready;
        if (fishSt.boilTimer > 0) {
            l1 = '🔥🦀';
            l2 = `覚醒 ${fishSt.boilTimer.toFixed(1)}s`;
            cls = 'boil-btn active';
            ready = false;
        } else if (pct >= 100 && fishSt.phase === 'fight') {
            l1 = '🔥🦀';
            l2 = '沸騰覚醒!!';
            cls = 'boil-btn ready';
            ready = true;
        } else if (pct >= 100) {
            l1 = '🔥';
            l2 = '100%待機';
            cls = 'boil-btn locked';
            ready = false;
        } else {
            l1 = '🔥';
            l2 = `沸騰 ${pct}%`;
            cls = 'boil-btn locked';
            ready = false;
        }
        const sig = l1 + '|' + l2 + '|' + cls;
        if (fishSt._lastBoilSig !== sig) {
            fishSt._lastBoilSig = sig;
            // NEVER toggle HTML disabled attribute (iOS Safari multi-touch killer!)
            b.className = cls;
            b.setAttribute('aria-disabled', ready ? 'false' : 'true');
            const spans = b.querySelectorAll('span');
            if (spans.length >= 2) {
                spans[0].textContent = l1;
                spans[1].textContent = l2;
            } else {
                b.innerHTML = `<span>${l1}</span><span>${l2}</span>`;
            }
        }
        // Also dim return-to-port button during active fight
        const pBtn = document.getElementById('btn-return-port');
        if (pBtn) {
            const locked = (fishSt.phase === 'fight' || fishSt.phase === 'cutin');
            if (pBtn.disabled !== locked) pBtn.disabled = locked;
        }
    }

    function updateTopHud() {
        if (!fishSt) return;
        const ti = window.KF_DATA.getTimePhase(fishSt.timeSec);
        const tEl = document.getElementById('hud-time-badge');
        const sEl = document.getElementById('hud-spot-name');
        const hEl = document.getElementById('hud-haul-count');
        if (tEl) tEl.textContent = ti.spec.short;
        if (sEl) sEl.textContent = fishSt.spot.short;
        if (hEl) hEl.textContent = `🐟 ${fishSt.haul.length}匹`;
    }

    function showCatchModal(entry, newTitles) {
        const sp = entry.species;
        const modal = document.getElementById('catch-modal');
        if (!modal) return;
        document.getElementById('cm-kicker').textContent =
            (entry.isIrregular ? '🌟 イレギュラー大当たり!! ' : '') +
            (entry.isNew ? '✨ 図鑑NEW発見!! ' : '') +
            sp.title;
        document.getElementById('cm-name').textContent = sp.name;
        const rankBadge = entry.isKing ? '👑 KING SIZE!!' : `RANK ${entry.rank}`;
        document.getElementById('cm-size').textContent = `${entry.cm} cm  /  ${rankBadge}` + (entry.isRecord ? ' (新記録!)' : '');
        document.getElementById('cm-val').textContent = `推定査定：⚓ ${entry.gold.toLocaleString()} G  ＋  💰 ${entry.bp} BP（帰港時に換金）`;
        document.getElementById('cm-desc').textContent = sp.desc;

        const tBox = document.getElementById('cm-titles');
        if (tBox) {
            if (newTitles && newTitles.length) {
                tBox.classList.remove('hidden');
                tBox.innerHTML = newTitles.map((nt) => `🏆 称号解放『${nt.icon} ${nt.name}』 (+${nt.bp} BP獲得!)`).join('<br>');
            } else {
                tBox.classList.add('hidden');
            }
        }

        const cv = document.getElementById('cm-fish-canvas');
        if (cv) {
            const drawCm = () => {
                const c = cv.getContext('2d');
                c.clearRect(0, 0, cv.width, cv.height);
                window.KF_RENDERER.drawRealisticFish(c, sp, cv.width, cv.height, 0, drawCm);
            };
            drawCm();
        }
        modal.classList.remove('hidden');
    }

    function openPortAppraisalAndReturn() {
        if (!fishSt) return;
        if (fishSt.phase === 'fight' || fishSt.phase === 'cutin') return;
        const haul = fishSt.haul;
        saveData.timeSec = fishSt.timeSec;

        clearStickAndInputs();
        if (haul.length === 0) {
            persistSave();
            exitToPortMenu();
            return;
        }

        const totGold = haul.reduce((s, x) => s + x.gold, 0);
        const totBP   = haul.reduce((s, x) => s + x.bp, 0);
        saveData.gold += totGold;
        saveData.stats.totalGoldEarned = (saveData.stats.totalGoldEarned || 0) + totGold;
        persistSave();
        const newMainBP = addMainBP(totBP);

        window.KF_AUDIO.setBgm('calm');
        window.KF_AUDIO.playSellGold();
        fishSt.phase = 'modal';

        const listEl = document.getElementById('sell-list');
        if (listEl) {
            listEl.innerHTML = haul.map((it) => `
                <div class="sell-row">
                    <span><b>${it.species.name}</b> <small>(${it.cm}cm ${it.isKing ? '👑' : it.rank})</small></span>
                    <span style="color:#fde047;font-weight:900;">⚓${it.gold}G / +${it.bp}BP</span>
                </div>
            `).join('');
        }
        document.getElementById('sell-total').innerHTML =
            `合計査定（${haul.length}匹）：<b>⚓ +${totGold.toLocaleString()} G</b> ＆ <b>💰 +${totBP.toLocaleString()} BP</b>` +
            (newMainBP !== null ? `<div style="font-size:11px;color:#86efac;margin-top:3px;">本編所持BP：${newMainBP.toLocaleString()} BP へ加算完了！</div>` : '');
        fishSt.haul = [];
        document.getElementById('sell-modal').classList.remove('hidden');
    }

    function exitToPortMenu() {
        hideAllModals();
        screenMode = 'menu';
        fishSt = null;
        window.KF_AUDIO.setBgm('none');
        document.getElementById('fishing-screen').classList.add('hidden');
        document.getElementById('menu-screen').classList.remove('hidden');
        renderMenu();
    }

    function renderMenu() {
        const ms = loadMainSave();
        const bp = ms && typeof ms.brawlPoints === 'number' ? ms.brawlPoints : null;
        const ti = window.KF_DATA.getTimePhase(saveData.timeSec);
        document.getElementById('menu-bp-pill').textContent = bp !== null ? `💰 本編BP ${bp.toLocaleString()}` : '💰 本編BP連携';
        document.getElementById('menu-gold-pill').textContent = `⚓ ${saveData.gold.toLocaleString()} G`;
        document.getElementById('menu-time-pill').textContent = `${ti.spec.label}`;

        // Render Kanibbean Hero Portrait in Menu
        const pcv = document.getElementById('menu-hero-canvas');
        if (pcv) {
            const c = pcv.getContext('2d');
            c.clearRect(0, 0, pcv.width, pcv.height);
            const sp = window.KF_RENDERER.bakeCharSprite('kanibbean', { boiled: false, pose: 'idle' });
            if (sp && sp.cv) {
                const sc = Math.min((pcv.width - 6) / sp.w, (pcv.height - 4) / sp.h);
                c.drawImage(sp.cv, (pcv.width - sp.w * sc) * 0.5, pcv.height - sp.h * sc - 2, sp.w * sc, sp.h * sc);
            }
        }

        // Tabs highlight
        ['spots', 'gear', 'dex', 'titles'].forEach((tb) => {
            const b = document.getElementById('tab-btn-' + tb);
            const p = document.getElementById('tab-panel-' + tb);
            if (b) b.classList.toggle('active', tb === activeTab);
            if (p) p.classList.toggle('hidden', tb !== activeTab);
        });

        const D = window.KF_DATA;

        // 1. Spots Tab
        const spGrid = document.getElementById('spots-grid');
        if (spGrid) {
            spGrid.innerHTML = D.SPOTS.map((sp) => {
                const open = !!saveData.unlockedSpots[sp.idx];
                const canUnlock = !open && saveData.gold >= sp.unlockCost;
                const spotDex = D.SPECIES.filter((x) => x.spot === sp.idx);
                const gotCnt = spotDex.filter((x) => saveData.dex[x.id]).length;
                return `
                    <div class="spot-card ${open ? '' : 'locked'}">
                        <div class="spot-top">
                            <span class="spot-name">🌊 ${sp.name}</span>
                            <span class="spot-rank">${sp.rank}</span>
                        </div>
                        <div class="spot-desc">${sp.bgDesc}</div>
                        <div class="spot-meta">最大飛距離 ${sp.castMaxM}m ／ 固有魚種 ${gotCnt}/${spotDex.length}種 発見済</div>
                        ${open
                            ? `<button type="button" class="go-btn" onclick="KF_APP.goFishing('${sp.id}')">🎣 ここへ釣りに行く ▶</button>`
                            : `<button type="button" class="unlock-btn" ${canUnlock ? '' : 'disabled'} onclick="KF_APP.unlockSpot(${sp.idx})">⚓ ${sp.unlockCost.toLocaleString()} G で航路解放</button>`
                        }
                    </div>
                `;
            }).join('');
        }

        // 2. Gear & Lures Tab
        const gearList = document.getElementById('gear-list');
        if (gearList) {
            gearList.innerHTML = D.GEAR_UPGRADES.map((u) => {
                const lv = saveData.gear[u.id] || 1;
                const isMax = lv >= u.maxLv;
                const cost = u.baseCost + (lv - 1) * u.stepCost;
                const canBuy = !isMax && saveData.gold >= cost;
                return `
                    <div class="gear-row">
                        <div class="gear-info">
                            <div class="gear-name">${u.icon} ${u.name} <span class="lv-tag">Lv.${lv}/${u.maxLv}</span></div>
                            <div class="gear-desc">${u.desc}</div>
                        </div>
                        <button type="button" class="buy-btn" ${canBuy ? '' : 'disabled'} onclick="KF_APP.buyGear('${u.id}')">${isMax ? 'MAX' : `⚓${cost}G`}</button>
                    </div>
                `;
            }).join('');
        }

        const lureList = document.getElementById('lure-list');
        if (lureList) {
            lureList.innerHTML = D.LURES.map((lr) => {
                const owned = saveData.unlockedLures.includes(lr.id);
                const eq = saveData.equippedLure === lr.id;
                const canBuy = !owned && saveData.gold >= lr.cost;
                return `
                    <div class="gear-row ${eq ? 'eq' : ''}">
                        <div class="gear-info">
                            <div class="gear-name">${lr.icon} ${lr.name} ${eq ? '<span class="eq-tag">装備中</span>' : ''}</div>
                            <div class="gear-desc">${lr.desc}</div>
                        </div>
                        ${owned
                            ? `<button type="button" class="buy-btn ${eq ? 'eq-btn' : ''}" ${eq ? 'disabled' : ''} onclick="KF_APP.equipLure('${lr.id}')">${eq ? '装備中' : '装備する'}</button>`
                            : `<button type="button" class="buy-btn" ${canBuy ? '' : 'disabled'} onclick="KF_APP.buyLure('${lr.id}')">⚓${lr.cost}G</button>`
                        }
                    </div>
                `;
            }).join('');
        }

        // 3. Codex Tab (All 30 Species with Realistic Canvas Previews!)
        const dexGrid = document.getElementById('dex-grid');
        const dexHead = document.getElementById('dex-summary');
        const gotTotal = Object.keys(saveData.dex).length;
        if (dexHead) dexHead.textContent = `📖 釣果図鑑：${gotTotal} / ${D.SPECIES.length} 種 発見済（タップで詳細＆リアル拡大表示）`;
        if (dexGrid) {
            dexGrid.innerHTML = D.SPECIES.map((sp) => {
                const rec = saveData.dex[sp.id];
                const badge = sp.tier === 'phantom' ? '✨幻' : (sp.tier === 'legend' ? '👑主' : (sp.tier === 'joke' ? '🎭ネタ' : ''));
                return `
                    <button type="button" class="dex-card ${rec ? 'found' : 'unfound'}" onclick="KF_APP.openDexDetail('${sp.id}')">
                        <canvas class="dex-cv" data-sp="${sp.id}" width="110" height="66"></canvas>
                        <div class="dex-nm">${rec ? sp.name : '？？？'} ${badge ? `<span class="dex-b">${badge}</span>` : ''}</div>
                        <div class="dex-sz">${rec ? `最大 ${rec.maxCm}cm (${rec.count}匹)${rec.kingCount ? ' 👑' : ''}` : '未発見'}</div>
                    </button>
                `;
            }).join('');
            dexGrid.querySelectorAll('canvas.dex-cv').forEach((cv) => {
                const sid = cv.dataset.sp;
                const sp = D.getSpeciesById(sid);
                const c = cv.getContext('2d');
                if (saveData.dex[sid]) {
                    const drawDex = () => {
                        c.clearRect(0, 0, cv.width, cv.height);
                        window.KF_RENDERER.drawRealisticFish(c, sp, cv.width, cv.height, 0, drawDex);
                    };
                    drawDex();
                } else {
                    c.fillStyle = '#0f172a'; c.fillRect(0, 0, cv.width, cv.height);
                    c.fillStyle = '#475569'; c.font = '900 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                    c.fillText('？', cv.width * 0.5, cv.height * 0.5);
                }
            });
        }

        // 4. Titles Tab
        const tGrid = document.getElementById('titles-grid');
        const tSum = document.getElementById('titles-summary');
        const tGot = Object.keys(saveData.titles).length;
        if (tSum) tSum.textContent = `🏆 達成称号：${tGot} / ${D.TITLES.length} 種（達成で即座に本編BP加算！）`;
        if (tGrid) {
            tGrid.innerHTML = D.TITLES.map((ti) => {
                const ok = !!saveData.titles[ti.id];
                return `
                    <div class="title-row ${ok ? 'done' : ''}">
                        <div>
                            <div class="t-nm">${ok ? '✅' : '⬜'} ${ti.icon} ${ti.name}</div>
                            <div class="t-cd">${ti.cond}</div>
                        </div>
                        <div class="t-bp">+${ti.bp} BP</div>
                    </div>
                `;
            }).join('');
        }
    }

    // =========================================================================
    // 6. CANVAS SIZING & INVISIBLE FLOATING VIRTUAL STICK BINDINGS
    // =========================================================================
    function syncCanvasSize() {
        const cv = document.getElementById('fish-canvas');
        const stage = document.getElementById('canvas-stage');
        if (!cv || !stage) return;
        const rect = stage.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(190, Math.floor(rect.height));
        cv.width = Math.floor(w * dpr);
        cv.height = Math.floor(h * dpr);
        cv.style.width = w + 'px';
        cv.style.height = h + 'px';
    }

    function setupControls() {
        const stickArea = document.getElementById('invisible-stick-zone');
        const stageArea = document.getElementById('canvas-stage');
        const actBtn = document.getElementById('btn-action-main');
        const boilBtn = document.getElementById('btn-boil');
        const MAX_R = 48;

        // Shared touch timestamp so synthetic mouse/pointer events never double-fire on touchscreens!
        let lastAnyTouchTs = 0;

        function startStick(tid, x, y) {
            if (!fishSt || fishSt.phase === 'modal') return;
            window.KF_AUDIO.unlock();
            if (fishSt.phase === 'bite') { handlePrimaryButtonDown(); return; }
            const cvRect = document.getElementById('fish-canvas').getBoundingClientRect();
            fishSt.stick = {
                active: true, id: tid,
                ox: x - cvRect.left, oy: y - cvRect.top,
                cx: x - cvRect.left, cy: y - cvRect.top,
                rawOx: x, rawOy: y
            };
            fishSt.stickDx = 0; fishSt.stickDy = 0;
        }
        function moveStick(tid, x, y) {
            if (!fishSt || !fishSt.stick.active || fishSt.stick.id !== tid) return;
            const dx = x - fishSt.stick.rawOx, dy = y - fishSt.stick.rawOy;
            const dist = Math.hypot(dx, dy) || 1;
            const clamped = Math.min(MAX_R, dist);
            const nx = (dx / dist) * (clamped / MAX_R);
            const ny = (dy / dist) * (clamped / MAX_R);
            fishSt.stickDx = Math.abs(nx) < 0.08 ? 0 : nx;
            fishSt.stickDy = Math.abs(ny) < 0.08 ? 0 : ny;
            const cvRect = document.getElementById('fish-canvas').getBoundingClientRect();
            fishSt.stick.cx = (fishSt.stick.rawOx + (dx / dist) * clamped) - cvRect.left;
            fishSt.stick.cy = (fishSt.stick.rawOy + (dy / dist) * clamped) - cvRect.top;
        }
        function endStick(tid) {
            if (!fishSt || !fishSt.stick.active || fishSt.stick.id !== tid) return;
            fishSt.stick.active = false;
            fishSt.stick.id = null;
            fishSt.stickDx = 0; fishSt.stickDy = 0;
        }

        function isInsideElement(el, x, y, pad) {
            if (!el) return false;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) return false;
            const p = pad || 0;
            return x >= r.left - p && x <= r.right + p && y >= r.top - p && y <= r.bottom + p;
        }

        // 1. MULTI-TOUCH SAFE STICK BINDING (Native Touch Events + Mouse Pointer Fallback, NO setPointerCapture!)
        function bindStickOn(el) {
            if (!el) return;
            let mouseStickActive = false;

            el.addEventListener('touchstart', (e) => {
                if (e.target && e.target.closest('button')) return;
                lastAnyTouchTs = performance.now();
                if (!fishSt || fishSt.phase === 'modal') return;
                if (e.cancelable) e.preventDefault();

                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    // Safety net: if finger lands on Boil or Action button (including +8px margin), route straight to button!
                    if (isInsideElement(boilBtn, tc.clientX, tc.clientY, 8)) {
                        triggerBoilAwaken();
                        continue;
                    }
                    if (isInsideElement(actBtn, tc.clientX, tc.clientY, 6)) {
                        actBtn.classList.add('pressed');
                        handlePrimaryButtonDown();
                        continue;
                    }
                    const rect = el.getBoundingClientRect();
                    if (el === stageArea && (tc.clientX - rect.left) > rect.width * 0.56) {
                        if (fishSt.phase === 'bite' || fishSt.phase === 'power' || fishSt.phase === 'cutin') {
                            handlePrimaryButtonDown();
                        }
                        continue;
                    }
                    if (!fishSt.stick.active) {
                        startStick('t_' + tc.identifier, tc.clientX, tc.clientY);
                    }
                }
            }, { passive: false });

            el.addEventListener('touchmove', (e) => {
                if (!fishSt || !fishSt.stick.active) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (fishSt.stick.id === 't_' + tc.identifier) {
                        if (e.cancelable) e.preventDefault();
                        moveStick('t_' + tc.identifier, tc.clientX, tc.clientY);
                        break;
                    }
                }
            }, { passive: false });

            const onTouchEnd = (e) => {
                if (!fishSt || !fishSt.stick.active) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (fishSt.stick.id === 't_' + tc.identifier) {
                        endStick('t_' + tc.identifier);
                        break;
                    }
                }
            };
            el.addEventListener('touchend', onTouchEnd, { passive: false });
            el.addEventListener('touchcancel', onTouchEnd, { passive: false });

            // PC / Mouse fallback (strictly ignored on touchscreens!)
            el.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouchTs < 500) return;
                if (e.target && e.target.closest('button')) return;
                if (!fishSt || fishSt.phase === 'modal' || fishSt.stick.active) return;
                const rect = el.getBoundingClientRect();
                if (el === stageArea && (e.clientX - rect.left) > rect.width * 0.58) {
                    if (fishSt.phase === 'bite' || fishSt.phase === 'power' || fishSt.phase === 'cutin') {
                        handlePrimaryButtonDown();
                    }
                    return;
                }
                e.preventDefault();
                mouseStickActive = true;
                startStick('m_' + e.pointerId, e.clientX, e.clientY);
            });
            window.addEventListener('pointermove', (e) => {
                if (!mouseStickActive || !fishSt || fishSt.stick.id !== 'm_' + e.pointerId) return;
                moveStick('m_' + e.pointerId, e.clientX, e.clientY);
            });
            const endMouse = (e) => {
                if (!mouseStickActive || !fishSt || fishSt.stick.id !== 'm_' + e.pointerId) return;
                mouseStickActive = false;
                endStick('m_' + e.pointerId);
            };
            window.addEventListener('pointerup', endMouse);
            window.addEventListener('pointercancel', endMouse);
        }

        bindStickOn(stickArea);
        bindStickOn(stageArea);

        // 2. MULTI-TOUCH ACTION BUTTON (Tracks its own touch identifier independently of left stick!)
        if (actBtn) {
            let actTouchId = null;
            let actMouseActive = false;

            actBtn.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                lastAnyTouchTs = performance.now();
                if (actTouchId === null && e.changedTouches.length > 0) {
                    actTouchId = e.changedTouches[0].identifier;
                    actBtn.classList.add('pressed');
                    handlePrimaryButtonDown();
                }
            }, { passive: false });

            const endActTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                if (actTouchId === null) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === actTouchId) {
                        actTouchId = null;
                        actBtn.classList.remove('pressed');
                        handlePrimaryButtonUp();
                        break;
                    }
                }
            };
            actBtn.addEventListener('touchend', endActTouch, { passive: false });
            actBtn.addEventListener('touchcancel', endActTouch, { passive: false });

            actBtn.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouchTs < 500) return;
                e.preventDefault(); e.stopPropagation();
                actMouseActive = true;
                actBtn.classList.add('pressed');
                handlePrimaryButtonDown();
            });
            const endActMouse = () => {
                if (!actMouseActive) return;
                actMouseActive = false;
                actBtn.classList.remove('pressed');
                handlePrimaryButtonUp();
            };
            window.addEventListener('pointerup', endActMouse);
            window.addEventListener('pointercancel', endActMouse);
        }

        // 3. MULTI-TOUCH BOIL AWAKEN BUTTON (Zero disabled attr, independent touchstart + pointerdown!)
        if (boilBtn) {
            let lastBoilFire = 0;
            const fireBoil = (e) => {
                if (e && e.cancelable) e.preventDefault();
                if (e) e.stopPropagation();
                const now = performance.now();
                if (now - lastBoilFire < 180) return;
                lastBoilFire = now;
                boilBtn.classList.add('pressed');
                setTimeout(() => boilBtn.classList.remove('pressed'), 120);
                triggerBoilAwaken();
            };
            boilBtn.addEventListener('touchstart', (e) => {
                lastAnyTouchTs = performance.now();
                fireBoil(e);
            }, { passive: false });
            boilBtn.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouchTs < 500) return;
                fireBoil(e);
            });
        }

        // Prevent stuck stick on focus loss / app switch
        window.addEventListener('blur', clearStickAndInputs);
        document.addEventListener('visibilitychange', () => { if (document.hidden) clearStickAndInputs(); });

        window.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
            const was = !!keys[e.code];
            keys[e.code] = true;
            if (!was && screenMode === 'fishing' && fishSt) {
                if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') handlePrimaryButtonDown();
                if (e.code === 'KeyX' || e.code === 'KeyK' || e.code === 'ShiftLeft') triggerBoilAwaken();
            }
        });
        window.addEventListener('keyup', (e) => {
            keys[e.code] = false;
            if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') handlePrimaryButtonUp();
        });
        window.addEventListener('resize', () => { if (screenMode === 'fishing') syncCanvasSize(); });
    }

    function mainLoop(ts) {
        rafId = requestAnimationFrame(mainLoop);
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;

        if (screenMode === 'fishing' && fishSt) {
            stepFishing(dt);
            const cv = document.getElementById('fish-canvas');
            if (cv && cv.width > 0 && cv.height > 0) {
                const c = cv.getContext('2d');
                const dpr = Math.min(2, window.devicePixelRatio || 1);
                const W = cv.width / dpr, H = cv.height / dpr;
                c.save();
                c.scale(dpr, dpr);
                window.KF_RENDERER.renderScene(c, W, H, fishSt, ts / 1000);
                c.restore();
            }
        }
    }

    // =========================================================================
    // 7. PUBLIC API FOR HTML BUTTONS
    // =========================================================================
    window.KF_APP = {
        switchTab(tb) {
            activeTab = tb;
            window.KF_AUDIO.playClick(720);
            renderMenu();
        },
        goFishing(spotId) {
            window.KF_AUDIO.playClick(820);
            startFishingAt(spotId);
        },
        unlockSpot(idx) {
            const sp = window.KF_DATA.SPOTS[idx];
            if (!sp || saveData.unlockedSpots[idx] || saveData.gold < sp.unlockCost) return;
            saveData.gold -= sp.unlockCost;
            saveData.unlockedSpots[idx] = true;
            persistSave();
            window.KF_AUDIO.playSellGold();
            renderMenu();
        },
        buyGear(id) {
            const u = window.KF_DATA.GEAR_UPGRADES.find((x) => x.id === id);
            if (!u) return;
            const lv = saveData.gear[id] || 1;
            const cost = u.baseCost + (lv - 1) * u.stepCost;
            if (lv >= u.maxLv || saveData.gold < cost) return;
            saveData.gold -= cost;
            saveData.gear[id] = lv + 1;
            persistSave();
            window.KF_AUDIO.playSellGold();
            renderMenu();
        },
        buyLure(id) {
            const lr = window.KF_DATA.getLureById(id);
            if (!lr || saveData.unlockedLures.includes(id) || saveData.gold < lr.cost) return;
            saveData.gold -= lr.cost;
            saveData.unlockedLures.push(id);
            saveData.equippedLure = id;
            persistSave();
            window.KF_AUDIO.playSellGold();
            renderMenu();
        },
        equipLure(id) {
            if (!saveData.unlockedLures.includes(id)) return;
            saveData.equippedLure = id;
            persistSave();
            window.KF_AUDIO.playClick(780);
            renderMenu();
        },
        openDexDetail(sid) {
            const sp = window.KF_DATA.getSpeciesById(sid);
            const rec = saveData.dex[sid];
            if (!rec) return;
            window.KF_AUDIO.playClick(760);
            document.getElementById('dd-title').textContent = sp.title;
            document.getElementById('dd-name').textContent = sp.name;
            document.getElementById('dd-stats').textContent = `最大記録：${rec.maxCm}cm ／ 通算：${rec.count}匹 ／ KING SIZE：${rec.kingCount || 0}回`;
            document.getElementById('dd-desc').textContent = sp.desc;
            const spotNm = sp.spot >= 0 ? window.KF_DATA.SPOTS[sp.spot].name : '全海域（イレギュラー出現）';
            document.getElementById('dd-spot').textContent = `主な生息海域：${spotNm}`;
            const cv = document.getElementById('dd-canvas');
            if (cv) {
                const drawDd = () => {
                    const c = cv.getContext('2d');
                    c.clearRect(0, 0, cv.width, cv.height);
                    window.KF_RENDERER.drawRealisticFish(c, sp, cv.width, cv.height, 0, drawDd);
                };
                drawDd();
            }
            document.getElementById('dex-detail-modal').classList.remove('hidden');
        },
        closeDexDetail() {
            document.getElementById('dex-detail-modal').classList.add('hidden');
        },
        continueFishing() {
            hideAllModals();
            if (fishSt) { fishSt.phase = 'explore'; syncFishingUi(); }
        },
        returnToPort() {
            openPortAppraisalAndReturn();
        },
        finishSellAndMenu() {
            exitToPortMenu();
        },
        triggerBoil() {
            triggerBoilAwaken();
        },
        toggleMute() {
            const m = !window.KF_AUDIO.isMuted();
            window.KF_AUDIO.setMuted(m);
            document.querySelectorAll('.mute-btn').forEach((b) => {
                b.textContent = b.dataset.compact === '1' ? (m ? '🔇' : '🔊') : (m ? '🔇 音OFF' : '🔊 音ON');
            });
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        saveData = loadSave();
        if (!isKanibbeanUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        setupControls();
        renderMenu();
        lastTs = performance.now();
        rafId = requestAnimationFrame(mainLoop);
    });
})();
