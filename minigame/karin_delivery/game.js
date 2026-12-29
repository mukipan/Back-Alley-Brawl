// ============================================================================
// 3分厳守!! ママチャリ爆走デリバリー — ガチアクション走行エンジン・強化・称号＆BP連動
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const KARIN_SAVE_KEY = 'back_alley_karin_delivery_save_v1';

    let saveData = null;
    let selectedStageIdx = 0;
    let activeTab = 'stages'; // 'stages' | 'garage' | 'titles'
    let appState = 'menu';    // 'menu' | 'playing' | 'result'
    let run = null;
    let lastTs = 0;
    let nextEntId = 1;

    // Input states
    let boostBtnHeld = false;
    let boostKeyHeld = false;

    // =========================================================================
    // 1. Main Save (BP & Karin Unlock) & Karin Delivery Save Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isKarinUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.karin) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.karin)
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
        refreshBpDisplay();
        return ms.brawlPoints;
    }

    function loadKarinSave() {
        const def = {
            clearedStages: [false, false, false],
            bestScores: [0, 0, 0],
            bestRanks: ['', '', ''],
            totalDeliveries: 0,
            totalEarnedBP: 0,
            endlessBestDist: 0,
            endlessBestScore: 0,
            endlessBestDeliveries: 0,
            endlessBestZone: 0,
            upgrades: { speed: 1, jump: 1, stability: 1 },
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(KARIN_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                if (!Array.isArray(m.clearedStages) || m.clearedStages.length < 3) m.clearedStages = [false, false, false];
                if (!Array.isArray(m.bestScores) || m.bestScores.length < 3) m.bestScores = [0, 0, 0];
                if (!Array.isArray(m.bestRanks) || m.bestRanks.length < 3) m.bestRanks = ['', '', ''];
                m.upgrades = Object.assign({ speed: 1, jump: 1, stability: 1 }, d.upgrades || {});
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(KARIN_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(titleId, newlyUnlockedBucket) {
        if (!saveData || saveData.unlockedTitles.includes(titleId)) return null;
        const tObj = window.KD_DATA.TITLES.find((t) => t.id === titleId);
        if (!tObj) return null;
        saveData.unlockedTitles.push(titleId);
        if (!saveData.equippedTitle) saveData.equippedTitle = tObj.id;
        addBP(tObj.bonusBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + tObj.bonusBP;
        persistSave();
        if (newlyUnlockedBucket) newlyUnlockedBucket.push(tObj);
        return tObj;
    }

    function getEquippedTitleObj() {
        if (!saveData || !saveData.equippedTitle) return null;
        return window.KD_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
    }

    // =========================================================================
    // 2. Menu / Garage / Titles UI Rendering
    // =========================================================================
    function refreshBpDisplay() {
        const bp = getBP();
        const el = document.getElementById('hud-bp');
        if (el) el.textContent = `${bp.toLocaleString()} BP`;
        const eq = getEquippedTitleObj();
        const tEl = document.getElementById('hud-title-badge');
        if (tEl) {
            if (eq) {
                tEl.textContent = `${eq.icon} ${eq.name}`;
                tEl.classList.remove('hidden');
            } else {
                tEl.classList.add('hidden');
            }
        }
    }

    function renderMenuUI() {
        refreshBpDisplay();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-stages').classList.toggle('hidden', activeTab !== 'stages');
        document.getElementById('tab-garage').classList.toggle('hidden', activeTab !== 'garage');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'stages') renderStageCards();
        else if (activeTab === 'garage') renderGarageCards();
        else renderTitlesList();
    }

    function renderStageCards() {
        const wrap = document.getElementById('stage-cards-grid');
        if (!wrap) return;
        const stages = window.KD_DATA.STAGES;
        wrap.innerHTML = stages.map((st, idx) => {
            const unlocked = idx === 0 || !!saveData.clearedStages[idx - 1];
            const cleared = !!saveData.clearedStages[idx];
            const best = saveData.bestScores[idx] || 0;
            const rank = saveData.bestRanks[idx] || '';
            const isSel = selectedStageIdx === idx;
            return `<div class="stage-card ${st.theme} ${isSel ? 'selected' : ''} ${unlocked ? '' : 'locked'}" onclick="${unlocked ? `KD_APP.selectStage(${idx})` : ''}">
                <div class="sc-top">
                    <span class="sc-num">${st.timeIcon} STAGE ${st.num}</span>
                    <span class="sc-diff">${st.difficulty}</span>
                </div>
                <div class="sc-name">${st.name}</div>
                <div class="sc-sub">${st.sub}</div>
                <div class="sc-meta">
                    <span>📏 ${st.length.toLocaleString()}m</span>
                    <span>🍜 ノルマ${st.targetDeliveries}軒</span>
                    <span>💰 踏破+${st.clearBonusBP}BP</span>
                </div>
                <div class="sc-foot">
                    ${unlocked
                        ? (cleared
                            ? `<span class="sc-clear">✅ クリア済 (最高 ${best.toLocaleString()}pt ${rank ? `ランク${rank}` : ''})</span>`
                            : `<span class="sc-ready">🔥 挑戦可能！（最高 ${best.toLocaleString()}pt）</span>`)
                        : `<span class="sc-lock">🔒 STAGE ${st.num - 1} クリアで解放</span>`}
                </div>
                ${unlocked ? `<button type="button" class="sc-go-btn" onclick="event.stopPropagation(); KD_APP.startStage(${idx})">🚲 出撃する ▶</button>` : ''}
            </div>`;
        }).join('');

        const endBox = document.getElementById('endless-hero-box');
        if (endBox) {
            const bDist = Math.floor(saveData.endlessBestDist || 0);
            const bSc   = Math.floor(saveData.endlessBestScore || 0);
            const bDel  = Math.floor(saveData.endlessBestDeliveries || 0);
            const bZn   = Math.floor(saveData.endlessBestZone || 0);
            endBox.innerHTML = `
                <div class="eh-left">
                    <div class="eh-kicker">♾️ ENDLESS MODE — 無限爆走・BP稼ぎ放題!!</div>
                    <div class="eh-title">エンドレス爆走デリバリー!!</div>
                    <div class="eh-sub">1,200mごとに「昼➔夕➔深夜」のゾーンが切り替わり、速度・ボス妨害・BP倍率が青天井で上昇！スープ切れor3分切れまで限界に挑め！</div>
                    <div class="eh-stats">
                        <span>📏 最高距離 <b>${bDist.toLocaleString()}m</b>${bZn > 0 ? ` (ZONE ${bZn})` : ''}</span>
                        <span>🏆 最高スコア <b>${bSc.toLocaleString()}pt</b></span>
                        <span>🍜 最高配達 <b>${bDel}軒</b></span>
                    </div>
                </div>
                <button type="button" class="eh-go-btn" onclick="KD_APP.startEndless()">♾️ エンドレス出撃 ▶</button>
            `;
        }
    }

    function renderGarageCards() {
        const wrap = document.getElementById('garage-grid');
        if (!wrap) return;
        const bp = getBP();
        wrap.innerHTML = window.KD_DATA.UPGRADES.map((u) => {
            const lv = Math.max(1, Math.min(u.maxLv, saveData.upgrades[u.id] || 1));
            const isMax = lv >= u.maxLv;
            const cost = isMax ? 0 : u.costs[lv];
            const canBuy = !isMax && bp >= cost;
            const pips = Array.from({ length: u.maxLv }, (_, i) => `<span class="lv-pip ${i < lv ? 'on' : ''}"></span>`).join('');
            return `<div class="upg-card">
                <div class="upg-top">
                    <div class="upg-name">${u.icon} ${u.name}</div>
                    <div class="upg-lv">Lv.${lv} / ${u.maxLv}</div>
                </div>
                <div class="lv-pips">${pips}</div>
                <div class="upg-desc">${u.desc}</div>
                <div class="upg-stat">現在：<b>${u.effectText(lv)}</b></div>
                <button type="button" class="upg-btn ${isMax ? 'max' : ''}" ${isMax || !canBuy ? 'disabled' : ''} onclick="KD_APP.buyUpgrade('${u.id}')">
                    ${isMax ? '👑 MAX 強化済み' : (canBuy ? `🔧 強化する (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP必要)`)}
                </button>
            </div>`;
        }).join('');
    }

    function renderTitlesList() {
        const wrap = document.getElementById('titles-grid');
        if (!wrap) return;
        const unlockedCount = saveData.unlockedTitles.length;
        const hdr = document.getElementById('titles-progress-lbl');
        if (hdr) hdr.textContent = `獲得称号：${unlockedCount} / ${window.KD_DATA.TITLES.length} 種`;

        wrap.innerHTML = window.KD_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>
                    ${got
                        ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="KD_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備する'}</button>`
                        : '<span class="tc-un">未達成</span>'}
                </div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Hardcore Action Gameplay Engine
    // =========================================================================
    function startRun(stageIdx, isEndless) {
        const endless = !!isEndless;
        const eCfg = window.KD_DATA.ENDLESS_CONFIG;
        const st = endless
            ? eCfg.getZoneTemplate(1)
            : (window.KD_DATA.STAGES[stageIdx] || window.KD_DATA.STAGES[0]);
        if (!endless) selectedStageIdx = st.id;
        const bike = window.KD_DATA.getBikeStats(saveData.upgrades);

        run = {
            isEndless: endless,
            zoneNum: 1,
            zoneLen: eCfg.zoneLength,
            stage: st,
            bike,
            time: 0,
            distance: 0,
            clockSec: 180.0, // Dramatic "3分厳守" clock (starts 3:00!)
            soup: 100.0,     // 0..100% Hotness / Stability
            score: 0,
            earnedBP: 0,
            deliveries: 0,
            missedDeliveries: 0,
            combo: 0,
            maxCombo: 0,
            justDodges: 0,
            hits: 0,
            coinsPicked: 0,
            bossActive: false,
            bossBannerTimer: 0,
            goalSpawned: false,
            zoneBannerTimer: endless ? 2.4 : 0,
            zoneBannerTitle: endless ? '♾️ ENDLESS START — ZONE 1' : '',
            zoneBannerSub: endless ? '☀️ 昼の商店街ロード ／ 1,200mごとにゾーン＆BP倍率UP!' : '',
            nextDeliveryDist: endless ? 250 : Math.round(st.length / (st.targetDeliveries + 0.5)),
            deliveryInterval: endless ? eCfg.deliveryInterval : Math.round((st.length * 0.90) / st.targetDeliveries),
            spawnTimer: 0.75,
            coinTimer: 0.55,
            shake: 0,
            crashFlash: 0,
            slowMoTimer: 0,
            entities: [],
            particles: [],
            popups: [],
            player: {
                targetLane: 0, // -1 (left), 0 (center), +1 (right)
                lanePos: 0,
                prevLane: 0,
                laneShiftAge: 9.0,
                jumpY: 0,
                jumpVy: 0,
                invuln: 0,
                boosting: false,
                boostTimer: 0,
                justDodgeFlash: 0
            },
            finished: false
        };

        appState = 'playing';
        boostBtnHeld = false;
        boostKeyHeld = false;
        const bBtn0 = document.getElementById('btn-act-boost');
        if (bBtn0) { bBtn0.classList.remove('active'); bBtn0.textContent = '🔥 全開3秒'; }

        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        if (window.KD_AUDIO) {
            window.KD_AUDIO.init();
            window.KD_AUDIO.playBell();
        }
        updatePlayHud();
    }

    function spawnBurst(lane, z, y, color, count) {
        if (!run) return;
        if (run.particles.length > 110) run.particles.splice(0, 16);
        for (let i = 0; i < (count || 10); i++) {
            run.particles.push({
                lane: lane + (Math.random() - 0.5) * 0.35,
                z: z + (Math.random() - 0.5) * 0.03,
                y: (y || 30) + Math.random() * 25,
                vl: (Math.random() - 0.5) * 2.2,
                vz: (Math.random() - 0.5) * 0.12,
                vy: 120 + Math.random() * 190,
                size: 4 + Math.random() * 4.5,
                color: color || '#fde047',
                life: 0.42 + Math.random() * 0.28,
                maxLife: 0.70
            });
        }
    }

    function spawnPopup(text, lane, z, y, color, big) {
        if (!run) return;
        if (run.popups.length > 14) run.popups.shift();
        run.popups.push({
            text, lane, z, y: y || 85,
            color: color || '#fef08a',
            big: !!big,
            life: big ? 1.15 : 0.80,
            maxLife: big ? 1.15 : 0.80
        });
    }

    function getCurrentZSpeed() {
        const st = run.stage;
        const bk = run.bike;
        const prog = run.isEndless
            ? Math.min(1, (run.distance % run.zoneLen) / run.zoneLen)
            : Math.min(1, run.distance / st.length);
        const spd = (st.baseSpeed + (st.maxSpeed - st.baseSpeed) * prog) * bk.speedMult;
        return Math.max(0.25, (spd / 360) * 0.62);
    }

    function spawnWave() {
        const st = run.stage;
        const pool = st.hazards;
        const prog = run.isEndless
            ? ((run.distance % run.zoneLen) / run.zoneLen)
            : (run.distance / st.length);
        const zSpd = getCurrentZSpeed();

        const endlessBoost = run.isEndless ? Math.min(0.28, (run.zoneNum - 1) * 0.06) : 0;
        const doubleWaveChance = Math.min(0.82, (run.bossActive ? 0.72 : (0.28 + prog * 0.32)) + endlessBoost);
        const count = Math.random() < doubleWaveChance ? 2 : 1;

        const shuffled = [-1, 0, 1].sort(() => Math.random() - 0.5);
        const spawnedThisWave = [];

        for (let k = 0; k < shuffled.length; k++) {
            if (spawnedThisWave.length >= count) break;
            const ln = shuffled[k];
            let kind;
            if (run.bossActive && spawnedThisWave.length === 0) {
                // Boss signature hazard wave (Stage 3 includes Maou's Hellfire Pillar!)
                if (st.id === 0) kind = Math.random() < 0.65 ? 'kinoko' : 'cart';
                else if (st.id === 1) kind = Math.random() < 0.55 ? 'stretcher' : 'manhole';
                else kind = Math.random() < 0.42 ? 'hellfire' : (Math.random() < 0.55 ? 'traffic' : 'stretcher');
            } else {
                kind = pool[Math.floor(Math.random() * pool.length)];
            }

            let jumpable = (kind === 'crate' || kind === 'manhole' || kind === 'hellfire');
            let extraSpeed = kind === 'stretcher' ? 1.46 : (kind === 'cart' ? 1.15 : 1.0);
            const candZ = 1.0 + spawnedThisWave.length * 0.04;
            let candEta = candZ / Math.max(0.1, zSpd * extraSpeed);

            // 1. 配達ゲートのレーンに到達タイミングが被る障害物は一切生成しない！
            let blocksDelivery = false;
            for (let i = 0; i < run.entities.length; i++) {
                const e = run.entities[i];
                if (e.kind === 'deliver') {
                    const dEta = e.z / Math.max(0.1, zSpd);
                    if (Math.abs(dEta - candEta) < 0.64 && Math.abs(e.lane - ln) < 0.65) {
                        blocksDelivery = true;
                        break;
                    }
                }
            }
            if (blocksDelivery) continue;

            // 2. 3車線すべてがジャンプ不可の障害物で同時封鎖（詰み配置）になるのを完全防止！
            if (!jumpable) {
                const blockedLanes = new Set([ln]);
                const allExisting = run.entities.concat(spawnedThisWave);
                for (let i = 0; i < allExisting.length; i++) {
                    const e = allExisting[i];
                    if (e.kind === 'coin' || e.kind === 'deliver' || e.kind === 'goal' || e.jumpable) continue;
                    const eEta = e.z / Math.max(0.1, zSpd * (e.extraSpeed || 1));
                    if (Math.abs(eEta - candEta) < 0.54) {
                        blockedLanes.add(Math.round(e.lane));
                    }
                }
                if (blockedLanes.size >= 3) {
                    // 詰みを防ぐためウィリー跳躍可能なギミックへ自動変換！
                    kind = (st.id === 2 && run.bossActive) ? 'hellfire' : 'manhole';
                    jumpable = true;
                    extraSpeed = 1.0;
                    candEta = candZ / Math.max(0.1, zSpd);
                }
            }

            const strafeDir = (kind === 'kinoko' || kind === 'cart')
                ? (ln === -1 ? 1 : (ln === 1 ? -1 : (Math.random() < 0.5 ? 1 : -1)))
                : 0;

            const newEnt = {
                id: nextEntId++,
                kind,
                lane: ln,
                z: candZ,
                jumpable,
                extraSpeed,
                strafeDir,
                strafeSpeed: kind === 'kinoko' ? 0.62 : (kind === 'cart' ? 0.48 : 0),
                resolved: false
            };
            run.entities.push(newEnt);
            spawnedThisWave.push(newEnt);
        }
    }

    function spawnDeliveryGate() {
        const st = run.stage;
        const zSpd = getCurrentZSpeed();
        const delEta = 1.02 / Math.max(0.1, zSpd);
        const isVip = Math.random() < st.vipChance || (!run.isEndless && (run.deliveries + 1 >= st.targetDeliveries));
        const custList = isVip ? st.vipCustomers : st.customers;
        const customer = custList[Math.floor(Math.random() * custList.length)];

        // Prefer a lane that has NO hazard arriving within ±0.60s of this delivery gate
        const cands = [-1, 0, 1].sort(() => Math.random() - 0.5);
        let lane = cands[0];
        for (let c = 0; c < cands.length; c++) {
            const cl = cands[c];
            let conflict = false;
            for (let i = 0; i < run.entities.length; i++) {
                const e = run.entities[i];
                if (e.kind === 'coin' || e.kind === 'deliver' || e.kind === 'goal') continue;
                const eEta = e.z / Math.max(0.1, zSpd * (e.extraSpeed || 1));
                if (Math.abs(eEta - delEta) < 0.60 && Math.abs(e.lane - cl) < 0.70) {
                    conflict = true; break;
                }
            }
            if (!conflict) { lane = cl; break; }
        }

        // Remove any lingering obstacle right on top of the newly spawned delivery gate ETA
        run.entities = run.entities.filter((e) => {
            if (e.kind === 'coin' || e.kind === 'deliver' || e.kind === 'goal') return true;
            const eEta = e.z / Math.max(0.1, zSpd * (e.extraSpeed || 1));
            return !(Math.abs(e.lane - lane) < 0.62 && Math.abs(eEta - delEta) < 0.56);
        });

        const bpReward = isVip ? Math.round(st.deliveryBaseBP * 2.2) : st.deliveryBaseBP;
        run.entities.push({
            id: nextEntId++,
            kind: 'deliver',
            lane,
            z: 1.02,
            isVip,
            customer,
            bpReward,
            delivered: false,
            resolved: false
        });
    }

    function spawnCoinRow() {
        const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
        for (let i = 0; i < 3; i++) {
            run.entities.push({
                id: nextEntId++,
                kind: 'coin',
                lane,
                z: 0.96 + i * 0.065,
                resolved: false
            });
        }
    }

    function triggerJustDodge(label, lane) {
        const p = run.player;
        run.justDodges++;
        run.combo++;
        if (run.combo > run.maxCombo) run.maxCombo = run.combo;
        const mult = 1 + Math.min(2.5, run.combo * 0.15);
        const pts = Math.round(250 * mult);
        run.score += pts;
        const jdHealMult = (run.isEndless && run.zoneNum > 3) ? Math.max(0.45, 1.0 - (run.zoneNum - 3) * 0.10) : 1.0;
        run.soup = Math.min(100, run.soup + 6 * jdHealMult);
        p.justDodgeFlash = 0.55;
        run.slowMoTimer = 0.12; // Crisp arcade micro-hitstop!
        if (window.KD_AUDIO) window.KD_AUDIO.playJustDodge();
        spawnBurst(lane, 0.02, 50, '#fef08a', 14);
        spawnPopup(`⚡ ${label} +${pts}`, lane, 0.02, 118, '#fef08a', true);
    }

    function stepRun(rawDt) {
        if (!run || run.finished) return;
        const st = run.stage;
        const bk = run.bike;
        const p = run.player;

        // Micro slow-mo resonance on Just-Dodge!
        let dt = rawDt;
        if (run.slowMoTimer > 0) {
            run.slowMoTimer = Math.max(0, run.slowMoTimer - rawDt);
            dt = rawDt * 0.42;
        }
        run.time += dt;

        if (run.shake > 0) run.shake = Math.max(0, run.shake - rawDt * 38);
        if (run.crashFlash > 0) run.crashFlash = Math.max(0, run.crashFlash - rawDt * 2.4);
        if (run.bossBannerTimer > 0) run.bossBannerTimer = Math.max(0, run.bossBannerTimer - rawDt);
        if (run.zoneBannerTimer > 0) run.zoneBannerTimer = Math.max(0, run.zoneBannerTimer - rawDt);
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - rawDt);
        if (p.justDodgeFlash > 0) p.justDodgeFlash = Math.max(0, p.justDodgeFlash - rawDt);
        if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - rawDt);
        p.laneShiftAge += rawDt;

        // Speed & Distance Progression (Stage progress OR Endless Zone progress!)
        p.boosting = (boostBtnHeld || boostKeyHeld || p.boostTimer > 0);
        const prog = run.isEndless
            ? Math.min(1, (run.distance % run.zoneLen) / run.zoneLen)
            : Math.min(1, run.distance / st.length);
        const baseCurSpeed = (st.baseSpeed + (st.maxSpeed - st.baseSpeed) * prog) * bk.speedMult;
        const boostFactor = p.boosting ? bk.boostMult : (p.justDodgeFlash > 0 ? 1.24 : 1.0);
        const curSpeed = baseCurSpeed * boostFactor;

        run.distance += curSpeed * dt * 0.115;
        run.score += Math.round(curSpeed * dt * (p.boosting ? 0.18 : 0.10) * (run.isEndless ? (st.bpMult || 1) : 1));

        // 3-Minute Strict Delivery Clock + High-Zone Endless Tension Scaling (ZONE 4+!)
        const highZ = run.isEndless ? Math.max(0, run.zoneNum - 3) : 0;
        const endlessClockDrain = run.isEndless ? (1.0 + (run.zoneNum - 1) * 0.075 + highZ * 0.11) : 1.0;
        const endlessSoupDrain  = run.isEndless ? (1.0 + highZ * 0.35) : 1.0;
        const endlessSpillMult  = run.isEndless ? (1.0 + highZ * 0.22) : 1.0;
        const endlessHealMult   = run.isEndless ? Math.max(0.40, 1.0 - highZ * 0.12) : 1.0;
        const endlessClockAdd   = run.isEndless ? Math.max(0.45, 1.0 - highZ * 0.11) : 1.0;

        run.clockSec = Math.max(0, run.clockSec - rawDt * 2.75 * bk.timerDrainMult * endlessClockDrain);
        run.soup = Math.max(0, run.soup - rawDt * 0.65 * endlessSoupDrain);

        // Endless Zone-Up Milestone every 1,200m!
        if (run.isEndless) {
            const newZone = Math.floor(run.distance / run.zoneLen) + 1;
            if (newZone > run.zoneNum) {
                const prevZoneBonus = st.zoneClearBonusBP || 150;
                run.zoneNum = newZone;
                run.stage = window.KD_DATA.ENDLESS_CONFIG.getZoneTemplate(newZone);
                run.bossActive = false;
                run.earnedBP += prevZoneBonus;
                run.score += 1000 * (newZone - 1);
                run.clockSec = Math.min(180, run.clockSec + 16 * endlessClockAdd);
                run.soup = Math.min(100, run.soup + 12 * endlessHealMult);
                run.zoneBannerTitle = `⚡ ZONE ${newZone} 突入!! (+${prevZoneBonus}BP)`;
                run.zoneBannerSub = `${run.stage.timeIcon} ${run.stage.name} ／ 報酬倍率 ×${run.stage.bpMult.toFixed(1)}`;
                run.zoneBannerTimer = 3.0;
                if (window.KD_AUDIO) window.KD_AUDIO.playUpgrade();
                spawnBurst(p.lanePos, 0, 70, '#fde047', 24);
                spawnPopup(`🔥 ZONE ${newZone}!! +${prevZoneBonus}BP`, p.lanePos, 0, 128, '#fef08a', true);
            }
        }

        // Trigger Boss Phase (final stretch of stage OR final 35% of every Endless zone!)
        const activeStage = run.stage;
        const zoneProgNow = run.isEndless ? ((run.distance % run.zoneLen) / run.zoneLen) : Math.min(1, run.distance / activeStage.length);
        const bossThresh = run.isEndless ? window.KD_DATA.ENDLESS_CONFIG.bossStartRatio : activeStage.bossStartRatio;
        if (!run.bossActive && zoneProgNow >= bossThresh) {
            run.bossActive = true;
            run.bossBannerTimer = 2.6;
            if (window.KD_AUDIO) window.KD_AUDIO.playBossWarn();
        }

        // Spawn 3D Checkered Goal Archway for Stages 1-3 right so it meets Karin at 0m!
        const zSpeedBase = (curSpeed / 360) * 0.62;
        if (!run.isEndless && !run.goalSpawned) {
            const distPerZ = (curSpeed * 0.115) / Math.max(0.1, zSpeedBase);
            if (run.distance >= activeStage.length - distPerZ * 1.02) {
                run.goalSpawned = true;
                run.entities.push({
                    id: nextEntId++,
                    kind: 'goal',
                    lane: 0,
                    z: 1.02,
                    extraSpeed: 1.0,
                    resolved: false
                });
            }
        }

        // Smooth Spring Lane Movement
        p.lanePos += (p.targetLane - p.lanePos) * Math.min(1, rawDt * 18);

        // Wheelie Jump Physics
        if (p.jumpY > 0 || p.jumpVy !== 0) {
            p.jumpVy -= bk.gravity * dt;
            p.jumpY += p.jumpVy * dt;
            if (p.jumpY <= 0) {
                p.jumpY = 0;
                p.jumpVy = 0;
            }
        }

        // Spawning Delivery Gates (infinitely in Endless Mode!)
        if (run.distance >= run.nextDeliveryDist && (run.isEndless || run.nextDeliveryDist < activeStage.length - 130)) {
            spawnDeliveryGate();
            run.nextDeliveryDist += run.deliveryInterval;
        }

        // Spawning Hazards
        run.spawnTimer -= dt;
        if (run.spawnTimer <= 0 && (run.isEndless || run.distance < activeStage.length - 165)) {
            spawnWave();
            const interval = activeStage.spawnIntervalBase - (activeStage.spawnIntervalBase - activeStage.spawnIntervalMin) * zoneProgNow;
            run.spawnTimer = interval * (run.bossActive ? 0.82 : 1.0) * (0.86 + Math.random() * 0.28);
        }

        // Spawning Road Coins
        run.coinTimer -= dt;
        if (run.coinTimer <= 0 && (run.isEndless || run.distance < activeStage.length - 120)) {
            if (Math.random() < 0.68) spawnCoinRow();
            run.coinTimer = 1.35 + Math.random() * 0.9;
        }

        // Step All Road Entities & Swept High-Speed Collisions!
        for (let i = run.entities.length - 1; i >= 0; i--) {
            const e = run.entities[i];
            const prevZ = e.z;
            e.z -= zSpeedBase * (e.extraSpeed || 1.0) * dt;

            // Smart Strafing Guard for Kinoko-baa / Sachiko Cart (never blocks Delivery Gate or last open lane!)
            if (e.strafeDir && e.z < 0.85 && e.z > 0.05) {
                const nextLane = e.lane + e.strafeDir * e.strafeSpeed * dt;
                let bounce = (nextLane < -1.0 || nextLane > 1.0);
                if (!bounce) {
                    for (let j = 0; j < run.entities.length; j++) {
                        const o = run.entities[j];
                        if (o === e) continue;
                        if (o.kind === 'deliver' && Math.abs(o.z - e.z) < 0.22 && Math.abs(o.lane - nextLane) < 0.65) {
                            bounce = true; break;
                        }
                        if (!o.jumpable && o.kind !== 'coin' && o.kind !== 'deliver' && o.kind !== 'goal' && Math.abs(o.z - e.z) < 0.22) {
                            const occ = new Set([Math.round(nextLane), Math.round(o.lane)]);
                            for (let m = 0; m < run.entities.length; m++) {
                                const o2 = run.entities[m];
                                if (o2 !== e && o2 !== o && !o2.jumpable && o2.kind !== 'coin' && o2.kind !== 'deliver' && o2.kind !== 'goal' && Math.abs(o2.z - e.z) < 0.22) {
                                    occ.add(Math.round(o2.lane));
                                }
                            }
                            if (occ.size >= 3) { bounce = true; break; }
                        }
                    }
                }
                if (bounce) {
                    e.strafeDir *= -1;
                } else {
                    e.lane = nextLane;
                }
            }

            // 0. Checkered Goal Archway Crossing (Stages 1-3!)
            if (e.kind === 'goal' && !e.resolved && prevZ > 0.02 && e.z <= 0.02) {
                e.resolved = true;
                spawnBurst(p.lanePos, 0, 80, '#fde047', 28);
                finishRun(true);
                return;
            }

            // 1. Coin Pickup (swept interval!)
            if (e.kind === 'coin' && !e.resolved && prevZ >= -0.05 && e.z <= 0.05) {
                if (Math.abs(e.lane - p.lanePos) < 0.48 && p.jumpY < 95) {
                    e.resolved = true;
                    run.coinsPicked++;
                    run.score += 100;
                    run.earnedBP += 10;
                    if (window.KD_AUDIO) window.KD_AUDIO.playCoin();
                    spawnBurst(e.lane, 0, 24, '#fde047', 6);
                    spawnPopup('+10BP', e.lane, 0, 62, '#fde047', false);
                    run.entities.splice(i, 1);
                    continue;
                }
            }

            // 2. Delivery Gate Crossing (`deliver`)
            if (e.kind === 'deliver' && !e.resolved && prevZ > 0.02 && e.z <= 0.02) {
                e.resolved = true;
                if (Math.abs(e.lane - p.lanePos) < 0.56) {
                    e.delivered = true;
                    run.deliveries++;
                    run.combo++;
                    if (run.combo > run.maxCombo) run.maxCombo = run.combo;
                    const soupGradeMult = run.soup >= 75 ? 1.35 : (run.soup >= 40 ? 1.0 : 0.72);
                    const comboMult = 1 + Math.min(2.0, (run.combo - 1) * 0.14);
                    const bpGain = Math.round(e.bpReward * soupGradeMult * comboMult);
                    const scoreGain = Math.round((e.isVip ? 900 : 480) * soupGradeMult * comboMult);
                    run.earnedBP += bpGain;
                    run.score += scoreGain;
                    run.clockSec = Math.min(180, run.clockSec + (e.isVip ? 22 : 16) * endlessClockAdd);
                    run.soup = Math.min(100, run.soup + bk.deliverHeal * endlessHealMult);
                    if (window.KD_AUDIO) window.KD_AUDIO.playDeliver(e.isVip);
                    spawnBurst(e.lane, 0, 65, e.isVip ? '#fde047' : '#34d399', e.isVip ? 24 : 15);
                    spawnPopup(e.isVip ? `👑 VIP配達!! +${bpGain}BP` : `🍜 へいお待ち!! +${bpGain}BP`, e.lane, 0, 115, e.isVip ? '#fde047' : '#4ade80', true);
                } else {
                    run.missedDeliveries++;
                    run.combo = 0;
                    run.clockSec = Math.max(0, run.clockSec - 8);
                    if (window.KD_AUDIO) window.KD_AUDIO.playMissDeliver();
                    spawnPopup('💦 配達ミス… -8秒', p.lanePos, 0, 96, '#fb923c', false);
                }
            }

            // 3. Obstacle Hit OR Just-Dodge Check (Swept high-speed interval: zero tunneling!)
            if (e.kind !== 'coin' && e.kind !== 'deliver' && e.kind !== 'goal' && !e.resolved && prevZ >= -0.045 && e.z <= 0.04) {
                const sameLane = Math.abs(e.lane - p.lanePos) < 0.44;
                const clearedByJump = e.jumpable && p.jumpY >= 46;

                if (sameLane && !clearedByJump) {
                    e.resolved = true;
                    if (p.invuln <= 0) {
                        const dmg = Math.round(bk.spillDamage * endlessSpillMult);
                        run.hits++;
                        run.combo = 0;
                        p.boostTimer = 0;
                        run.soup = Math.max(0, run.soup - dmg);
                        run.clockSec = Math.max(0, run.clockSec - 7);
                        p.invuln = bk.invulnDur;
                        run.shake = 16;
                        run.crashFlash = 1.0;
                        if (window.KD_AUDIO) window.KD_AUDIO.playCrash();
                        spawnBurst(p.lanePos, 0, 42, '#ef4444', 18);
                        spawnPopup(`💥 スープこぼれ -${dmg}%`, p.lanePos, 0, 108, '#f87171', true);
                    }
                } else if (sameLane && clearedByJump && e.z <= 0.0) {
                    e.resolved = true;
                    triggerJustDodge('JUST JUMP!!', p.lanePos);
                } else if (!sameLane && e.z <= 0.0) {
                    const justZoneSec = 0.16 + (bk.justDodgeZone - 46) * 0.004;
                    if (p.laneShiftAge <= justZoneSec && Math.abs(e.lane - p.prevLane) < 0.48) {
                        e.resolved = true;
                        triggerJustDodge('JUST DODGE!!', p.lanePos);
                    }
                }
            }

            if (e.z < -0.16) run.entities.splice(i, 1);
        }

        // Step Particles & Popups
        for (let i = run.particles.length - 1; i >= 0; i--) {
            const pt = run.particles[i];
            pt.lane += pt.vl * dt;
            pt.z += pt.vz * dt;
            pt.vy -= 520 * dt;
            pt.y = Math.max(0, pt.y + pt.vy * dt);
            pt.life -= rawDt;
            if (pt.life <= 0) run.particles.splice(i, 1);
        }
        for (let i = run.popups.length - 1; i >= 0; i--) {
            const pp = run.popups[i];
            pp.y += 48 * rawDt;
            pp.life -= rawDt;
            if (pp.life <= 0) run.popups.splice(i, 1);
        }

        updatePlayHud();

        // Check Win (Stage Goal Reached!) or Fail (Soup 0% or Time Up!)
        if (!run.isEndless && run.distance >= run.stage.length + 120) {
            finishRun(true);
        } else if (run.soup <= 0 || run.clockSec <= 0) {
            finishRun(false);
        }
    }

    function finishRun(cleared) {
        if (!run || run.finished) return;
        run.finished = true;
        appState = 'result';
        const st = run.stage;

        // Calculate Stage Clear Bonus & Grade Rank (S / A / B / C)
        let clearBonusBP = 0;
        let rank = 'C';
        if (cleared) {
            const timeBonus = Math.round(run.clockSec * 12);
            const soupBonus = Math.round(run.soup * 18);
            run.score += timeBonus + soupBonus + 1200;
            clearBonusBP = st.clearBonusBP + (run.hits === 0 ? 150 : 0);
            run.earnedBP += clearBonusBP;

            if (run.hits === 0 && run.soup >= 75 && run.deliveries >= Math.max(1, st.targetDeliveries - 1)) rank = 'S';
            else if (run.soup >= 55 && run.deliveries >= Math.floor(st.targetDeliveries * 0.65)) rank = 'A';
            else rank = 'B';

            if (window.KD_AUDIO) window.KD_AUDIO.playStageClear();
        } else {
            if (window.KD_AUDIO) window.KD_AUDIO.playGameOver();
        }

        // In Endless Mode, distance also grants a small bonus BP reward on finish!
        if (run.isEndless) {
            const distBonus = Math.floor(run.distance / 25);
            run.earnedBP += distBonus;
        }

        // Award Earned BP to Main Game Save IMMEDIATELY!
        if (run.earnedBP > 0) addBP(run.earnedBP);
        saveData.totalDeliveries = (saveData.totalDeliveries || 0) + run.deliveries;
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + run.earnedBP;

        let isNewEndlessRecord = false;
        if (run.isEndless) {
            const distInt = Math.floor(run.distance);
            if (distInt > (saveData.endlessBestDist || 0)) {
                saveData.endlessBestDist = distInt;
                isNewEndlessRecord = true;
            }
            if (run.score > (saveData.endlessBestScore || 0)) {
                saveData.endlessBestScore = run.score;
                isNewEndlessRecord = true;
            }
            if (run.deliveries > (saveData.endlessBestDeliveries || 0)) {
                saveData.endlessBestDeliveries = run.deliveries;
            }
            if (run.zoneNum > (saveData.endlessBestZone || 0)) {
                saveData.endlessBestZone = run.zoneNum;
            }
        } else if (cleared) {
            saveData.clearedStages[st.id] = true;
            if (run.score > (saveData.bestScores[st.id] || 0)) {
                saveData.bestScores[st.id] = run.score;
            }
            const rOrd = { '': 0, C: 1, B: 2, A: 3, S: 4 };
            if ((rOrd[rank] || 0) > (rOrd[saveData.bestRanks[st.id] || ''] || 0)) {
                saveData.bestRanks[st.id] = rank;
            }
        }
        persistSave();

        // Check & Award New Titles + Bonus BP!
        const newTitles = [];
        if (!run.isEndless && cleared && st.id === 0) unlockTitleIfNew('st1_clear', newTitles);
        if (!run.isEndless && cleared && st.id === 1) unlockTitleIfNew('st2_clear', newTitles);
        if (saveData.clearedStages[0] && saveData.clearedStages[1] && saveData.clearedStages[2]) unlockTitleIfNew('all_clear', newTitles);
        if (run.justDodges >= 5) unlockTitleIfNew('jd_5', newTitles);
        if (!run.isEndless && cleared && run.hits === 0) unlockTitleIfNew('no_spill', newTitles);
        if (run.maxCombo >= 10) unlockTitleIfNew('combo_10', newTitles);
        if (run.score >= 5000) unlockTitleIfNew('score_5k', newTitles);
        if (run.score >= 12000) unlockTitleIfNew('score_12k', newTitles);
        if (run.score >= 25000) unlockTitleIfNew('score_25k', newTitles);
        if (run.isEndless && run.distance >= 2000) unlockTitleIfNew('endless_2k', newTitles);
        if (run.isEndless && run.distance >= 5000) unlockTitleIfNew('endless_5k', newTitles);
        if (run.isEndless && run.deliveries >= 15) unlockTitleIfNew('endless_15del', newTitles);

        if (newTitles.length > 0 && window.KD_AUDIO) {
            setTimeout(() => window.KD_AUDIO.playUpgrade(), 550);
        }

        // Populate Result Overlay
        const failReason = run.soup <= 0 ? 'スープが全部こぼれてしまった…!!' : '3分厳守タイムオーバー!!';
        if (run.isEndless) {
            document.getElementById('res-kicker').textContent = `♾️ ENDLESS MODE — ZONE ${run.zoneNum} 到達${isNewEndlessRecord ? ' ★ NEW RECORD!!' : ''}`;
            document.getElementById('res-title').textContent = `🏁 走行記録：${Math.floor(run.distance).toLocaleString()}m（${failReason}）`;
        } else {
            document.getElementById('res-kicker').textContent = `STAGE ${st.num}：${st.name}`;
            document.getElementById('res-title').textContent = cleared
                ? `🏆 配達完了!!（ランク ${rank}）`
                : `💥 配達失敗… ${failReason}`;
        }

        const titleBonusSum = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGainBP = run.earnedBP + titleBonusSum;
        const banner = document.getElementById('res-bp-banner');
        banner.className = `res-banner ${(cleared || run.isEndless) ? 'win' : 'lose'}`;
        banner.innerHTML = `💰 獲得BP：<b>+${totalGainBP.toLocaleString()} BP</b>（本編BPへ即時反映！）`;

        boostBtnHeld = false;
        boostKeyHeld = false;
        const bBtnF = document.getElementById('btn-act-boost');
        if (bBtnF) { bBtnF.classList.remove('active'); bBtnF.textContent = '🔥 全開3秒'; }

        document.getElementById('res-stats-grid').innerHTML = run.isEndless ? `
            <div class="rs-box"><span>走行距離</span><b>${Math.floor(run.distance).toLocaleString()} m</b></div>
            <div class="rs-box"><span>スコア</span><b>${run.score.toLocaleString()} pt</b></div>
            <div class="rs-box"><span>配達成功</span><b>${run.deliveries} 軒</b></div>
            <div class="rs-box"><span>最大コンボ</span><b>${run.maxCombo} COMBO</b></div>
            <div class="rs-box"><span>ジャスト回避</span><b>${run.justDodges} 回</b></div>
            <div class="rs-box"><span>到達ゾーン</span><b>ZONE ${run.zoneNum}</b></div>
        ` : `
            <div class="rs-box"><span>スコア</span><b>${run.score.toLocaleString()} pt</b></div>
            <div class="rs-box"><span>配達成功</span><b>${run.deliveries} 軒</b></div>
            <div class="rs-box"><span>最大コンボ</span><b>${run.maxCombo} COMBO</b></div>
            <div class="rs-box"><span>ジャスト回避</span><b>${run.justDodges} 回</b></div>
            <div class="rs-box"><span>熱々スープ残</span><b>${Math.round(run.soup)}%</b></div>
            <div class="rs-box"><span>被弾回数</span><b>${run.hits} 回</b></div>
        `;

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:5px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }

        const nextBtn = document.getElementById('btn-res-next');
        if (nextBtn) {
            const hasNext = !run.isEndless && cleared && st.id < 2;
            nextBtn.classList.toggle('hidden', !hasNext);
        }

        document.getElementById('result-overlay').classList.remove('hidden');
        refreshBpDisplay();
    }

    function updatePlayHud() {
        if (!run) return;
        const st = run.stage;
        const remM = Math.max(0, Math.ceil(st.length - run.distance));
        const mins = Math.floor(run.clockSec / 60);
        const secs = Math.floor(run.clockSec % 60).toString().padStart(2, '0');

        const sEl = document.getElementById('play-stage-lbl');
        if (sEl) {
            sEl.textContent = run.isEndless
                ? `♾️ Z${run.zoneNum} ${Math.floor(run.distance).toLocaleString()}m`
                : `${st.timeIcon} S${st.num} 残${remM}m`;
        }

        const cEl = document.getElementById('play-clock-lbl');
        if (cEl) {
            cEl.textContent = `⏱ ${mins}:${secs}`;
            cEl.classList.toggle('urgent', run.clockSec <= 35);
        }

        const dEl = document.getElementById('play-deliv-lbl');
        if (dEl) dEl.textContent = `🍜 ${run.deliveries}軒`;

        const scEl = document.getElementById('play-score-lbl');
        if (scEl) scEl.textContent = `${run.score.toLocaleString()}pt`;

        const bpEl = document.getElementById('play-bp-lbl');
        if (bpEl) bpEl.textContent = `+${run.earnedBP}BP`;

        const fillEl = document.getElementById('soup-fill');
        const txtEl  = document.getElementById('soup-txt');
        if (fillEl) {
            fillEl.style.width = `${Math.round(run.soup)}%`;
            fillEl.style.background = run.soup >= 70
                ? 'linear-gradient(90deg, #f97316, #fde047)'
                : (run.soup >= 35 ? '#f59e0b' : '#ef4444');
        }
        if (txtEl) {
            const grade = run.soup >= 75 ? '特上熱々' : (run.soup >= 40 ? '並' : '危険!!');
            txtEl.textContent = `🍜 ${Math.round(run.soup)}% (${grade})`;
        }

        const cbEl = document.getElementById('play-combo-pill');
        if (cbEl) {
            if (run.combo >= 2) {
                cbEl.textContent = `🔥 ${run.combo} COMBO`;
                cbEl.classList.remove('hidden');
            } else {
                cbEl.classList.add('hidden');
            }
        }

        const boostBtn = document.getElementById('btn-act-boost');
        if (boostBtn && run.player) {
            const bt = run.player.boostTimer || 0;
            boostBtn.classList.toggle('active', !!run.player.boosting);
            boostBtn.textContent = bt > 0 ? `🔥 全開 ${bt.toFixed(1)}s` : '🔥 全開3秒';
        }
    }

    // =========================================================================
    // 4. Player Actions & Responsive Canvas + Touch Swipe / Keyboard Controls
    // =========================================================================
    function shiftLane(dir) {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        const next = Math.max(-1, Math.min(1, p.targetLane + dir));
        if (next === p.targetLane) return;
        p.prevLane = p.targetLane;
        p.targetLane = next;
        p.laneShiftAge = 0;
        if (window.KD_AUDIO) window.KD_AUDIO.playLaneShift(dir);
    }

    function triggerJump() {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.jumpY <= 4) {
            p.jumpVy = run.bike.jumpVel;
            if (window.KD_AUDIO) window.KD_AUDIO.playJump();
            spawnBurst(p.lanePos, 0, 8, '#38bdf8', 7);
        }
    }

    function triggerFastFall() {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.jumpY > 10) {
            p.jumpVy = Math.min(p.jumpVy, -680);
            if (window.KD_AUDIO) window.KD_AUDIO.playSlam();
        }
    }

    function triggerTimedBoost(sec) {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        const dur = sec || 3.0;
        const wasBoosting = (p.boostTimer > 0 || p.boosting);
        // 空中での下スワイプなら急降下＋3秒全開ブーストを同時発動！
        if (p.jumpY > 10) {
            triggerFastFall();
        } else if (!wasBoosting && window.KD_AUDIO) {
            window.KD_AUDIO.playBell();
        }
        p.boostTimer = Math.max(p.boostTimer, dur);
        p.boosting = true;
        if (!wasBoosting) {
            spawnBurst(p.lanePos, 0, 26, '#fb923c', 12);
            spawnPopup('🔥 全開ブースト 3秒!!', p.lanePos, 0, 96, '#fde047', false);
        }
    }

    function syncRoadCanvas() {
        const cv = document.getElementById('roadCanvas');
        if (!cv || cv.clientWidth < 20 || cv.clientHeight < 20) return false;
        const aspect = cv.clientWidth / cv.clientHeight;
        const targetH = 600;
        const targetW = Math.max(300, Math.min(1280, Math.round(targetH * aspect)));
        if (Math.abs(cv.width - targetW) > 4 || Math.abs(cv.height - targetH) > 4) {
            cv.width = targetW;
            cv.height = targetH;
        }
        return true;
    }

    function bindInputHandlers() {
        const cv = document.getElementById('roadCanvas');
        if (cv) {
            let sx = 0, sy = 0, swiped = false;
            cv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                if (!e.touches || !e.touches.length) return;
                sx = e.touches[0].clientX;
                sy = e.touches[0].clientY;
                swiped = false;
            }, { passive: false });

            cv.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                if (swiped || !e.touches || !e.touches.length) return;
                const dx = e.touches[0].clientX - sx;
                const dy = e.touches[0].clientY - sy;
                if (Math.hypot(dx, dy) >= 24) {
                    swiped = true;
                    if (Math.abs(dx) >= Math.abs(dy)) {
                        shiftLane(dx > 0 ? 1 : -1);
                    } else if (dy < 0) {
                        triggerJump();
                    } else {
                        triggerTimedBoost(3.0);
                    }
                }
            }, { passive: false });

            cv.addEventListener('touchend', (e) => {
                if (e.cancelable) e.preventDefault();
                if (!swiped && e.changedTouches && e.changedTouches.length) {
                    const rect = cv.getBoundingClientRect();
                    const relX = (e.changedTouches[0].clientX - rect.left) / Math.max(1, rect.width);
                    if (relX < 0.35) shiftLane(-1);
                    else if (relX > 0.65) shiftLane(1);
                    else triggerJump();
                }
            }, { passive: false });
        }

        // Instant-response mobile action buttons (fires on touchstart/pointerdown with zero 300ms click lag!)
        const bindInstantPad = (btnId, fn) => {
            const el = document.getElementById(btnId);
            if (!el) return;
            let lastTouchAt = 0;
            el.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchAt = performance.now();
                el.classList.add('pressed');
                fn();
            }, { passive: false });
            const clearP = () => el.classList.remove('pressed');
            el.addEventListener('touchend', clearP, { passive: true });
            el.addEventListener('touchcancel', clearP, { passive: true });
            el.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastTouchAt < 500) return;
                e.preventDefault();
                el.classList.add('pressed');
                fn();
            });
            el.addEventListener('pointerup', clearP);
            el.addEventListener('pointerleave', clearP);
            el.addEventListener('pointercancel', clearP);
        };
        bindInstantPad('btn-act-left',  () => shiftLane(-1));
        bindInstantPad('btn-act-jump',  () => triggerJump());
        bindInstantPad('btn-act-right', () => shiftLane(1));

        // Bind tactile Boost button: tap for 3s timed boost OR hold for continuous boost!
        const boostBtn = document.getElementById('btn-act-boost');
        if (boostBtn) {
            const setB = (on) => {
                boostBtnHeld = on;
                if (on) triggerTimedBoost(3.0);
                boostBtn.classList.toggle('active', on || !!(run && run.player && run.player.boostTimer > 0));
            };
            boostBtn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); setB(true); }, { passive: false });
            boostBtn.addEventListener('touchend',   (e) => { if (e.cancelable) e.preventDefault(); setB(false); }, { passive: false });
            boostBtn.addEventListener('touchcancel',(e) => { if (e.cancelable) e.preventDefault(); setB(false); }, { passive: false });
            boostBtn.addEventListener('mousedown',  () => setB(true));
            window.addEventListener('mouseup', () => setB(false));
        }

        // Keyboard Controls for PC
        window.addEventListener('keydown', (e) => {
            if (appState !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA')  { e.preventDefault(); shiftLane(-1); }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); shiftLane(1); }
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); triggerJump(); }
            if (e.code === 'ArrowDown' || e.code === 'KeyS')  { e.preventDefault(); triggerTimedBoost(3.0); }
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') boostKeyHeld = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') boostKeyHeld = false;
        });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if (appState === 'playing' && run) {
            stepRun(dt);
            const cv = document.getElementById('roadCanvas');
            if (cv && syncRoadCanvas()) {
                const ctx = cv.getContext('2d');
                if (ctx) window.KD_RENDER.render(ctx, cv.width, cv.height, run);
            }
        } else if (appState === 'result' && run) {
            const cv = document.getElementById('roadCanvas');
            if (cv && syncRoadCanvas()) {
                const ctx = cv.getContext('2d');
                if (ctx) window.KD_RENDER.render(ctx, cv.width, cv.height, run);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 5. Public App Actions (window.KD_APP)
    // =========================================================================
    window.KD_APP = {
        setTab(tab) {
            activeTab = tab;
            if (window.KD_AUDIO) window.KD_AUDIO.playClick(760);
            renderMenuUI();
        },
        selectStage(idx) {
            selectedStageIdx = idx;
            if (window.KD_AUDIO) window.KD_AUDIO.playClick(780);
            renderStageCards();
        },
        startStage(idx) {
            startRun(idx !== undefined ? idx : selectedStageIdx, false);
        },
        startEndless() {
            startRun(0, true);
        },
        retryStage() {
            if (run && run.isEndless) startRun(0, true);
            else startRun(selectedStageIdx, false);
        },
        nextStage() {
            startRun(Math.min(2, selectedStageIdx + 1));
        },
        returnToMenu() {
            appState = 'menu';
            run = null;
            boostBtnHeld = false;
            boostKeyHeld = false;
            const bBtnR = document.getElementById('btn-act-boost');
            if (bBtnR) { bBtnR.classList.remove('active'); bBtnR.textContent = '🔥 全開3秒'; }
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            if (window.KD_AUDIO) window.KD_AUDIO.playClick(640);
            renderMenuUI();
        },
        buyUpgrade(upgId) {
            const u = window.KD_DATA.UPGRADES.find((x) => x.id === upgId);
            if (!u) return;
            const lv = saveData.upgrades[upgId] || 1;
            if (lv >= u.maxLv) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[upgId] = lv + 1;
            persistSave();
            if (window.KD_AUDIO) window.KD_AUDIO.playUpgrade();

            // Check Full-Tune Title unlock!
            const up = saveData.upgrades;
            if (up.speed >= 5 && up.jump >= 5 && up.stability >= 5) {
                const got = unlockTitleIfNew('full_tune');
                if (got) {
                    const toast = document.getElementById('garage-toast');
                    if (toast) {
                        toast.textContent = `🏆 称号『${got.icon} ${got.name}』獲得!! ボーナス +${got.bonusBP.toLocaleString()} BP!!`;
                        toast.classList.remove('hidden');
                    }
                }
            }
            renderMenuUI();
        },
        equipTitle(titleId) {
            if (!saveData.unlockedTitles.includes(titleId)) return;
            saveData.equippedTitle = titleId;
            persistSave();
            if (window.KD_AUDIO) window.KD_AUDIO.playClick(860);
            renderMenuUI();
        },
        moveLeft()  { shiftLane(-1); },
        moveRight() { shiftLane(1); },
        jump()      { triggerJump(); },
        toggleMute() {
            if (!window.KD_AUDIO) return;
            const m = window.KD_AUDIO.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        goHub()  { window.location.href = '../hub.html'; },
        goMain() { window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isKarinUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadKarinSave();
        bindInputHandlers();
        renderMenuUI();
        requestAnimationFrame(tickLoop);
    });
})();
