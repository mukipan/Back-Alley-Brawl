// ============================================================================
// 路地裏シェル・ビリヤード!! — ナインボール対戦＆8トリックショット本体エンジン
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const BILLIARDS_SAVE_KEY = 'back_alley_kouramaru_billiards_save_v1';

    let saveData = null;
    let activeTab = 'nineball'; // 'nineball' | 'trick' | 'shop' | 'titles'
    let appState = 'menu';      // 'menu' | 'playing' | 'paused' | 'result'
    let match = null;
    let lastTs = 0;

    let canvasCssW = 880;
    let canvasCssH = 480;
    let canvasDpr = 1;
    let lastVp = null;
    let lastHudKey = '';
    let lastBallsStripKey = '';

    // Input States
    const heldKeys = new Set();
    let tableDragPtr = null;
    let powerDragPtr = null;
    let fineAimDir = 0; // -1 | 0 | +1
    let spaceCharging = false;
    let spaceChargeDir = 1;

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    // =========================================================================
    // 1. Main Save (BP & Kouramaru Unlock) + Billiards Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isKouramaruUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.kouramaru) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.kouramaru)
        );
    }

    function getBP() {
        const ms = loadMainSave();
        return (ms && typeof ms.brawlPoints === 'number') ? Math.max(0, Math.floor(ms.brawlPoints)) : 0;
    }

    function addBP(delta) {
        let ms = loadMainSave();
        if (!ms) ms = { brawlPoints: 0, vsUnlocked: {}, challengeUnlocked: {} };
        const cur = typeof ms.brawlPoints === 'number' ? ms.brawlPoints : 0;
        ms.brawlPoints = Math.max(0, Math.floor(cur + delta));
        try { localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(ms)); } catch (_) {}
        refreshTopHud();
        return ms.brawlPoints;
    }

    function loadSave() {
        const def = {
            upgrades: { guide: 1, power: 1, spin: 1, skill: 1, bp: 1 },
            skillEnabled: true,
            beatenHustlers: [false, false, false, false],
            clearedTricks: [false, false, false, false, false, false, false, false],
            totalWins: 0,
            totalPots: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(BILLIARDS_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['guide', 'power', 'spin', 'skill', 'bp'].forEach((k) => {
                    m.upgrades[k] = Math.max(1, Math.min(5, Number(m.upgrades[k]) || 1));
                });
                if (!Array.isArray(m.beatenHustlers) || m.beatenHustlers.length < 4) m.beatenHustlers = [false, false, false, false];
                if (!Array.isArray(m.clearedTricks) || m.clearedTricks.length < 8) m.clearedTricks = [false, false, false, false, false, false, false, false];
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                if (typeof m.skillEnabled !== 'boolean') m.skillEnabled = true;
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(BILLIARDS_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(tid, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(tid)) return null;
        const tObj = window.KB_DATA.TITLES.find((t) => t.id === tid);
        if (!tObj) return null;
        saveData.unlockedTitles.push(tid);
        if (!saveData.equippedTitle) saveData.equippedTitle = tObj.id;
        addBP(tObj.bonusBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + tObj.bonusBP;
        persistSave();
        if (bucket) bucket.push(tObj);
        return tObj;
    }

    function getEquippedTitle() {
        if (!saveData || !saveData.equippedTitle) return null;
        return window.KB_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
    }

    function refreshTopHud() {
        const bpEl = document.getElementById('hud-bp');
        if (bpEl) bpEl.textContent = `${getBP().toLocaleString()} BP`;
        const eq = getEquippedTitle();
        const tEl = document.getElementById('hud-title-badge');
        if (tEl) {
            if (eq) { tEl.textContent = `${eq.icon} ${eq.name}`; tEl.classList.remove('hidden'); }
            else tEl.classList.add('hidden');
        }
    }

    // =========================================================================
    // 2. Menu Rendering (Nine-Ball / 8 Trick Shots / Shop / 16 Titles)
    // =========================================================================
    function renderMenu() {
        refreshTopHud();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-nineball').classList.toggle('hidden', activeTab !== 'nineball');
        document.getElementById('tab-trick').classList.toggle('hidden', activeTab !== 'trick');
        document.getElementById('tab-shop').classList.toggle('hidden', activeTab !== 'shop');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'nineball') renderNineballTab();
        else if (activeTab === 'trick') renderTrickTab();
        else if (activeTab === 'shop') renderShopTab();
        else renderTitlesTab();
    }

    function renderNineballTab() {
        const mods = window.KB_DATA.getMods(saveData.upgrades);
        const hWins = saveData.beatenHustlers.filter(Boolean).length;
        const tClrs = saveData.clearedTricks.filter(Boolean).length;
        const sumEl = document.getElementById('menu-summary-bar');
        if (sumEl) {
            sumEl.innerHTML = `
                <span>🎱 制覇 <b>${hWins}/4</b></span>
                <span>🎯 トリック <b>${tClrs}/8</b></span>
                <span>🐢 累計ポケット <b>${saveData.totalPots || 0}人</b></span>
                <span>💰 倍率 <b style="color:#4ade80;">×${mods.bpMult.toFixed(2)}</b></span>
            `;
        }

        const optEl = document.getElementById('skill-toggle-bar');
        if (optEl) {
            optEl.innerHTML = `
                <span style="font-size:11px;font-weight:900;color:#fef08a;">🔥 甲羅ターボスキル</span>
                <div style="display:flex;gap:5px;">
                    <button type="button" class="pill-btn ${saveData.skillEnabled ? 'on' : ''}" onclick="KB_APP.setSkillEnabled(true)">🔥 あり（必殺ショット）</button>
                    <button type="button" class="pill-btn ${!saveData.skillEnabled ? 'on' : ''}" onclick="KB_APP.setSkillEnabled(false)">🎱 なし（ガチ通常）</button>
                </div>
            `;
        }

        const listEl = document.getElementById('hustler-list');
        if (listEl) {
            listEl.innerHTML = window.KB_DATA.HUSTLERS.map((h, idx) => {
                const beaten = !!saveData.beatenHustlers[idx];
                const estBP = Math.round(h.winBP * mods.bpMult);
                return `<div class="stage-card" style="--accent:${h.accent};" onclick="KB_APP.startNineball(${idx})">
                    <div class="sc-bar"></div>
                    <div class="sc-body">
                        <div class="sc-top">
                            <span class="sc-tag">${h.icon} MATCH ${h.num}</span>
                            <span class="sc-status ${beaten ? 'clr' : ''}">${beaten ? '👑 勝利済' : `強さ ${Math.round(h.aiSkill * 100)}`}</span>
                        </div>
                        <div class="sc-title">${escHtml(h.name)} <span style="font-size:11px;color:#cbd5e1;font-weight:700;">— ${escHtml(h.title)}</span></div>
                        <div class="sc-sub">「${escHtml(h.quote)}」</div>
                        <div class="sc-meta">
                            <span>🎱 ナインボール（1番→9番順狙い）</span>
                            <span style="color:#4ade80;">💰 勝利目安 ~${estBP.toLocaleString()} BP</span>
                        </div>
                    </div>
                    <button type="button" class="sc-go-btn">対戦 ▶</button>
                </div>`;
            }).join('');
        }
    }

    function renderTrickTab() {
        const mods = window.KB_DATA.getMods(saveData.upgrades);
        const grid = document.getElementById('trick-list');
        if (!grid) return;
        grid.innerHTML = window.KB_DATA.TRICK_STAGES.map((st, idx) => {
            const clr = !!saveData.clearedTricks[idx];
            const estBP = Math.round(st.clearBP * mods.bpMult);
            return `<div class="stage-card" style="--accent:${clr ? '#4ade80' : '#f59e0b'};" onclick="KB_APP.startTrick(${idx})">
                <div class="sc-bar"></div>
                <div class="sc-body">
                    <div class="sc-top">
                        <span class="sc-tag">🎯 STAGE ${st.num}</span>
                        <span class="sc-status ${clr ? 'clr' : ''}">${clr ? '👑 クリア済' : `🎱 規定 ${st.shots}ショット`}</span>
                    </div>
                    <div class="sc-title">${escHtml(st.name)}</div>
                    <div class="sc-sub">${escHtml(st.desc)}</div>
                    <div class="sc-meta">
                        <span>🏃 本編キャラ ${st.balls.length}人配置</span>
                        <span style="color:#4ade80;">💰 報酬 ~${estBP.toLocaleString()} BP</span>
                    </div>
                </div>
                <button type="button" class="sc-go-btn">挑戦 ▶</button>
            </div>`;
        }).join('');
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.KB_DATA.SHOP_UPGRADES.map((u) => {
            const lv = saveData.upgrades[u.id] || 1;
            const isMax = lv >= 5;
            const curVal = u.fmt(u.vals[lv - 1]);
            const nxtVal = isMax ? 'MAX' : u.fmt(u.vals[lv]);
            const cost = isMax ? 0 : u.costs[lv];
            const canBuy = !isMax && bp >= cost;
            const pips = [1, 2, 3, 4, 5].map((n) => `<span class="pip ${n <= lv ? 'on' : ''}"></span>`).join('');
            return `<div class="shop-card">
                <div class="sh-head"><span class="sh-name">${u.icon} ${u.name}</span><span class="sh-lv">Lv.${lv}/5</span></div>
                <div class="sh-desc">${u.desc}</div>
                <div class="pips-row">${pips}</div>
                <div class="sh-val">現在：<b>${curVal}</b> ${isMax ? '<span style="color:#4ade80;">(MAX!)</span>' : `➔ <b style="color:#fde047;">${nxtVal}</b>`}</div>
                ${isMax
                    ? '<button type="button" class="sh-btn max" disabled>👑 強化MAX</button>'
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="KB_APP.buyUpgrade('${u.id}')">${canBuy ? `カスタム (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.KB_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.KB_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>${got ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="KB_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>` : '<span class="tc-un">未達成</span>'}</div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Match / Trick Shot Setup & Visual Juice Helpers
    // =========================================================================
    function createMatchBase(mode, opts) {
        const mods = window.KB_DATA.getMods(saveData.upgrades);
        const balls = (mode === 'nineball')
            ? window.KB_PHYSICS.createNineBallRack()
            : window.KB_PHYSICS.createTrickRack(opts.trickStage);

        const cue = window.KB_PHYSICS.getCueBall(balls);
        const firstTarget = window.KB_PHYSICS.getLowestBall(balls);
        const initAng = (cue && firstTarget) ? Math.atan2(firstTarget.y - cue.y, firstTarget.x - cue.x) : 0;

        match = {
            mode, // 'nineball' | 'trick'
            hustlerIdx: opts.hustlerIdx || 0,
            hustler: opts.hustler || window.KB_DATA.HUSTLERS[0],
            trickIdx: opts.trickIdx || 0,
            trickStage: opts.trickStage || null,
            mods,
            balls,
            time: 0,

            // Turn State: 'aim' | 'place_cue' | 'rolling' | 'cpu_think' | 'cpu_aim'
            turnState: 'aim',
            turnOwner: 'player', // 'player' | 'cpu'
            aimAngle: initAng,
            shotPower: 0,
            spinX: 0,
            spinY: 0,

            skillEnabled: !!saveData.skillEnabled,
            skillGauge: 50, // Starts half-charged for instant excitement!
            turboArmed: false,
            turboActiveOnShot: false,

            shotsTaken: 0,
            shotsLeft: opts.trickStage ? opts.trickStage.shots : 999,
            playerPots: 0,
            playerRunout: 0,
            playerMaxRunout: 0,
            playerFouls: 0,
            doublePotDone: false,
            turboPotDone: false,
            early9Win: false,

            cpuTimer: 0,
            cpuPlan: null,

            shotReport: { firstHitNum: null, pocketed: [], railHit: false, turboBurstDone: false },

            particles: [],
            waves: [],
            popups: [],
            bannerText: mode === 'nineball'
                ? `🎱 vs ${opts.hustler.name}！ブレイクショットを決めろ!!`
                : `🎯 STAGE ${opts.trickStage.num}：${opts.trickStage.name}`,
            bannerColor: '#fef08a',
            bannerTimer: 2.8,
            finished: false
        };

        // Wire visual juice callbacks into physics engine!
        match.onRunDust = (x, y, isFire) => {
            if (match.particles.length > 70) match.particles.shift();
            match.particles.push({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 24,
                vy: (Math.random() - 0.5) * 24,
                r: isFire ? 6.5 : 4.5,
                color: isFire ? '#fb923c' : 'rgba(255,255,255,0.68)',
                life: 0.32, maxLife: 0.32
            });
        };
        match.onImpactSpark = (x, y, vn) => {
            const cnt = Math.min(8, Math.max(3, Math.floor(vn / 110)));
            for (let k = 0; k < cnt; k++) {
                const a = Math.random() * 6.28;
                const s = 40 + Math.random() * 90;
                match.particles.push({
                    x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                    r: 3.5, color: '#fef08a', life: 0.28, maxLife: 0.28
                });
            }
        };
        match.onShockwave = (x, y) => {
            match.waves.push({ x, y, life: 0.45, maxLife: 0.45 });
        };
        match.onBallPocketed = (b, pk) => {
            const txt = b.num === 0 ? '💦 スクラッチ!!' : `${b.num}番 ${b.charName} IN!!`;
            const col = b.num === 0 ? '#f87171' : (b.num === 9 ? '#fde047' : '#4ade80');
            spawnPopup(pk.x, pk.y, txt, col);
        };

        heldKeys.clear();
        tableDragPtr = null;
        powerDragPtr = null;
        fineAimDir = 0;
        spaceCharging = false;
        lastHudKey = '';
        lastBallsStripKey = '';
        appState = 'playing';

        document.body.classList.add('in-play');
        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        syncPlayCanvas();
        updateSpinDotUI();
        updatePowerBarUI();
        updatePlayHud();
        if (window.KB_AUDIO) {
            window.KB_AUDIO.init();
            window.KB_AUDIO.startBgm();
        }
    }

    function spawnPopup(x, y, text, color) {
        if (!match) return;
        if (match.popups.length > 18) match.popups.shift();
        match.popups.push({ x, y, oy: -12, text, color: color || '#fef08a', life: 1.25, maxLife: 1.25 });
    }

    function setBanner(text, color, sec) {
        if (!match) return;
        match.bannerText = text;
        match.bannerColor = color || '#fef08a';
        match.bannerTimer = sec || 2.4;
    }

    // =========================================================================
    // 4. Fire Shot & Evaluate Authentic Nine-Ball / Trick Shot Rules!
    // =========================================================================
    function fireShot(powerRatio) {
        if (!match || (match.turnState !== 'aim' && match.turnState !== 'cpu_aim')) return;
        const pwr = clamp(powerRatio, 0.10, 1.0);
        const cue = window.KB_PHYSICS.getCueBall(match.balls);
        if (!cue || cue.pocketed) return;

        const isPlayer = (match.turnOwner === 'player');
        const useTurbo = isPlayer && match.skillEnabled && match.turboArmed && match.skillGauge >= 100;
        if (useTurbo) {
            match.skillGauge = 0;
            match.turboArmed = false;
        }
        match.turboActiveOnShot = useTurbo;

        const pMult = isPlayer ? match.mods.powerMult : 1.0;
        const baseMaxSpeed = 940 * pMult * (useTurbo ? 1.28 : 1.0);
        const speed = (180 + Math.pow(pwr, 0.92) * (baseMaxSpeed - 180));

        cue.vx = Math.cos(match.aimAngle) * speed;
        cue.vy = Math.sin(match.aimAngle) * speed;
        cue.spinX = match.spinX;
        cue.spinY = match.spinY;

        // Snapshot lowest ball BEFORE shot so we can verify Nine-Ball legality accurately!
        const lowBefore = window.KB_PHYSICS.getLowestBall(match.balls);
        match.shotReport = {
            requiredNum: lowBefore ? lowBefore.num : null,
            firstHitNum: null,
            pocketed: [],
            railHit: false,
            turboBurstDone: false
        };

        if (isPlayer) {
            match.shotsTaken++;
            if (match.mode === 'trick') match.shotsLeft = Math.max(0, match.shotsLeft - 1);
        }

        match.shotPower = 0;
        match.turnState = 'rolling';
        updatePowerBarUI();
        if (window.KB_AUDIO) window.KB_AUDIO.playCueHit(pwr, useTurbo);
        if (useTurbo) spawnPopup(cue.x, cue.y, '🔥 甲羅ターボ!!', '#fb923c');
        updatePlayHud();
    }

    function resolveShotOutcome() {
        if (!match || match.finished) return;
        const rep = match.shotReport;
        const isPlayer = (match.turnOwner === 'player');
        const pocketedObj = rep.pocketed.filter((b) => b.num > 0);
        const scratched = rep.pocketed.some((b) => b.num === 0);
        const nineBall = match.balls.find((b) => b.num === 9);
        const ninePocketed = pocketedObj.some((b) => b.num === 9);

        // Reset spin back to center after each shot for clean follow-up
        match.spinX = 0; match.spinY = 0;
        updateSpinDotUI();

        // A. TRICK SHOT MODE
        if (match.mode === 'trick') {
            if (pocketedObj.length > 0) {
                match.playerPots += pocketedObj.length;
                if (pocketedObj.length >= 2) match.doublePotDone = true;
                if (match.turboActiveOnShot) match.turboPotDone = true;
                if (match.skillEnabled) match.skillGauge = Math.min(100, match.skillGauge + pocketedObj.length * 36 * match.mods.skillMult);
            }

            const remaining = match.balls.filter((b) => b.num > 0 && !b.pocketed);
            if (scratched) {
                // Respot cue ball & treat scratch as a foul penalty!
                const cue = window.KB_PHYSICS.getCueBall(match.balls);
                if (cue) {
                    const sp = window.KB_PHYSICS.findSafeSpot(match.balls, window.KB_DATA.TABLE.HEAD_SPOT_X, window.KB_DATA.TABLE.HEAD_SPOT_Y, 0);
                    cue.x = sp.x; cue.y = sp.y; cue.vx = 0; cue.vy = 0; cue.pocketed = false;
                }
                setBanner('💦 スクラッチ!! 手球が落ちてしまった！', '#f87171', 2.4);
                if (remaining.length === 0) {
                    finishMatch(false, '最後の1球でスクラッチしてしまった…！');
                    return;
                }
            }

            if (remaining.length === 0) {
                finishMatch(true, '');
                return;
            }
            if (match.shotsLeft <= 0) {
                finishMatch(false, `規定ショット数終了（残り ${remaining.length}人）`);
                return;
            }

            match.turnState = 'aim';
            autoAimToTarget();
            updatePlayHud();
            return;
        }

        // B. NINE-BALL MATCH MODE (Authentic 9-Ball Rules!)
        let foulReason = '';
        if (scratched) {
            foulReason = 'スクラッチ（手球落下）';
        } else if (rep.firstHitNum === null) {
            foulReason = '空振りファウル';
        } else if (rep.requiredNum !== null && rep.firstHitNum !== rep.requiredNum) {
            foulReason = `ファウル！（最初に ${rep.requiredNum}番 に当てる必要あり）`;
        } else if (pocketedObj.length === 0 && !rep.railHit) {
            foulReason = 'ノークッション・ファウル';
        }

        const isFoul = !!foulReason;

        // Track player stats & skill gauge on legal pots!
        if (isPlayer) {
            if (isFoul) {
                match.playerFouls++;
                match.playerRunout = 0;
            } else if (pocketedObj.length > 0) {
                match.playerPots += pocketedObj.length;
                match.playerRunout++;
                if (match.playerRunout > match.playerMaxRunout) match.playerMaxRunout = match.playerRunout;
                if (pocketedObj.length >= 2) match.doublePotDone = true;
                if (match.turboActiveOnShot) match.turboPotDone = true;
                if (match.skillEnabled) {
                    match.skillGauge = Math.min(100, match.skillGauge + pocketedObj.length * 38 * match.mods.skillMult);
                }
            } else {
                match.playerRunout = 0;
            }
        }

        // Check 9-Ball Victory OR Foul Respot!
        if (ninePocketed) {
            if (!isFoul) {
                const othersLeft = match.balls.some((b) => b.num > 0 && b.num < 9 && !b.pocketed);
                if (isPlayer && othersLeft) match.early9Win = true;
                finishMatch(isPlayer, isPlayer ? '' : `${match.hustler.name}に9番を決められた…！`);
                return;
            } else if (nineBall) {
                // 9-ball potted on a foul -> Respot on foot spot!
                const sp9 = window.KB_PHYSICS.findSafeSpot(match.balls, window.KB_DATA.TABLE.FOOT_SPOT_X, window.KB_DATA.TABLE.FOOT_SPOT_Y, 9);
                nineBall.x = sp9.x; nineBall.y = sp9.y; nineBall.vx = 0; nineBall.vy = 0; nineBall.pocketed = false;
            }
        }

        // Respot Cue Ball if scratched
        const cue = window.KB_PHYSICS.getCueBall(match.balls);
        if (scratched && cue) {
            const spC = window.KB_PHYSICS.findSafeSpot(match.balls, window.KB_DATA.TABLE.HEAD_SPOT_X, window.KB_DATA.TABLE.HEAD_SPOT_Y, 0);
            cue.x = spC.x; cue.y = spC.y; cue.vx = 0; cue.vy = 0; cue.pocketed = false;
        }

        // Decide Next Turn!
        if (isFoul) {
            const nextOwner = isPlayer ? 'cpu' : 'player';
            match.turnOwner = nextOwner;
            if (nextOwner === 'player') {
                setBanner(`✨ 相手の${foulReason}！フリーボール獲得!!`, '#4ade80', 2.8);
                match.turnState = 'place_cue';
            } else {
                setBanner(`⚠️ ${foulReason}！相手にフリーボール！`, '#f87171', 2.6);
                const pos = window.KB_PHYSICS.computeCpuBallInHandPos(match.balls);
                if (cue) { cue.x = pos.x; cue.y = pos.y; }
                startCpuTurn();
            }
        } else if (pocketedObj.length > 0) {
            // Legal pocket -> shooter keeps turn!
            if (isPlayer) {
                const names = pocketedObj.map((b) => `${b.num}番`).join('・');
                setBanner(`🔥 ナイスショット!! ${names} ポケット！続けて撞け!!`, '#4ade80', 2.2);
                match.turnState = 'aim';
                autoAimToTarget();
            } else {
                setBanner(`💦 ${match.hustler.name}がポケット！連続ショット!!`, '#fda4af', 2.0);
                startCpuTurn();
            }
        } else {
            // Clean miss -> switch turn
            match.turnOwner = isPlayer ? 'cpu' : 'player';
            if (match.turnOwner === 'player') {
                setBanner('🐢 自分のターン！最小番号を狙え!!', '#7dd3fc', 1.8);
                match.turnState = 'aim';
                autoAimToTarget();
            } else {
                setBanner(`🎱 ${match.hustler.name}のターン…`, '#fda4af', 1.8);
                startCpuTurn();
            }
        }

        updatePlayHud();
    }

    function autoAimToTarget() {
        if (!match) return;
        const cue = window.KB_PHYSICS.getCueBall(match.balls);
        const low = window.KB_PHYSICS.getLowestBall(match.balls);
        if (cue && low) {
            match.aimAngle = Math.atan2(low.y - cue.y, low.x - cue.x);
        }
    }

    function startCpuTurn() {
        if (!match) return;
        match.turnOwner = 'cpu';
        match.turnState = 'cpu_think';
        match.cpuTimer = 0.95;
        match.cpuPlan = window.KB_PHYSICS.computeCpuShot(match.balls, match.hustler.aiSkill);
        match.aimAngle = match.cpuPlan.angle;
        match.spinX = match.cpuPlan.spinX || 0;
        match.spinY = match.cpuPlan.spinY || 0;
        match.shotPower = 0;
    }

    // =========================================================================
    // 5. Finish Match, Award BP & Unlock 16 Titles!
    // =========================================================================
    function finishMatch(won, loseMsg) {
        if (!match || match.finished) return;
        match.finished = true;
        appState = 'result';
        if (window.KB_AUDIO) {
            window.KB_AUDIO.stopBgm();
            window.KB_AUDIO.playFanfare(won);
        }

        const isNine = (match.mode === 'nineball');
        let baseBP = 0;
        if (isNine) {
            baseBP = won ? match.hustler.winBP : Math.round(match.hustler.winBP * 0.22);
            if (won && match.early9Win) baseBP += 120;
            if (won && match.playerFouls === 0) baseBP += 90;
        } else {
            baseBP = won ? match.trickStage.clearBP : Math.round(match.trickStage.clearBP * 0.15);
            if (won && match.shotsLeft > 0) baseBP += match.shotsLeft * 45;
        }
        const potBonus = match.playerPots * 15;
        const earnedBP = Math.round((baseBP + potBonus) * match.mods.bpMult);

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalPots = (saveData.totalPots || 0) + match.playerPots;
        if (won) {
            if (isNine) {
                saveData.totalWins = (saveData.totalWins || 0) + 1;
                if (match.hustlerIdx >= 0 && match.hustlerIdx < 4) saveData.beatenHustlers[match.hustlerIdx] = true;
            } else if (match.trickIdx >= 0 && match.trickIdx < 8) {
                saveData.clearedTricks[match.trickIdx] = true;
            }
        }
        persistSave();

        const newTitles = [];
        if (isNine && won) {
            unlockTitleIfNew('first_win', newTitles);
            if (match.hustlerIdx === 1) unlockTitleIfNew('beat_h2', newTitles);
            if (match.hustlerIdx === 2) unlockTitleIfNew('beat_h3', newTitles);
            if (match.hustlerIdx === 3) unlockTitleIfNew('beat_h4', newTitles);
            if (saveData.beatenHustlers.every(Boolean)) unlockTitleIfNew('all_hustlers', newTitles);
            if (match.early9Win) unlockTitleIfNew('early_9', newTitles);
            if (match.playerFouls === 0) unlockTitleIfNew('no_foul_win', newTitles);
        }
        if (!isNine && won) {
            const tc = saveData.clearedTricks.filter(Boolean).length;
            if (tc >= 1) unlockTitleIfNew('trick_1', newTitles);
            if (tc >= 4) unlockTitleIfNew('trick_4', newTitles);
            if (tc >= 8) unlockTitleIfNew('trick_all', newTitles);
        }
        if (match.doublePotDone) unlockTitleIfNew('double_pot', newTitles);
        if (match.playerMaxRunout >= 3) unlockTitleIfNew('runout_3', newTitles);
        if (match.turboPotDone) unlockTitleIfNew('turbo_pot', newTitles);
        if (saveData.totalPots >= 30) unlockTitleIfNew('pots_30', newTitles);
        if (saveData.totalPots >= 100) unlockTitleIfNew('pots_100', newTitles);

        const titleBP = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGain = earnedBP + titleBP;

        document.getElementById('res-kicker').textContent = isNine
            ? `${match.hustler.icon} ナインボール vs ${match.hustler.name}`
            : `🎯 トリックショット STAGE ${match.trickStage.num}：${match.trickStage.name}`;
        document.getElementById('res-title').textContent = won
            ? (isNine ? (match.early9Win ? '⚡ 9番一撃コンビ勝利!!' : '👑 ナインボール勝利!!') : '🎯 トリックショット完全クリア!!')
            : `💦 ${loseMsg || '惜しくも敗北…！'}`;

        const ban = document.getElementById('res-bp-banner');
        ban.className = `res-banner ${won ? 'win' : 'lose'}`;
        ban.innerHTML = `💰 獲得賞金：<b>+${totalGain.toLocaleString()} BP</b>（本編へ即加算！）`;

        document.getElementById('res-stats-grid').innerHTML = `
            <div class="rs-box"><span>ポケット数</span><b>${match.playerPots}人</b></div>
            <div class="rs-box"><span>ショット数</span><b>${match.shotsTaken}回</b></div>
            <div class="rs-box"><span>${isNine ? '最大連続' : '残り球数'}</span><b>${isNine ? `${match.playerMaxRunout}連続` : `${match.shotsLeft}球`}</b></div>
        `;

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:4px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }
        document.getElementById('result-overlay').classList.remove('hidden');
        refreshTopHud();
    }

    // =========================================================================
    // 6. HUD, Power Bar & Spin Pad UI Sync
    // =========================================================================
    function updateSpinDotUI() {
        const dot = document.getElementById('spin-dot');
        if (!dot || !match) return;
        const px = 50 + match.spinX * 34;
        const py = 50 - match.spinY * 34;
        dot.style.left = `${px}%`;
        dot.style.top = `${py}%`;
    }

    function updatePowerBarUI() {
        const fill = document.getElementById('power-fill');
        const lbl = document.getElementById('power-lbl');
        if (!match) return;
        const pct = Math.round((match.shotPower || 0) * 100);
        if (fill) fill.style.width = `${pct}%`;
        if (lbl) {
            if (match.turnState === 'place_cue') lbl.textContent = '🐢 置きたい場所をタップ！';
            else if (match.turnState === 'rolling') lbl.textContent = '🏃 キャラ全力疾走中…!!';
            else if (match.turnOwner === 'cpu') lbl.textContent = `🎱 ${match.hustler.name} がショット中…`;
            else if (pct >= 8) lbl.textContent = `🚀 離してショット!! (${pct}%)`;
            else lbl.textContent = '👉 ここを右へ引いて離すとショット!!';
        }
    }

    function updatePlayHud() {
        if (!match) return;
        const low = window.KB_PHYSICS.getLowestBall(match.balls);
        const remCnt = match.balls.filter((b) => b.num > 0 && !b.pocketed).length;
        const hKey = `${match.turnOwner}|${match.turnState}|${low ? low.num : 0}|${remCnt}|${match.shotsLeft}|${Math.floor(match.skillGauge)}|${match.turboArmed}`;
        if (hKey !== lastHudKey) {
            lastHudKey = hKey;
            const turnEl = document.getElementById('hud-turn');
            if (turnEl) {
                if (match.mode === 'trick') {
                    turnEl.textContent = `🎯 残り ${match.shotsLeft}ショット`;
                    turnEl.style.color = match.shotsLeft <= 1 ? '#fb7185' : '#fde047';
                } else {
                    turnEl.textContent = match.turnOwner === 'player' ? '🐢 自分の番' : `🎱 ${match.hustler.name}`;
                    turnEl.style.color = match.turnOwner === 'player' ? '#4ade80' : '#fda4af';
                }
            }
            const tgtEl = document.getElementById('hud-target');
            if (tgtEl) {
                tgtEl.textContent = low ? `🎯 次:${low.num}番 ${low.charName}` : '✨ 完了!';
            }
            const skBtn = document.getElementById('btn-turbo');
            if (skBtn) {
                if (!match.skillEnabled) {
                    skBtn.classList.add('hidden');
                } else {
                    skBtn.classList.remove('hidden');
                    const ready = match.skillGauge >= 100 && match.turnState === 'aim' && match.turnOwner === 'player';
                    skBtn.disabled = !ready;
                    skBtn.classList.toggle('ready', ready && !match.turboArmed);
                    skBtn.classList.toggle('armed', !!match.turboArmed);
                    skBtn.textContent = match.turboArmed ? '🔥 ターボON!' : (match.skillGauge >= 100 ? '🔥 ターボ!!' : `🔥 ${Math.floor(match.skillGauge)}%`);
                }
            }
            const pBar = document.getElementById('power-track');
            if (pBar) pBar.classList.toggle('locked', match.turnState !== 'aim' || match.turnOwner !== 'player');
            updatePowerBarUI();
        }

        // Remaining Ball Strip (1..9 mini icons!)
        const bKey = match.balls.filter((b) => b.num > 0).map((b) => `${b.num}:${b.pocketed ? 1 : 0}`).join(',');
        if (bKey !== lastBallsStripKey) {
            lastBallsStripKey = bKey;
            const strip = document.getElementById('balls-strip');
            if (strip) {
                strip.innerHTML = match.balls
                    .filter((b) => b.num > 0)
                    .sort((a, b) => a.num - b.num)
                    .map((b) => {
                        const st = window.KB_DATA.BALL_STYLES[b.num];
                        const isLow = low && low.num === b.num;
                        return `<span class="mini-ball ${b.pocketed ? 'out' : ''} ${isLow ? 'tgt' : ''}" style="background:${st.color};color:${st.text};">${b.num}</span>`;
                    }).join('');
            }
        }
    }

    // =========================================================================
    // 7. Canvas Sizing & Bulletproof Touch/Pointer Aim + Pull-to-Shoot Controls!
    // =========================================================================
    function syncPlayCanvas() {
        const cv = document.getElementById('tableCanvas');
        const wrap = document.getElementById('table-wrap');
        if (!cv || !wrap) return false;
        const rect = wrap.getBoundingClientRect();
        const sw = Math.max(120, Math.floor(rect.width || wrap.clientWidth));
        const sh = Math.max(120, Math.floor(rect.height || wrap.clientHeight));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const pw = Math.round(sw * dpr), ph = Math.round(sh * dpr);
        if (cv.width !== pw || cv.height !== ph || canvasCssW !== sw || canvasCssH !== sh) {
            cv.width = pw; cv.height = ph;
            canvasCssW = sw; canvasCssH = sh; canvasDpr = dpr;
        }
        return true;
    }

    function aimAtClientPos(clientX, clientY, isPlaceMode) {
        const cv = document.getElementById('tableCanvas');
        if (!cv || !match || !lastVp) return;
        const rect = cv.getBoundingClientRect();
        const lx = clientX - rect.left, ly = clientY - rect.top;
        const tbl = lastVp.toTable(lx, ly);
        const cue = window.KB_PHYSICS.getCueBall(match.balls);
        if (!cue) return;

        if (isPlaceMode) {
            const safe = window.KB_PHYSICS.findSafeSpot(match.balls, tbl.x, tbl.y, 0);
            cue.x = safe.x; cue.y = safe.y;
            return;
        }
        const dx = tbl.x - cue.x, dy = tbl.y - cue.y;
        if (Math.hypot(dx, dy) > 8) {
            match.aimAngle = Math.atan2(dy, dx);
        }
    }

    function bindInputs() {
        // 1. Table Touch / Pointer Aiming & Ball-In-Hand Placement
        const cv = document.getElementById('tableCanvas');
        if (cv) {
            const onStart = (id, cx, cy) => {
                if (!match || appState !== 'playing' || match.turnOwner !== 'player') return;
                if (match.turnState !== 'aim' && match.turnState !== 'place_cue') return;
                tableDragPtr = id;
                aimAtClientPos(cx, cy, match.turnState === 'place_cue');
            };
            const onMove = (id, cx, cy) => {
                if (tableDragPtr !== id || !match) return;
                aimAtClientPos(cx, cy, match.turnState === 'place_cue');
            };
            const onEnd = (id) => {
                if (tableDragPtr !== id) return;
                tableDragPtr = null;
                if (match && match.turnState === 'place_cue') {
                    match.turnState = 'aim';
                    autoAimToTarget();
                    if (window.KB_AUDIO) window.KB_AUDIO.playClick(860);
                    updatePlayHud();
                }
            };

            cv.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); if (e.changedTouches[0]) onStart(`t_${e.changedTouches[0].identifier}`, e.changedTouches[0].clientX, e.changedTouches[0].clientY); }, { passive: false });
            cv.addEventListener('touchmove',  (e) => { if (e.cancelable) e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) onMove(`t_${e.changedTouches[i].identifier}`, e.changedTouches[i].clientX, e.changedTouches[i].clientY); }, { passive: false });
            cv.addEventListener('touchend',   (e) => { for (let i = 0; i < e.changedTouches.length; i++) onEnd(`t_${e.changedTouches[i].identifier}`); }, { passive: true });
            cv.addEventListener('touchcancel',(e) => { for (let i = 0; i < e.changedTouches.length; i++) onEnd(`t_${e.changedTouches[i].identifier}`); }, { passive: true });

            cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} onStart(`p_${e.pointerId}`, e.clientX, e.clientY); });
            cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') onMove(`p_${e.pointerId}`, e.clientX, e.clientY); });
            cv.addEventListener('pointerup',   (e) => { if (e.pointerType !== 'touch') onEnd(`p_${e.pointerId}`); });
            cv.addEventListener('pointercancel',(e) => { if (e.pointerType !== 'touch') onEnd(`p_${e.pointerId}`); });
        }

        // 2. Pull-to-Shoot Power Bar (Slide Right to Charge, Release >= 8% to Fire, Slide Left < 8% to Cancel!)
        const pTrack = document.getElementById('power-track');
        if (pTrack) {
            const setPowerFromClientX = (cx) => {
                if (!match) return;
                const rect = pTrack.getBoundingClientRect();
                const ratio = clamp((cx - rect.left) / Math.max(40, rect.width), 0, 1);
                match.shotPower = ratio;
                updatePowerBarUI();
            };
            const pStart = (id, cx) => {
                if (!match || appState !== 'playing' || match.turnOwner !== 'player' || match.turnState !== 'aim') return;
                powerDragPtr = id;
                setPowerFromClientX(cx);
            };
            const pMove = (id, cx) => {
                if (powerDragPtr !== id) return;
                setPowerFromClientX(cx);
            };
            const pEnd = (id) => {
                if (powerDragPtr !== id) return;
                powerDragPtr = null;
                if (match && match.turnState === 'aim' && match.turnOwner === 'player') {
                    if (match.shotPower >= 0.08) {
                        fireShot(match.shotPower);
                    } else {
                        match.shotPower = 0;
                        updatePowerBarUI();
                    }
                }
            };

            pTrack.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (e.changedTouches[0]) pStart(`t_${e.changedTouches[0].identifier}`, e.changedTouches[0].clientX); }, { passive: false });
            pTrack.addEventListener('touchmove',  (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) pMove(`t_${e.changedTouches[i].identifier}`, e.changedTouches[i].clientX); }, { passive: false });
            pTrack.addEventListener('touchend',   (e) => { for (let i = 0; i < e.changedTouches.length; i++) pEnd(`t_${e.changedTouches[i].identifier}`); }, { passive: true });
            pTrack.addEventListener('touchcancel',(e) => { for (let i = 0; i < e.changedTouches.length; i++) pEnd(`t_${e.changedTouches[i].identifier}`); }, { passive: true });

            pTrack.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; e.stopPropagation(); try { pTrack.setPointerCapture(e.pointerId); } catch (_) {} pStart(`p_${e.pointerId}`, e.clientX); });
            pTrack.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') pMove(`p_${e.pointerId}`, e.clientX); });
            pTrack.addEventListener('pointerup',   (e) => { if (e.pointerType !== 'touch') pEnd(`p_${e.pointerId}`); });
            pTrack.addEventListener('pointercancel',(e) => { if (e.pointerType !== 'touch') pEnd(`p_${e.pointerId}`); });
        }

        // 3. Spin Cue-Ball Pad (Tap/Drag to pick Follow/Draw/English spin!)
        const sPad = document.getElementById('spin-pad');
        if (sPad) {
            const setSpin = (cx, cy) => {
                if (!match || match.turnState !== 'aim' || match.turnOwner !== 'player') return;
                const r = sPad.getBoundingClientRect();
                let nx = ((cx - r.left) / r.width) * 2 - 1;
                let ny = -(((cy - r.top) / r.height) * 2 - 1);
                const d = Math.hypot(nx, ny);
                if (d > 1) { nx /= d; ny /= d; }
                // Snap cleanly to dead-center if tapped near center
                if (d < 0.20) { nx = 0; ny = 0; }
                match.spinX = nx; match.spinY = ny;
                updateSpinDotUI();
            };
            sPad.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (e.touches[0]) setSpin(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
            sPad.addEventListener('touchmove',  (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (e.touches[0]) setSpin(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
            sPad.addEventListener('pointerdown',(e) => { if (e.pointerType === 'touch') return; e.stopPropagation(); setSpin(e.clientX, e.clientY); });
        }

        // 4. Fine-Aim Left / Right Hold Buttons (`◀ 微 / 微 ▶`)
        const bindFine = (id, dir) => {
            const el = document.getElementById(id);
            if (!el) return;
            const on = () => { fineAimDir = dir; el.classList.add('on'); };
            const off = () => { if (fineAimDir === dir) fineAimDir = 0; el.classList.remove('on'); };
            el.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); on(); }, { passive: false });
            el.addEventListener('touchend', off, { passive: true });
            el.addEventListener('touchcancel', off, { passive: true });
            el.addEventListener('mousedown', on);
            el.addEventListener('mouseup', off);
            el.addEventListener('mouseleave', off);
        };
        bindFine('btn-aim-l', -1);
        bindFine('btn-aim-r',  1);

        // 5. Keyboard Controls (Arrows/AD = Fine Aim, Hold Space & Release = Shoot!)
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && (appState === 'playing' || appState === 'paused')) { e.preventDefault(); window.KB_APP.togglePause(); return; }
            if (appState !== 'playing' || !match) return;
            if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            heldKeys.add(e.code);
            if (e.code === 'Space' && !spaceCharging && match.turnOwner === 'player' && match.turnState === 'aim') {
                spaceCharging = true;
                spaceChargeDir = 1;
                match.shotPower = 0.12;
            }
        });
        window.addEventListener('keyup', (e) => {
            heldKeys.delete(e.code);
            if (e.code === 'Space' && spaceCharging) {
                spaceCharging = false;
                if (match && match.turnOwner === 'player' && match.turnState === 'aim' && match.shotPower >= 0.08) {
                    fireShot(match.shotPower);
                }
            }
        });
        window.addEventListener('blur', () => { heldKeys.clear(); fineAimDir = 0; spaceCharging = false; tableDragPtr = null; powerDragPtr = null; });
    }

    // =========================================================================
    // 8. 60FPS Simulation & Render Loop
    // =========================================================================
    function stepMatch(dt) {
        if (!match || match.finished) return;
        match.time += dt;
        if (match.bannerTimer > 0) match.bannerTimer = Math.max(0, match.bannerTimer - dt);

        // Update particles, waves & popups
        for (let i = match.particles.length - 1; i >= 0; i--) {
            const p = match.particles[i];
            p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.life <= 0) match.particles.splice(i, 1);
        }
        for (let i = match.waves.length - 1; i >= 0; i--) {
            match.waves[i].life -= dt;
            if (match.waves[i].life <= 0) match.waves.splice(i, 1);
        }
        for (let i = match.popups.length - 1; i >= 0; i--) {
            const pp = match.popups[i];
            pp.life -= dt; pp.oy -= dt * 22;
            if (pp.life <= 0) match.popups.splice(i, 1);
        }

        // Player Fine Aim & Spacebar Power Charge
        if (match.turnOwner === 'player' && match.turnState === 'aim') {
            let fDir = fineAimDir;
            if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) fDir = -1;
            if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) fDir = 1;
            if (fDir !== 0) match.aimAngle += fDir * dt * 0.55;

            if (spaceCharging) {
                match.shotPower += spaceChargeDir * dt * 0.95;
                if (match.shotPower >= 1.0) { match.shotPower = 1.0; spaceChargeDir = -1; }
                else if (match.shotPower <= 0.12) { match.shotPower = 0.12; spaceChargeDir = 1; }
                updatePowerBarUI();
            }
        }

        // CPU Turn Timing & Pull-back Shot Animation
        if (match.turnState === 'cpu_think') {
            match.cpuTimer -= dt;
            if (match.cpuTimer <= 0) {
                match.turnState = 'cpu_aim';
                match.cpuTimer = 0.65;
            }
        } else if (match.turnState === 'cpu_aim') {
            match.cpuTimer -= dt;
            const prog = clamp(1 - match.cpuTimer / 0.65, 0, 1);
            match.shotPower = prog * (match.cpuPlan ? match.cpuPlan.power : 0.65);
            if (match.cpuTimer <= 0) {
                fireShot(match.cpuPlan ? match.cpuPlan.power : 0.65);
            }
        } else if (match.turnState === 'rolling') {
            window.KB_PHYSICS.stepSimulation(match, dt);
            if (!window.KB_PHYSICS.areBallsMoving(match.balls)) {
                resolveShotOutcome();
            }
        }

        updatePlayHud();
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'paused' || appState === 'result') && match) {
            if (appState === 'playing') stepMatch(dt);
            const cv = document.getElementById('tableCanvas');
            if (cv && syncPlayCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) lastVp = window.KB_RENDER.render(ctx, canvasCssW, canvasCssH, match, canvasDpr);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 9. Public App Controls (`window.KB_APP`)
    // =========================================================================
    window.KB_APP = {
        setTab(t) { activeTab = t; if (window.KB_AUDIO) window.KB_AUDIO.playClick(760); renderMenu(); },
        setSkillEnabled(on) {
            saveData.skillEnabled = !!on;
            persistSave();
            if (window.KB_AUDIO) window.KB_AUDIO.playClick(820);
            renderNineballTab();
        },
        startNineball(idx) {
            const h = window.KB_DATA.HUSTLERS[idx] || window.KB_DATA.HUSTLERS[0];
            createMatchBase('nineball', { hustlerIdx: idx, hustler: h });
        },
        startTrick(idx) {
            const st = window.KB_DATA.TRICK_STAGES[idx] || window.KB_DATA.TRICK_STAGES[0];
            createMatchBase('trick', { trickIdx: idx, trickStage: st, hustler: window.KB_DATA.HUSTLERS[0] });
        },
        retryMatch() {
            if (!match) return;
            if (match.mode === 'nineball') window.KB_APP.startNineball(match.hustlerIdx);
            else window.KB_APP.startTrick(match.trickIdx);
        },
        toggleTurbo() {
            if (!match || !match.skillEnabled || match.skillGauge < 100 || match.turnOwner !== 'player' || match.turnState !== 'aim') return;
            match.turboArmed = !match.turboArmed;
            if (match.turboArmed && window.KB_AUDIO) window.KB_AUDIO.playSkillActivate();
            else if (window.KB_AUDIO) window.KB_AUDIO.playClick(720);
            updatePlayHud();
        },
        togglePause() {
            if (!match) return;
            if (appState === 'playing') {
                appState = 'paused';
                tableDragPtr = null; powerDragPtr = null; fineAimDir = 0; spaceCharging = false;
                document.getElementById('pause-overlay').classList.remove('hidden');
            } else if (appState === 'paused') {
                appState = 'playing';
                lastTs = performance.now();
                document.getElementById('pause-overlay').classList.add('hidden');
            }
        },
        returnToMenu() {
            if (window.KB_AUDIO) window.KB_AUDIO.stopBgm();
            appState = 'menu';
            match = null;
            document.body.classList.remove('in-play');
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            renderMenu();
        },
        buyUpgrade(uid) {
            const u = window.KB_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (window.KB_AUDIO) window.KB_AUDIO.playFanfare(true);
            if (saveData.upgrades[uid] >= 5) {
                const got = unlockTitleIfNew('shop_max');
                const toast = document.getElementById('shop-toast');
                if (got && toast) {
                    toast.textContent = `🏆 称号『${got.icon} ${got.name}』獲得!! ボーナス +${got.bonusBP.toLocaleString()} BP!!`;
                    toast.classList.remove('hidden');
                }
            }
            renderMenu();
        },
        equipTitle(tid) {
            if (!saveData.unlockedTitles.includes(tid)) return;
            saveData.equippedTitle = tid;
            persistSave();
            if (window.KB_AUDIO) window.KB_AUDIO.playClick(860);
            renderMenu();
        },
        toggleMute() {
            if (!window.KB_AUDIO) return;
            const m = window.KB_AUDIO.toggleMute();
            const txt = m ? '🔇 音OFF' : '🔊 音ON';
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = txt;
            const pb = document.getElementById('btn-pause-mute');
            if (pb) pb.textContent = txt;
        },
        goHub()  { if (window.KB_AUDIO) window.KB_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (window.KB_AUDIO) window.KB_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isKouramaruUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindInputs();
        window.addEventListener('resize', () => { if (appState !== 'menu') syncPlayCanvas(); });
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (appState !== 'menu') syncPlayCanvas(); }, 120);
            setTimeout(() => { if (appState !== 'menu') syncPlayCanvas(); }, 340);
        });
        renderMenu();
        requestAnimationFrame(tickLoop);
    });
})();
