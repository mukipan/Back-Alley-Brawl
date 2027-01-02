'use strict';
(function () {
    const MAIN_SAVE_KEY   = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const BPB_SAVE_KEY    = 'back_alley_bpan_boxing_save_v1';

    let saveData = null;
    let screenMode = 'menu'; // 'menu' | 'ring'
    let activeTab = 'ladder'; // 'ladder' | 'endless' | 'gym' | 'titles'
    let endlessRun = null;
    let st = null;
    let lastTs = 0;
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

    function isBPanUnlocked() {
        try { if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true; } catch (_) {}
        const ms = loadMainSave();
        // B-PAN (takeshi) is one of the 2 initial fighters in BACK ALLEY BRAWL;
        // unlocked if main save has takeshi OR if not explicitly locked!
        if (!ms) return true;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.takeshi) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.takeshi) ||
            (ms.vsUnlocked === undefined)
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
            money: 0,
            upg: { speed: 1, power: 1, guard: 1, hp: 1, stamina: 1 },
            beaten: Array(15).fill(false),
            bestWins: Array(15).fill(0),
            endlessBest: 0,
            gauntletCleared: false,
            seenSecret: { 12: false, 13: false, 14: false },
            titles: {},
            stats: {
                wins: 0, kos: 0, tkos: 0, dodges: 0, counters: 0,
                hookHits: 0, dempseyDowns: 0
            }
        };
    }

    function loadSave() {
        const def = makeDefaultSave();
        try {
            const raw = localStorage.getItem(BPB_SAVE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                def.money = Math.max(0, Number(p.money) || 0);
                if (p.upg) {
                    ['speed', 'power', 'guard', 'hp', 'stamina'].forEach((k) => {
                        def.upg[k] = Math.max(1, Math.min(15, Number(p.upg[k]) || 1));
                    });
                }
                if (Array.isArray(p.beaten)) {
                    for (let i = 0; i < Math.min(15, p.beaten.length); i++) def.beaten[i] = !!p.beaten[i];
                }
                if (Array.isArray(p.bestWins)) {
                    for (let i = 0; i < Math.min(15, p.bestWins.length); i++) def.bestWins[i] = Number(p.bestWins[i]) || 0;
                }
                def.endlessBest = Math.min(20, Math.max(0, Number(p.endlessBest) || 0));
                def.gauntletCleared = !!(p.gauntletCleared || def.endlessBest >= 20 || def.beaten[14]);
                const ss = p.seenSecret && typeof p.seenSecret === 'object' ? p.seenSecret : {};
                def.seenSecret = {
                    12: !!(ss[12] || p.omegaSeen || def.beaten[12] || def.endlessBest >= 10),
                    13: !!(ss[13] || def.beaten[13] || def.endlessBest >= 15),
                    14: !!(ss[14] || def.beaten[14] || def.endlessBest >= 20)
                };
                if (p.titles && typeof p.titles === 'object') def.titles = p.titles;
                if (p.stats && typeof p.stats === 'object') def.stats = Object.assign(def.stats, p.stats);
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        try { localStorage.setItem(BPB_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getPlayerStats() {
        const u = saveData.upg;
        const er = (endlessRun && endlessRun.active) ? endlessRun : null;
        return {
            speedMult:    (1 + (u.speed - 1) * 0.11) * (er ? (1 + er.speedBonus) : 1),
            powerMult:    (1 + (u.power - 1) * 0.22) * (er ? (1 + er.powerBonus) : 1),
            maxGuardHp:   Math.round(100 + (u.guard - 1) * 24 + (er ? er.guardBonus : 0)),
            guardRegen:   (14 + (u.guard - 1) * 2.5) * (er ? (1 + er.guardRegenBonus) : 1),
            maxHp:        130 + (u.hp - 1) * 26,
            maxStamina:   Math.round(100 + (u.stamina - 1) * 16 + (er ? er.stamBonus : 0)),
            stamRegen:    (13.5 + (u.stamina - 1) * 2.0) * (er ? (1 + er.stamRegenBonus) : 1),
            dodgeStamGain:22 + (u.stamina - 1) * 2.2
        };
    }

    function isSecretBossUnlocked(idx) {
        const k = idx !== undefined ? idx : 14;
        return !!(saveData.beaten[k] || (saveData.seenSecret && saveData.seenSecret[k]));
    }

    function isOpponentUnlocked(idx) {
        if (idx <= 0) return true;
        if (idx >= 12) return isSecretBossUnlocked(idx);
        return !!saveData.beaten[idx - 1];
    }

    // =========================================================================
    // 2. MATCH INITIALIZATION
    // =========================================================================
    function pickEndlessOpponent(matchNo, lastIdx) {
        // Fixed 20-Bout Gauntlet Boss Milestones!
        if (matchNo === 5)  return 9;   // 5戦目：👹 覇王・デモンフィスト
        if (matchNo === 10) return 12;  // 10戦目：🌌 終焉拳神・アビス・オメガ
        if (matchNo === 15) return 13;  // 15戦目：⚡ 雷帝魔神・ライジン・ギガース (10戦目より強い!)
        if (matchNo === 20) return 14;  // 20戦目：👑 絶対拳神・ゼノ・レクイエム (本作最強!!)
        let pool;
        if (matchNo <= 2)       pool = [0, 1, 2, 3];
        else if (matchNo <= 4)  pool = [4, 5, 6, 7];
        else if (matchNo <= 9)  pool = [6, 7, 8, 9, 10];
        else if (matchNo <= 14) pool = [8, 9, 10, 11];
        else                    pool = [9, 10, 11, 12]; // 16~19戦目は上位ボス軍団！
        const filtered = pool.filter((i) => i !== lastIdx);
        const arr = filtered.length ? filtered : pool;
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function buildEndlessOpponent(baseOpp, matchNo) {
        const isMilestone = (matchNo === 5 || matchNo === 10 || matchNo === 15 || matchNo === 20);
        let hpMult = 1.0, atkMult = 1.0, gMult = 1.0, paceMult = 1.0;
        if (matchNo === 20 && baseOpp.idx === 14) {
            // 20th Bout: Absolute Strongest Boss in the entire game!
            hpMult = 1.12; atkMult = 1.06; gMult = 1.06; paceMult = 0.96;
        } else if (matchNo === 15 && baseOpp.idx === 13) {
            // 15th Bout: Strictly stronger than Match 10 Abyss Omega!
            hpMult = 1.08; atkMult = 1.04; gMult = 1.04; paceMult = 0.97;
        } else if (matchNo === 10 && baseOpp.idx === 12) {
            // 10th Bout: Abyss Omega
            hpMult = 1.04; atkMult = 1.02; gMult = 1.02; paceMult = 0.98;
        } else if (baseOpp.idx >= 9) {
            const s = Math.max(0, matchNo - 5);
            hpMult   = 0.80 + s * 0.055;
            atkMult  = 0.86 + s * 0.030;
            gMult    = 0.88 + s * 0.025;
            paceMult = Math.max(0.76, 1.02 - s * 0.014);
        } else {
            const s = matchNo - 1;
            hpMult   = 0.86 + s * 0.11;
            atkMult  = 0.88 + s * 0.06;
            gMult    = 0.90 + s * 0.045;
            paceMult = Math.max(0.74, 1.04 - s * 0.026);
        }
        const rewMult = matchNo === 20 ? 3.5 : (matchNo === 15 ? 2.8 : (matchNo === 10 ? 2.2 : (isMilestone ? 1.6 : 1.0)));
        return Object.assign({}, baseOpp, {
            hp: Math.round(baseOpp.hp * hpMult),
            atk: Math.round(baseOpp.atk * atkMult),
            guardDmg: Math.round(baseOpp.guardDmg * gMult),
            pace: Math.max(0.65, baseOpp.pace * paceMult),
            money: Math.round((260 + matchNo * 130) * rewMult),
            bp: Math.round((110 + matchNo * 58) * rewMult)
        });
    }

    function startEndlessRun() {
        const ps0 = getPlayerStats();
        endlessRun = {
            active: true,
            matchNo: 1,
            wins: 0,
            curHp: ps0.maxHp,
            powerBonus: 0,
            speedBonus: 0,
            stamBonus: 0,
            stamRegenBonus: 0,
            guardBonus: 0,
            guardRegenBonus: 0,
            nextDempseyFull: false,
            totalMoney: 0,
            totalBp: 0,
            lastOppIdx: -1,
            pendingPerks: []
        };
        launchNextEndlessMatch();
    }

    function launchNextEndlessMatch() {
        if (!endlessRun || !endlessRun.active) return;
        const oppIdx = pickEndlessOpponent(endlessRun.matchNo, endlessRun.lastOppIdx);
        endlessRun.lastOppIdx = oppIdx;
        if (oppIdx >= 12 && (!saveData.seenSecret || !saveData.seenSecret[oppIdx])) {
            if (!saveData.seenSecret) saveData.seenSecret = {};
            saveData.seenSecret[oppIdx] = true;
            persistSave();
        }
        startMatch(oppIdx, { isEndless: true, matchNo: endlessRun.matchNo, wins: endlessRun.wins });
    }

    function startMatch(oppIdx, endlessOpts) {
        const isEndless = !!(endlessOpts && endlessOpts.isEndless && endlessRun && endlessRun.active);
        if (!isEndless) {
            endlessRun = null;
            if (!isOpponentUnlocked(oppIdx)) return;
        }
        const D = window.BPB_DATA;
        const baseOpp = D.getOpponent(oppIdx);
        const opp = isEndless ? buildEndlessOpponent(baseOpp, endlessOpts.matchNo) : baseOpp;
        const ps = getPlayerStats();

        const startHp = isEndless ? Math.max(Math.round(ps.maxHp * 0.25), Math.min(ps.maxHp, endlessRun.curHp)) : ps.maxHp;
        const startDempsey = (isEndless && endlessRun.nextDempseyFull) ? 100 : 0;
        if (isEndless) endlessRun.nextDempseyFull = false;
        const isSecretIntrusion = (opp.idx >= 12);

        window.BPB_AUDIO.unlock();
        window.BPB_AUDIO.setBgm(true);
        screenMode = 'ring';

        st = {
            opp,
            oppIdx,
            isEndless,
            endlessMatchNo: isEndless ? endlessOpts.matchNo : 0,
            endlessWins: isEndless ? endlessOpts.wins : 0,
            secretBossIntro: isSecretIntrusion,
            phase: 'round_intro',
            round: 1,
            roundTimer: D.ROUND_SEC,
            roundIntroTimer: isSecretIntrusion ? 2.25 : 1.55,
            roundEndTimer: 0,
            downCount: 0,
            downSubT: 0,
            enemyGetupAt: 6,
            getupProgress: 0,
            getupNeed: 1.0,
            player: {
                hp: startHp, maxHp: ps.maxHp,
                stamina: ps.maxStamina, maxStamina: ps.maxStamina,
                guardHp: ps.maxGuardHp, maxGuardHp: ps.maxGuardHp,
                guarding: false,
                guardBreakTimer: 0,
                downs: 0,
                gotUpOnce: false,
                dodgeType: null,
                dodgeTimer: 0, dodgeDur: 0.34, dodgeEase: 0, dodgeCd: 0,
                dodgeRewarded: false,
                punch: null,
                lastHookSide: 'right',
                dempseyGauge: startDempsey,
                dempseyTimer: 0,
                dempseyAutoCd: 0,
                hitFlash: 0,
                hitKickDir: 1,
                guardRecoil: 0,
                comboCount: 0,
                comboChain: 0,
                comboTimer: 0,
                comboMaxTimer: 0.54,
                lastComboKey: '',
                bufferedPunch: null,
                comboDisplayStage: 0,
                comboDisplayTimer: 0,
                comboDisplayText: ''
            },
            enemy: {
                hp: opp.hp, maxHp: opp.hp,
                downs: 0,
                state: 'idle', // 'idle' | 'guard' | 'telegraph' | 'attack' | 'recover' | 'hit' | 'down'
                stateTimer: 0.9,
                guardSide: 'center', // 'left' | 'right' | 'center'
                curMove: null,
                comboQueue: [],
                hitResolved: false,
                counterWindow: 0,
                stunTimer: 0,
                hitFlash: 0,
                hitDir: 1,
                hitSnapX: 0, hitSnapY: 0,
                downAnim: 0,
                downFallDir: 1,
                matCrashed: false,
                // Boss Unique Skill State (Active for #10 Demon, #11 Reaper, #12 Dragon King, EX #13 Omega!)
                skillCd: opp.skill ? Math.max(4.5, opp.skill.cd * 0.55) : 999,
                magmaTimer: 0,
                gravityTimer: 0,
                scaleArmor: 0,
                voidBarrier: 0,
                voidFastNext: false,
                eclipseAwakened: false,
                thunderTimer: 0,
                aegisStacks: 0,
                genesisAwakened: false,
                shiftX: 0, dropY: 0, lungeZ: 0
            },
            stickDx: 0, stickDy: 0,
            stick: { active: false, id: null, ox: 0, oy: 0, cx: 0, cy: 0, rawOx: 0, rawOy: 0, dodgedThisTilt: false },
            guardHeld: false,
            _lastSpecialSig: '',
            _lastHookLabel: '',
            particles: [],
            floatTexts: [],
            impactRings: [],
            slashArcs: [],
            incomingFist: null,
            hitStop: 0,
            camZoom: 0,
            camKickX: 0,
            camKickY: 0,
            camTilt: 0,
            ropeBounce: 0,
            mangaLines: 0,
            shake: 0,
            flashBulb: 0,
            slowMoTimer: 0,
            slowMoScale: 1.0,
            victoryCelebration: false,
            finishMoveName: '',
            pendingWin: null,
            replayRing: [],
            koReplayFrames: [],
            koReplayIdx: 0,
            koReplayActive: false,
            koReplayBoomPlayed: false,
            koReplayReturnToResult: false,
            confetti: []
        };

        document.getElementById('menu-screen').classList.add('hidden');
        document.getElementById('ring-screen').classList.remove('hidden');
        document.getElementById('result-modal').classList.add('hidden');
        const pkMod = document.getElementById('perk-modal');
        if (pkMod) pkMod.classList.add('hidden');
        if (isSecretIntrusion) {
            window.BPB_AUDIO.playBossWarning();
            st.shake = 0.72;
            st.flashBulb = 1.0;
        } else {
            window.BPB_AUDIO.playBell(1);
        }
        addFloatText(0.5, 0.34, opp.introLine, '#fef9c3', 12);
        syncCanvasSize();
        syncSpecialButton();
        syncHookLabel();
    }

    function addSparks(nx, ny, col, cnt) {
        if (!st) return;
        for (let i = 0; i < (cnt || 10); i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 0.08 + Math.random() * 0.24;
            st.particles.push({
                x: nx, y: ny, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 0.05,
                r: 2.2 + Math.random() * 3.8, color: col || '#fde047',
                life: 0.32 + Math.random() * 0.22, maxLife: 0.54
            });
        }
    }

    function addFloatText(nx, ny, text, color, size) {
        if (!st) return;
        if (st.floatTexts.length > 5) st.floatTexts.shift();
        st.floatTexts.push({ x: nx, y: ny, text, color: color || '#fef08a', size: size || 17, life: 1.25 });
    }

    function addSweatSpray(nx, ny, dirX, count) {
        if (!st) return;
        for (let i = 0; i < (count || 10); i++) {
            const ang = (dirX >= 0 ? -0.45 : Math.PI + 0.45) + (Math.random() - 0.5) * 1.1;
            const spd = 0.22 + Math.random() * 0.34;
            st.particles.push({
                x: nx, y: ny,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 0.10,
                r: 2.0 + Math.random() * 2.5,
                color: i % 3 === 0 ? '#ffffff' : '#bae6fd',
                sweat: true,
                life: 0.28 + Math.random() * 0.20,
                maxLife: 0.48
            });
        }
    }

    function addImpactRing(nx, ny, color, maxR) {
        if (!st) return;
        st.impactRings.push({ x: nx, y: ny, color: color || '#fde047', maxR: maxR || 85, life: 0.26, maxLife: 0.26 });
    }

    function addSlashArc(kind, color) {
        if (!st) return;
        st.slashArcs.push({ kind, color: color || '#fef08a', life: 0.18, maxLife: 0.18 });
    }

    // =========================================================================
    // 3. PLAYER ACTIONS (Punches, Left/Right Hook, Dodges, Guard, Dempsey Roll)
    // =========================================================================
    function isPlayerExhausted() {
        return !!(st && st.player.stamina <= st.player.maxStamina * 0.14);
    }

    function triggerDodge(dir) {
        if (!st || st.phase !== 'fight') return;
        const p = st.player;
        if (p.guardBreakTimer > 0 || p.dodgeTimer > 0 || p.dodgeCd > 0 || p.dempseyTimer > 0) return;

        const exh = isPlayerExhausted();
        const slow = exh ? 1.45 : 1.0;

        // Slight stamina cost for dodging (6 stamina; recovered +22~+36 on successful dodge!)
        p.stamina = Math.max(0, p.stamina - 6);
        p.punch = null; // Allow dodge-canceling punch recovery for crisp Boxing responsiveness!
        p.guarding = false;
        p.dodgeType = dir; // 'left' | 'right' | 'back'
        p.dodgeDur = (dir === 'back' ? 0.38 : 0.34) * slow;
        p.dodgeTimer = p.dodgeDur;
        p.dodgeCd = 0.10 * slow;
        p.dodgeRewarded = false;
        window.BPB_AUDIO.playDodge(false);
        if (exh) window.BPB_AUDIO.playExhausted();
    }

    const COMBO_STAGE_TABLE = [
        { startupMult: 1.00, recMult: 1.00, dmgMult: 1.00 }, // unused 0
        { startupMult: 1.00, recMult: 1.00, dmgMult: 1.00 }, // 1st hit (single)
        { startupMult: 0.78, recMult: 0.85, dmgMult: 1.15 }, // 2nd hit (-22% startup, +15% dmg!)
        { startupMult: 0.64, recMult: 0.76, dmgMult: 1.30 }, // 3rd hit (-36% startup, +30% dmg!)
        { startupMult: 0.52, recMult: 0.82, dmgMult: 1.50 }  // 4th FINISH (-48% startup, +50% dmg!)
    ];

    function resetPlayerCombo() {
        if (!st || !st.player) return;
        st.player.comboChain = 0;
        st.player.comboTimer = 0;
        st.player.lastComboKey = '';
        st.player.bufferedPunch = null;
    }

    function resolveHookSide(punchId, p) {
        const spec = window.BPB_DATA.PUNCHES[punchId];
        if (!spec) return 'right';
        if (punchId !== 'hook') return spec.hand;
        if (st.stickDx <= -0.25) return 'left';
        if (st.stickDx >= 0.25) return 'right';
        return (p.lastHookSide === 'left' ? 'right' : 'left');
    }

    function startPunchNow(punchId) {
        const p = st.player;
        const spec = window.BPB_DATA.PUNCHES[punchId];
        if (!spec) return;
        const ps = getPlayerStats();
        const exh = isPlayerExhausted();

        const side = resolveHookSide(punchId, p);
        if (punchId === 'hook') p.lastHookSide = side;

        // Distinct move key: different punches OR alternating Left Hook <-> Right Hook qualify for Combination Speed-Up!
        const moveKey = punchId === 'hook' ? ('hook_' + side) : punchId;
        const canChain = !exh && p.comboChain >= 1 && p.comboTimer > 0 && moveKey !== p.lastComboKey;
        const comboStage = canChain ? Math.min(4, p.comboChain + 1) : 1;
        const cCfg = COMBO_STAGE_TABLE[comboStage];

        // Exhaustion disables combo acceleration & slows punches down 1.55x!
        const speedFac = ps.speedMult / (exh ? 1.55 : 1.0);
        const effStartup = Math.max(0.055, (spec.startup * cCfg.startupMult) / speedFac);
        const effRec     = Math.max(0.075, (spec.recovery * cCfg.recMult) / speedFac);

        // Consume Stamina (combo chains demand smart stamina budgeting!)
        p.stamina = Math.max(0, p.stamina - spec.stam);
        p.guarding = false;
        p.dodgeType = null; p.dodgeTimer = 0;
        p.bufferedPunch = null;

        p.punch = {
            id: punchId,
            side,
            moveKey,
            comboStage,
            comboDmgMult: cCfg.dmgMult,
            phase: 'startup',
            t: 0,
            startup: effStartup,
            active: spec.active,
            recovery: effRec,
            hitDone: false,
            wasCleanHit: false
        };
        window.BPB_AUDIO.playWhoosh(spec.weight || 1, comboStage);
        if (exh) {
            window.BPB_AUDIO.playExhausted();
            addFloatText(0.5, 0.72, '💦 体力切れでコンボ加速不可!!', '#fb923c', 13);
        }
    }

    function triggerPunch(punchId) {
        if (!st) return;
        if (st.phase === 'player_down') { mashGetUp(); return; }
        if (st.phase === 'ko_replay') { finishKoReplay(); return; }
        if (st.phase !== 'fight') return;

        const p = st.player;
        if (p.guardBreakTimer > 0) return;
        if (p.dempseyTimer > 0) {
            p.dempseyAutoCd = Math.max(0.02, p.dempseyAutoCd - 0.028);
            return;
        }
        if (p.dodgeTimer > 0 && p.dodgeTimer > p.dodgeDur * 0.45) return; // Can punch out of tail end of dodge!

        // If currently mid-punch: allow Hit-Confirm Cancel OR smooth Input Buffer for silky Combinations!
        if (p.punch) {
            const pk = p.punch;
            const canCancelNow = pk.hitDone && pk.wasCleanHit && (pk.phase === 'recovery' || (pk.phase === 'active' && pk.t >= pk.active * 0.45));
            if (canCancelNow && p.comboChain >= 1 && p.comboTimer > 0) {
                startPunchNow(punchId);
                return;
            }
            // Buffer input during startup/early-active so rhythmic tapping chains effortlessly!
            p.bufferedPunch = { id: punchId, t: 0.24 };
            return;
        }

        startPunchNow(punchId);
    }

    function stopDempseyRoll(showText) {
        if (!st || !st.player) return;
        const wasActive = st.player.dempseyTimer > 0;
        st.player.dempseyTimer = 0;
        st.player.dempseyAutoCd = 0;
        if (wasActive && showText) {
            addFloatText(0.5, 0.54, '🔥 デンプシーロール終了！', '#bae6fd', 14);
        }
        syncSpecialButton();
    }

    function triggerDempseyRoll() {
        if (!st) return;
        if (st.phase === 'player_down') { mashGetUp(); return; }
        if (st.phase === 'ko_replay') { finishKoReplay(); return; }
        if (st.phase !== 'fight') return;
        const p = st.player;
        // NEVER cancel Dempsey Roll on accidental repeat tap! Instead tapping accelerates the rush!
        if (p.dempseyTimer > 0) {
            p.dempseyAutoCd = Math.max(0.02, p.dempseyAutoCd - 0.035);
            addSparks(0.5, 0.62, '#fde047', 5);
            return;
        }
        if (p.dempseyGauge < 99.5) {
            window.BPB_AUDIO.playClick(340);
            addFloatText(0.5, 0.62, `🔥 デンプシー ${Math.floor(p.dempseyGauge)}% (回避＆カウンターで溜まる!)`, '#fed7aa', 12);
            return;
        }
        // Cleanly clear lingering punch/buffer/dodge/hitStop so Dempsey ALWAYS fires reliably!
        resetPlayerCombo();
        p.dempseyGauge = 0;
        p.dempseyTimer = 3.6;
        p.dempseyAutoCd = 0.05;
        p.guardBreakTimer = 0;
        p.guarding = false;
        p.dodgeType = null; p.dodgeTimer = 0; p.dodgeEase = 0;
        p.stamina = Math.min(p.maxStamina, p.stamina + p.maxStamina * 0.48);
        p.punch = null;
        st.hitStop = 0;
        st.shake = 0.55;
        st.flashBulb = 0.45;
        window.BPB_AUDIO.playDempseyStart();
        addFloatText(0.5, 0.40, '🔥🥊 紅蓮・ジェットデンプシーロール!!', '#fde047', 19);
        syncSpecialButton();
    }

    function mashGetUp() {
        if (!st || st.phase !== 'player_down') return;
        st.getupProgress = Math.min(1, st.getupProgress + 0.105);
        window.BPB_AUDIO.playClick(720 + st.getupProgress * 300);
        if (st.getupProgress >= 1) {
            const p = st.player;
            const ps = getPlayerStats();
            p.hp = Math.round(ps.maxHp * (p.downs === 1 ? 0.56 : 0.42));
            p.stamina = Math.round(ps.maxStamina * 0.75);
            p.guardHp = ps.maxGuardHp;
            p.guardBreakTimer = 0;
            p.gotUpOnce = true;
            st.phase = 'fight';
            st.enemy.state = 'idle';
            st.enemy.stateTimer = 0.85;
            st.enemy.curMove = null;
            window.BPB_AUDIO.playBell(1);
            addFloatText(0.5, 0.44, '🔥 根性で立ち上がった!! FIGHT!!', '#4ade80', 18);
        }
    }

    function resolvePlayerPunchHit(pk, isDempseyHit) {
        const p = st.player, e = st.enemy;
        if (e.state === 'down') return;
        const spec = window.BPB_DATA.PUNCHES[pk.id];
        const ps = getPlayerStats();

        const isCounter = (e.counterWindow > 0 || e.state === 'telegraph' || e.state === 'recover');
        // Check if Enemy is guarding (Hooks from the open side or Uppercuts pierce/break enemy guard!)
        let blocked = false;
        if (e.state === 'guard' && !isDempseyHit) {
            if (pk.id === 'hook' && ((e.guardSide === 'left' && pk.side === 'right') || (e.guardSide === 'right' && pk.side === 'left'))) {
                blocked = false; // Hook wrapped cleanly around their guard!
                addFloatText(0.5, 0.44, `🌪️ ${pk.side === 'left' ? '左' : '右'}フックがガードを回り込んだ!!`, '#fde047', 14);
            } else if (pk.id === 'upper') {
                blocked = false; // Uppercut splits high guard!
                e.state = 'hit'; e.stateTimer = 0.35;
                addFloatText(0.5, 0.44, '⬆️ アッパーでガードこじ開け!!', '#fde047', 14);
            } else {
                blocked = true;
            }
        }

        const cs = isDempseyHit ? 1 : (pk.comboStage || 1);
        const comboMult = isDempseyHit ? 1.0 : (pk.comboDmgMult || 1.0);
        const isFinish4 = !blocked && !isDempseyHit && cs >= 4;
        const exhPenalty = (isPlayerExhausted() && !isDempseyHit) ? 0.52 : 1.0;
        let dmg = Math.round(spec.dmg * ps.powerMult * comboMult * exhPenalty * (isCounter ? 1.45 : 1.0) * (isDempseyHit ? 0.58 : 1.0));
        const isHeavyBreak = (isCounter || pk.id === 'upper' || isFinish4 || isDempseyHit);

        // BOSS SKILL INTERACTION ON PLAYER HIT (Dragon Scales / Void Barrier / Magma Extinguish!)
        if (!blocked) {
            if (e.scaleArmor > 0) {
                if (isHeavyBreak) {
                    e.scaleArmor = 0;
                    dmg += 68;
                    e.stunTimer = Math.max(e.stunTimer, 1.15);
                    st.shake = 0.65; st.mangaLines = 0.30;
                    window.BPB_AUDIO.playSkillBreak();
                    addImpactRing(0.5, 0.42, '#fef08a', 155);
                    addFloatText(0.5, 0.28, '💥 龍鱗アーマー粉砕!! (+68＆大怯み!)', '#fef08a', 18);
                } else {
                    e.scaleArmor--;
                    dmg = Math.max(4, Math.round(dmg * 0.45));
                    addSparks(0.5, 0.44, '#fde047', 10);
                    addFloatText(0.5, 0.28, `🐉 龍鱗軽減! (残${e.scaleArmor}枚 / アッパー・反撃で粉砕!)`, '#7dd3fc', 13);
                }
            } else if (e.voidBarrier > 0) {
                if (isHeavyBreak) {
                    e.voidBarrier = 0;
                    dmg += 85;
                    e.stunTimer = Math.max(e.stunTimer, 1.05);
                    st.shake = 0.68; st.mangaLines = 0.32;
                    window.BPB_AUDIO.playSkillBreak();
                    addImpactRing(0.5, 0.42, '#38bdf8', 165);
                    addFloatText(0.5, 0.28, '💥 次元障壁崩壊!! (+85＆大怯み!)', '#7dd3fc', 18);
                } else {
                    e.voidBarrier--;
                    dmg = Math.max(3, Math.round(dmg * 0.30));
                    window.BPB_AUDIO.playGuardHit();
                    addSparks(0.5, 0.44, '#38bdf8', 12);
                    addFloatText(0.5, 0.28, `🌌 次元障壁カット! (残${e.voidBarrier}枚 / 強打・反撃で破壊!)`, '#bae6fd', 13);
                }
            }
            if (e.aegisStacks > 0) {
                if (isHeavyBreak) {
                    e.aegisStacks = 0;
                    dmg += 130;
                    e.stunTimer = Math.max(e.stunTimer, 1.15);
                    st.shake = 0.72; st.mangaLines = 0.36;
                    window.BPB_AUDIO.playSkillBreak();
                    addImpactRing(0.5, 0.42, '#fde047', 180);
                    addFloatText(0.5, 0.28, '💥 神域イージス完全粉砕!! (+130＆大怯み!)', '#fde047', 18);
                } else {
                    e.aegisStacks--;
                    dmg = Math.max(3, Math.round(dmg * 0.25));
                    window.BPB_AUDIO.playGuardHit();
                    addSparks(0.5, 0.44, '#fde047', 14);
                    addFloatText(0.5, 0.28, `👑 神域イージス軽減! (残${e.aegisStacks}枚 / 強打・反撃で粉砕!)`, '#fef08a', 13);
                }
            }
            if (e.thunderTimer > 0) {
                if (isHeavyBreak) {
                    e.thunderTimer = 0;
                    dmg += 110;
                    e.stunTimer = Math.max(e.stunTimer, 1.15);
                    p.stamina = Math.min(p.maxStamina, p.stamina + 28);
                    st.shake = 0.68; st.mangaLines = 0.32;
                    window.BPB_AUDIO.playSkillBreak();
                    addImpactRing(0.5, 0.42, '#38bdf8', 170);
                    addFloatText(0.5, 0.28, '⚡ 雷帝コア放電粉砕!! (+110＆体力+28!)', '#7dd3fc', 18);
                } else {
                    // Static recoil on light neutral jabs!
                    p.hp = Math.max(1, p.hp - 7);
                    addSparks(0.5, 0.68, '#fef08a', 8);
                    addFloatText(0.5, 0.56, '⚡ 帯電反撃 -7 (強打/回避で放電せよ!)', '#fef08a', 13);
                }
            }
            if (e.magmaTimer > 0 && isHeavyBreak) {
                e.magmaTimer = 0;
                dmg += 48;
                e.stunTimer = Math.max(e.stunTimer, 1.05);
                window.BPB_AUDIO.playSkillBreak();
                addImpactRing(0.5, 0.42, '#7dd3fc', 140);
                addFloatText(0.5, 0.28, '💧 獄炎マグマ鎮火!! (+48＆大怯み!)', '#7dd3fc', 17);
            }
        }
        if (blocked) {
            dmg = Math.max(2, Math.round(dmg * 0.22));
            e.hp = Math.max(0, e.hp - dmg);
            e.hitFlash = 0.10;
            // Blocked punches break the combination chain!
            resetPlayerCombo();
            window.BPB_AUDIO.playGuardHit();
            addSparks(0.5, 0.45, '#7dd3fc', 6);
            addFloatText(0.5, 0.40, `🛡️ ガードされた (-${dmg})`, '#93c5fd', 13);
        } else {
            e.hp = Math.max(0, e.hp - dmg);
            e.hitFlash = 0.20;
            e.hitDir = pk.side === 'left' ? 1 : -1;
            p.comboCount++;
            if (pk.id === 'hook') saveData.stats.hookHits = (saveData.stats.hookHits || 0) + 1;

            // Update Combination Chain State (Clean hit opens cancel window up to 4-Hit Finish!)
            if (!isDempseyHit) {
                pk.wasCleanHit = true;
                if (isFinish4) {
                    p.comboDisplayStage = 4;
                    p.comboDisplayTimer = 1.35;
                    p.comboDisplayText = '🔥 4 HIT COMBINATION FINISH!!';
                    resetPlayerCombo();
                    // Guaranteed dramatic stagger on 4-Hit Finish!
                    e.stunTimer = Math.max(e.stunTimer, 0.78);
                    e.state = 'hit'; e.stateTimer = 0.56; e.curMove = null; e.comboQueue = [];
                    st.flashBulb = 0.42;
                } else {
                    p.comboChain = cs;
                    p.comboTimer = p.comboMaxTimer;
                    p.lastComboKey = pk.moveKey || pk.id;
                    if (cs >= 2) {
                        p.comboDisplayStage = cs;
                        p.comboDisplayTimer = 0.95;
                        p.comboDisplayText = cs === 3 ? '⚡ 3 HIT COMBO!! (超加速!)' : '⚡ 2 HIT COMBO! (SPEED UP!)';
                    }
                }
            }

            if (isCounter) {
                saveData.stats.counters = (saveData.stats.counters || 0) + 1;
                e.stunTimer = Math.max(e.stunTimer, 0.95);
                e.counterWindow = 0;
                st.flashBulb = 0.30;
            }

            // Enemy Guard Timing: Single-move spam still triggers guard on 3rd hit,
            // while true Combinations keep enemy reeling cleanly through the 4-Hit Finish!
            if (!isFinish4) {
                if (e.state === 'telegraph' && (pk.id === 'upper' || cs >= 3 || isDempseyHit)) {
                    e.state = 'hit'; e.stateTimer = 0.42; e.curMove = null; e.comboQueue = [];
                } else if (e.state === 'idle' || e.state === 'recover' || e.state === 'guard' || e.state === 'hit') {
                    const neutralSpamGuard = (cs === 1 && p.comboCount >= 3);
                    const postComboGuard   = (p.comboCount >= 5);
                    if ((neutralSpamGuard || postComboGuard) && !isCounter && !isDempseyHit) {
                        e.state = 'guard';
                        e.guardSide = Math.random() < 0.5 ? 'left' : 'right';
                        e.stateTimer = 0.90;
                        p.comboCount = 0;
                        resetPlayerCombo();
                    } else {
                        e.state = 'hit';
                        e.stateTimer = isCounter ? 0.46 : (cs >= 2 ? 0.36 : 0.25);
                    }
                }
            } else {
                p.comboCount = 0;
            }

            if (!isDempseyHit) {
                const comboGaugeBonus = isFinish4 ? 14 : (cs >= 2 ? cs * 2 : 0);
                p.dempseyGauge = Math.min(100, p.dempseyGauge + (isCounter ? 14 : 5) + comboGaugeBonus);
            }

            const w = spec.weight || 2;
            const snapDir = pk.side === 'left' ? 1 : -1;
            const comboBoost = cs >= 4 ? 1.38 : (cs === 3 ? 1.18 : (cs === 2 ? 1.08 : 1.0));
            // VISCERAL HIT-FEEL: Scales up dynamically with Combination Stage!
            st.hitStop = isDempseyHit ? 0.025 : Math.min(0.165, (spec.hitStop || 0.05) * (isCounter ? 1.28 : 1.0) * (isFinish4 ? 1.30 : 1.0));
            st.camZoom = Math.max(st.camZoom, ((w >= 4 || isCounter || isFinish4) ? 0.090 : (w === 3 || cs >= 3 ? 0.060 : (w === 2 ? 0.034 : 0.016))));
            st.camKickX = snapDir * (4 + w * 3.5) * comboBoost;
            st.camKickY = pk.id === 'upper' ? -16 : -4;
            e.hitSnapX = snapDir * (14 + w * 7) * comboBoost;
            e.hitSnapY = pk.id === 'upper' ? -26 : -6;
            st.shake = Math.min(0.75, ((w >= 4 || isCounter || isFinish4) ? 0.56 : (w === 3 || cs >= 3 ? 0.38 : (w === 2 ? 0.24 : 0.12))));
            if (w >= 4 || isCounter || isFinish4) st.mangaLines = isFinish4 ? 0.32 : 0.24;

            // Escalating Combination Trail Colors: White -> Gold (2) -> Blaze Orange (3) -> Crimson Finish (4)!
            const trailCol = isFinish4 ? '#ef4444' : (cs === 3 ? '#fb923c' : (cs === 2 || isCounter ? '#fde047' : (w >= 3 ? '#fb923c' : '#e0f2fe')));
            const arcKind = pk.id === 'hook' ? (pk.side === 'left' ? 'hook_l' : 'hook_r') : (pk.id === 'upper' ? 'upper' : 'straight');
            addSlashArc(arcKind, trailCol);
            addImpactRing(0.5 + snapDir * 0.03, 0.42, trailCol, (45 + w * 22) * comboBoost);
            addSweatSpray(0.5, 0.38, snapDir, 5 + w * 4 + (cs >= 2 ? cs * 3 : 0));
            addSparks(0.5 + (pk.side === 'left' ? -0.04 : 0.04), 0.42, trailCol, 6 + w * 3 + (cs >= 2 ? cs * 3 : 0));

            window.BPB_AUDIO.playHit(w, isCounter, cs);
            const lbl = isFinish4
                ? `🔥 4連フィニッシュ!! -${dmg}`
                : (isCounter
                    ? `💥 COUNTER!! -${dmg}`
                    : (cs >= 2
                        ? `⚡ ${cs}連コンボ! -${dmg}`
                        : (pk.id === 'upper' ? `⬆️ アッパー炸裂!! -${dmg}`
                        : (pk.id === 'hook' ? `🌪️ ${pk.side === 'left' ? '左' : '右'}フック -${dmg}` : `👊 -${dmg}`))));
            addFloatText(0.5 + (Math.random() - 0.5) * 0.14, 0.36, lbl, isFinish4 ? '#fef08a' : (isCounter || cs >= 2 ? '#fde047' : (w >= 3 ? '#fed7aa' : '#ffffff')), (isCounter || isFinish4 || w >= 4) ? 19 : 15);
        }

        // Record finishing move name & impact frame for Slow-Mo KO Replay!
        if (e.hp <= 0) {
            const finLabel = isDempseyHit
                ? '紅蓮・ジェットデンプシーロール!!'
                : (blocked
                    ? `ガード貫通・${spec.name}!!`
                    : (isFinish4 ? `4連フィニッシュ・${spec.name}!!` : (isCounter ? `COUNTER・${spec.name}!!` : spec.name)));
            st.finishMoveName = finLabel;
            captureReplaySnapshot();
            triggerEnemyKnockdown(isCounter || pk.id === 'upper' || isDempseyHit, isDempseyHit);
        }
    }

    function captureReplaySnapshot() {
        if (!st) return;
        const p = st.player, e = st.enemy;
        const snap = {
            pPunch: p.punch ? { id: p.punch.id, side: p.punch.side, phase: p.punch.phase, t: p.punch.t, startup: p.punch.startup, active: p.punch.active, recovery: p.punch.recovery, comboStage: p.punch.comboStage || 1 } : null,
            pDempsey: p.dempseyTimer > 0,
            pDodgeType: p.dodgeType,
            pDodgeEase: p.dodgeEase,
            pGuarding: p.guarding,
            eState: e.state,
            eDownAnim: e.downAnim || 0,
            eDownDir: e.downFallDir || 1,
            eHitFlash: e.hitFlash,
            eHitDir: e.hitDir,
            eHitSnapX: e.hitSnapX,
            eHitSnapY: e.hitSnapY,
            eHp: e.hp,
            ropeBounce: st.ropeBounce,
            mangaLines: st.mangaLines,
            particles: st.particles.slice(-28).map((pt) => ({ x: pt.x, y: pt.y, vx: pt.vx, vy: pt.vy, r: pt.r, color: pt.color, sweat: !!pt.sweat, life: pt.life, maxLife: pt.maxLife })),
            impactRings: st.impactRings.map((r) => ({ x: r.x, y: r.y, color: r.color, maxR: r.maxR, life: r.life, maxLife: r.maxLife })),
            slashArcs: st.slashArcs.map((a) => ({ kind: a.kind, color: a.color, life: a.life, maxLife: a.maxLife }))
        };
        if (st.pendingWin) {
            if (st.koReplayFrames.length < 130) st.koReplayFrames.push(snap);
        } else {
            st.replayRing.push(snap);
            if (st.replayRing.length > 40) st.replayRing.shift();
        }
    }

    function spawnMatDust(nx, ny) {
        if (!st) return;
        for (let i = 0; i < 16; i++) {
            const ang = Math.PI + (Math.random() - 0.5) * Math.PI * 0.9;
            const spd = 0.08 + Math.random() * 0.22;
            st.particles.push({
                x: nx + (Math.random() - 0.5) * 0.16,
                y: ny + (Math.random() - 0.5) * 0.03,
                vx: Math.cos(ang) * spd,
                vy: -0.04 - Math.random() * 0.14,
                r: 5 + Math.random() * 7,
                color: 'rgba(226,232,240,0.75)',
                life: 0.42 + Math.random() * 0.30,
                maxLife: 0.72
            });
        }
    }

    function spawnVictoryConfetti() {
        if (!st) return;
        const cols = ['#fde047', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#ffffff'];
        st.confetti = [];
        for (let i = 0; i < 42; i++) {
            st.confetti.push({
                x: Math.random(),
                y: -0.05 - Math.random() * 0.45,
                vx: (Math.random() - 0.5) * 0.14,
                vy: 0.18 + Math.random() * 0.22,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 7,
                w: 5 + Math.random() * 5,
                h: 3 + Math.random() * 3,
                color: cols[i % cols.length]
            });
        }
    }

    function startKoReplay(fromResultModal) {
        if (!st || !st.koReplayFrames || st.koReplayFrames.length < 8) {
            if (st && st.pendingWin) {
                const m = st.pendingWin.methodText;
                st.pendingWin = null;
                finishMatch(true, m);
            }
            return;
        }
        st.koReplayReturnToResult = !!fromResultModal;
        st.koReplayActive = true;
        st.koReplayIdx = 0;
        st.koReplayBoomPlayed = false;
        st.phase = 'ko_replay';
        document.getElementById('result-modal').classList.add('hidden');
        const skipBtn = document.getElementById('btn-skip-replay');
        if (skipBtn) skipBtn.classList.remove('hidden');
        window.BPB_AUDIO.playSlowMoBoom();
        window.BPB_AUDIO.playCrowdCheer(true);
    }

    function finishKoReplay() {
        if (!st || st.phase !== 'ko_replay') return;
        st.koReplayActive = false;
        const skipBtn = document.getElementById('btn-skip-replay');
        if (skipBtn) skipBtn.classList.add('hidden');
        if (st.koReplayReturnToResult) {
            st.phase = 'result';
            document.getElementById('result-modal').classList.remove('hidden');
        } else if (st.pendingWin) {
            const m = st.pendingWin.methodText;
            st.pendingWin = null;
            finishMatch(true, m);
        } else {
            st.phase = 'result';
            document.getElementById('result-modal').classList.remove('hidden');
        }
    }

    function triggerEnemyKnockdown(isHeavyFinish, isDempsey) {
        const e = st.enemy;
        stopDempseyRoll(false);
        resetPlayerCombo();
        st.player.dodgeType = null;
        st.player.dodgeTimer = 0;
        st.player.dodgeEase = 0;

        e.downs++;
        e.state = 'down';
        e.downAnim = 0.0;
        e.downFallDir = e.hitDir || 1;
        e.matCrashed = false;
        e.curMove = null;
        e.comboQueue = [];
        e.stunTimer = 0;
        e.magmaTimer = 0;
        e.gravityTimer = 0;
        e.scaleArmor = 0;
        e.voidBarrier = 0;
        e.voidFastNext = false;
        e.thunderTimer = 0;
        e.aegisStacks = 0;

        st.shake = 0.85;
        st.hitStop = 0.14;
        st.slowMoTimer = 0.62;
        st.slowMoScale = 0.28;
        st.camZoom = 0.15;
        st.ropeBounce = 1.0;
        st.mangaLines = 0.55;
        st.flashBulb = 1.1;
        addImpactRing(0.5, 0.44, '#fde047', 175);
        addSweatSpray(0.5, 0.38, 1, 16);
        addSweatSpray(0.5, 0.38, -1, 16);
        if (isDempsey) saveData.stats.dempseyDowns = (saveData.stats.dempseyDowns || 0) + 1;

        window.BPB_AUDIO.playKnockdown();
        addSparks(0.5, 0.46, '#fde047', 26);

        // Seed KO Replay buffer with the exact ~32 frames leading into this knockdown!
        st.koReplayFrames = st.replayRing.slice(-32);
        captureReplaySnapshot();

        if (e.downs >= window.BPB_DATA.TKO_DOWNS) {
            // 3-Knockdown TKO!! Live dramatic slow-mo fall + Victory Fist-Pump + Crowd Roar -> Slow-Mo Replay!
            st.pendingWin = { methodText: 'TKO（3ノックダウン）', timer: 1.75 };
            st.phase = 'ko_finish';
            st.victoryCelebration = true;
            spawnVictoryConfetti();
            window.BPB_AUDIO.playBell(3);
            window.BPB_AUDIO.playCrowdCheer(true);
            addFloatText(0.5, 0.30, '🔔 TKO VICTORY!! 3ノックダウン!!', '#fde047', 22);
            return;
        }

        st.player.punch = null;
        const pureKo = (e.downs === 2 && isHeavyFinish && Math.random() < 0.45);
        st.enemyGetupAt = pureKo ? 11 : (5 + e.downs + Math.floor(Math.random() * 2));
        st.downCount = 1;
        st.downSubT = 0;
        st.phase = 'enemy_down';
    }

    function triggerPlayerKnockdown() {
        const p = st.player;
        p.downs++;
        p.guarding = false;
        p.punch = null;
        p.dodgeType = null; p.dodgeTimer = 0;
        stopDempseyRoll(false);
        st.shake = 0.85;
        window.BPB_AUDIO.playKnockdown();

        if (p.downs >= window.BPB_DATA.TKO_DOWNS) {
            finishMatch(false, 'TKO敗北（3ノックダウン）');
            return;
        }

        st.phase = 'player_down';
        st.downCount = 1;
        st.downSubT = 0;
        st.getupProgress = 0;
        st.getupNeed = p.downs === 1 ? 1.0 : 1.35;
    }

    // =========================================================================
    // 4. ENEMY AI & COMBAT STEP
    // =========================================================================
    // =========================================================================
    // BOSS UNIQUE SKILL ENGINE (#10 Demon / #11 Reaper / #12 Dragon / EX #13 Omega)
    // =========================================================================
    function activateBossUniqueSkill(forceAwaken) {
        if (!st || !st.opp || !st.opp.skill) return;
        const e = st.enemy, p = st.player, sk = st.opp.skill;
        e.skillCd = sk.cd;

        if (sk.id === 'magma_aura') {
            e.magmaTimer = 5.2;
            st.shake = 0.45; st.flashBulb = 0.5;
            window.BPB_AUDIO.playBossSkill('magma_aura');
            addImpactRing(0.5, 0.44, '#fb923c', 145);
            addSparks(0.5, 0.44, '#f97316', 20);
            addFloatText(0.5, 0.28, '🔥 固有スキル：獄炎マグマ纏い!! (反撃で鎮火!)', '#fb923c', 16);
        } else if (sk.id === 'gravity_curse') {
            e.gravityTimer = 4.6;
            p.stamina = Math.max(0, p.stamina - 18);
            st.shake = 0.42;
            window.BPB_AUDIO.playBossSkill('gravity_curse');
            addImpactRing(0.5, 0.56, '#c084fc', 165);
            addFloatText(0.5, 0.28, '⏳ 固有スキル：重力呪縛!! (体力-18＆回復半減! 回避で解除!)', '#e879f9', 15);
        } else if (sk.id === 'dragon_scales') {
            e.scaleArmor = 3;
            st.shake = 0.40; st.flashBulb = 0.45;
            window.BPB_AUDIO.playBossSkill('dragon_scales');
            addImpactRing(0.5, 0.44, '#facc15', 145);
            addSparks(0.5, 0.44, '#38bdf8', 18);
            addFloatText(0.5, 0.28, '🐉 固有スキル：龍鱗アーマー x3!! (アッパー/反撃で粉砕!)', '#fde047', 16);
        } else if (sk.id === 'void_eclipse') {
            e.voidBarrier = 2;
            e.voidFastNext = true;
            st.shake = 0.52; st.flashBulb = 0.65; st.mangaLines = 0.25;
            window.BPB_AUDIO.playBossSkill('void_eclipse');
            addImpactRing(0.5, 0.42, '#38bdf8', 165);
            addSparks(0.5, 0.42, '#e879f9', 22);
            addFloatText(0.5, 0.28, '🌌 固有スキル：時空歪曲＆次元障壁 x2!! (次撃超高速!)', '#7dd3fc', 16);
        } else if (sk.id === 'thunder_overclock') {
            e.thunderTimer = 5.5;
            st.shake = 0.55; st.flashBulb = 0.75; st.mangaLines = 0.28;
            window.BPB_AUDIO.playBossSkill('thunder_overclock');
            addImpactRing(0.5, 0.42, '#fef08a', 175);
            addSparks(0.5, 0.42, '#38bdf8', 26);
            addFloatText(0.5, 0.28, '⚡ 固有スキル：神速雷帝＆帯電反撃!! (回避/強打で放電粉砕!)', '#fef08a', 16);
        } else if (sk.id === 'god_requiem') {
            e.aegisStacks = 3;
            p.dempseyGauge = Math.max(0, p.dempseyGauge - 20);
            st.shake = 0.62; st.flashBulb = 0.85; st.mangaLines = 0.34;
            window.BPB_AUDIO.playBossSkill('god_requiem');
            addImpactRing(0.5, 0.42, '#fde047', 185);
            addSparks(0.5, 0.42, '#ef4444', 28);
            addFloatText(0.5, 0.28, '👑 固有スキル：神域イージス x3＆必殺吸収!! (強打/反撃で破壊!)', '#fde047', 16);
        }
    }

    function pickNextEnemyAction() {
        const e = st.enemy, opp = st.opp;
        // Occasional Guard stance so player uses Left/Right Hooks & Uppercuts!
        if (Math.random() < opp.guardBias) {
            e.state = 'guard';
            e.guardSide = Math.random() < 0.5 ? 'left' : 'right';
            e.stateTimer = 0.95 + Math.random() * 0.55;
            return;
        }
        const mv = opp.moves[Math.floor(Math.random() * opp.moves.length)];
        startEnemyMove(mv, mv.hits ? mv.hits.slice(1) : []);
    }

    function startEnemyMove(mv, queueRest) {
        const e = st.enemy, opp = st.opp;
        const firstKind = (mv.kind === 'combo_lr' && mv.hits && mv.hits.length) ? mv.hits[0] : mv.kind;
        e.curMove = Object.assign({}, mv, { kind: firstKind });
        e.comboQueue = queueRest || [];
        e.state = 'telegraph';
        // Slight speed up in later rounds or after knockdowns
        const roundRamp = 1 - (st.round - 1) * 0.06 - e.downs * 0.04;
        const skillSpeedMult = (e.voidFastNext ? 0.82 : 1.0) * (e.eclipseAwakened ? 0.90 : 1.0) * (e.thunderTimer > 0 ? 0.85 : 1.0) * (e.genesisAwakened ? 0.86 : 1.0);
        if (e.voidFastNext) {
            e.voidFastNext = false;
            addFloatText(0.5, 0.30, '🌌 時空歪曲・超高速撃!!', '#38bdf8', 15);
        }
        e.stateTimer = Math.max(0.30, mv.tel * roundRamp * skillSpeedMult);
        e.hitResolved = false;
        window.BPB_AUDIO.playTelegraph(firstKind === 'wide_smash');
    }

    function resolveEnemyStrike() {
        const p = st.player, e = st.enemy, opp = st.opp, mv = e.curMove;
        if (!mv) return;
        const ps = getPlayerStats();

        // 1. Check Dempsey Roll auto-weave!
        if (p.dempseyTimer > 0) {
            window.BPB_AUDIO.playDodge(true);
            addFloatText(0.5, 0.56, '🔥 デンプシー自動回避!!', '#fde047', 15);
            return;
        }

        // 2. Check Player Dodge (Left Sway / Right Sway / Backstep)!
        const dodged = !!(p.dodgeType && p.dodgeTimer > 0 && mv.avoid.includes(p.dodgeType));
        if (dodged) {
            if (!p.dodgeRewarded) {
                p.dodgeRewarded = true;
                // BIG Stamina recovery on successful dodge + Counter Window!
                let extraRec = 0;
                if (e.gravityTimer > 0) {
                    e.gravityTimer = 0;
                    extraRec = 24;
                    window.BPB_AUDIO.playSkillBreak();
                    addFloatText(0.5, 0.42, '⚡ 重力呪縛をステップで解除!! 体力大回復!', '#e879f9', 16);
                }
                if (e.thunderTimer > 0) {
                    e.thunderTimer = 0;
                    extraRec = Math.max(extraRec, 28);
                    window.BPB_AUDIO.playSkillBreak();
                    addFloatText(0.5, 0.42, '⚡ 雷撃見切りで帯電解除!! 反撃の大チャンス!', '#fef08a', 16);
                }
                p.stamina = Math.min(p.maxStamina, p.stamina + ps.dodgeStamGain + extraRec);
                p.dempseyGauge = Math.min(100, p.dempseyGauge + 16);
                e.counterWindow = 1.05;
                saveData.stats.dodges = (saveData.stats.dodges || 0) + 1;
                st.flashBulb = 0.28;
                window.BPB_AUDIO.playDodge(true);
                addFloatText(0.5, 0.50, `⚡ 回避成功!! 体力+${Math.round(ps.dodgeStamGain + extraRec)}＆反撃チャンス!`, '#4ade80', 16);
            }
            return;
        }

        // 3. Check Player Guard! (Visceral leather block recoil; too many hits -> GUARD BREAK!)
        if (p.guarding && p.guardBreakTimer <= 0) {
            const guardPressMult = (e.magmaTimer > 0 ? 1.25 : 1.0) * (e.thunderTimer > 0 ? 1.22 : 1.0) * (e.genesisAwakened ? 1.18 : 1.0);
            const gDmg = Math.round((mv.gDmg || opp.guardDmg) * guardPressMult);
            const chip = Math.max(1, Math.round(opp.atk * mv.dmgMult * ((e.magmaTimer > 0 || e.thunderTimer > 0) ? 0.18 : 0.12)));
            p.guardHp = Math.max(0, p.guardHp - gDmg);
            p.hp = Math.max(1, p.hp - chip);
            p.guardRecoil = 1.0;
            if (e.magmaTimer > 0 || e.thunderTimer > 0) p.stamina = Math.max(0, p.stamina - 15);
            if (mv.drainStam) p.stamina = Math.max(0, p.stamina - Math.round(mv.drainStam * 0.5));
            st.shake = 0.28;
            st.camKickY = 10;
            st.hitStop = 0.045;

            if (p.guardHp <= 0) {
                p.guarding = false;
                p.guardBreakTimer = 1.08;
                resetPlayerCombo();
                p.punch = null;
                p.dodgeType = null; p.dodgeTimer = 0;
                st.shake = 0.72;
                st.camZoom = -0.05;
                st.camTilt = 0.09;
                st.hitStop = 0.10;
                window.BPB_AUDIO.playGuardBreak();
                addImpactRing(0.5, 0.66, '#ef4444', 135);
                addSparks(0.5, 0.68, '#ef4444', 22);
                addFloatText(0.5, 0.50, '💥 GUARD BREAK!! のけぞりガード解除!!', '#fb7185', 18);
            } else {
                window.BPB_AUDIO.playGuardHit();
                addImpactRing(0.5, 0.68, '#38bdf8', 75);
                addSparks(0.5, 0.70, '#7dd3fc', 12);
                addFloatText(0.5, 0.56, `🛡️ ガード! (残耐久 ${Math.ceil(p.guardHp / p.maxGuardHp * 100)}%)`, '#7dd3fc', 13);
            }
            return;
        }

        // 4. VISCERAL CLEAN HIT ON B-PAN! (Directional camera whip, concussion tilt, red flash & ear ring!)
        const awakenMult = (e.eclipseAwakened ? 1.16 : 1.0) * (e.genesisAwakened ? 1.20 : 1.0);
        const dmg = Math.round(opp.atk * (mv.dmgMult || 1.0) * awakenMult * (p.guardBreakTimer > 0 ? 1.25 : 1.0));
        const isHeavyHit = (mv.dmgMult || 1.0) >= 1.20 || mv.kind === 'wide_smash';
        if (opp.skill && opp.skill.id === 'gravity_curse' && e.hp > 0) {
            const healAmt = Math.round(dmg * 0.48);
            e.hp = Math.min(e.maxHp, e.hp + healAmt);
            addFloatText(0.5, 0.30, `🩸 生命吸収!! 敵HP +${healAmt}`, '#34d399', 14);
        } else if (e.genesisAwakened && e.hp > 0) {
            const healAmt = Math.round(dmg * 0.35);
            e.hp = Math.min(e.maxHp, e.hp + healAmt);
            addFloatText(0.5, 0.30, `☀️ 神域再生!! 敵HP +${healAmt}`, '#fde047', 14);
        }
        if (e.eclipseAwakened || e.genesisAwakened) p.stamina = Math.max(0, p.stamina - 14);
        const kickDir = mv.kind === 'right_hook' ? 1 : (mv.kind === 'left_hook' ? -1 : (Math.random() < 0.5 ? 1 : -1));
        p.hp = Math.max(0, p.hp - dmg);
        p.hitFlash = isHeavyHit ? 0.42 : 0.30;
        p.hitKickDir = kickDir;
        p.punch = null;
        p.comboCount = 0;
        resetPlayerCombo();
        if (mv.drainStam) p.stamina = Math.max(0, p.stamina - mv.drainStam);

        st.hitStop = isHeavyHit ? 0.11 : 0.065;
        st.shake = isHeavyHit ? 0.78 : 0.52;
        st.camKickX = kickDir * (isHeavyHit ? 26 : 16);
        st.camKickY = mv.kind === 'upper' ? -22 : 14;
        st.camTilt = kickDir * (isHeavyHit ? 0.11 : 0.065);
        st.camZoom = isHeavyHit ? 0.075 : 0.04;
        st.ropeBounce = Math.max(st.ropeBounce, 0.55);

        window.BPB_AUDIO.playPlayerHit(isHeavyHit);
        addImpactRing(0.5, 0.65, '#ef4444', isHeavyHit ? 140 : 95);
        addSparks(0.5, 0.72, '#ef4444', isHeavyHit ? 22 : 14);
        addSweatSpray(0.5, 0.74, kickDir, 10);
        addFloatText(0.5, 0.56, isHeavyHit ? `💥 痛恨の一撃!! -${dmg}` : `💢 被弾!! -${dmg}`, '#fb7185', isHeavyHit ? 20 : 18);

        if (p.hp <= 0) {
            triggerPlayerKnockdown();
        }
    }

    function stepMatch(dt) {
        if (!st || screenMode !== 'ring') return;

        if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 2.4);
        if (st.flashBulb > 0) st.flashBulb = Math.max(0, st.flashBulb - dt);
        if (st.mangaLines > 0) st.mangaLines = Math.max(0, st.mangaLines - dt);
        if (st.ropeBounce > 0) st.ropeBounce = Math.max(0, st.ropeBounce - dt * 1.4);
        st.camZoom  *= Math.max(0, 1 - dt * 12);
        st.camKickX *= Math.max(0, 1 - dt * 14);
        st.camKickY *= Math.max(0, 1 - dt * 14);
        st.camTilt  *= Math.max(0, 1 - dt * 12);
        if (st.player.guardRecoil > 0) st.player.guardRecoil = Math.max(0, st.player.guardRecoil - dt * 6.5);
        st.enemy.hitSnapX *= Math.max(0, 1 - dt * 11);
        st.enemy.hitSnapY *= Math.max(0, 1 - dt * 11);
        if (st.incomingFist) {
            st.incomingFist.t -= dt;
            if (st.incomingFist.t <= 0) st.incomingFist = null;
        }
        for (let i = st.impactRings.length - 1; i >= 0; i--) {
            st.impactRings[i].life -= dt;
            if (st.impactRings[i].life <= 0) st.impactRings.splice(i, 1);
        }
        for (let i = st.slashArcs.length - 1; i >= 0; i--) {
            st.slashArcs[i].life -= dt;
            if (st.slashArcs[i].life <= 0) st.slashArcs.splice(i, 1);
        }

        // Guardrail: Dempsey Roll can ONLY ever stay active during live 'fight' phase!
        if (st.phase !== 'fight' && st.player.dempseyTimer > 0) {
            stopDempseyRoll(false);
        }

        // Authentic Arcade Hit-Stop Freeze Frame! (Keep Dempsey timer ticking so it NEVER stalls!)
        if (st.hitStop > 0) {
            st.hitStop = Math.max(0, st.hitStop - dt);
            if (st.phase === 'fight' && st.player.dempseyTimer > 0) {
                st.player.dempseyTimer = Math.max(0, st.player.dempseyTimer - dt);
                if (st.player.dempseyTimer <= 0) stopDempseyRoll(true);
            }
            return;
        }

        // Update particles & floatTexts
        for (let i = st.particles.length - 1; i >= 0; i--) {
            const pt = st.particles[i];
            pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 0.45 * dt; pt.life -= dt;
            if (pt.life <= 0) st.particles.splice(i, 1);
        }
        for (let i = st.floatTexts.length - 1; i >= 0; i--) {
            const ft = st.floatTexts[i];
            ft.y -= 0.055 * dt; ft.life -= dt;
            if (ft.life <= 0) st.floatTexts.splice(i, 1);
        }

        // Keyboard fallback -> stick
        if (!st.stick.active) {
            let kx = 0, ky = 0;
            if (keys.ArrowLeft || keys.KeyA) kx -= 1;
            if (keys.ArrowRight || keys.KeyD) kx += 1;
            if (keys.ArrowDown || keys.KeyS) ky += 1;
            st.stickDx = kx; st.stickDy = ky;
        }
        syncHookLabel();

        const p = st.player, e = st.enemy, ps = getPlayerStats();

        if (st.phase === 'round_intro') {
            st.roundIntroTimer -= dt;
            if (st.roundIntroTimer <= 0) {
                st.phase = 'fight';
                e.state = 'idle'; e.stateTimer = 0.75;
                window.BPB_AUDIO.playBell(1);
            }
            return;
        }
        if (st.phase === 'round_end') {
            st.roundEndTimer -= dt;
            if (st.roundEndTimer <= 0) {
                st.round++;
                st.roundTimer = window.BPB_DATA.ROUND_SEC;
                // Between-round corner recovery!
                p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.25));
                p.stamina = p.maxStamina;
                p.guardHp = p.maxGuardHp;
                p.guardBreakTimer = 0;
                e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.16));
                st.phase = 'round_intro';
                st.roundIntroTimer = 1.45;
                window.BPB_AUDIO.playBell(1);
            }
            return;
        }
        const stepEnemyFall = (fdt) => {
            if (e.state === 'down' && e.downAnim < 1.0) {
                e.downAnim = Math.min(1.0, e.downAnim + fdt * 1.15);
                if (!e.matCrashed && e.downAnim >= 0.74) {
                    e.matCrashed = true;
                    st.shake = Math.max(st.shake, 0.65);
                    st.ropeBounce = Math.max(st.ropeBounce, 0.95);
                    st.flashBulb = Math.max(st.flashBulb, 0.8);
                    spawnMatDust(0.5 + (e.downFallDir || 1) * 0.06, 0.68);
                    window.BPB_AUDIO.playMatCrash();
                    window.BPB_AUDIO.playCrowdCheer(false);
                }
            }
        };

        if (st.confetti && st.confetti.length) {
            for (const cf of st.confetti) {
                cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.rot += cf.vr * dt;
                if (cf.y > 1.08) { cf.y = -0.05; cf.x = Math.random(); }
            }
        }

        // === KO FINISH CELEBRATION (Live Slow-Mo Fall -> Crowd Roar -> Auto Slow-Mo Replay!) ===
        if (st.phase === 'ko_finish' && st.pendingWin) {
            const effDt = (st.slowMoTimer > 0) ? (dt * st.slowMoScale) : dt;
            if (st.slowMoTimer > 0) st.slowMoTimer = Math.max(0, st.slowMoTimer - dt);
            stepEnemyFall(effDt * 1.35);
            if (st.player.punch && st.pendingWin.timer < 1.48) st.player.punch = null;
            captureReplaySnapshot();
            st.pendingWin.timer -= dt;
            if (st.pendingWin.timer <= 0) {
                startKoReplay(false);
            }
            return;
        }

        // === CINEMATIC SLOW-MOTION KO REPLAY MOVIE (0.28x Playback!) ===
        if (st.phase === 'ko_replay') {
            if (!st.koReplayFrames.length) { finishKoReplay(); return; }
            const playRate = 17;
            st.koReplayIdx += playRate * dt;
            const i = Math.floor(st.koReplayIdx);
            if (!st.koReplayBoomPlayed && i >= Math.min(st.koReplayFrames.length - 1, 30)) {
                st.koReplayBoomPlayed = true;
                window.BPB_AUDIO.playHit(4, true, 4);
                st.flashBulb = 0.7;
            }
            if (i >= st.koReplayFrames.length) {
                finishKoReplay();
            }
            return;
        }

        if (st.phase === 'enemy_down') {
            const effDt = (st.slowMoTimer > 0) ? (dt * st.slowMoScale) : dt;
            if (st.slowMoTimer > 0) st.slowMoTimer = Math.max(0, st.slowMoTimer - dt);
            stepEnemyFall(effDt * 1.45);
            if (st.koReplayFrames.length < 110) {
                const prevPending = st.pendingWin;
                st.pendingWin = { methodText: '' };
                captureReplaySnapshot();
                st.pendingWin = prevPending;
            }
            if (e.downAnim < 0.74) return;
            st.downSubT += dt;
            if (st.downSubT >= 0.72) {
                st.downSubT = 0;
                st.downCount++;
                window.BPB_AUDIO.playCountTick(st.downCount);
                if (st.downCount >= 10) {
                    st.pendingWin = { methodText: 'KO（10カウント）', timer: 1.05 };
                    st.phase = 'ko_finish';
                    st.victoryCelebration = true;
                    spawnVictoryConfetti();
                    window.BPB_AUDIO.playBell(3);
                    window.BPB_AUDIO.playCrowdCheer(true);
                    addFloatText(0.5, 0.30, '🔔 KNOCKOUT VICTORY!! 10カウントKO!!', '#fde047', 22);
                    return;
                }
                if (st.downCount >= st.enemyGetupAt) {
                    e.hp = Math.round(e.maxHp * (e.downs === 1 ? 0.56 : 0.42));
                    e.state = 'idle'; e.stateTimer = 0.75; e.downAnim = 0; e.matCrashed = false;
                    st.phase = 'fight';
                    addFloatText(0.5, 0.36, `${st.opp.name} が立ち上がった!!`, '#fb923c', 16);
                }
            }
            return;
        }
        if (st.phase === 'player_down') {
            st.downSubT += dt;
            st.getupProgress = Math.max(0, st.getupProgress - 0.14 * dt);
            if (st.downSubT >= 0.85) {
                st.downSubT = 0;
                st.downCount++;
                window.BPB_AUDIO.playCountTick(st.downCount);
                if (st.downCount >= 10) {
                    finishMatch(false, 'KO敗北（10カウント）');
                    return;
                }
            }
            return;
        }
        if (st.phase !== 'fight') return;

        // === ACTIVE FIGHT SIMULATION ===
        // Ironclad 0-HP Guardrail: Never allow either boxer to keep moving at 0 HP!
        if (e.hp <= 0) {
            if (!st.finishMoveName) st.finishMoveName = 'フィニッシュブロー!!';
            triggerEnemyKnockdown(false, false);
            return;
        }
        if (p.hp <= 0) {
            triggerPlayerKnockdown();
            return;
        }
        st.roundTimer = Math.max(0, st.roundTimer - dt);
        if (st.roundTimer <= 0) {
            window.BPB_AUDIO.playBell(2);
            if (st.round >= window.BPB_DATA.MAX_ROUNDS) {
                // 3-Round Decision Scoring!
                const pScore = e.downs * 35 + (p.hp / p.maxHp) * 100;
                const eScore = p.downs * 35 + (e.hp / e.maxHp) * 100;
                finishMatch(pScore >= eScore, pScore >= eScore ? '3R判定勝利（DECISION）' : '3R判定敗北');
            } else {
                st.phase = 'round_end';
                st.roundEndTimer = 1.9;
                p.punch = null; p.guarding = false; stopDempseyRoll(false);
            }
            return;
        }

        // Player Timers & Combination Window
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
        if (p.dodgeCd > 0) p.dodgeCd = Math.max(0, p.dodgeCd - dt);
        if (p.comboDisplayTimer > 0) p.comboDisplayTimer = Math.max(0, p.comboDisplayTimer - dt);
        if (p.comboTimer > 0 && !p.punch) {
            p.comboTimer = Math.max(0, p.comboTimer - dt);
            if (p.comboTimer <= 0) {
                p.comboChain = 0;
                p.lastComboKey = '';
            }
        }
        if (p.bufferedPunch) {
            p.bufferedPunch.t -= dt;
            if (p.bufferedPunch.t <= 0) p.bufferedPunch = null;
        }
        if (p.guardBreakTimer > 0) {
            p.guardBreakTimer = Math.max(0, p.guardBreakTimer - dt);
            if (p.guardBreakTimer <= 0) p.guardHp = Math.round(p.maxGuardHp * 0.45);
        }

        // Guarding State (Cannot guard during punch, dodge, Dempsey, or Guard Break!)
        p.guarding = !!(st.guardHeld && p.guardBreakTimer <= 0 && !p.punch && p.dodgeTimer <= 0 && p.dempseyTimer <= 0);

        // Stamina (体力) Recovery: Over time + Faster while Guarding (halved if Gravity Cursed!)
        if (!p.punch && p.dodgeTimer <= 0 && p.guardBreakTimer <= 0) {
            const curseMult = e.gravityTimer > 0 ? 0.50 : 1.0;
            const regenMult = (p.guarding ? 1.40 : 1.0) * curseMult;
            p.stamina = Math.min(p.maxStamina, p.stamina + ps.stamRegen * regenMult * dt);
        }
        // Guard Durability natural recovery
        if (p.guardBreakTimer <= 0) {
            p.guardHp = Math.min(p.maxGuardHp, p.guardHp + (p.guarding ? ps.guardRegen * 0.35 : ps.guardRegen) * dt);
        }

        // Dodge Animation
        if (p.dodgeTimer > 0) {
            p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
            const prog = 1 - (p.dodgeTimer / Math.max(0.01, p.dodgeDur));
            p.dodgeEase = Math.sin(prog * Math.PI);
            if (p.dodgeTimer <= 0) { p.dodgeType = null; p.dodgeEase = 0; }
        }

        // Dempsey Roll Auto-Rush! (Hard 3.5s duration; stops cleanly on expiry or enemy knockdown!)
        if (p.dempseyTimer > 0) {
            p.dempseyTimer = Math.max(0, p.dempseyTimer - dt);
            if (p.dempseyTimer <= 0) {
                stopDempseyRoll(true);
            } else {
                p.dempseyAutoCd -= dt;
                if (p.dempseyAutoCd <= 0) {
                    p.dempseyAutoCd = Math.max(0.16, 0.24 / ps.speedMult);
                    p.lastHookSide = p.lastHookSide === 'left' ? 'right' : 'left';
                    resolvePlayerPunchHit({ id: 'hook', side: p.lastHookSide }, true);
                    if (st.phase !== 'fight') return;
                }
            }
        }

        // Player Punch State Machine (with Hit-Confirm Combination Cancel & Buffer!)
        if (p.punch) {
            const pk = p.punch;
            pk.t += dt;
            if (pk.phase === 'startup' && pk.t >= pk.startup) {
                pk.phase = 'active'; pk.t = 0;
                if (!pk.hitDone) {
                    pk.hitDone = true;
                    resolvePlayerPunchHit(pk, false);
                    if (st.phase !== 'fight') return;
                }
            } else if (pk.phase === 'active') {
                // Fire buffered next combo punch seamlessly right after impact!
                if (pk.wasCleanHit && p.bufferedPunch && pk.t >= pk.active * 0.45 && p.comboChain >= 1 && p.comboTimer > 0) {
                    const nextId = p.bufferedPunch.id;
                    startPunchNow(nextId);
                } else if (pk.t >= pk.active) {
                    pk.phase = 'recovery'; pk.t = 0;
                }
            } else if (pk.phase === 'recovery') {
                if (pk.wasCleanHit && p.bufferedPunch && p.comboChain >= 1 && p.comboTimer > 0) {
                    const nextId = p.bufferedPunch.id;
                    startPunchNow(nextId);
                } else if (pk.t >= pk.recovery) {
                    p.punch = null;
                    if (p.bufferedPunch && p.guardBreakTimer <= 0 && p.dempseyTimer <= 0) {
                        const nextId = p.bufferedPunch.id;
                        startPunchNow(nextId);
                    }
                }
            }
        }

        // Enemy AI & Unique Skill Timers
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.counterWindow > 0) e.counterWindow = Math.max(0, e.counterWindow - dt);
        if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.magmaTimer > 0) e.magmaTimer = Math.max(0, e.magmaTimer - dt);
        if (e.gravityTimer > 0) e.gravityTimer = Math.max(0, e.gravityTimer - dt);
        if (e.thunderTimer > 0) e.thunderTimer = Math.max(0, e.thunderTimer - dt);
        e.lungeZ = Math.max(0, e.lungeZ - dt * 3.8);

        if (st.opp.skill && st.opp.skill.id === 'void_eclipse' && !e.eclipseAwakened && (e.hp <= e.maxHp * 0.50 || e.downs >= 1)) {
            e.eclipseAwakened = true;
            st.shake = 0.72; st.flashBulb = 0.9; st.mangaLines = 0.45;
            window.BPB_AUDIO.playBossWarning();
            addImpactRing(0.5, 0.42, '#ef4444', 180);
            addFloatText(0.5, 0.26, '☄️ 終焉覚醒・ECLIPSE OVERDRIVE!! 速度＆威力極限UP!!', '#fb7185', 18);
        }
        if (st.opp.skill && st.opp.skill.id === 'god_requiem' && !e.genesisAwakened && (e.hp <= e.maxHp * 0.55 || e.downs >= 1)) {
            e.genesisAwakened = true;
            e.aegisStacks = Math.max(e.aegisStacks, 2);
            st.shake = 0.85; st.flashBulb = 1.1; st.mangaLines = 0.55;
            window.BPB_AUDIO.playBossWarning();
            window.BPB_AUDIO.playBossSkill('god_requiem');
            addImpactRing(0.5, 0.42, '#fde047', 195);
            addFloatText(0.5, 0.26, '☀️ 創世真解放・GENESIS REQUIEM!! 全能力極限覚醒!!', '#fde047', 18);
        }

        // Periodic Boss Unique Skill Trigger when enemy is in idle/recover!
        if (st.opp.skill && e.state !== 'down') {
            e.skillCd -= dt;
            if (e.skillCd <= 0 && (e.state === 'idle' || e.state === 'recover')) {
                activateBossUniqueSkill(false);
            }
        }

        e.stateTimer -= dt;
        if (e.state === 'idle' || e.state === 'guard' || e.state === 'hit' || e.state === 'recover') {
            if (e.stateTimer <= 0 && e.stunTimer <= 0) {
                if (e.comboQueue && e.comboQueue.length > 0 && e.curMove) {
                    const nextKind = e.comboQueue.shift();
                    startEnemyMove(Object.assign({}, e.curMove, { kind: nextKind, tel: Math.max(0.34, e.curMove.tel * 0.78) }), e.comboQueue);
                } else {
                    pickNextEnemyAction();
                }
            }
        } else if (e.state === 'telegraph') {
            if (e.stateTimer <= 0) {
                e.state = 'attack';
                e.stateTimer = 0.24;
                e.lungeZ = 1.0;
                st.incomingFist = { kind: e.curMove ? e.curMove.kind : 'straight', t: 0.22, dur: 0.22 };
                window.BPB_AUDIO.playWhoosh(3);
                if (!e.hitResolved) {
                    e.hitResolved = true;
                    resolveEnemyStrike();
                    if (st.phase !== 'fight') return;
                }
            }
        } else if (e.state === 'attack') {
            if (e.stateTimer <= 0) {
                if (e.comboQueue && e.comboQueue.length > 0 && e.curMove) {
                    const nextKind = e.comboQueue.shift();
                    startEnemyMove(Object.assign({}, e.curMove, { kind: nextKind, tel: Math.max(0.32, e.curMove.tel * 0.72) }), e.comboQueue);
                } else {
                    e.state = 'recover';
                    e.stateTimer = Math.max(0.42, (st.opp.pace * 0.55) / (1 + (st.round - 1) * 0.08));
                    e.curMove = null;
                }
            }
        }

        captureReplaySnapshot();
        syncSpecialButton();
    }

    // =========================================================================
    // 5. MATCH RESULT, REWARDS & TITLES
    // =========================================================================
    function finishMatch(won, methodText) {
        stopDempseyRoll(false);
        st.phase = 'result';
        st.guardHeld = false;
        st.stick.active = false; st.stickDx = 0; st.stickDy = 0;
        window.BPB_AUDIO.setBgm(false);
        if (won) window.BPB_AUDIO.playVictory();
        else window.BPB_AUDIO.playDefeat();

        const opp = st.opp;
        const p = st.player, e = st.enemy;
        const firstClear = won && !saveData.beaten[st.oppIdx];

        const moneyGain = won
            ? Math.round(opp.money * (firstClear ? 1.35 : 1.0) * (st.round === 1 ? 1.15 : 1.0))
            : Math.round(opp.money * 0.25); // Consolation gym money so player can always upgrade!
        const bpGain = won ? Math.round(opp.bp * (firstClear ? 1.25 : 0.65)) : 0;

        saveData.money += moneyGain;
        if (won) {
            if (!st.isEndless || st.oppIdx >= 12) {
                saveData.beaten[st.oppIdx] = true;
            }
            if (st.oppIdx >= 12) {
                if (!saveData.seenSecret) saveData.seenSecret = {};
                saveData.seenSecret[st.oppIdx] = true;
            }
            saveData.bestWins[st.oppIdx] = (saveData.bestWins[st.oppIdx] || 0) + 1;
            saveData.stats.wins = (saveData.stats.wins || 0) + 1;
            if (methodText.includes('TKO')) saveData.stats.tkos = (saveData.stats.tkos || 0) + 1;
            else if (methodText.includes('KO')) saveData.stats.kos = (saveData.stats.kos || 0) + 1;
        }

        const MAX_G = window.BPB_DATA.GAUNTLET_MAX_MATCHES || 20;
        let isNewEndlessRecord = false;
        let isGrandClear = false;
        let clearBonusG = 0, clearBonusBp = 0;

        if (st.isEndless && endlessRun && endlessRun.active) {
            endlessRun.totalMoney += moneyGain;
            endlessRun.totalBp += bpGain;
            if (won) {
                endlessRun.wins++;
                endlessRun.curHp = Math.max(1, Math.round(p.hp));
                if (endlessRun.wins > (saveData.endlessBest || 0)) {
                    saveData.endlessBest = Math.min(MAX_G, endlessRun.wins);
                    isNewEndlessRecord = true;
                }
                if (endlessRun.matchNo >= MAX_G) {
                    isGrandClear = true;
                    saveData.gauntletCleared = true;
                    clearBonusG = 15000;
                    clearBonusBp = 5000;
                    saveData.money += clearBonusG;
                    endlessRun.totalMoney += clearBonusG;
                    endlessRun.totalBp += clearBonusBp;
                }
            }
        }

        const newTitles = checkNewTitles(won, methodText);
        persistSave();
        const newMainBP = addMainBP(bpGain + clearBonusBp);

        // === 20-BOUT GAUNTLET INTERMISSION -> 3-CHOICE PERK MODAL (Matches 1..19!) ===
        if (st.isEndless && endlessRun && endlessRun.active && won && !isGrandClear) {
            openEndlessPerkModal(methodText, moneyGain, bpGain, newTitles, isNewEndlessRecord);
            return;
        }

        if (isGrandClear) {
            window.BPB_AUDIO.playGrandChampionFanfare();
        }

        // Populate Result Modal (Normal Match / Gauntlet Defeat / 20-Bout GRAND CHAMPION CLEAR!!)
        const wasGauntletDefeat = !!(st.isEndless && endlessRun && !won);
        document.getElementById('res-kicker').textContent = isGrandClear
            ? '👑 GRAND CHAMPION — 20人抜き完全制覇!!'
            : (wasGauntletDefeat ? `🏆 20人抜き制覇戦 — ${endlessRun.wins}/20戦突破` : (won ? '🏆 VICTORY!!' : '🥊 MATCH OVER...'));
        document.getElementById('res-title').textContent = isGrandClear
            ? '🎉 20人抜き制覇戦 完全制覇!!'
            : (wasGauntletDefeat ? `第${endlessRun.matchNo}戦でストップ (${endlessRun.wins}勝)` : (won ? `${opp.name} に勝利!!` : `${opp.name} に敗北…`));
        document.getElementById('res-method').textContent = isGrandClear
            ? `最終20戦目『${opp.name}』に ${methodText}!! 全宇宙最強の王者誕生!!`
            : (wasGauntletDefeat
                ? `第${endlessRun.matchNo}/20戦『${opp.name}』に ${methodText}（自己ベスト：${saveData.endlessBest}/20戦）`
                : `${methodText}（ROUND ${st.round}）`);
        document.getElementById('res-quote').textContent = won ? opp.winLine : opp.loseLine;
        document.getElementById('res-reward').innerHTML = (isGrandClear || wasGauntletDefeat)
            ? (isGrandClear ? `<div style="color:#fde047;font-weight:900;margin-bottom:4px;">👑 完全制覇ボーナス：🥊 +${clearBonusG.toLocaleString()}G & 💰 +${clearBonusBp.toLocaleString()}BP!!</div>` : '') +
              `20人抜き累計獲得：<b>🥊 +${endlessRun.totalMoney.toLocaleString()} G</b> ／ 本編加算：<b>💰 +${endlessRun.totalBp.toLocaleString()} BP</b>` +
              (newMainBP !== null ? `<div style="font-size:11px;color:#86efac;margin-top:3px;">本編所持BP：${newMainBP.toLocaleString()} BP</div>` : '')
            : (`獲得ファイトマネー：<b>🥊 +${moneyGain.toLocaleString()} G</b>` +
              (bpGain > 0 ? ` ／ 本編加算：<b>💰 +${bpGain} BP</b>` : '（敗戦ファイトマネーでジム特訓しよう！）') +
              (newMainBP !== null ? `<div style="font-size:11px;color:#86efac;margin-top:3px;">本編所持BP：${newMainBP.toLocaleString()} BP へ加算完了！</div>` : ''));

        const tBox = document.getElementById('res-titles');
        if (tBox) {
            if (newTitles.length) {
                tBox.classList.remove('hidden');
                tBox.innerHTML = newTitles.map((nt) => `🏆 称号解放『${nt.icon} ${nt.name}』 (+${nt.bp} BP獲得!)`).join('<br>');
            } else {
                tBox.classList.add('hidden');
            }
        }
        const repBtn = document.getElementById('btn-res-replay');
        if (repBtn) {
            const hasRep = won && st.koReplayFrames && st.koReplayFrames.length >= 10;
            repBtn.classList.toggle('hidden', !hasRep);
        }
        const nextBtn = document.getElementById('btn-res-next');
        if (nextBtn) {
            if (isGrandClear || wasGauntletDefeat) {
                endlessRun.active = false;
                nextBtn.classList.remove('hidden');
                nextBtn.textContent = '🏆 20人抜き制覇戦にもう一度挑む ▶';
                nextBtn.onclick = () => startEndlessRun();
            } else {
                const hasNext = won && st.oppIdx + 1 < window.BPB_DATA.OPPONENTS.length && isOpponentUnlocked(st.oppIdx + 1);
                nextBtn.classList.toggle('hidden', !hasNext);
                if (hasNext) {
                    const nxt = window.BPB_DATA.OPPONENTS[st.oppIdx + 1];
                    nextBtn.textContent = nxt.isSecret
                        ? `👑 EX裏ボス『${nxt.name}』へ挑戦!! ▶`
                        : `🥊 第${st.oppIdx + 2}戦『${nxt.name}』へ挑戦 ▶`;
                    nextBtn.onclick = () => startMatch(st.oppIdx + 1);
                }
            }
        }
        document.getElementById('result-modal').classList.remove('hidden');
    }

    function openEndlessPerkModal(methodText, moneyGain, bpGain, newTitles, isNewRecord) {
        const er = endlessRun;
        const ps = getPlayerStats();
        const nextNo = er.matchNo + 1;
        let bossWarnHtml = '';
        if (nextNo === 20) {
            bossWarnHtml = '<div style="color:#fde047;font-weight:900;margin-top:4px;">👑 最終決戦!! 次戦（第20戦）は本作最強『絶対拳神・ゼノ・レクイエム』降臨!!</div>';
        } else if (nextNo === 15) {
            bossWarnHtml = '<div style="color:#facc15;font-weight:900;margin-top:4px;">⚡ 警告!! 次戦（第15戦）は超裏ボス『雷帝魔神・ライジン・ギガース』襲来!!</div>';
        } else if (nextNo === 10) {
            bossWarnHtml = '<div style="color:#38bdf8;font-weight:900;margin-top:4px;">🌌 警告!! 次戦（第10戦）は裏ボス『終焉拳神・アビス・オメガ』降臨!!</div>';
        } else if (nextNo === 5) {
            bossWarnHtml = '<div style="color:#f472b6;font-weight:900;margin-top:4px;">👹 次戦（第5戦）は魔神ボス『覇王・デモンフィスト』出現!!</div>';
        }

        document.getElementById('pk-kicker').textContent =
            `🏆 20人抜き 第${er.matchNo}/20戦突破!!${isNewRecord ? ' ✨自己ベスト更新!!' : ''}`;
        document.getElementById('pk-title').textContent = `${st.opp.name} に ${methodText}!!`;
        document.getElementById('pk-sub').innerHTML =
            `残HP：<b>${er.curHp}/${ps.maxHp}</b> ／ 獲得 <b>🥊+${moneyGain}G</b> & <b>💰+${bpGain}BP</b>` +
            (newTitles.length ? `<div style="color:#86efac;margin-top:3px;">${newTitles.map((nt) => `🏆 称号『${nt.icon}${nt.name}』(+${nt.bp}BP)`).join(' / ')}</div>` : '') +
            bossWarnHtml;

        // Pick 3 distinct random perks (always offer Heal if HP < 55%)
        const all = window.BPB_DATA.ENDLESS_PERKS.slice();
        const chosen = [];
        if (er.curHp < ps.maxHp * 0.55) {
            const hi = all.findIndex((x) => x.id === 'heal');
            if (hi !== -1) chosen.push(all.splice(hi, 1)[0]);
        }
        while (chosen.length < 3 && all.length > 0) {
            chosen.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
        }
        er.pendingPerks = chosen;

        const listEl = document.getElementById('pk-list');
        if (listEl) {
            listEl.innerHTML = chosen.map((pk, i) => `
                <button type="button" class="perk-btn" onclick="BPB_APP.pickPerk(${i})">
                    <div class="pk-nm">${pk.icon} ${pk.name}</div>
                    <div class="pk-ds">${pk.desc}</div>
                </button>
            `).join('');
        }
        document.getElementById('perk-modal').classList.remove('hidden');
    }

    function chooseEndlessPerk(idx) {
        if (!endlessRun || !endlessRun.active) return;
        const pk = endlessRun.pendingPerks && endlessRun.pendingPerks[idx];
        if (!pk) return;
        const ps = getPlayerStats();
        if (pk.id === 'heal') {
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.65));
        } else if (pk.id === 'power') {
            endlessRun.powerBonus += 0.15;
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.30));
        } else if (pk.id === 'speed') {
            endlessRun.speedBonus += 0.10;
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.30));
        } else if (pk.id === 'stamina') {
            endlessRun.stamBonus += 25;
            endlessRun.stamRegenBonus += 0.20;
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.30));
        } else if (pk.id === 'guard') {
            endlessRun.guardBonus += 35;
            endlessRun.guardRegenBonus += 0.25;
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.30));
        } else if (pk.id === 'dempsey') {
            endlessRun.nextDempseyFull = true;
            endlessRun.curHp = Math.min(ps.maxHp, endlessRun.curHp + Math.round(ps.maxHp * 0.35));
        }
        window.BPB_AUDIO.playPerkSelect();
        endlessRun.matchNo++;
        document.getElementById('perk-modal').classList.add('hidden');
        launchNextEndlessMatch();
    }

    function checkNewTitles(won, methodText) {
        const unlocked = [];
        const tryUnlock = (id) => {
            if (saveData.titles[id]) return;
            const spec = window.BPB_DATA.TITLES.find((x) => x.id === id);
            if (!spec) return;
            saveData.titles[id] = true;
            addMainBP(spec.bp);
            unlocked.push(spec);
        };
        const s = saveData.stats;
        if (won && st.oppIdx === 0) tryUnlock('first_win');
        if (won && methodText.includes('TKO')) tryUnlock('first_tko');
        if (won && st.round === 1 && (methodText.includes('KO') || methodText.includes('TKO'))) tryUnlock('round1_ko');
        if ((s.dodges || 0) >= 15) tryUnlock('dodge_15');
        if ((s.dodges || 0) >= 60) tryUnlock('dodge_60');
        if ((s.counters || 0) >= 20) tryUnlock('counter_20');
        if ((s.dempseyDowns || 0) >= 1) tryUnlock('dempsey_ko');
        if ((s.hookHits || 0) >= 30) tryUnlock('hook_master');
        if (won && st.player.gotUpOnce) tryUnlock('comeback_win');
        if (won && st.player.downs === 0) tryUnlock('no_down_win');
        if (saveData.beaten[4]) tryUnlock('beat_unko');
        if (saveData.beaten[5]) tryUnlock('beat_kinoko');
        if (saveData.beaten[6]) tryUnlock('beat_tyrant');
        if (saveData.beaten[7]) tryUnlock('beat_gorilla');
        if (saveData.beaten[8]) tryUnlock('beat_iron');
        if (saveData.beaten[9]) tryUnlock('beat_demon');
        if (saveData.beaten[10]) tryUnlock('beat_reaper');
        if (saveData.beaten[11]) tryUnlock('beat_dragon');
        if (saveData.beaten[12]) tryUnlock('beat_omega');
        if (saveData.beaten[13]) tryUnlock('beat_raijin');
        if (saveData.beaten[14]) tryUnlock('beat_xeno');
        if ((saveData.endlessBest || 0) >= 5) tryUnlock('endless_5');
        if ((saveData.endlessBest || 0) >= 10) tryUnlock('endless_10');
        if ((saveData.endlessBest || 0) >= 15) tryUnlock('gauntlet_15');
        if ((saveData.endlessBest || 0) >= 20 || saveData.gauntletCleared) tryUnlock('endless_20');
        if (Object.values(saveData.upg).some((lv) => lv >= 8)) tryUnlock('max_gym');
        return unlocked;
    }

    // =========================================================================
    // 6. MENU RENDERING & UI SYNC
    // =========================================================================
    function syncSpecialButton() {
        if (!st) return;
        const b = document.getElementById('btn-dempsey');
        if (!b) return;
        const p = st.player;
        const pct = Math.min(100, Math.floor(p.dempseyGauge));
        let l1, l2, cls;
        if (p.dempseyTimer > 0) {
            l1 = '🔥🥊'; l2 = `連打 ${p.dempseyTimer.toFixed(1)}s`; cls = 'sp-btn active';
        } else if (pct >= 100) {
            l1 = '🔥🥊'; l2 = 'デンプシー!!'; cls = 'sp-btn ready';
        } else {
            l1 = '🔥'; l2 = `必殺 ${pct}%`; cls = 'sp-btn';
        }
        const sig = l1 + '|' + l2 + '|' + cls;
        if (st._lastSpecialSig !== sig) {
            st._lastSpecialSig = sig;
            b.className = cls;
            b.innerHTML = `<span>${l1}</span><span>${l2}</span>`;
        }
    }

    function syncHookLabel() {
        if (!st) return;
        const lbl = st.stickDx <= -0.25 ? '◀左フック' : (st.stickDx >= 0.25 ? '右フック▶' : '左右フック');
        if (st._lastHookLabel !== lbl) {
            st._lastHookLabel = lbl;
            const el = document.getElementById('lbl-hook-dir');
            if (el) el.textContent = lbl;
        }
    }

    function renderMenu() {
        const ms = loadMainSave();
        const bp = ms && typeof ms.brawlPoints === 'number' ? ms.brawlPoints : null;
        document.getElementById('menu-money-pill').textContent = `🥊 ${saveData.money.toLocaleString()} G`;
        document.getElementById('menu-bp-pill').textContent = bp !== null ? `💰 本編BP ${bp.toLocaleString()}` : '💰 本編BP連携';
        const clearedCnt = saveData.beaten.filter(Boolean).length;
        document.getElementById('menu-clear-pill').textContent = `🏆 撃破 ${clearedCnt}/15`;
        const eBestEl = document.getElementById('menu-endless-pill');
        if (eBestEl) eBestEl.textContent = saveData.gauntletCleared
            ? '👑 20人抜き制覇済!!'
            : `🏆 20人抜き ${saveData.endlessBest || 0}/20`;

        // B-PAN Authentic Main-Game Hero Portrait!
        const hcv = document.getElementById('menu-hero-canvas');
        if (hcv) window.BPB_RENDERER.drawHeroPortrait(hcv);

        ['ladder', 'endless', 'gym', 'titles'].forEach((tb) => {
            const b = document.getElementById('tab-btn-' + tb);
            const p = document.getElementById('tab-panel-' + tb);
            if (b) b.classList.toggle('active', tb === activeTab);
            if (p) p.classList.toggle('hidden', tb !== activeTab);
        });

        const D = window.BPB_DATA;

        // 1. Ladder Tab (All 10 Opponents incl. Sealed EX Secret Boss!)
        const grid = document.getElementById('ladder-grid');
        if (grid) {
            grid.innerHTML = D.OPPONENTS.map((opp) => {
                const open = isOpponentUnlocked(opp.idx);
                const beat = !!saveData.beaten[opp.idx];
                const isSealedSecret = !!(opp.isSecret && !open);
                const um = opp.unlockMatch || 10;
                const dispName  = isSealedSecret ? '？？？ (封印中)' : opp.name;
                const dispTitle = isSealedSecret ? `🔒 20人抜き制覇戦・第${um}戦の隠しボス` : opp.title;
                const dispMeta  = isSealedSecret
                    ? `解禁条件：20人抜き制覇戦 第${um}戦へ到達！`
                    : `HP ${opp.hp} ／ 賞金 🥊${opp.money}G ＋ 💰${opp.bp}BP`;
                const skillHtml = (!isSealedSecret && opp.skill)
                    ? `<div class="skill-pill">${opp.skill.icon} 固有スキル：<b>${opp.skill.name}</b></div>`
                    : '';
                const exIcon = opp.idx === 14 ? '👑' : (opp.idx === 13 ? '⚡' : (opp.idx === 12 ? '🌌' : '🥊'));
                return `
                    <div class="opp-card ${open ? '' : 'locked'} ${opp.isOriginal ? 'boss' : ''} ${opp.isSecret ? 'secret' : ''}">
                        <div class="opp-top">
                            <canvas class="opp-cv" data-idx="${opp.idx}" data-sealed="${isSealedSecret ? '1' : '0'}" width="128" height="128"></canvas>
                            <div class="opp-info">
                                <div class="opp-rank">${opp.rank} ${beat ? '✅撃破済' : ''}</div>
                                <div class="opp-name">${dispName}</div>
                                <div class="opp-title">${dispTitle}</div>
                            </div>
                        </div>
                        <div class="opp-meta">${dispMeta}</div>
                        ${skillHtml}
                        ${open
                            ? `<button type="button" class="fight-btn ${opp.isSecret ? 'secret-btn' : ''}" onclick="BPB_APP.fight(${opp.idx})">${exIcon} ${beat ? '再戦する' : 'リングへ上がる'} ▶</button>`
                            : `<button type="button" class="fight-btn locked-btn" disabled>🔒 ${opp.isSecret ? `20人抜き第${um}戦到達でEX解禁` : `第${opp.idx}戦を勝利で解放`}</button>`
                        }
                    </div>
                `;
            }).join('');
            grid.querySelectorAll('canvas.opp-cv').forEach((cv) => {
                const opp = D.OPPONENTS[Number(cv.dataset.idx)];
                window.BPB_RENDERER.drawOpponentPortrait(cv, opp, cv.dataset.sealed === '1');
            });
        }

        // 1.5 20-Bout Underground Gauntlet Panel Status (Shows 10th, 15th & 20th Boss Portraits!)
        const ebVal = document.getElementById('endless-best-val');
        if (ebVal) ebVal.textContent = saveData.gauntletCleared
            ? '👑 20/20戦 完全制覇!!'
            : `${saveData.endlessBest || 0} / 20 戦突破`;
        const eSecEl = document.getElementById('endless-secret-status');
        if (eSecEl) {
            eSecEl.textContent = saveData.gauntletCleared
                ? '👑 全20戦完全制覇済み!! 10戦目・15戦目・20戦目の3大裏ボス全員EX解禁完了!!'
                : '🚨 5戦目『デモンフィスト』→ 10戦目『アビス・オメガ』→ 15戦目『雷帝ライジン』→ 最終20戦目『本作最強・絶対拳神』降臨!!';
        }
        [12, 13, 14].forEach((bIdx) => {
            const cv = document.getElementById('gauntlet-boss-cv-' + bIdx);
            if (cv) window.BPB_RENDERER.drawOpponentPortrait(cv, D.OPPONENTS[bIdx], !isSecretBossUnlocked(bIdx));
            const nm = document.getElementById('gauntlet-boss-nm-' + bIdx);
            if (nm) {
                const opp = D.OPPONENTS[bIdx];
                nm.textContent = isSecretBossUnlocked(bIdx) ? opp.name : '？？？(未遭遇)';
            }
        });

        // 2. Gym Training Tab (5 Stats!)
        const gymList = document.getElementById('gym-list');
        if (gymList) {
            gymList.innerHTML = D.UPGRADES.map((u) => {
                const lv = saveData.upg[u.id] || 1;
                const isMax = lv >= u.maxLv;
                const cost = u.baseCost + (lv - 1) * u.stepCost;
                const canBuy = !isMax && saveData.money >= cost;
                return `
                    <div class="gym-row">
                        <div class="gym-info">
                            <div class="gym-name">${u.icon} ${u.name} <span class="lv-tag">Lv.${lv}/${u.maxLv}</span></div>
                            <div class="gym-desc">${u.desc}</div>
                        </div>
                        <button type="button" class="buy-btn" ${canBuy ? '' : 'disabled'} onclick="BPB_APP.buyUpg('${u.id}')">${isMax ? 'MAX' : `🥊${cost}G`}</button>
                    </div>
                `;
            }).join('');
        }

        // 3. Titles Tab
        const tGrid = document.getElementById('titles-grid');
        const tSum = document.getElementById('titles-summary');
        const got = Object.keys(saveData.titles).length;
        if (tSum) tSum.textContent = `🏆 達成称号：${got} / ${D.TITLES.length} 種（達成時に即座に本編BP加算！）`;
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
    // 7. BULLETPROOF NATIVE MULTI-TOUCH CONTROLS (ZERO setPointerCapture, ZERO disabled!)
    // =========================================================================
    function syncCanvasSize() {
        const cv = document.getElementById('ring-canvas');
        const stage = document.getElementById('ring-stage');
        if (!cv || !stage) return;
        const rect = stage.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(180, Math.floor(rect.height));
        cv.width = Math.floor(w * dpr);
        cv.height = Math.floor(h * dpr);
        cv.style.width = w + 'px';
        cv.style.height = h + 'px';
    }

    function clearAllInputs() {
        if (!st) return;
        st.stick.active = false; st.stick.id = null; st.stick.dodgedThisTilt = false;
        st.stickDx = 0; st.stickDy = 0;
        st.guardHeld = false;
        document.querySelectorAll('.pad-btn.pressed, .sp-btn.pressed').forEach((el) => el.classList.remove('pressed'));
    }

    function setupControls() {
        const stickZone = document.getElementById('invisible-stick-zone');
        const ringStage = document.getElementById('ring-stage');
        const MAX_R = 46;
        let lastAnyTouch = 0;

        function startStick(tid, x, y) {
            if (!st) return;
            window.BPB_AUDIO.unlock();
            if (st.phase === 'player_down') { mashGetUp(); return; }
            if (st.phase !== 'fight') return;
            const r = document.getElementById('ring-canvas').getBoundingClientRect();
            st.stick = {
                active: true, id: tid,
                ox: x - r.left, oy: y - r.top,
                cx: x - r.left, cy: y - r.top,
                rawOx: x, rawOy: y,
                dodgedThisTilt: false
            };
            st.stickDx = 0; st.stickDy = 0;
        }
        function moveStick(tid, x, y) {
            if (!st || !st.stick.active || st.stick.id !== tid) return;
            const dx = x - st.stick.rawOx, dy = y - st.stick.rawOy;
            const dist = Math.hypot(dx, dy) || 1;
            const clamped = Math.min(MAX_R, dist);
            const nx = (dx / dist) * (clamped / MAX_R);
            const ny = (dy / dist) * (clamped / MAX_R);
            st.stickDx = Math.abs(nx) < 0.10 ? 0 : nx;
            st.stickDy = Math.abs(ny) < 0.10 ? 0 : ny;

            const r = document.getElementById('ring-canvas').getBoundingClientRect();
            st.stick.cx = (st.stick.rawOx + (dx / dist) * clamped) - r.left;
            st.stick.cy = (st.stick.rawOy + (dy / dist) * clamped) - r.top;

            // Flick/Tilt threshold triggers Sway (Left / Right) or Backstep (Down/Back)!
            if (dist >= 24 && !st.stick.dodgedThisTilt) {
                if (ny > 0.56 && Math.abs(ny) >= Math.abs(nx) * 0.85) {
                    st.stick.dodgedThisTilt = true;
                    triggerDodge('back');
                } else if (nx < -0.52) {
                    st.stick.dodgedThisTilt = true;
                    triggerDodge('left');
                } else if (nx > 0.52) {
                    st.stick.dodgedThisTilt = true;
                    triggerDodge('right');
                }
            } else if (dist < 14) {
                st.stick.dodgedThisTilt = false; // Recentered -> ready for next consecutive sway!
            }
        }
        function endStick(tid) {
            if (!st || !st.stick.active || st.stick.id !== tid) return;
            st.stick.active = false; st.stick.id = null; st.stick.dodgedThisTilt = false;
            st.stickDx = 0; st.stickDy = 0;
        }

        function bindStick(el) {
            if (!el) return;
            let mouseOn = false;
            el.addEventListener('touchstart', (e) => {
                if (e.target && e.target.closest('button')) return;
                lastAnyTouch = performance.now();
                if (!st || st.phase === 'result') return;
                if (e.cancelable) e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (st.phase === 'player_down') { mashGetUp(); continue; }
                    if (st.phase === 'ko_replay') { finishKoReplay(); continue; }
                    if (el === ringStage) {
                        const rect = el.getBoundingClientRect();
                        if ((tc.clientX - rect.left) > rect.width * 0.50) continue;
                    }
                    if (!st.stick.active) startStick('t_' + tc.identifier, tc.clientX, tc.clientY);
                }
            }, { passive: false });
            el.addEventListener('touchmove', (e) => {
                if (!st || !st.stick.active) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (st.stick.id === 't_' + tc.identifier) {
                        if (e.cancelable) e.preventDefault();
                        moveStick('t_' + tc.identifier, tc.clientX, tc.clientY);
                        break;
                    }
                }
            }, { passive: false });
            const endT = (e) => {
                if (!st || !st.stick.active) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (st.stick.id === 't_' + tc.identifier) { endStick('t_' + tc.identifier); break; }
                }
            };
            el.addEventListener('touchend', endT, { passive: false });
            el.addEventListener('touchcancel', endT, { passive: false });

            el.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouch < 500) return;
                if (e.target && e.target.closest('button')) return;
                if (!st || st.phase === 'result' || st.stick.active) return;
                if (el === ringStage && (e.clientX - el.getBoundingClientRect().left) > el.getBoundingClientRect().width * 0.52) return;
                e.preventDefault();
                mouseOn = true;
                startStick('m_' + e.pointerId, e.clientX, e.clientY);
            });
            window.addEventListener('pointermove', (e) => {
                if (!mouseOn || !st || st.stick.id !== 'm_' + e.pointerId) return;
                moveStick('m_' + e.pointerId, e.clientX, e.clientY);
            });
            const endM = (e) => {
                if (!mouseOn || !st || st.stick.id !== 'm_' + e.pointerId) return;
                mouseOn = false; endStick('m_' + e.pointerId);
            };
            window.addEventListener('pointerup', endM);
            window.addEventListener('pointercancel', endM);
        }

        bindStick(stickZone);
        bindStick(ringStage);

        // Helper for Multi-Touch Punch / Special Tap Buttons (independent touchstart + pointerdown!)
        function bindTapBtn(id, fn) {
            const b = document.getElementById(id);
            if (!b) return;
            let lastFire = 0;
            const go = (e) => {
                if (e && e.cancelable) e.preventDefault();
                if (e) e.stopPropagation();
                const now = performance.now();
                if (now - lastFire < 85) return;
                lastFire = now;
                b.classList.add('pressed');
                setTimeout(() => b.classList.remove('pressed'), 100);
                fn();
            };
            b.addEventListener('touchstart', (e) => { lastAnyTouch = performance.now(); go(e); }, { passive: false });
            b.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouch < 500) return;
                go(e);
            });
        }

        bindTapBtn('btn-jab',      () => triggerPunch('jab'));
        bindTapBtn('btn-straight', () => triggerPunch('straight'));
        bindTapBtn('btn-hook',     () => triggerPunch('hook'));
        bindTapBtn('btn-upper',    () => triggerPunch('upper'));
        bindTapBtn('btn-dempsey',  () => triggerDempseyRoll());

        // Holdable Multi-Touch Guard Button!
        const gBtn = document.getElementById('btn-guard');
        if (gBtn) {
            let gTouchId = null, gMouseOn = false;
            gBtn.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                lastAnyTouch = performance.now();
                if (st && st.phase === 'player_down') { mashGetUp(); return; }
                if (gTouchId === null && e.changedTouches.length > 0) {
                    gTouchId = e.changedTouches[0].identifier;
                    gBtn.classList.add('pressed');
                    if (st) st.guardHeld = true;
                }
            }, { passive: false });
            const endGT = (e) => {
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                if (gTouchId === null) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === gTouchId) {
                        gTouchId = null;
                        gBtn.classList.remove('pressed');
                        if (st) st.guardHeld = false;
                        break;
                    }
                }
            };
            gBtn.addEventListener('touchend', endGT, { passive: false });
            gBtn.addEventListener('touchcancel', endGT, { passive: false });

            gBtn.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastAnyTouch < 500) return;
                e.preventDefault(); e.stopPropagation();
                gMouseOn = true; gBtn.classList.add('pressed');
                if (st) st.guardHeld = true;
            });
            const endGM = () => {
                if (!gMouseOn) return;
                gMouseOn = false; gBtn.classList.remove('pressed');
                if (st) st.guardHeld = false;
            };
            window.addEventListener('pointerup', endGM);
            window.addEventListener('pointercancel', endGM);
        }

        // Keyboard (PC Play Support!)
        window.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
            const was = !!keys[e.code];
            keys[e.code] = true;
            if (screenMode !== 'ring' || !st) return;
            if (!was) {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') triggerDodge('left');
                if (e.code === 'ArrowRight' || e.code === 'KeyD') triggerDodge('right');
                if (e.code === 'ArrowDown' || e.code === 'KeyS') triggerDodge('back');
                if (e.code === 'KeyZ' || e.code === 'KeyJ') triggerPunch('jab');
                if (e.code === 'KeyX' || e.code === 'KeyK') triggerPunch('straight');
                if (e.code === 'KeyC' || e.code === 'KeyL') triggerPunch('hook');
                if (e.code === 'KeyV' || e.code === 'KeyI') triggerPunch('upper');
                if (e.code === 'Space') triggerDempseyRoll();
            }
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyG') st.guardHeld = true;
        });
        window.addEventListener('keyup', (e) => {
            keys[e.code] = false;
            if (st && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyG')) st.guardHeld = false;
        });
        window.addEventListener('resize', () => { if (screenMode === 'ring') syncCanvasSize(); });
        window.addEventListener('blur', clearAllInputs);
        document.addEventListener('visibilitychange', () => { if (document.hidden) clearAllInputs(); });
    }

    function mainLoop(ts) {
        requestAnimationFrame(mainLoop);
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;

        if (screenMode === 'ring' && st) {
            stepMatch(dt);
            const cv = document.getElementById('ring-canvas');
            if (cv && cv.width > 0 && cv.height > 0) {
                const c = cv.getContext('2d');
                const dpr = Math.min(2, window.devicePixelRatio || 1);
                c.save(); c.scale(dpr, dpr);
                window.BPB_RENDERER.renderRing(c, cv.width / dpr, cv.height / dpr, st, ts / 1000);
                c.restore();
            }
        }
    }

    // =========================================================================
    // 8. PUBLIC APP INTERFACE
    // =========================================================================
    window.BPB_APP = {
        switchTab(tb) {
            activeTab = tb;
            window.BPB_AUDIO.playClick(720);
            renderMenu();
        },
        fight(idx) {
            window.BPB_AUDIO.playClick(820);
            startMatch(idx);
        },
        rematch() {
            if (st && st.isEndless) startEndlessRun();
            else if (st) startMatch(st.oppIdx);
        },
        startEndless() {
            window.BPB_AUDIO.playClick(860);
            startEndlessRun();
        },
        pickPerk(idx) {
            chooseEndlessPerk(idx);
        },
        skipReplay() {
            finishKoReplay();
        },
        watchKoReplay() {
            startKoReplay(true);
        },
        exitToMenu() {
            window.BPB_AUDIO.setBgm(false);
            clearAllInputs();
            screenMode = 'menu';
            st = null;
            endlessRun = null;
            document.getElementById('result-modal').classList.add('hidden');
            const pkMod = document.getElementById('perk-modal');
            if (pkMod) pkMod.classList.add('hidden');
            const skipBtn = document.getElementById('btn-skip-replay');
            if (skipBtn) skipBtn.classList.add('hidden');
            document.getElementById('ring-screen').classList.add('hidden');
            document.getElementById('menu-screen').classList.remove('hidden');
            renderMenu();
        },
        buyUpg(id) {
            const u = window.BPB_DATA.UPGRADES.find((x) => x.id === id);
            if (!u) return;
            const lv = saveData.upg[id] || 1;
            const cost = u.baseCost + (lv - 1) * u.stepCost;
            if (lv >= u.maxLv || saveData.money < cost) return;
            saveData.money -= cost;
            saveData.upg[id] = lv + 1;
            if (saveData.upg[id] >= 8 && !saveData.titles.max_gym) {
                const ts = window.BPB_DATA.TITLES.find((x) => x.id === 'max_gym');
                if (ts) { saveData.titles.max_gym = true; addMainBP(ts.bp); }
            }
            persistSave();
            window.BPB_AUDIO.playBell(1);
            renderMenu();
        },
        toggleMute() {
            const m = !window.BPB_AUDIO.isMuted();
            window.BPB_AUDIO.setMuted(m);
            document.querySelectorAll('.mute-btn').forEach((b) => {
                b.textContent = b.dataset.compact === '1' ? (m ? '🔇' : '🔊') : (m ? '🔇 音OFF' : '🔊 音ON');
            });
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        saveData = loadSave();
        if (!isBPanUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        setupControls();
        renderMenu();
        lastTs = performance.now();
        requestAnimationFrame(mainLoop);
    });
})();
