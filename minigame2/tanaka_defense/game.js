// ============================================================================
// タナカの定時退社ディフェンス!! — タワーディフェンス本体エンジン
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const TD_SAVE_KEY = 'back_alley_tanaka_defense_save_v1';

    let saveData = null;
    let activeTab = 'stages'; // 'stages' | 'shop' | 'titles'
    let appState = 'menu';    // 'menu' | 'playing' | 'paused' | 'result'
    let run = null;
    let lastTs = 0;

    let canvasCssW = 840;
    let canvasCssH = 480;
    let canvasDpr = 1;
    let lastVp = null;
    let lastHudKey = '';
    let lastDockKey = '';

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 1. Main Save (BP & Tanaka Unlock) + TD Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isTanakaUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.tanaka) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.tanaka)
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
            upgrades: { gold: 1, atk: 1, rate: 1, gate: 1, bp: 1 },
            clearedStages: [false, false, false],
            endlessBestWave: 0,
            totalKills: 0,
            totalEliteKills: 0,
            totalBossKills: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(TD_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['gold', 'atk', 'rate', 'gate', 'bp'].forEach((k) => {
                    m.upgrades[k] = Math.max(1, Math.min(5, Number(m.upgrades[k]) || 1));
                });
                if (!Array.isArray(m.clearedStages) || m.clearedStages.length < 3) m.clearedStages = [false, false, false];
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(TD_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(tid, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(tid)) return null;
        const tObj = window.TD_DATA.TITLES.find((t) => t.id === tid);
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
        return window.TD_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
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
    // 2. Menu Rendering (Stages + Endless / Permanent Shop / 16 Titles)
    // =========================================================================
    function renderMenu() {
        refreshTopHud();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-stages').classList.toggle('hidden', activeTab !== 'stages');
        document.getElementById('tab-shop').classList.toggle('hidden', activeTab !== 'shop');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'stages') renderStagesTab();
        else if (activeTab === 'shop') renderShopTab();
        else renderTitlesTab();
    }

    function renderStagesTab() {
        const mods = window.TD_DATA.getMods(saveData.upgrades);
        const sumEl = document.getElementById('menu-summary-bar');
        if (sumEl) {
            const clr = saveData.clearedStages.filter(Boolean).length;
            sumEl.innerHTML = `
                <span>🏢 制覇 <b>${clr}/3</b></span>
                <span>♾️ 最深 <b>Wave ${saveData.endlessBestWave || 0}</b></span>
                <span>📄 累計処理 <b>${saveData.totalKills || 0}体</b></span>
                <span>💰 倍率 <b style="color:#4ade80;">×${mods.bpMult.toFixed(2)}</b></span>
            `;
        }

        const listEl = document.getElementById('stage-list');
        if (listEl) {
            listEl.innerHTML = window.TD_DATA.STAGES.map((st, idx) => {
                const clr = !!saveData.clearedStages[idx];
                const estBP = Math.round(st.clearBP * mods.bpMult);
                return `<div class="stage-card" style="--accent:${st.accent};" onclick="TD_APP.startStage(${idx})">
                    <div class="sc-bar"></div>
                    <div class="sc-body">
                        <div class="sc-top">
                            <span class="sc-tag">${st.icon} STAGE ${st.num}</span>
                            <span class="sc-status ${clr ? 'clr' : ''}">${clr ? '👑 定時退社済' : `🌊 全${st.wavesCount}ウェーブ`}</span>
                        </div>
                        <div class="sc-title">${escHtml(st.name)}</div>
                        <div class="sc-sub">${escHtml(st.sub)}</div>
                        <div class="sc-meta">
                            <span>👹 BOSS：${escHtml(st.bossPreview)}</span>
                            <span style="color:#4ade80;">💰 クリア目安 ~${estBP.toLocaleString()} BP</span>
                        </div>
                    </div>
                    <button type="button" class="sc-go-btn">防衛開始 ▶</button>
                </div>`;
            }).join('');
        }

        const eBox = document.getElementById('endless-box');
        if (eBox) {
            eBox.innerHTML = `
                <div class="eb-left">
                    <div class="eb-kicker">♾️ ENDLESS OVERTIME — 無限残業地獄!!</div>
                    <div class="eb-title">エンドレス定時防衛（5波ごとにブラックボス襲来！）</div>
                    <div class="eb-sub">何ウェーブまで18:00改札を守り切れるか限界挑戦！1波突破ごとにBP大量獲得!!</div>
                    <div class="eb-stats">
                        <span>🌊 最高記録 <b>Wave ${saveData.endlessBestWave || 0}</b></span>
                        <span>👹 ボス撃破 <b>${saveData.totalBossKills || 0}体</b></span>
                    </div>
                </div>
                <button type="button" class="eb-btn" onclick="TD_APP.startEndless()">♾️ 無限防衛 ▶</button>
            `;
        }
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.TD_DATA.SHOP_UPGRADES.map((u) => {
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
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="TD_APP.buyUpgrade('${u.id}')">${canBuy ? `強化する (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.TD_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.TD_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>${got ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="TD_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>` : '<span class="tc-un">未達成</span>'}</div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Stage Setup, Path Baking & Tower Stats Computation
    // =========================================================================
    function buildPathCells(paths) {
        const set = new Set();
        paths.forEach((pts) => {
            for (let i = 0; i < pts.length - 1; i++) {
                const [c0, r0] = pts[i], [c1, r1] = pts[i + 1];
                if (c0 === c1) {
                    for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) set.add(`${c0},${r}`);
                } else {
                    for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) set.add(`${c},${r0}`);
                }
            }
        });
        return set;
    }

    function computeTowerStats(tw) {
        const mods = run.mods;
        const lvMultAtk  = tw.lv === 1 ? 1.0 : (tw.lv === 2 ? 1.55 : 2.35);
        const lvMultRate = tw.lv === 1 ? 1.0 : (tw.lv === 2 ? 1.15 : 1.32);
        const lvMultRng  = tw.lv === 1 ? 1.0 : (tw.lv === 2 ? 1.12 : 1.24);
        const buffBonus  = tw.buffed ? 1.25 : 1.0;

        tw.effAtk   = Math.round(tw.def.atk * lvMultAtk * mods.atkMult);
        tw.effRate  = tw.def.rate * lvMultRate * mods.rateMult * buffBonus;
        tw.effRange = Math.round(tw.def.range * lvMultRng * (0.94 + mods.rateMult * 0.06));
    }

    function refreshAllTowerBuffs() {
        if (!run) return;
        const supports = run.towers.filter((t) => t.def.kind === 'support');
        run.towers.forEach((tw) => {
            tw.buffed = false;
            if (tw.def.kind !== 'support') {
                for (let i = 0; i < supports.length; i++) {
                    const sp = supports[i];
                    if (Math.hypot(tw.x - sp.x, tw.y - sp.y) <= sp.effRange) {
                        tw.buffed = true;
                        run.sachikoBuffed = true;
                        break;
                    }
                }
            }
            computeTowerStats(tw);
        });
    }

    function startBattle(stageIdx, isEndless) {
        const st = window.TD_DATA.STAGES[isEndless ? 2 : Math.max(0, Math.min(2, stageIdx))];
        const mods = window.TD_DATA.getMods(saveData.upgrades);
        const T = window.TD_DATA.TILE;

        const pads = st.pads.map(([c, r], idx) => ({
            id: idx, c, r,
            x: (c + 0.5) * T,
            y: (r + 0.5) * T,
            tower: null
        }));

        // Convert path waypoints to pixel coordinates
        const pixelPaths = st.paths.map((pts) => pts.map(([c, r]) => ({ x: (c + 0.5) * T, y: (r + 0.5) * T })));

        run = {
            isEndless: !!isEndless,
            stageIdx: isEndless ? 99 : stageIdx,
            stage: st,
            mods,
            pathCellSet: buildPathCells(st.paths),
            pixelPaths,
            pads,
            towers: [],
            enemies: [],
            projectiles: [],
            beams: [],
            waves: [],
            popups: [],

            time: 0,
            speedMult: 1,
            usedFastSpeed: false,

            gold: st.startGold + mods.bonusGold,
            gateHp: mods.maxGateHp,
            maxGateHp: mods.maxGateHp,
            gateDamaged: false,

            wave: 0,
            maxWaves: isEndless ? 999 : st.wavesCount,
            waveActive: false,
            waveCountdown: 4.5, // Brief prep window to place first 2~3 allies!
            spawnQueue: [],
            spawnTimer: 0,

            stampGauge: 55, // Paid-Leave Hanko Special (0..100)
            stampAnim: 0,
            usedStamp: false,

            selectedUnitId: 'tanaka',
            inspectedTower: null,

            kills: 0,
            eliteKills: 0,
            bossKills: 0,
            beatCopier: false,
            madeLv3: false,
            placedVulcan: false,
            sachikoBuffed: false,

            bannerText: isEndless
                ? '♾️ 無限残業地獄！まずは「＋」マスをタップしてタナカ達を配置!!'
                : `${st.icon} ${st.name}！空きマス「＋」に味方を配置して18:00改札を守れ!!`,
            bannerColor: '#fef08a',
            bannerTimer: 3.4,
            finished: false
        };

        lastHudKey = '';
        lastDockKey = '';
        appState = 'playing';

        document.body.classList.add('in-play');
        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        syncPlayCanvas();
        updatePlayHud();
        renderBottomDock();
        if (window.TD_AUDIO) {
            window.TD_AUDIO.init();
            window.TD_AUDIO.startBgm();
            window.TD_AUDIO.setBossMode(false);
        }
    }

    function spawnPopup(x, y, text, color) {
        if (!run) return;
        if (run.popups.length > 26) run.popups.shift();
        run.popups.push({ x, y: y - 10, vy: -26, text, color: color || '#fef08a', life: 0.95, maxLife: 0.95 });
    }

    function setBanner(text, color, sec) {
        if (!run) return;
        run.bannerText = text;
        run.bannerColor = color || '#fef08a';
        run.bannerTimer = sec || 2.4;
    }

    // =========================================================================
    // 4. Tower Placement, Upgrade, Sell & Paid-Leave Stamp Ultimate!
    // =========================================================================
    function placeUnitOnPad(pad, unitId) {
        if (!run || !pad || pad.tower) return false;
        const def = window.TD_DATA.UNITS.find((u) => u.id === unitId);
        if (!def) return false;
        if (run.gold < def.cost) {
            spawnPopup(pad.x, pad.y, `💴 資金不足 (${def.cost}G)`, '#f87171');
            return false;
        }
        run.gold -= def.cost;
        const tw = {
            uid: Math.floor(Math.random() * 1e9),
            pad, def,
            x: pad.x, y: pad.y,
            lv: 1,
            invested: def.cost,
            targetMode: 'first', // 'first' | 'strong' | 'near'
            cd: 0.15,
            atkAnim: 0,
            jamTimer: 0,
            stunTimer: 0,
            facing: 1,
            buffed: false,
            effAtk: def.atk, effRate: def.rate, effRange: def.range
        };
        pad.tower = tw;
        run.towers.push(tw);
        if (def.id === 'vulcan') run.placedVulcan = true;
        refreshAllTowerBuffs();

        if (window.TD_AUDIO) window.TD_AUDIO.playPlace();
        spawnPopup(tw.x, tw.y - 12, `${def.icon} ${def.name} 配置!`, '#4ade80');
        run.inspectedTower = null;
        lastDockKey = '';
        updatePlayHud();
        renderBottomDock();
        return true;
    }

    function upgradeInspectedTower() {
        if (!run || !run.inspectedTower) return;
        const tw = run.inspectedTower;
        if (tw.lv >= 3) return;
        const cost = tw.def.upgCosts[tw.lv - 1];
        if (run.gold < cost) {
            spawnPopup(tw.x, tw.y, `💴 資金不足 (${cost}G)`, '#f87171');
            return;
        }
        run.gold -= cost;
        tw.lv++;
        tw.invested += cost;
        if (tw.lv >= 3) run.madeLv3 = true;
        refreshAllTowerBuffs();
        if (window.TD_AUDIO) window.TD_AUDIO.playUpgrade();
        spawnPopup(tw.x, tw.y - 16, `⭐ Lv.${tw.lv} 強化!!`, '#fde047');
        lastDockKey = '';
        updatePlayHud();
        renderBottomDock();
    }

    function sellInspectedTower() {
        if (!run || !run.inspectedTower) return;
        const tw = run.inspectedTower;
        const refund = Math.round(tw.invested * 0.72);
        run.gold += refund;
        tw.pad.tower = null;
        const idx = run.towers.indexOf(tw);
        if (idx >= 0) run.towers.splice(idx, 1);
        run.inspectedTower = null;
        refreshAllTowerBuffs();
        if (window.TD_AUDIO) window.TD_AUDIO.playSell();
        spawnPopup(tw.x, tw.y - 10, `+${refund}G 退勤!`, '#fde047');
        lastDockKey = '';
        updatePlayHud();
        renderBottomDock();
    }

    function triggerPaidLeaveStamp() {
        if (!run || appState !== 'playing' || run.stampGauge < 100) return;
        run.stampGauge = 0;
        run.stampAnim = 1.25;
        run.usedStamp = true;
        // Heal 2 gate HP on stamp!
        run.gateHp = Math.min(run.maxGateHp, run.gateHp + 2);
        if (window.TD_AUDIO) window.TD_AUDIO.playPaidLeaveStamp();
        setBanner('💮 有給休暇スタンプ発動!! 全残業に大ダメージ＆2.6秒スタン!!', '#f87171', 2.8);

        const stampDmg = Math.round((220 + run.wave * 28) * run.mods.atkMult);
        for (let i = run.enemies.length - 1; i >= 0; i--) {
            const e = run.enemies[i];
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.8 : 2.8);
            damageEnemy(e, stampDmg, '#fecaca', false);
        }
        lastHudKey = '';
        updatePlayHud();
    }

    // =========================================================================
    // 5. Wave Spawner & 60FPS Combat Simulation
    // =========================================================================
    function startNextWave(earlyBonus) {
        if (!run || run.waveActive || run.finished) return;
        if (!run.isEndless && run.wave >= run.maxWaves) return;

        if (earlyBonus && run.waveCountdown > 0.5) {
            const bGold = Math.round(12 + run.waveCountdown * 5);
            run.gold += bGold;
            spawnPopup(110, 80, `⏩ 早出し +${bGold}G!`, '#4ade80');
        }

        run.wave++;
        run.waveActive = true;
        run.waveCountdown = 0;

        const built = window.TD_DATA.buildWaveQueue(run.isEndless ? 2 : run.stageIdx, run.wave, run.isEndless);
        run.spawnQueue = built.queue;
        run.spawnTimer = 0.25;

        if (built.hasBoss) {
            setBanner(`🚨 WAVE ${run.wave}：真BOSS『${built.bossName}』降臨!!`, '#f87171', 3.4);
            if (window.TD_AUDIO) {
                window.TD_AUDIO.playBossAlarm();
                window.TD_AUDIO.setBossMode(true);
            }
        } else if (built.hasElite) {
            setBanner(`⚠️ WAVE ${run.wave}：上位幹部が出陣!! 油断するな!!`, '#fde047', 2.4);
            if (window.TD_AUDIO) window.TD_AUDIO.setBossMode(false);
        } else {
            setBanner(`🌊 WAVE ${run.wave}${run.isEndless ? '' : `/${run.maxWaves}`} 開始!!`, '#7dd3fc', 2.0);
            if (window.TD_AUDIO) window.TD_AUDIO.setBossMode(false);
        }
        lastHudKey = '';
        updatePlayHud();
    }

    function spawnEnemyFromEntry(entry) {
        const def = window.TD_DATA.ENEMIES[entry.typeId] || window.TD_DATA.ENEMIES.memo;
        const pList = run.pixelPaths;
        const path = pList[(entry.pathIdx || 0) % pList.length];
        const startPt = path[0];
        const maxHp = Math.round(def.hp * (entry.hpMult || 1));

        run.enemies.push({
            uid: Math.floor(Math.random() * 1e9),
            id: def.id,
            charId: def.charId || null,
            isCustomMob: !!def.isCustomMob,
            mobKind: def.mobKind || null,
            isCustomBoss: !!def.isCustomBoss,
            bossKind: def.bossKind || null,
            isElite: !!def.isElite,
            name: def.name,
            isBoss: !!def.isBoss,
            path,
            wpIdx: 1,
            progress: 0,
            x: startPt.x, y: startPt.y,
            facing: 1,
            hp: maxHp, maxHp,
            baseSpeed: def.speed * (entry.spdMult || 1),
            reward: def.reward,
            dmg: def.dmg,
            r: def.r,
            slowTimer: 0, slowFactor: 1.0,
            burnTimer: 0, burnDps: 0,
            stunTimer: 0,
            shieldTimer: 0,
            awakened: false,
            skillCd: def.skillCd || 99,
            seed: Math.random() * 10,
            dead: false
        });
    }

    function damageEnemy(e, dmg, popupCol, isCrit) {
        if (!e || e.dead) return;
        const effDmg = (e.shieldTimer > 0) ? (dmg * 0.55) : dmg;
        e.hp -= effDmg;
        if (isCrit) spawnPopup(e.x, e.y - 18, `💥 ${Math.round(effDmg)}!!`, '#fde047');

        if (e.hp <= 0) {
            e.dead = true;
            let goldMult = 1.0;
            for (let i = 0; i < run.towers.length; i++) {
                const tw = run.towers[i];
                if (tw.def.kind === 'support' && Math.hypot(tw.x - e.x, tw.y - e.y) <= tw.effRange) {
                    goldMult = Math.max(goldMult, 1 + (tw.def.goldBonus || 0.35) + (tw.lv - 1) * 0.12);
                }
            }
            const gain = Math.round(e.reward * goldMult);
            run.gold += gain;
            run.kills++;
            if (e.isElite) run.eliteKills++;
            if (e.isBoss) {
                run.bossKills++;
                if (e.id === 'boss_copier') run.beatCopier = true;
                run.waves.push({ x: e.x, y: e.y, maxR: 130, fill: 'rgba(250, 204, 21, 0.36)', stroke: '#fef08a', life: 0.55, maxLife: 0.55 });
            }
            run.stampGauge = Math.min(100, run.stampGauge + (e.isBoss ? 30 : (e.isElite ? 12 : 3.8)));

            spawnPopup(
                e.x, e.y - 10,
                e.isBoss ? `🏆 真BOSS撃破 +${gain}G!!` : (e.isElite ? `⭐ 幹部撃破 +${gain}G!` : `+${gain}G`),
                e.isBoss ? '#fde047' : (e.isElite ? '#fde68a' : '#86efac')
            );
            if (window.TD_AUDIO) window.TD_AUDIO.playEnemyDefeat(e.isBoss);
            const idx = run.enemies.indexOf(e);
            if (idx >= 0) run.enemies.splice(idx, 1);
        }
    }

    function pickTarget(tw) {
        let best = null;
        for (let i = 0; i < run.enemies.length; i++) {
            const e = run.enemies[i];
            if (e.dead) continue;
            const d = Math.hypot(e.x - tw.x, e.y - tw.y);
            if (d > tw.effRange) continue;
            if (!best) { best = e; continue; }
            if (tw.targetMode === 'strong') {
                if (e.hp > best.hp) best = e;
            } else if (tw.targetMode === 'near') {
                if (d < Math.hypot(best.x - tw.x, best.y - tw.y)) best = e;
            } else {
                // 'first' — furthest along corridor toward 18:00 EXIT!
                if (e.progress > best.progress) best = e;
            }
        }
        return best;
    }

    function fireTowerWeapon(tw, target) {
        tw.atkAnim = 0.18;
        tw.facing = (target.x >= tw.x) ? 1 : -1;
        const kind = tw.def.kind;
        if (window.TD_AUDIO) window.TD_AUDIO.playShot(kind);

        if (kind === 'melee') {
            // Ryuji Instant Combo Strike + Pushback along path!
            damageEnemy(target, tw.effAtk, '#60a5fa', false);
            if (!target.dead && !target.isBoss) {
                // Gentle knockback along current segment
                const prevPt = target.path[Math.max(0, target.wpIdx - 1)];
                const dx = prevPt.x - target.x, dy = prevPt.y - target.y;
                const dl = Math.hypot(dx, dy) || 1;
                const kb = Math.min(dl, tw.def.knockback || 16);
                target.x += (dx / dl) * kb; target.y += (dy / dl) * kb;
                target.progress = Math.max(0, target.progress - kb);
            }
            run.waves.push({ x: target.x, y: target.y, maxR: 32, fill: 'rgba(96, 165, 250, 0.30)', stroke: '#93c5fd', life: 0.22, maxLife: 0.22 });
            return;
        }

        if (kind === 'laser') {
            // Vulcan Piercing Magma Laser across full range!
            const dx = target.x - tw.x, dy = target.y - tw.y;
            const dl = Math.hypot(dx, dy) || 1;
            const ux = dx / dl, uy = dy / dl;
            const ex = tw.x + ux * (tw.effRange + 28), ey = tw.y + uy * (tw.effRange + 28);
            run.beams.push({ x0: tw.x, y0: tw.y - 10, x1: ex, y1: ey - 10, col: '#facc15', width: 12 + tw.lv * 3, life: 0.24, maxLife: 0.24 });

            // Hit every enemy intersecting beam line!
            for (let i = run.enemies.length - 1; i >= 0; i--) {
                const e = run.enemies[i];
                const px = e.x - tw.x, py = e.y - tw.y;
                const proj = px * ux + py * uy;
                if (proj < 0 || proj > tw.effRange + 32) continue;
                const perp = Math.abs(px * (-uy) + py * ux);
                if (perp <= e.r + 18) {
                    damageEnemy(e, tw.effAtk, '#fde047', true);
                }
            }
            return;
        }

        // Standard / Sniper / Slow / Chain / Bomb Projectile
        run.projectiles.push({
            x: tw.x, y: tw.y - 10,
            target,
            tx: target.x, ty: target.y,
            spd: tw.def.projSpd || 460,
            dmg: tw.effAtk,
            kind,
            col: tw.def.projCol,
            def: tw.def,
            lv: tw.lv
        });
    }

    function stepRun(dt) {
        if (!run || run.finished) return;
        const stepDt = dt * run.speedMult;
        run.time += stepDt;
        if (run.bannerTimer > 0) run.bannerTimer = Math.max(0, run.bannerTimer - dt);
        if (run.stampAnim > 0) run.stampAnim = Math.max(0, run.stampAnim - dt);

        // 1. Wave Countdown & Spawning
        if (!run.waveActive) {
            run.waveCountdown -= stepDt;
            if (run.waveCountdown <= 0) startNextWave(false);
        } else if (run.spawnQueue.length > 0) {
            run.spawnTimer -= stepDt;
            if (run.spawnTimer <= 0) {
                const nxt = run.spawnQueue.shift();
                spawnEnemyFromEntry(nxt);
                run.spawnTimer = run.spawnQueue.length > 0 ? run.spawnQueue[0].delay : 0;
            }
        } else if (run.enemies.length === 0) {
            // Wave Cleared!!
            run.waveActive = false;
            const waveClearGold = 26 + run.wave * 6;
            run.gold += waveClearGold;
            if (!run.isEndless && run.wave >= run.maxWaves) {
                finishBattle(true);
                return;
            }
            run.waveCountdown = 5.0;
            setBanner(`✨ WAVE ${run.wave} 突破!! ボーナス +${waveClearGold}G！`, '#4ade80', 2.4);
            if (window.TD_AUDIO) {
                window.TD_AUDIO.playClick(980);
                window.TD_AUDIO.setBossMode(false);
            }
        }

        // 2. Move Enemies along Office Corridor Path
        for (let i = run.enemies.length - 1; i >= 0; i--) {
            const e = run.enemies[i];
            if (e.dead) continue;

            if (e.burnTimer > 0) {
                e.burnTimer -= stepDt;
                damageEnemy(e, e.burnDps * stepDt, '#fb923c', false);
                if (e.dead) continue;
            }
            if (e.slowTimer > 0) {
                e.slowTimer -= stepDt;
                if (e.slowTimer <= 0) e.slowFactor = 1.0;
            }
            if (e.shieldTimer > 0) e.shieldTimer = Math.max(0, e.shieldTimer - stepDt);

            // True Business-Monster Boss Active Skills!
            if (e.isBoss && !e.dead) {
                if (e.bossKind === 'overtime' && !e.awakened && e.hp <= e.maxHp * 0.50) {
                    e.awakened = true;
                    e.shieldTimer = 3.5;
                    e.baseSpeed *= 1.18;
                    run.waves.push({ x: e.x, y: e.y, maxR: 150, fill: 'rgba(220, 38, 38, 0.30)', stroke: '#ef4444', life: 0.5, maxLife: 0.5 });
                    setBanner('💀 オーバータイム・ロード『深夜0時ブラック覚醒!!』', '#ef4444', 3.0);
                    if (window.TD_AUDIO) window.TD_AUDIO.playBossSkill('overtime');
                }
                e.skillCd -= stepDt;
                if (e.skillCd <= 0 && e.stunTimer <= 0) {
                    if (e.bossKind === 'copier') {
                        e.skillCd = 6.5;
                        run.towers.forEach((tw) => {
                            if (Math.hypot(tw.x - e.x, tw.y - e.y) <= 175) tw.jamTimer = Math.max(tw.jamTimer, 2.6);
                        });
                        // Spit 2 curse-memo mobs right along the corridor!
                        for (let k = 0; k < 2; k++) {
                            const md = window.TD_DATA.ENEMIES.memo;
                            run.enemies.push({
                                uid: Math.floor(Math.random() * 1e9), id: 'memo', charId: null,
                                isCustomMob: true, mobKind: 'memo', isCustomBoss: false, bossKind: null,
                                isElite: false, isBoss: false, name: md.name,
                                path: e.path, wpIdx: e.wpIdx, progress: e.progress,
                                x: e.x + (k === 0 ? -12 : 12), y: e.y + (k === 0 ? -8 : 8), facing: e.facing,
                                hp: 95, maxHp: 95, baseSpeed: 98, reward: 6, dmg: 1, r: 16,
                                slowTimer: 0, slowFactor: 1.0, burnTimer: 0, burnDps: 0, stunTimer: 0,
                                shieldTimer: 0, awakened: false, skillCd: 99, seed: Math.random() * 10, dead: false
                            });
                        }
                        run.waves.push({ x: e.x, y: e.y, maxR: 165, fill: 'rgba(239, 68, 68, 0.22)', stroke: '#f87171', life: 0.42, maxLife: 0.42 });
                        spawnPopup(e.x, e.y - 44, '📠 紙詰まりジャム!!', '#fca5a5');
                        if (window.TD_AUDIO) window.TD_AUDIO.playBossSkill('jam');
                    } else if (e.bossKind === 'hydra') {
                        e.skillCd = 7.2;
                        e.shieldTimer = 3.4;
                        run.waves.push({ x: e.x, y: e.y, maxR: 110, fill: 'rgba(250, 204, 21, 0.25)', stroke: '#fde047', life: 0.40, maxLife: 0.40 });
                        spawnPopup(e.x, e.y - 48, '📊 無理難題KPIバリア!!', '#fde047');
                        if (window.TD_AUDIO) window.TD_AUDIO.playBossSkill('shield');
                    } else if (e.bossKind === 'overtime') {
                        e.skillCd = 7.5;
                        run.towers.forEach((tw) => {
                            if (Math.hypot(tw.x - e.x, tw.y - e.y) <= 195) tw.stunTimer = Math.max(tw.stunTimer, 2.2);
                        });
                        run.waves.push({ x: e.x, y: e.y, maxR: 195, fill: 'rgba(192, 132, 252, 0.26)', stroke: '#e879f9', life: 0.48, maxLife: 0.48 });
                        spawnPopup(e.x, e.y - 52, '⏰ タイムカード巻き戻し!!', '#f0abfc');
                        if (window.TD_AUDIO) window.TD_AUDIO.playBossSkill('overtime');
                    }
                }
            }

            if (e.stunTimer > 0) {
                e.stunTimer -= stepDt;
                continue;
            }

            const spd = e.baseSpeed * e.slowFactor;
            const wp = e.path[e.wpIdx];
            if (wp) {
                const dx = wp.x - e.x, dy = wp.y - e.y;
                const d = Math.hypot(dx, dy);
                const move = spd * stepDt;
                if (Math.abs(dx) > 4) e.facing = dx >= 0 ? 1 : -1;
                if (d <= move) {
                    e.x = wp.x; e.y = wp.y;
                    e.progress += d;
                    e.wpIdx++;
                } else {
                    e.x += (dx / d) * move;
                    e.y += (dy / d) * move;
                    e.progress += move;
                }
            }

            // Reached 18:00 EXIT Gate!
            if (e.wpIdx >= e.path.length) {
                run.gateHp = Math.max(0, run.gateHp - e.dmg);
                run.gateDamaged = true;
                run.enemies.splice(i, 1);
                if (window.TD_AUDIO) window.TD_AUDIO.playGateHit();
                spawnPopup(e.x - 24, e.y - 12, `💢 残業侵入 -${e.dmg}♥`, '#f87171');
                if (run.gateHp <= 0) {
                    finishBattle(false);
                    return;
                }
            }
        }

        // 3. Towers Target & Fire (respecting Boss Jam -35% & Overtime Stun!)
        for (let i = 0; i < run.towers.length; i++) {
            const tw = run.towers[i];
            if (tw.atkAnim > 0) tw.atkAnim = Math.max(0, tw.atkAnim - stepDt);
            if (tw.jamTimer > 0) tw.jamTimer = Math.max(0, tw.jamTimer - stepDt);
            if (tw.stunTimer > 0) { tw.stunTimer = Math.max(0, tw.stunTimer - stepDt); continue; }
            tw.cd -= stepDt;
            if (tw.cd <= 0) {
                const tgt = pickTarget(tw);
                if (tgt) {
                    fireTowerWeapon(tw, tgt);
                    const rateEff = tw.effRate * (tw.jamTimer > 0 ? 0.65 : 1.0);
                    tw.cd = 1.0 / Math.max(0.2, rateEff);
                } else {
                    tw.cd = 0.08;
                }
            }
        }

        // 4. Step Projectiles & Apply Hit Effects
        for (let i = run.projectiles.length - 1; i >= 0; i--) {
            const pr = run.projectiles[i];
            if (pr.target && !pr.target.dead) { pr.tx = pr.target.x; pr.ty = pr.target.y; }
            const dx = pr.tx - pr.x, dy = pr.ty - pr.y;
            const d = Math.hypot(dx, dy);
            const mv = pr.spd * stepDt;
            if (d <= mv + 6) {
                // Impact!
                if (pr.kind === 'bomb') {
                    const splR = (pr.def.splashR || 78) * (1 + (pr.lv - 1) * 0.14);
                    run.waves.push({ x: pr.tx, y: pr.ty, maxR: splR, fill: 'rgba(251, 146, 60, 0.34)', stroke: '#fb923c', life: 0.30, maxLife: 0.30 });
                    for (let j = run.enemies.length - 1; j >= 0; j--) {
                        const en = run.enemies[j];
                        if (Math.hypot(en.x - pr.tx, en.y - pr.ty) <= splR) {
                            en.burnTimer = 2.8;
                            en.burnDps = (pr.def.burnDps || 16) * (1 + (pr.lv - 1) * 0.45) * run.mods.atkMult;
                            damageEnemy(en, pr.dmg, '#fb923c', false);
                        }
                    }
                } else if (pr.kind === 'chain' && pr.target && !pr.target.dead) {
                    const hitSet = new Set([pr.target]);
                    let cur = pr.target;
                    damageEnemy(cur, pr.dmg, '#fb7185', false);
                    const bounces = (pr.def.bounces || 3) + (pr.lv >= 3 ? 1 : 0);
                    for (let b = 1; b < bounces; b++) {
                        let nxt = null, bestD = 115;
                        for (let j = 0; j < run.enemies.length; j++) {
                            const cand = run.enemies[j];
                            if (cand.dead || hitSet.has(cand)) continue;
                            const dc = Math.hypot(cand.x - cur.x, cand.y - cur.y);
                            if (dc < bestD) { bestD = dc; nxt = cand; }
                        }
                        if (!nxt) break;
                        hitSet.add(nxt);
                        run.beams.push({ x0: cur.x, y0: cur.y, x1: nxt.x, y1: nxt.y, col: '#fb7185', width: 5, life: 0.16, maxLife: 0.16 });
                        damageEnemy(nxt, Math.round(pr.dmg * 0.78), '#fb7185', false);
                        cur = nxt;
                    }
                } else if (pr.target && !pr.target.dead) {
                    let finalDmg = pr.dmg;
                    let isCrit = false;
                    if (pr.kind === 'sniper' && Math.random() < (pr.def.critChance || 0.25)) {
                        finalDmg = Math.round(finalDmg * 1.9);
                        isCrit = true;
                    }
                    if (pr.kind === 'slow') {
                        pr.target.slowTimer = Math.max(pr.target.slowTimer, (pr.def.slowSec || 2.5) + (pr.lv - 1) * 0.5);
                        pr.target.slowFactor = Math.min(pr.target.slowFactor, pr.def.slowFactor || 0.52);
                    }
                    damageEnemy(pr.target, finalDmg, pr.col, isCrit);
                }
                run.projectiles.splice(i, 1);
            } else {
                pr.x += (dx / d) * mv;
                pr.y += (dy / d) * mv;
            }
        }

        // 5. Visual Beams, Waves & Popups
        for (let i = run.beams.length - 1; i >= 0; i--) { run.beams[i].life -= stepDt; if (run.beams[i].life <= 0) run.beams.splice(i, 1); }
        for (let i = run.waves.length - 1; i >= 0; i--) { run.waves[i].life -= stepDt; if (run.waves[i].life <= 0) run.waves.splice(i, 1); }
        for (let i = run.popups.length - 1; i >= 0; i--) {
            const pp = run.popups[i];
            pp.life -= dt; pp.y += pp.vy * dt;
            if (pp.life <= 0) run.popups.splice(i, 1);
        }

        updatePlayHud();
    }

    // =========================================================================
    // 6. Finish Battle, Award BP & Unlock 16 Titles!
    // =========================================================================
    function finishBattle(won) {
        if (!run || run.finished) return;
        run.finished = true;
        appState = 'result';
        if (window.TD_AUDIO) {
            window.TD_AUDIO.stopBgm();
            window.TD_AUDIO.playFanfare(won || (run.isEndless && run.wave >= 6));
        }

        const wavesCleared = run.isEndless ? Math.max(0, run.wave - 1) : (won ? run.maxWaves : Math.max(0, run.wave - 1));
        let baseBP = 0;
        if (run.isEndless) {
            baseBP = wavesCleared * 48 + run.bossKills * 85;
        } else {
            baseBP = won ? run.stage.clearBP : Math.round(run.stage.clearBP * (wavesCleared / Math.max(1, run.maxWaves)) * 0.45);
            if (won && !run.gateDamaged) baseBP += 140;
        }
        const earnedBP = Math.round((baseBP + run.kills * 2) * run.mods.bpMult);

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalKills = (saveData.totalKills || 0) + run.kills;
        saveData.totalEliteKills = (saveData.totalEliteKills || 0) + run.eliteKills;
        saveData.totalBossKills = (saveData.totalBossKills || 0) + run.bossKills;
        if (run.isEndless) {
            if (wavesCleared > (saveData.endlessBestWave || 0)) saveData.endlessBestWave = wavesCleared;
        } else if (won && run.stageIdx >= 0 && run.stageIdx < 3) {
            saveData.clearedStages[run.stageIdx] = true;
        }
        persistSave();

        const newTitles = [];
        if (!run.isEndless && won) {
            unlockTitleIfNew('first_clear', newTitles);
            if (run.stageIdx === 1) unlockTitleIfNew('stage2_clear', newTitles);
            if (run.stageIdx === 2) unlockTitleIfNew('stage3_clear', newTitles);
            if (saveData.clearedStages.every(Boolean)) unlockTitleIfNew('all3_clear', newTitles);
            if (!run.gateDamaged) unlockTitleIfNew('perfect_gate', newTitles);
            if (run.usedFastSpeed) unlockTitleIfNew('fast_clear', newTitles);
        }
        if (run.madeLv3) unlockTitleIfNew('unit_lv3', newTitles);
        if (run.placedVulcan) unlockTitleIfNew('place_vulcan', newTitles);
        if (run.usedStamp) unlockTitleIfNew('stamp_use', newTitles);
        if (run.sachikoBuffed) unlockTitleIfNew('sachiko_buff', newTitles);
        if (saveData.totalKills >= 100) unlockTitleIfNew('kills_100', newTitles);
        if (saveData.totalKills >= 400) unlockTitleIfNew('kills_400', newTitles);
        if (saveData.totalEliteKills >= 10) unlockTitleIfNew('elite_10', newTitles);
        if (run.beatCopier) unlockTitleIfNew('beat_copier', newTitles);
        if (saveData.totalBossKills >= 5) unlockTitleIfNew('boss_5', newTitles);
        if (run.isEndless && wavesCleared >= 10) unlockTitleIfNew('endless_10', newTitles);
        if (run.isEndless && wavesCleared >= 20) unlockTitleIfNew('endless_20', newTitles);

        const titleBP = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totGain = earnedBP + titleBP;

        document.getElementById('res-kicker').textContent = run.isEndless
            ? `♾️ エンドレス残業地獄 — 到達 WAVE ${run.wave}`
            : `${run.stage.icon} STAGE ${run.stage.num}：${run.stage.name}`;
        document.getElementById('res-title').textContent = run.isEndless
            ? `💼 無限残業 ${wavesCleared}ウェーブ防衛!!`
            : (won ? '🚪 18:00 華麗なる定時退社!!' : '💀 サービス残業に飲み込まれた…！');

        const ban = document.getElementById('res-bp-banner');
        ban.className = `res-banner ${(won || wavesCleared >= 5) ? 'win' : 'lose'}`;
        ban.innerHTML = `💰 獲得退社ボーナス：<b>+${totGain.toLocaleString()} BP</b>（本編へ即加算！）`;

        document.getElementById('res-stats-grid').innerHTML = `
            <div class="rs-box"><span>突破ウェーブ</span><b>${wavesCleared}${run.isEndless ? '波' : `/${run.maxWaves}`}</b></div>
            <div class="rs-box"><span>残業撃破</span><b>${run.kills}体</b></div>
            <div class="rs-box"><span>改札残り♥</span><b>${run.gateHp}/${run.maxGateHp}</b></div>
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
    // 7. Memoized HUD & Bottom Unit Palette / Tower Inspector
    // =========================================================================
    function updatePlayHud() {
        if (!run) return;
        const hKey = `${run.gold}|${run.gateHp}/${run.maxGateHp}|${run.wave}/${run.maxWaves}|${run.waveActive ? 1 : Math.ceil(run.waveCountdown)}|${Math.floor(run.stampGauge)}|${run.speedMult}`;
        if (hKey === lastHudKey) return;
        lastHudKey = hKey;

        const gEl = document.getElementById('hud-gold');
        if (gEl) gEl.textContent = `💴 ${run.gold}G`;
        const hpEl = document.getElementById('hud-gate');
        if (hpEl) {
            hpEl.textContent = `🚪 ♥${run.gateHp}`;
            hpEl.style.color = run.gateHp <= 4 ? '#f87171' : '#4ade80';
        }
        const wEl = document.getElementById('hud-wave');
        if (wEl) wEl.textContent = run.isEndless ? `🌊 W${run.wave}` : `🌊 ${run.wave}/${run.maxWaves}`;

        const nwBtn = document.getElementById('btn-next-wave');
        if (nwBtn) {
            const canEarly = !run.waveActive && (run.isEndless || run.wave < run.maxWaves);
            nwBtn.disabled = !canEarly;
            nwBtn.classList.toggle('ready', canEarly);
            nwBtn.textContent = canEarly ? `⏩ 次波 (${Math.ceil(run.waveCountdown)}s)` : '🌊 防衛中';
        }

        const spBtn = document.getElementById('btn-speed');
        if (spBtn) {
            spBtn.classList.toggle('on', run.speedMult > 1);
            spBtn.textContent = run.speedMult > 1 ? '⏩ 2倍速' : '▶ 1倍速';
        }

        const stBtn = document.getElementById('btn-stamp');
        if (stBtn) {
            const ready = run.stampGauge >= 100;
            stBtn.disabled = !ready;
            stBtn.classList.toggle('ready', ready);
            stBtn.textContent = ready ? '💮 有給スタンプ!!' : `💮 ${Math.floor(run.stampGauge)}%`;
        }

        // Refresh unit affordability highlight smoothly without trashing scroll
        if (!run.inspectedTower) {
            document.querySelectorAll('.unit-card').forEach((card) => {
                const cost = Number(card.dataset.cost || 0);
                card.classList.toggle('cant', run.gold < cost);
            });
        } else {
            const upBtn = document.getElementById('btn-insp-upg');
            if (upBtn) {
                const tw = run.inspectedTower;
                if (tw.lv < 3) upBtn.disabled = run.gold < tw.def.upgCosts[tw.lv - 1];
            }
        }
    }

    function renderBottomDock() {
        const dock = document.getElementById('unit-dock');
        if (!dock || !run) return;

        if (run.inspectedTower) {
            const tw = run.inspectedTower;
            const isMax = tw.lv >= 3;
            const upCost = isMax ? 0 : tw.def.upgCosts[tw.lv - 1];
            const refund = Math.round(tw.invested * 0.72);
            const tgtLabels = { first: '🎯 狙い:先頭', strong: '🎯 狙い:最強', near: '🎯 狙い:近い' };

            dock.className = 'dock-inspect';
            dock.innerHTML = `
                <div class="insp-info">
                    <div class="insp-title">${tw.def.icon} <b>${escHtml(tw.def.name)}</b> <span style="color:#fde047;">Lv.${tw.lv}/3</span>${tw.buffed ? ' <span style="color:#f472b6;">🛍️加速中</span>' : ''}</div>
                    <div class="insp-stats">攻撃:${tw.effAtk} ／ 速度:${tw.effRate.toFixed(2)}/s ／ 射程:${tw.effRange}</div>
                </div>
                <div class="insp-actions">
                    <button type="button" id="btn-insp-upg" class="insp-btn upg" ${isMax || run.gold < upCost ? 'disabled' : ''} onclick="TD_APP.upgradeTower()">
                        ${isMax ? '👑 MAX' : `⬆ 強化 (${upCost}G)`}
                    </button>
                    <button type="button" class="insp-btn" onclick="TD_APP.cycleTargetMode()">${tgtLabels[tw.targetMode]}</button>
                    <button type="button" class="insp-btn sell" onclick="TD_APP.sellTower()">💴 退勤 (+${refund}G)</button>
                    <button type="button" class="insp-btn" onclick="TD_APP.closeInspect()">✕ 戻る</button>
                </div>
            `;
            return;
        }

        dock.className = 'dock-units';
        dock.innerHTML = window.TD_DATA.UNITS.map((u) => {
            const sel = (run.selectedUnitId === u.id);
            const cant = (run.gold < u.cost);
            return `<button type="button" class="unit-card ${sel ? 'sel' : ''} ${cant ? 'cant' : ''}" data-cost="${u.cost}" style="--ac:${u.accent};" onclick="TD_APP.selectUnit('${u.id}')">
                <div class="uc-top"><span class="uc-ic">${u.icon}</span><span class="uc-cost">${u.cost}G</span></div>
                <div class="uc-name">${escHtml(u.name)}</div>
                <div class="uc-role">${escHtml(u.role)}</div>
            </button>`;
        }).join('');
    }

    // =========================================================================
    // 8. Canvas Tap Handling & 60FPS Loop
    // =========================================================================
    function syncPlayCanvas() {
        const cv = document.getElementById('officeCanvas');
        const wrap = document.getElementById('office-wrap');
        if (!cv || !wrap) return false;
        const rect = wrap.getBoundingClientRect();
        const sw = Math.max(160, Math.floor(rect.width || wrap.clientWidth));
        const sh = Math.max(140, Math.floor(rect.height || wrap.clientHeight));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const pw = Math.round(sw * dpr), ph = Math.round(sh * dpr);
        if (cv.width !== pw || cv.height !== ph || canvasCssW !== sw || canvasCssH !== sh) {
            cv.width = pw; cv.height = ph;
            canvasCssW = sw; canvasCssH = sh; canvasDpr = dpr;
        }
        return true;
    }

    function handleMapTap(clientX, clientY) {
        if (!run || appState !== 'playing' || !lastVp) return;
        const cv = document.getElementById('officeCanvas');
        if (!cv) return;
        const rect = cv.getBoundingClientRect();
        const pt = lastVp.toMap(clientX - rect.left, clientY - rect.top);
        const T = window.TD_DATA.TILE;

        // Check nearest build pad within generous tap radius (0.62 tile)
        let hitPad = null, bestD = T * 0.62;
        for (let i = 0; i < run.pads.length; i++) {
            const pd = run.pads[i];
            const d = Math.hypot(pt.x - pd.x, pt.y - pd.y);
            if (d < bestD) { bestD = d; hitPad = pd; }
        }

        if (hitPad) {
            if (hitPad.tower) {
                run.inspectedTower = (run.inspectedTower === hitPad.tower) ? null : hitPad.tower;
                if (window.TD_AUDIO) window.TD_AUDIO.playClick(820);
                renderBottomDock();
            } else if (run.selectedUnitId) {
                placeUnitOnPad(hitPad, run.selectedUnitId);
            }
        } else if (run.inspectedTower) {
            run.inspectedTower = null;
            renderBottomDock();
        }
    }

    function bindInputs() {
        const cv = document.getElementById('officeCanvas');
        if (cv) {
            let lastTouchMs = 0;
            cv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchMs = performance.now();
                if (e.changedTouches && e.changedTouches[0]) {
                    handleMapTap(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
                }
            }, { passive: false });
            cv.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastTouchMs < 450) return;
                handleMapTap(e.clientX, e.clientY);
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && (appState === 'playing' || appState === 'paused')) { e.preventDefault(); window.TD_APP.togglePause(); }
            if (appState !== 'playing') return;
            if (e.code === 'Space') { e.preventDefault(); window.TD_APP.nextWaveNow(); }
            if (e.code === 'KeyF') window.TD_APP.toggleSpeed();
        });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'paused' || appState === 'result') && run) {
            if (appState === 'playing') stepRun(dt);
            const cv = document.getElementById('officeCanvas');
            if (cv && syncPlayCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) lastVp = window.TD_RENDER.render(ctx, canvasCssW, canvasCssH, run, canvasDpr);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 9. Public App Controls (`window.TD_APP`)
    // =========================================================================
    window.TD_APP = {
        setTab(t) { activeTab = t; if (window.TD_AUDIO) window.TD_AUDIO.playClick(760); renderMenu(); },
        startStage(idx) { startBattle(idx, false); },
        startEndless()  { startBattle(2, true); },
        retryBattle() {
            if (!run) return;
            startBattle(run.isEndless ? 2 : run.stageIdx, run.isEndless);
        },
        selectUnit(uid) {
            if (!run) return;
            run.selectedUnitId = uid;
            run.inspectedTower = null;
            if (window.TD_AUDIO) window.TD_AUDIO.playClick(820);
            renderBottomDock();
        },
        upgradeTower() { upgradeInspectedTower(); },
        sellTower()    { sellInspectedTower(); },
        closeInspect() { if (run) { run.inspectedTower = null; renderBottomDock(); } },
        cycleTargetMode() {
            if (!run || !run.inspectedTower) return;
            const order = ['first', 'strong', 'near'];
            const tw = run.inspectedTower;
            tw.targetMode = order[(order.indexOf(tw.targetMode) + 1) % order.length];
            if (window.TD_AUDIO) window.TD_AUDIO.playClick(860);
            renderBottomDock();
        },
        nextWaveNow() { if (run && appState === 'playing') startNextWave(true); },
        toggleSpeed() {
            if (!run) return;
            run.speedMult = (run.speedMult === 1) ? 2 : 1;
            if (run.speedMult > 1) run.usedFastSpeed = true;
            if (window.TD_AUDIO) window.TD_AUDIO.playClick(run.speedMult > 1 ? 940 : 720);
            lastHudKey = '';
            updatePlayHud();
        },
        useStamp() { triggerPaidLeaveStamp(); },
        togglePause() {
            if (!run) return;
            if (appState === 'playing') {
                appState = 'paused';
                document.getElementById('pause-overlay').classList.remove('hidden');
            } else if (appState === 'paused') {
                appState = 'playing';
                lastTs = performance.now();
                document.getElementById('pause-overlay').classList.add('hidden');
            }
        },
        returnToMenu() {
            if (window.TD_AUDIO) window.TD_AUDIO.stopBgm();
            appState = 'menu';
            run = null;
            document.body.classList.remove('in-play');
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            renderMenu();
        },
        buyUpgrade(uid) {
            const u = window.TD_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (window.TD_AUDIO) window.TD_AUDIO.playFanfare(true);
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
            if (window.TD_AUDIO) window.TD_AUDIO.playClick(860);
            renderMenu();
        },
        toggleMute() {
            if (!window.TD_AUDIO) return;
            const m = window.TD_AUDIO.toggleMute();
            const txt = m ? '🔇 音OFF' : '🔊 音ON';
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = txt;
            const pb = document.getElementById('btn-pause-mute');
            if (pb) pb.textContent = txt;
        },
        goHub()  { if (window.TD_AUDIO) window.TD_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (window.TD_AUDIO) window.TD_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isTanakaUnlocked()) {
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
