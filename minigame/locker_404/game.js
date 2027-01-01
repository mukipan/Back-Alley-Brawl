// ============================================================================
// コインロッカー404の闇詰め込みパズル — メインゲーム制御 (v1)
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const LOCKER_SAVE_KEY = 'back_alley_locker404_save_v1';

    let saveData = null;
    let appState = 'menu'; // 'menu' | 'playing' | 'result'
    let activeTab = 'play'; // 'play' | 'bestiary' | 'titles'
    let selectedMode = 'standard'; // 'standard' | 'chaos'
    let play = null;
    let lastTs = 0;
    let isAimingTouch = false;

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // Main Game BP Sync & Local Save
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isLocker404Unlocked() {
        try { if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true; } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!((ms.vsUnlocked && ms.vsUnlocked.locker404) || (ms.challengeUnlocked && ms.challengeUnlocked.locker404));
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
        refreshBpDisplay();
        return ms.brawlPoints;
    }

    function loadSave() {
        const def = {
            bestScoreStandard: 0,
            bestScoreChaos: 0,
            maxLvEver: 0,
            maxChainEver: 0,
            totalPlays: 0,
            totalAbyssCollapses: 0,
            scareLevel: 'high', // 'high' | 'mild' | 'off'
            discovered: {},     // { lv: count }
            titles: {}          // { titleId: true }
        };
        try {
            const raw = localStorage.getItem(LOCKER_SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                const m = Object.assign({}, def, parsed);
                m.discovered = Object.assign({}, parsed.discovered || {});
                m.titles = Object.assign({}, parsed.titles || {});
                if (!['high', 'mild', 'off'].includes(m.scareLevel)) m.scareLevel = 'high';
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        try { localStorage.setItem(LOCKER_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function refreshBpDisplay() {
        const bp = getBP().toLocaleString();
        const mBp = document.getElementById('menu-bp-val');
        const pBp = document.getElementById('hud-bp-val');
        if (mBp) mBp.textContent = `${bp} BP`;
        if (pBp) pBp.textContent = `${bp} BP`;
    }

    // =========================================================================
    // Horror Scare Director (High Impact, Always Gameplay-Fair!)
    // =========================================================================
    function triggerScare(text, durSec, isGameOver) {
        if (!play) return;
        const lv = saveData.scareLevel;
        if (lv === 'off') return;
        const effDur = lv === 'mild' ? Math.min(0.28, durSec * 0.65) : durSec;
        play.scare = {
            text: text || 'ミ ツ ケ タ',
            life: effDur,
            maxLife: effDur
        };
        play.shake = Math.max(play.shake, lv === 'mild' ? 0.55 : 1.0);
        // Freeze physics briefly during mid-game scare so the player NEVER suffers an unfair death!
        if (!isGameOver) {
            play.freezeTimer = Math.max(play.freezeTimer, effDur * 0.92);
        }
        window.L404_AUDIO.playScareSfx(lv);
    }

    function spawnWhisper(customText) {
        if (!play) return;
        const D = window.L404_DATA;
        const txt = customText || D.WHISPERS[Math.floor(Math.random() * D.WHISPERS.length)];
        play.whisper = {
            text: txt,
            x: 70 + Math.random() * (D.BOX_W - 140),
            y: 135 + Math.random() * 250,
            size: 16 + Math.floor(Math.random() * 14),
            life: 2.3,
            maxLife: 2.3
        };
        window.L404_AUDIO.playWhisperGlitchSfx();
    }

    function spawnPhantomHand() {
        if (!play) return;
        const D = window.L404_DATA;
        play.phantomHand = {
            x: 65 + Math.random() * (D.BOX_W - 130),
            y: 140 + Math.random() * 170,
            rot: (Math.random() - 0.5) * 0.6,
            life: 2.8,
            maxLife: 2.8
        };
    }

    // =========================================================================
    // Drop Queue & Tactical Tools
    // =========================================================================
    function rollNextDrop(modeId) {
        const D = window.L404_DATA;
        const mode = D.MODES.find((m) => m.id === modeId) || D.MODES[0];
        if (mode.specialChance > 0 && Math.random() < mode.specialChance) {
            return { lv: 0, special: Math.random() < 0.6 ? 'bomb' : 'weight' };
        }
        // Weighted drop pool Lv.1..5 (higher tiers are rarer)
        const r = Math.random();
        let lv = 1;
        if (r < 0.30) lv = 1;
        else if (r < 0.58) lv = 2;
        else if (r < 0.80) lv = 3;
        else if (r < 0.94) lv = 4;
        else lv = 5;
        return { lv, special: null };
    }

    function syncMiniPreviews() {
        if (!play) return;
        const nxtCv = document.getElementById('cv-next');
        const hldCv = document.getElementById('cv-hold');
        if (nxtCv && play.nextDrop) {
            window.L404_RENDERER.renderMiniIcon(nxtCv, play.nextDrop.lv, play.nextDrop.special);
        }
        if (hldCv) {
            if (play.holdDrop) {
                window.L404_RENDERER.renderMiniIcon(hldCv, play.holdDrop.lv, play.holdDrop.special);
            } else {
                const c = hldCv.getContext('2d');
                c.clearRect(0, 0, hldCv.width, hldCv.height);
            }
        }
    }

    function updatePlayHud() {
        if (!play) return;
        const scEl = document.getElementById('hud-score');
        const mxEl = document.getElementById('hud-max-lv');
        const bpEl = document.getElementById('hud-live-bp');
        const kickBtn = document.getElementById('btn-tool-kick');
        const holdBtn = document.getElementById('btn-tool-hold');
        const exBtn = document.getElementById('btn-tool-exorcism');
        const exFill = document.getElementById('exorcism-fill');

        if (scEl) scEl.textContent = play.score.toLocaleString();
        if (mxEl) {
            const tier = window.L404_DATA.TIERS[Math.max(0, play.maxLvInRun - 1)];
            mxEl.textContent = `Lv.${tier.lv} ${tier.shortName}`;
            mxEl.style.color = tier.catColor;
        }
        if (bpEl) bpEl.textContent = `+${play.liveBP} BP`;

        if (kickBtn) {
            kickBtn.disabled = play.kicksLeft <= 0 || play.kickCooldown > 0;
            kickBtn.innerHTML = `🦵 蹴る<span class="t-sub">残${play.kicksLeft}</span>`;
        }
        if (holdBtn) {
            holdBtn.disabled = play.holdUsedThisTurn;
            holdBtn.innerHTML = `📦 仮封印<span class="t-sub">${play.holdDrop ? '入替' : '退避'}</span>`;
        }
        const exPct = Math.min(100, Math.floor(play.spiritGauge));
        if (exFill) exFill.style.width = `${exPct}%`;
        if (exBtn) {
            exBtn.disabled = exPct < 100;
            exBtn.classList.toggle('ready', exPct >= 100);
            exBtn.innerHTML = `🕯️ 除霊<span class="t-sub">${exPct >= 100 ? '発動可!' : exPct + '%'}</span>`;
        }
        syncMiniPreviews();
    }

    function addParticles(x, y, color, count, ringR) {
        if (!play) return;
        if (ringR) {
            play.particles.push({ x, y, color, ring: true, r0: ringR * 0.4, rGrow: ringR * 1.4, life: 0.34, maxLife: 0.34 });
        }
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 190;
            play.particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 40,
                size: 2.5 + Math.random() * 4.5,
                color,
                life: 0.38 + Math.random() * 0.32,
                maxLife: 0.70
            });
        }
    }

    function addFloatText(x, y, text, color, size) {
        if (!play) return;
        play.floatTexts.push({
            x: Math.max(48, Math.min(window.L404_DATA.BOX_W - 48, x)),
            y, text, color: color || '#fef08a', size: size || 15,
            life: 1.05, maxLife: 1.05
        });
    }

    function recordDiscovery(lv) {
        const prev = saveData.discovered[lv] || 0;
        saveData.discovered[lv] = prev + 1;
        if (lv > saveData.maxLvEver) saveData.maxLvEver = lv;
        if (prev === 0) {
            const tier = window.L404_DATA.TIERS[lv - 1];
            const bonus = 25 + lv * 20;
            play.newDiscoveries.push({ lv, name: tier.name, bonus });
            play.liveBP += bonus;
            return true;
        }
        return false;
    }

    // =========================================================================
    // Gameplay Start / Drop / Merge / Finish
    // =========================================================================
    // Pixel-perfect stage fitter: guarantees ZERO overflow & ZERO overlap on EVERY portrait & landscape phone!
    function fitCanvasToStage() {
        const stage = document.getElementById('play-stage');
        const frame = document.getElementById('locker-frame');
        const cv = document.getElementById('game-canvas');
        if (!stage || !frame || !cv) return;
        const D = window.L404_DATA;
        const aspect = D.BOX_W / D.BOX_H; // 380 / 540
        const availW = Math.max(120, stage.clientWidth - 8);
        const availH = Math.max(160, stage.clientHeight - 8);

        let w = Math.floor(Math.min(availW, availH * aspect));
        let h = Math.floor(w / aspect);
        if (h > availH) {
            h = Math.floor(availH);
            w = Math.floor(h * aspect);
        }
        frame.style.width = `${w}px`;
        frame.style.height = `${h}px`;
        cv.style.width = `${w}px`;
        cv.style.height = `${h}px`;
    }

    function startGameplay(modeId) {
        const D = window.L404_DATA;
        selectedMode = modeId || selectedMode || 'standard';
        const modeObj = D.MODES.find((m) => m.id === selectedMode) || D.MODES[0];

        window.L404_AUDIO.init();
        window.L404_AUDIO.setMood(0, 1);
        window.L404_AUDIO.startBgm();

        play = {
            phase: 'playing', // 'playing' | 'gameover_scare' | 'ended'
            mode: modeObj,
            bodies: [],
            particles: [],
            floatTexts: [],
            aimX: D.BOX_W * 0.5,
            currentDrop: { lv: 1, special: null },
            nextDrop: rollNextDrop(selectedMode),
            holdDrop: null,
            holdUsedThisTurn: false,
            dropCooldown: 0.15,
            kicksLeft: 3,
            kickCooldown: 0,
            spiritGauge: 0,
            score: 0,
            liveBP: 0,
            chainCount: 0,
            chainTimer: 0,
            maxChainInRun: 0,
            maxLvInRun: 1,
            abyssCollapsesInRun: 0,
            dangerTimer: 0,
            shake: 0,
            freezeTimer: 0,
            blackoutTimer: 0,
            scare: null,
            scareCooldown: 4.0,
            scaredLvsInRun: {},
            whisper: null,
            phantomHand: null,
            ambienceTimer: 6.5,
            gameoverDelay: 0,
            newDiscoveries: [],
            timeElapsed: 0
        };

        // Mark Lv.1 as discovered
        recordDiscovery(1);

        appState = 'playing';
        document.getElementById('menu-screen').classList.add('hidden');
        document.getElementById('play-screen').classList.remove('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        buildEvoStrip();
        updatePlayHud();
        fitCanvasToStage();
        requestAnimationFrame(fitCanvasToStage);
        spawnWhisper('404号室 開放…');
    }

    function dropCurrentPiece() {
        if (!play || play.phase !== 'playing' || play.dropCooldown > 0 || play.freezeTimer > 0) return;
        const D = window.L404_DATA;
        const cur = play.currentDrop;
        const r = cur.special ? D.SPECIALS[cur.special].r : D.TIERS[cur.lv - 1].r;
        const x = Math.max(r + 1, Math.min(D.BOX_W - r - 1, play.aimX));

        const b = window.L404_PHYSICS.createBody({
            lv: cur.lv,
            special: cur.special,
            x, y: D.DROP_Y,
            vx: (Math.random() - 0.5) * 6,
            vy: 40
        });
        play.bodies.push(b);
        if (!cur.special) {
            recordDiscovery(cur.lv);
            if (cur.lv > play.maxLvInRun) play.maxLvInRun = cur.lv;
        }
        window.L404_AUDIO.playDropSfx(cur.lv || 3);

        play.currentDrop = play.nextDrop;
        play.nextDrop = rollNextDrop(play.mode.id);
        play.dropCooldown = 0.36;
        play.holdUsedThisTurn = false;
        play.chainCount = 0;
        play.chainTimer = 0;
        updatePlayHud();
    }

    function handleMerge(nb) {
        const D = window.L404_DATA;
        const tier = D.TIERS[nb.lv - 1];
        play.chainCount++;
        play.chainTimer = 1.45;
        if (play.chainCount > play.maxChainInRun) play.maxChainInRun = play.chainCount;
        if (play.chainCount > saveData.maxChainEver) saveData.maxChainEver = play.chainCount;

        const chainMult = 1 + (play.chainCount - 1) * 0.35;
        const pts = Math.round(tier.score * chainMult);
        const bpGain = Math.max(1, Math.round(tier.bp * play.mode.bpMult * (1 + (play.chainCount - 1) * 0.2)));
        play.score += pts;
        play.liveBP += bpGain;
        play.spiritGauge = Math.min(100, play.spiritGauge + 5.5 + nb.lv * 1.4 + play.chainCount * 2.2);

        const isNewEver = recordDiscovery(nb.lv);
        if (nb.lv > play.maxLvInRun) play.maxLvInRun = nb.lv;

        window.L404_AUDIO.playMergeSfx(nb.lv, play.chainCount);
        addParticles(nb.x, nb.y, tier.rim, 10 + nb.lv * 2, nb.r);

        const chTxt = play.chainCount >= 2 ? ` ${play.chainCount}連鎖!!` : '';
        addFloatText(nb.x, nb.y - nb.r * 0.5, `+${pts}${chTxt}`, play.chainCount >= 3 ? '#f43f5e' : '#fef08a', play.chainCount >= 2 ? 17 : 14);
        if (nb.lv >= 6) {
            addFloatText(nb.x, Math.max(118, nb.y - nb.r - 22), `${tier.cat}『${tier.shortName}』降臨`, tier.catColor, 13);
            play.shake = Math.max(play.shake, 0.25 + (nb.lv - 5) * 0.12);
        }

        // HORROR ESCALATION & FAIR JUMPSCARE TRIGGERS!
        if (nb.lv === 11) {
            triggerScare('深 淵 ノ 化 ケ 物 降 臨', 0.62, false);
            play.scareCooldown = 14;
            spawnWhisper('404ガ ヒライタ…');
        } else if ((nb.lv === 7 || nb.lv === 9 || nb.lv === 10) && !play.scaredLvsInRun[nb.lv] && play.scareCooldown <= 0) {
            play.scaredLvsInRun[nb.lv] = true;
            const scaryLines = { 7: 'ワ タ シ 、 キ レ イ ？', 9: 'ミ テ イ ル ヨ', 10: 'ダ シ テ ク レ !!' };
            triggerScare(scaryLines[nb.lv] || 'ミ ツ ケ タ', isNewEver ? 0.48 : 0.38, false);
            play.scareCooldown = 16;
        } else if (nb.lv >= 6 && Math.random() < 0.42) {
            // Sudden fluorescent blackout flash!
            play.blackoutTimer = 0.22;
            spawnWhisper();
        }

        updatePlayHud();
    }

    function handleAbyssCollapse(mx, my) {
        play.abyssCollapsesInRun++;
        saveData.totalAbyssCollapses = (saveData.totalAbyssCollapses || 0) + 1;
        play.score += 5404;
        play.liveBP += Math.round(320 * play.mode.bpMult);
        play.spiritGauge = 100;
        addParticles(mx, my, '#ef4444', 44, 150);
        addParticles(mx, my, '#fde047', 26, 95);
        addFloatText(mx, my, '🌌 404異界崩落 +5404!!', '#fde047', 22);
        triggerScare('4 0 4 異 界 崩 落 !!', 0.65, false);
        updatePlayHud();
    }

    function triggerGameOver() {
        if (!play || play.phase !== 'playing') return;
        play.phase = 'gameover_scare';
        play.gameoverDelay = saveData.scareLevel === 'off' ? 0.25 : 0.72;
        if (saveData.scareLevel !== 'off') {
            triggerScare('封 印 決 壊 … 4 0 4 開 放', 0.68, true);
        }
    }

    function unlockTitleIfNew(id, outList) {
        if (saveData.titles[id]) return;
        const t = window.L404_DATA.TITLES.find((x) => x.id === id);
        if (!t) return;
        saveData.titles[id] = true;
        outList.push(t);
    }

    function finishRun() {
        if (!play) return;
        play.phase = 'ended';
        appState = 'result';
        window.L404_AUDIO.setMood(0, 1);

        saveData.totalPlays = (saveData.totalPlays || 0) + 1;
        let isNewBest = false;
        if (play.mode.id === 'chaos') {
            if (play.score > saveData.bestScoreChaos) { saveData.bestScoreChaos = play.score; isNewBest = true; }
        } else {
            if (play.score > saveData.bestScoreStandard) { saveData.bestScoreStandard = play.score; isNewBest = true; }
        }

        // Check Title Unlocks
        const newTitles = [];
        unlockTitleIfNew('first_seal', newTitles);
        if (play.maxLvInRun >= 5)  unlockTitleIfNew('reach_ghost', newTitles);
        if (play.maxLvInRun >= 6)  unlockTitleIfNew('reach_onryo', newTitles);
        if (play.maxLvInRun >= 7)  unlockTitleIfNew('reach_evil', newTitles);
        if (play.maxLvInRun >= 8)  unlockTitleIfNew('reach_hell', newTitles);
        if (play.maxLvInRun >= 9)  unlockTitleIfNew('reach_eyes', newTitles);
        if (play.maxLvInRun >= 10) unlockTitleIfNew('reach_legion', newTitles);
        if (play.maxLvInRun >= 11) unlockTitleIfNew('reach_monster', newTitles);
        if (play.abyssCollapsesInRun > 0) unlockTitleIfNew('abyss_collapse', newTitles);
        if (play.maxChainInRun >= 4) unlockTitleIfNew('chain_4', newTitles);
        if (play.maxChainInRun >= 6) unlockTitleIfNew('chain_6', newTitles);
        if (play.score >= 5000)  unlockTitleIfNew('score_5000', newTitles);
        if (play.score >= 15000) unlockTitleIfNew('score_15000', newTitles);
        if (play.mode.id === 'chaos' && play.score >= 3000) unlockTitleIfNew('chaos_3000', newTitles);

        const titleBonusBP = newTitles.reduce((s, t) => s + t.bonusBP, 0);
        const scoreBP = Math.floor((play.score / 32) * play.mode.bpMult);
        const totalEarnedBP = Math.max(15, play.liveBP + scoreBP + titleBonusBP);
        addBP(totalEarnedBP);
        persistSave();

        // Populate Result Overlay
        const maxTier = window.L404_DATA.TIERS[Math.max(0, play.maxLvInRun - 1)];
        document.getElementById('res-mode-tag').textContent = `${play.mode.icon} ${play.mode.name}`;
        document.getElementById('res-score').textContent = play.score.toLocaleString();
        document.getElementById('res-new-best').classList.toggle('hidden', !isNewBest);
        document.getElementById('res-max-entity').innerHTML = `最大召喚：<b style="color:${maxTier.catColor};">Lv.${maxTier.lv} ${escHtml(maxTier.name)}</b>（${maxTier.cat}）`;
        document.getElementById('res-stats').innerHTML = `
            <div class="rs-box"><span>最大連鎖</span><b>${play.maxChainInRun} 連鎖</b></div>
            <div class="rs-box"><span>初発見</span><b>${play.newDiscoveries.length} 種</b></div>
            <div class="rs-box"><span>獲得BP</span><b style="color:#fde047;">+${totalEarnedBP.toLocaleString()}</b></div>
        `;

        const ntBox = document.getElementById('res-titles');
        if (newTitles.length) {
            ntBox.classList.remove('hidden');
            ntBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fca5a5;margin-bottom:4px;">🏆 新たな怪異称号を獲得！</div>` +
                newTitles.map((t) => `<div style="font-size:12px;">${t.icon} <b>${escHtml(t.name)}</b> <span style="color:#fde047;">(+${t.bonusBP} BP)</span></div>`).join('');
        } else {
            ntBox.classList.add('hidden');
        }

        document.getElementById('result-overlay').classList.remove('hidden');
    }

    // =========================================================================
    // Main Frame Loop
    // =========================================================================
    function tick(ts) {
        requestAnimationFrame(tick);
        const dt = lastTs ? Math.min(0.04, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        const nowSec = ts / 1000;

        if (appState === 'playing' && play) {
            play.timeElapsed += dt;
            if (play.shake > 0) play.shake = Math.max(0, play.shake - dt * 2.4);
            if (play.blackoutTimer > 0) play.blackoutTimer = Math.max(0, play.blackoutTimer - dt);
            if (play.scareCooldown > 0) play.scareCooldown = Math.max(0, play.scareCooldown - dt);
            if (play.scare && play.scare.life > 0) play.scare.life -= dt;
            if (play.whisper && play.whisper.life > 0) play.whisper.life -= dt;
            if (play.phantomHand && play.phantomHand.life > 0) play.phantomHand.life -= dt;

            if (play.phase === 'gameover_scare') {
                play.gameoverDelay -= dt;
                if (play.gameoverDelay <= 0) finishRun();
            } else if (play.phase === 'playing') {
                if (play.dropCooldown > 0) play.dropCooldown = Math.max(0, play.dropCooldown - dt);
                if (play.kickCooldown > 0) {
                    play.kickCooldown = Math.max(0, play.kickCooldown - dt);
                    if (play.kickCooldown === 0) updatePlayHud();
                }
                if (play.chainTimer > 0) {
                    play.chainTimer -= dt;
                    if (play.chainTimer <= 0) play.chainCount = 0;
                }

                // Ambient paranormal horror director (whispers, phantom hand slams, occasional flickers)
                play.ambienceTimer -= dt;
                if (play.ambienceTimer <= 0) {
                    const freqMult = play.mode.id === 'chaos' ? 0.65 : 1.0;
                    play.ambienceTimer = (7.5 + Math.random() * 8.5) * freqMult;
                    const roll = Math.random();
                    if (roll < 0.48) {
                        spawnWhisper();
                    } else if (roll < 0.80) {
                        spawnPhantomHand();
                        window.L404_AUDIO.playWhisperGlitchSfx();
                    } else if (play.maxLvInRun >= 5) {
                        play.blackoutTimer = 0.18 + Math.random() * 0.12;
                    }
                }

                // Physics Step (paused gently during mid-game scare freeze-frame for 100% fairness!)
                if (play.freezeTimer > 0) {
                    play.freezeTimer = Math.max(0, play.freezeTimer - dt);
                } else {
                    window.L404_PHYSICS.stepWorld(play.bodies, dt, {
                        onMerge: handleMerge,
                        onAbyssCollapse: handleAbyssCollapse,
                        onImpact: (imp) => window.L404_AUDIO.playThudSfx(imp),
                        onBombExplode: (x, y, cleared) => {
                            window.L404_AUDIO.playBombSfx();
                            play.shake = Math.max(play.shake, 0.75);
                            addParticles(x, y, '#f97316', 28, 120);
                            addFloatText(x, y, cleared > 0 ? `💣 呪札爆破 (${cleared}体消去)` : '💣 呪札爆破!!', '#fde047', 16);
                            play.score += cleared * 35;
                            updatePlayHud();
                        },
                        onWeightTransform: (nb) => {
                            window.L404_AUDIO.playMergeSfx(4, 1);
                            addParticles(nb.x, nb.y, '#38bdf8', 14, nb.r);
                            addFloatText(nb.x, nb.y - 20, '👁️ 浮遊霊へ変貌!', '#7dd3fc', 13);
                        }
                    });

                    // Dead-Line Danger Check
                    const over = window.L404_PHYSICS.computeDangerOverflow(play.bodies);
                    if (over > 0) {
                        play.dangerTimer += dt;
                        if (play.dangerTimer >= 3.0) {
                            triggerGameOver();
                        }
                    } else {
                        play.dangerTimer = Math.max(0, play.dangerTimer - dt * 2.2);
                    }

                    // Dynamic BGM Mood (Escalating heartbeat & dissonant strings!)
                    let topOnBoard = 1;
                    for (const b of play.bodies) { if (b.lv > topOnBoard) topOnBoard = b.lv; }
                    window.L404_AUDIO.setMood(Math.min(1, play.dangerTimer / 2.6), Math.max(topOnBoard, play.maxLvInRun));
                }
            }

            // Update particles & floating texts
            for (let i = play.particles.length - 1; i >= 0; i--) {
                const p = play.particles[i];
                p.life -= dt;
                if (!p.ring) {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 320 * dt;
                }
                if (p.life <= 0) play.particles.splice(i, 1);
            }
            for (let i = play.floatTexts.length - 1; i >= 0; i--) {
                const f = play.floatTexts[i];
                f.life -= dt;
                f.y -= 36 * dt;
                if (f.life <= 0) play.floatTexts.splice(i, 1);
            }

            // Render Canvas
            const cv = document.getElementById('game-canvas');
            if (cv) {
                const ctx = cv.getContext('2d');
                window.L404_RENDERER.renderGame(ctx, play, nowSec);
            }
        }
    }

    // =========================================================================
    // Menu / Evolution Strip / Bestiary / Titles Rendering
    // =========================================================================
    function buildEvoStrip() {
        const strip = document.getElementById('evo-strip');
        if (!strip) return;
        const D = window.L404_DATA;
        strip.innerHTML = D.TIERS.map((t) => `
            <div class="evo-cell" title="Lv.${t.lv} ${escHtml(t.name)}（${t.cat}）">
                <canvas class="evo-cv" data-lv="${t.lv}" width="32" height="32"></canvas>
                <span>${t.lv}</span>
            </div>
        `).join('');
        strip.querySelectorAll('.evo-cv').forEach((cv) => {
            window.L404_RENDERER.renderMiniIcon(cv, Number(cv.dataset.lv), null);
        });
    }

    function renderMenu() {
        const D = window.L404_DATA;
        refreshBpDisplay();

        document.querySelectorAll('.tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-play').classList.toggle('hidden', activeTab !== 'play');
        document.getElementById('tab-bestiary').classList.toggle('hidden', activeTab !== 'bestiary');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        const scBtn = document.getElementById('btn-scare-toggle');
        if (scBtn) {
            const labels = { high: '👁️ 脅かし: 強', mild: '👁️ 脅かし: 弱', off: '👁️ 脅かし: OFF' };
            scBtn.textContent = labels[saveData.scareLevel] || labels.high;
        }

        // Play Tab
        const modeList = document.getElementById('mode-list');
        if (modeList) {
            modeList.innerHTML = D.MODES.map((m) => {
                const best = m.id === 'chaos' ? saveData.bestScoreChaos : saveData.bestScoreStandard;
                return `
                    <div class="mode-card ${selectedMode === m.id ? 'selected' : ''}" onclick="L404_APP.selectMode('${m.id}')">
                        <div class="mc-top">
                            <span class="mc-title">${m.icon} ${escHtml(m.name)}</span>
                            <span class="mc-best">BEST ${best.toLocaleString()}</span>
                        </div>
                        <div class="mc-sub">${escHtml(m.sub)}</div>
                    </div>
                `;
            }).join('');
        }

        // Bestiary Tab
        const bGrid = document.getElementById('bestiary-grid');
        if (bGrid && activeTab === 'bestiary') {
            const discCnt = D.TIERS.filter((t) => (saveData.discovered[t.lv] || 0) > 0).length;
            document.getElementById('bestiary-prog').textContent = `記録済み怪異：${discCnt} / ${D.TIERS.length} 体`;
            bGrid.innerHTML = D.TIERS.map((t) => {
                const cnt = saveData.discovered[t.lv] || 0;
                const seen = cnt > 0;
                return `
                    <div class="best-card ${seen ? '' : 'locked'}">
                        <div class="bc-icon">
                            ${seen ? `<canvas class="best-cv" data-lv="${t.lv}" width="54" height="54"></canvas>` : '<div class="bc-q">?</div>'}
                        </div>
                        <div class="bc-body">
                            <div class="bc-head">
                                <span class="bc-cat" style="color:${t.catColor};border-color:${t.catColor};">Lv.${t.lv} ${t.cat}</span>
                                <span class="bc-name">${seen ? escHtml(t.name) : '？？？（未確認怪異）'}</span>
                            </div>
                            <div class="bc-lore">${seen ? escHtml(t.lore) : 'ロッカー404内で同種の呪物・霊体を合体させると記録が解放されます。'}</div>
                            ${seen ? `<div class="bc-meta">累計生成：${cnt}回 ／ 基本点：${t.score}</div>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
            bGrid.querySelectorAll('.best-cv').forEach((cv) => {
                window.L404_RENDERER.renderMiniIcon(cv, Number(cv.dataset.lv), null);
            });
        }

        // Titles Tab
        const tGrid = document.getElementById('titles-grid');
        if (tGrid && activeTab === 'titles') {
            const uCnt = D.TITLES.filter((t) => saveData.titles[t.id]).length;
            document.getElementById('titles-prog').textContent = `獲得怪異称号：${uCnt} / ${D.TITLES.length} 種`;
            tGrid.innerHTML = D.TITLES.map((t) => {
                const ok = !!saveData.titles[t.id];
                return `
                    <div class="title-card ${ok ? 'unlocked' : ''}">
                        <div class="tc-ic">${ok ? t.icon : '🔒'}</div>
                        <div class="tc-info">
                            <div class="tc-name">${escHtml(t.name)} <span class="tc-bp">+${t.bonusBP}BP</span></div>
                            <div class="tc-cond">${escHtml(t.cond)}</div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    // =========================================================================
    // Canvas Pointer & Touch Aiming (Silky 1-Finger Mobile Control!)
    // =========================================================================
    function bindCanvasInputs() {
        const cv = document.getElementById('game-canvas');
        if (!cv) return;

        function clientToBoxX(clientX) {
            const rect = cv.getBoundingClientRect();
            const frac = (clientX - rect.left) / Math.max(1, rect.width);
            return Math.max(0, Math.min(window.L404_DATA.BOX_W, frac * window.L404_DATA.BOX_W));
        }

        cv.addEventListener('touchstart', (e) => {
            if (!play || play.phase !== 'playing') return;
            if (e.cancelable) e.preventDefault();
            window.L404_AUDIO.init();
            isAimingTouch = true;
            if (e.touches[0]) play.aimX = clientToBoxX(e.touches[0].clientX);
        }, { passive: false });

        cv.addEventListener('touchmove', (e) => {
            if (!play || play.phase !== 'playing' || !isAimingTouch) return;
            if (e.cancelable) e.preventDefault();
            if (e.touches[0]) play.aimX = clientToBoxX(e.touches[0].clientX);
        }, { passive: false });

        cv.addEventListener('touchend', (e) => {
            if (!play || play.phase !== 'playing' || !isAimingTouch) return;
            if (e.cancelable) e.preventDefault();
            isAimingTouch = false;
            if (e.changedTouches && e.changedTouches[0]) {
                play.aimX = clientToBoxX(e.changedTouches[0].clientX);
            }
            dropCurrentPiece();
        }, { passive: false });

        let mouseDown = false;
        cv.addEventListener('mousedown', (e) => {
            if (!play || play.phase !== 'playing' || isAimingTouch) return;
            window.L404_AUDIO.init();
            mouseDown = true;
            play.aimX = clientToBoxX(e.clientX);
        });
        cv.addEventListener('mousemove', (e) => {
            if (!play || play.phase !== 'playing' || isAimingTouch) return;
            play.aimX = clientToBoxX(e.clientX);
        });
        window.addEventListener('mouseup', (e) => {
            if (!mouseDown) return;
            mouseDown = false;
            if (!play || play.phase !== 'playing' || isAimingTouch) return;
            play.aimX = clientToBoxX(e.clientX);
            dropCurrentPiece();
        });

        // Keyboard fallback (ArrowLeft/Right + Space/Enter)
        window.addEventListener('keydown', (e) => {
            if (!play || play.phase !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { play.aimX = Math.max(16, play.aimX - 24); e.preventDefault(); }
            else if (e.code === 'ArrowRight' || e.code === 'KeyD') { play.aimX = Math.min(window.L404_DATA.BOX_W - 16, play.aimX + 24); e.preventDefault(); }
            else if (e.code === 'Space' || e.code === 'Enter') { dropCurrentPiece(); e.preventDefault(); }
            else if (e.code === 'KeyC' || e.code === 'ShiftLeft') { window.L404_APP.useHold(); e.preventDefault(); }
            else if (e.code === 'KeyX') { window.L404_APP.useLockerKick(); e.preventDefault(); }
            else if (e.code === 'KeyZ') { window.L404_APP.useExorcism(); e.preventDefault(); }
        });
    }

    // =========================================================================
    // Public App API
    // =========================================================================
    window.L404_APP = {
        setTab(tab) {
            activeTab = tab;
            window.L404_AUDIO.playUiClick(620);
            renderMenu();
        },
        selectMode(modeId) {
            selectedMode = modeId;
            window.L404_AUDIO.playUiClick(700);
            renderMenu();
        },
        cycleScareLevel() {
            const order = ['high', 'mild', 'off'];
            saveData.scareLevel = order[(order.indexOf(saveData.scareLevel) + 1) % order.length];
            persistSave();
            window.L404_AUDIO.playUiClick(580);
            renderMenu();
        },
        toggleMute() {
            const m = !window.L404_AUDIO.isMuted();
            window.L404_AUDIO.setMuted(m);
            document.querySelectorAll('.mute-btn').forEach((b) => { b.textContent = m ? '🔇 音OFF' : '🔊 音ON'; });
        },
        startSelected() {
            window.L404_AUDIO.playUiClick(480);
            startGameplay(selectedMode);
        },
        retry() {
            startGameplay(play ? play.mode.id : selectedMode);
        },
        useHold() {
            if (!play || play.phase !== 'playing' || play.holdUsedThisTurn) return;
            window.L404_AUDIO.playUiClick(520);
            if (!play.holdDrop) {
                play.holdDrop = play.currentDrop;
                play.currentDrop = play.nextDrop;
                play.nextDrop = rollNextDrop(play.mode.id);
            } else {
                const tmp = play.currentDrop;
                play.currentDrop = play.holdDrop;
                play.holdDrop = tmp;
            }
            play.holdUsedThisTurn = true;
            updatePlayHud();
        },
        useLockerKick() {
            if (!play || play.phase !== 'playing' || play.kicksLeft <= 0 || play.kickCooldown > 0) return;
            play.kicksLeft--;
            play.kickCooldown = 1.6;
            play.shake = 0.85;
            window.L404_PHYSICS.applyLockerKick(play.bodies);
            window.L404_AUDIO.playLockerKickSfx();
            addFloatText(window.L404_DATA.BOX_W * 0.5, 160, '🦵 ガコンッ!! ロッカー蹴り', '#fca5a5', 17);
            if (Math.random() < 0.35) spawnWhisper('ユラサナイデ…');
            updatePlayHud();
        },
        useExorcism() {
            if (!play || play.phase !== 'playing' || play.spiritGauge < 100) return;
            const regularBodies = play.bodies.filter((b) => !b.special);
            if (!regularBodies.length) {
                addFloatText(window.L404_DATA.BOX_W * 0.5, 190, '🕯️ 盤面に浄化対象なし', '#cbd5e1', 14);
                return;
            }
            play.spiritGauge = 0;
            let removed = 0;
            // Priority 1: Purge all Lv.1-2 cursed objects
            for (let i = play.bodies.length - 1; i >= 0; i--) {
                const b = play.bodies[i];
                if (!b.special && b.lv <= 2) {
                    addParticles(b.x, b.y, '#fef08a', 10, b.r * 1.4);
                    play.bodies.splice(i, 1);
                    removed++;
                }
            }
            // Priority 2: If no Lv.1-2 existed, purge up to 2 smallest spirits on board so gauge is NEVER wasted!
            if (removed === 0) {
                const sorted = play.bodies
                    .filter((b) => !b.special && b.lv <= 6)
                    .sort((a, b) => a.lv - b.lv);
                const picks = sorted.length ? sorted.slice(0, sorted[0].lv <= 3 ? 2 : 1) : [regularBodies.sort((a, b) => a.lv - b.lv)[0]];
                picks.forEach((target) => {
                    const idx = play.bodies.indexOf(target);
                    if (idx >= 0) {
                        addParticles(target.x, target.y, '#fef08a', 14, target.r * 1.4);
                        play.bodies.splice(idx, 1);
                        removed++;
                    }
                });
            }
            window.L404_AUDIO.playExorcismSfx();
            play.score += removed * 75;
            play.liveBP += removed * 6;
            addFloatText(window.L404_DATA.BOX_W * 0.5, 190, `🕯️ 簡易除霊!! (${removed}体浄化)`, '#fef08a', 17);
            updatePlayHud();
        },
        returnToMenu() {
            window.L404_AUDIO.stopBgm();
            appState = 'menu';
            play = null;
            document.getElementById('play-screen').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-screen').classList.remove('hidden');
            renderMenu();
        },
        goHub()  { window.L404_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { window.L404_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('beforeunload', () => {
        if (window.L404_AUDIO) window.L404_AUDIO.stopBgm();
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (window.L404_AUDIO && window.L404_AUDIO.suspend) window.L404_AUDIO.suspend();
        } else {
            lastTs = 0; // Prevent physics dt jump on return from background!
            if (window.L404_AUDIO && window.L404_AUDIO.resume) window.L404_AUDIO.resume();
            if (appState === 'playing') requestAnimationFrame(fitCanvasToStage);
        }
    });

    window.addEventListener('resize', () => {
        if (appState === 'playing') fitCanvasToStage();
    });
    window.addEventListener('orientationchange', () => {
        setTimeout(() => { if (appState === 'playing') fitCanvasToStage(); }, 120);
        setTimeout(() => { if (appState === 'playing') fitCanvasToStage(); }, 340);
    });
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            if (appState === 'playing') fitCanvasToStage();
        });
    }

    window.addEventListener('DOMContentLoaded', () => {
        if (!isLocker404Unlocked()) {
            const lk = document.getElementById('lock-overlay');
            if (lk) lk.classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindCanvasInputs();
        renderMenu();
        requestAnimationFrame(tick);
    });
})();
