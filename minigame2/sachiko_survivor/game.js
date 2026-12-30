// ============================================================================
// タイムセール無双!! 爆買いサバイバー — 360°見下ろしサバイバー本体エンジン
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const SACHIKO_SAVE_KEY = 'back_alley_sachiko_survivor_save_v1';

    let saveData = null;
    let activeTab = 'stages'; // 'stages' | 'shop' | 'titles'
    let appState = 'menu';    // 'menu' | 'playing' | 'levelup' | 'paused' | 'result'
    let run = null;
    let lastTs = 0;

    let canvasCssW = 800;
    let canvasCssH = 600;
    let canvasDpr = 1;
    let viewZoom = 1.0;

    const ZOOM_MODES = [
        { id: 'wide',   label: '🔍 広域',   mult: 1.00 },
        { id: 'ultra',  label: '🔍 超広域', mult: 0.80 },
        { id: 'normal', label: '🔍 近め',   mult: 1.24 }
    ];

    function computeViewZoom(sw, sh) {
        // On compact mobile portrait/landscape screens, automatically zoom out so a wide 640x540+ arena is visible!
        const base = Math.min(1.0, Math.max(0.56, Math.min(sw / 640, sh / 540)));
        const modeId = (saveData && saveData.zoomMode) || 'wide';
        const modeObj = ZOOM_MODES.find((m) => m.id === modeId) || ZOOM_MODES[0];
        return Math.max(0.45, Math.min(1.05, base * modeObj.mult));
    }

    function refreshZoomBtnUI() {
        const b = document.getElementById('btn-zoom-mode');
        if (!b) return;
        const modeId = (saveData && saveData.zoomMode) || 'wide';
        const modeObj = ZOOM_MODES.find((m) => m.id === modeId) || ZOOM_MODES[0];
        b.textContent = modeObj.label;
    }

    const heldKeys = new Set();
    let joyPointerId = null;
    let lastWeaponsKey = '';
    let lastRushKey = '';
    let lastBossKey = '';

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 1. Main Save (BP & Sachiko Unlock) + Minigame Save Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isSachikoUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.sachiko) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.sachiko)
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
            upgrades: { atk: 1, hp: 1, spd: 1, mag: 1, bp: 1 },
            clearedStages: [false, false, false],
            bestKills: 0,
            totalKills: 0,
            totalStickers: 0,
            totalRushes: 0,
            endlessBestSec: 0,
            endlessBestKills: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: '',
            zoomMode: 'wide'
        };
        try {
            const raw = localStorage.getItem(SACHIKO_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['atk', 'hp', 'spd', 'mag', 'bp'].forEach((k) => {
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
        try { localStorage.setItem(SACHIKO_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(titleId, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(titleId)) return null;
        const tObj = window.SS_DATA.TITLES.find((t) => t.id === titleId);
        if (!tObj) return null;
        saveData.unlockedTitles.push(titleId);
        if (!saveData.equippedTitle) saveData.equippedTitle = tObj.id;
        addBP(tObj.bonusBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + tObj.bonusBP;
        persistSave();
        if (bucket) bucket.push(tObj);
        return tObj;
    }

    function getEquippedTitle() {
        if (!saveData || !saveData.equippedTitle) return null;
        return window.SS_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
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
    // 2. Menu Rendering (Stages / Permanent BP Shop / 14 Titles)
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
        const stats = window.SS_DATA.getPlayerStats(saveData.upgrades);
        const sumEl = document.getElementById('menu-summary-bar');
        if (sumEl) {
            const clrCnt = saveData.clearedStages.filter(Boolean).length;
            sumEl.innerHTML = `
                <span>🏁 踏破 <b>${clrCnt}/3</b></span>
                <span>💥 累計撃破 <b>${(saveData.totalKills || 0).toLocaleString()}体</b></span>
                <span>💰 おつり倍率 <b style="color:#4ade80;">×${stats.bpMult.toFixed(2)}</b></span>
            `;
        }

        const listEl = document.getElementById('stage-list');
        if (listEl) {
            listEl.innerHTML = window.SS_DATA.STAGES.map((st, idx) => {
                const cleared = !!saveData.clearedStages[idx];
                const estBP = Math.round(st.clearBP * stats.bpMult);
                return `<div class="stage-card" style="--accent:${st.accent};" onclick="SS_APP.startStage(${idx})">
                    <div class="sc-bar"></div>
                    <div class="sc-body">
                        <div class="sc-top">
                            <span class="sc-tag">${st.icon} STAGE ${st.num}</span>
                            <span class="sc-status ${cleared ? 'clr' : ''}">${cleared ? '👑 CLEAR!' : `⏱ ${Math.floor(st.durationSec / 60)}分${st.durationSec % 60 ? (st.durationSec % 60) + '秒' : ''}`}</span>
                        </div>
                        <div class="sc-title">${escHtml(st.name)}</div>
                        <div class="sc-sub">${escHtml(st.sub)}</div>
                        <div class="sc-meta">
                            <span>👹 BOSS：${escHtml(st.bossName)}</span>
                            <span style="color:#4ade80;">💰 クリア目安 ~${estBP.toLocaleString()} BP</span>
                        </div>
                    </div>
                    <button type="button" class="sc-go-btn">出撃 ▶</button>
                </div>`;
            }).join('');
        }

        const eBox = document.getElementById('endless-box');
        if (eBox) {
            const bm = Math.floor((saveData.endlessBestSec || 0) / 60);
            const bs = Math.floor((saveData.endlessBestSec || 0) % 60).toString().padStart(2, '0');
            eBox.innerHTML = `
                <div class="eb-left">
                    <div class="eb-kicker">♾️ ENDLESS OVERTIME — 無限特売サバイバル!!</div>
                    <div class="eb-title">深夜の棚卸し耐久モード</div>
                    <div class="eb-sub">60秒ごとに敵＆おつりBP倍率が上昇！90秒ごとにボスが襲来する限界チャレンジ！</div>
                    <div class="eb-stats">
                        <span>⏱ 最長生存 <b>${bm}:${bs}</b></span>
                        <span>💥 最高撃破 <b>${(saveData.endlessBestKills || 0).toLocaleString()}体</b></span>
                    </div>
                </div>
                <button type="button" class="eb-btn" onclick="SS_APP.startEndless()">♾️ 無限挑戦 ▶</button>
            `;
        }
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.SS_DATA.SHOP_UPGRADES.map((u) => {
            const lv = saveData.upgrades[u.id] || 1;
            const isMax = lv >= 5;
            const curVal = u.fmt(u.vals[lv - 1]);
            const nxtVal = isMax ? 'MAX' : u.fmt(u.vals[lv]);
            const cost = isMax ? 0 : u.costs[lv];
            const canBuy = !isMax && bp >= cost;
            const pips = [1, 2, 3, 4, 5].map((n) => `<span class="pip ${n <= lv ? 'on' : ''}"></span>`).join('');
            return `<div class="shop-card">
                <div class="sh-head">
                    <span class="sh-name">${u.icon} ${u.name}</span>
                    <span class="sh-lv">Lv.${lv}/5</span>
                </div>
                <div class="sh-desc">${u.desc}</div>
                <div class="pips-row">${pips}</div>
                <div class="sh-val">現在：<b>${curVal}</b> ${isMax ? '<span style="color:#4ade80;">(MAX!)</span>' : `➔ <b style="color:#fde047;">${nxtVal}</b>`}</div>
                ${isMax
                    ? '<button type="button" class="sh-btn max" disabled>👑 強化MAX</button>'
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="SS_APP.buyUpgrade('${u.id}')">${canBuy ? `強化する (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.SS_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.SS_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>
                    ${got
                        ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="SS_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>`
                        : '<span class="tc-un">未達成</span>'}
                </div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Gameplay Engine (360° Movement, 6 Weapons, Bosses, Level-Up 3-Choice)
    // =========================================================================
    function startRun(stageIdx, isEndless) {
        const stage = isEndless ? window.SS_DATA.ENDLESS_STAGE : (window.SS_DATA.STAGES[stageIdx] || window.SS_DATA.STAGES[0]);
        const stats = window.SS_DATA.getPlayerStats(saveData.upgrades);
        const ws = window.SS_DATA.WORLD_SIZE;

        run = {
            isEndless: !!isEndless,
            stageIdx: isEndless ? 99 : stage.id,
            stage,
            stats,
            time: 0,
            kills: 0,
            liveBP: 0,
            stickersApplied: 0,
            rushesUsed: 0,
            maxWeaponReached: false,
            waveTimer: 0,
            spawnAcc: 0,
            midBossSpawned: false,
            finalBossSpawned: false,
            nextEndlessBossAt: 90,
            bossActive: false,
            bossDefeated: false,
            bannerText: isEndless ? '♾️ 深夜の棚卸し耐久スタート!!' : `${stage.icon} ${stage.name} 開始!!`,
            bannerTimer: 2.2,
            shake: 0,
            hurtFlash: 0,
            nextProjId: 1,
            nextEnemyId: 1,

            player: {
                x: ws * 0.5,
                y: ws * 0.5,
                vx: 0, vy: 0,
                facing: 1,
                aimAngle: 0,
                moving: false,
                hp: stats.maxHp,
                maxHp: stats.maxHp,
                baseSpeed: 210 * stats.spdMult,
                magnetR: stats.magnetR,
                invuln: 0,
                rushGauge: 25, // 0..100
                rushTimer: 0,
                level: 1,
                xp: 0,
                xpNext: 14
            },

            weapons: { leek: 1 }, // Starting weapon: 長ネギブーメラン Lv.1!
            passives: {},
            weaponCd: { leek: 0.25, sticker: 0.8, fish: 1.0, flyer: 0.4, cart: 1.2 },
            basketAngle: 0,
            orbitals: [],

            enemies: [],
            projectiles: [],
            enemyBullets: [],
            pickups: [],
            effects: [],
            particles: [],
            popups: [],

            joy: { active: false, ox: 0, oy: 0, kx: 0, ky: 0, dx: 0, dy: 0, maxR: 46 },
            pendingChoices: [],
            finished: false
        };

        heldKeys.clear();
        joyPointerId = null;
        appState = 'playing';

        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        lastWeaponsKey = ''; lastRushKey = ''; lastBossKey = '';
        document.getElementById('levelup-overlay').classList.add('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        syncArenaCanvas();
        refreshZoomBtnUI();
        if (window.SS_AUDIO) {
            window.SS_AUDIO.init();
            window.SS_AUDIO.startBgm(false);
        }
        updatePlayHud();
    }

    function getMightMult() {
        const pLv = (run && run.passives.might) || 0;
        return (run ? run.stats.atkMult : 1) * (1 + pLv * 0.16);
    }

    function getMoveSpeed() {
        const pLv = (run && run.passives.speed) || 0;
        const rushBoost = (run && run.player.rushTimer > 0) ? 1.55 : 1.0;
        return run.player.baseSpeed * (1 + pLv * 0.11) * rushBoost;
    }

    function getMagnetRadius() {
        const pLv = (run && run.passives.magnet) || 0;
        const rushBoost = (run && run.player.rushTimer > 0) ? 2.4 : 1.0;
        return run.player.magnetR * (1 + pLv * 0.35) * rushBoost;
    }

    function spawnParticles(x, y, color, count) {
        if (!run) return;
        if (run.particles.length > 140) run.particles.splice(0, 24);
        for (let i = 0; i < (count || 6); i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 45 + Math.random() * 140;
            run.particles.push({
                x, y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                r: 2.2 + Math.random() * 3.2,
                color: color || '#fde047',
                life: 0.25 + Math.random() * 0.22,
                maxLife: 0.45
            });
        }
    }

    function spawnPopup(x, y, text, color, big) {
        if (!run) return;
        if (run.popups.length > 42) run.popups.shift();
        run.popups.push({
            x: x + (Math.random() - 0.5) * 14,
            y: y - 10,
            vy: -36,
            text, color: color || '#ffffff',
            big: !!big,
            life: big ? 0.85 : 0.52,
            maxLife: big ? 0.85 : 0.52
        });
    }

    // Smooth circle-vs-AABB sliding collision against supermarket gondola islands & outer walls
    // Returns the collided island (if any) so AI can cleanly steer around shelves!
    function clampToSupermarket(ent, rad, ignoreIslands) {
        const ws = window.SS_DATA.WORLD_SIZE;
        const margin = 76 + rad;
        ent.x = Math.max(margin, Math.min(ws - margin, ent.x));
        ent.y = Math.max(margin, Math.min(ws - margin, ent.y));
        if (ignoreIslands) return null;
        const islands = window.SS_DATA.SUPERMARKET_ISLANDS || [];
        let hitIsl = null;
        for (let i = 0; i < islands.length; i++) {
            const isl = islands[i];
            const hw = isl.w * 0.5, hh = isl.h * 0.5;
            const cx = Math.max(isl.x - hw, Math.min(ent.x, isl.x + hw));
            const cy = Math.max(isl.y - hh, Math.min(ent.y, isl.y + hh));
            const dx = ent.x - cx, dy = ent.y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 < rad * rad) {
                hitIsl = isl;
                if (d2 > 0.0001) {
                    const d = Math.sqrt(d2);
                    const push = rad - d;
                    ent.x += (dx / d) * push;
                    ent.y += (dy / d) * push;
                } else {
                    const ox1 = (ent.x - (isl.x - hw)), ox2 = ((isl.x + hw) - ent.x);
                    const oy1 = (ent.y - (isl.y - hh)), oy2 = ((isl.y + hh) - ent.y);
                    const m = Math.min(ox1, ox2, oy1, oy2);
                    if (m === ox1) ent.x = isl.x - hw - rad;
                    else if (m === ox2) ent.x = isl.x + hw + rad;
                    else if (m === oy1) ent.y = isl.y - hh - rad;
                    else ent.y = isl.y + hh + rad;
                }
            }
        }
        return hitIsl;
    }

    function spawnPickup(kind, x, y, val, phase) {
        if (!run) return;
        const pk = { kind, x, y, val, phase: phase !== undefined ? phase : Math.random() * 6.28 };
        clampToSupermarket(pk, 12, false);
        run.pickups.push(pk);
    }

    function damageEnemy(e, rawDmg, kbX, kbY, applySticker, heavySfx) {
        if (!run || !e || e.dead) return;
        if (applySticker) {
            if (e.stickerTimer <= 0) run.stickersApplied++;
            e.stickerTimer = 6.0;
        }
        const mult = e.stickerTimer > 0 ? 1.35 : 1.0;
        const dmg = Math.max(1, Math.round(rawDmg * mult));
        e.hp -= dmg;
        e.hitFlash = 0.10;

        if (!e.isBoss && (kbX || kbY)) {
            const kbScale = e.kind === 'guard' ? 0.35 : 1.0;
            e.x += (kbX || 0) * kbScale;
            e.y += (kbY || 0) * kbScale;
        }

        if (window.SS_AUDIO) window.SS_AUDIO.playHit(heavySfx || e.isBoss);
        spawnPopup(e.x, e.y - e.r * 0.4, String(dmg), e.stickerTimer > 0 ? '#fde047' : '#ffffff', dmg >= 75);

        if (e.hp <= 0) {
            e.dead = true;
            run.kills++;
            const chargeAdd = (e.isBoss ? 35 : (e.isElite ? 12 : 2.2)) * run.stats.spdMult;
            if (run.player.rushTimer <= 0) {
                run.player.rushGauge = Math.min(100, run.player.rushGauge + chargeAdd);
            }
            spawnParticles(e.x, e.y, e.isBoss ? '#fde047' : '#fb7185', e.isBoss ? 26 : 7);

            // Drop XP gem, occasional BP coin / Bento / Magnet cleanly outside shelves!
            const xpVal = e.isBoss ? 65 : (e.isElite ? 22 : (e.xpVal || 5));
            spawnPickup('xp', e.x, e.y, xpVal);

            const bpRoll = Math.random();
            const bpChance = e.bpBonus || 0.09;
            if (e.isBoss) {
                for (let k = 0; k < 6; k++) {
                    const a = (k / 6) * Math.PI * 2;
                    spawnPickup('bp', e.x + Math.cos(a) * 32, e.y + Math.sin(a) * 32, 14, k);
                }
                spawnPickup('bento', e.x + 18, e.y, 45, 0);
                spawnPickup('magnet', e.x - 18, e.y, 1, 1);
            } else if (e.isElite || bpRoll < bpChance) {
                const coinVal = e.kind === 'incho' ? 7 : (e.isElite ? 12 : 3);
                spawnPickup('bp', e.x + 10, e.y - 6, coinVal);
            } else if (bpRoll < bpChance + 0.017) {
                spawnPickup('bento', e.x, e.y, 28);
            } else if (bpRoll < bpChance + 0.023) {
                spawnPickup('magnet', e.x, e.y, 1);
            }

            if (e.kind === 'boss_kaiser') {
                const otherBossAlive = run.enemies.some((x) => x !== e && !x.dead && x.isBoss);
                run.bossActive = otherBossAlive;
                if (!otherBossAlive && window.SS_AUDIO) window.SS_AUDIO.setBossBgm(false);
                if (!run.isEndless) {
                    run.bossDefeated = true;
                    finishRun(true);
                } else {
                    const bonus = Math.round(180 * (1 + Math.floor(run.time / 60) * 0.25) * run.stats.bpMult);
                    run.liveBP += bonus;
                    run.bannerText = `👑 レジ皇帝撃破!! +${bonus} BP!! 深夜耐久続行!!`;
                    run.bannerTimer = 2.6;
                    if (window.SS_AUDIO) window.SS_AUDIO.playFanfare(true);
                }
            } else if (e.kind === 'mid_kinoko' || e.kind === 'mid_matron') {
                const bonus = Math.round(70 * run.stats.bpMult);
                run.liveBP += bonus;
                spawnPickup('bento', e.x, e.y, 38, 0);
                run.bannerText = e.kind === 'mid_matron'
                    ? `👓 総看護師長退散!! +${bonus} BP＆特売弁当ドロップ!!`
                    : `🍄 巨大キノコばぁ退散!! +${bonus} BP＆特売弁当ドロップ!!`;
                run.bannerTimer = 2.4;
            }
        }
    }

    function spawnEnemy(kind, forcedX, forcedY) {
        if (!run) return;
        const st = run.stage;
        const p = run.player;
        const ws = window.SS_DATA.WORLD_SIZE;
        const tScale = 1 + (run.time / 60) * (run.isEndless ? 0.42 : 0.28);

        let ex = forcedX, ey = forcedY;
        if (ex === undefined || ey === undefined) {
            const ang = Math.random() * Math.PI * 2;
            const z = viewZoom || 1;
            const halfW = (canvasCssW / z) * 0.5 + 56;
            const halfH = (canvasCssH / z) * 0.5 + 56;
            const ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang));
            // Exact distance to just outside the visible zoomed screen edge along `ang`!
            const edgeDist = Math.min(
                ca > 0.01 ? (halfW / ca) : 9999,
                sa > 0.01 ? (halfH / sa) : 9999
            );
            const dist = Math.max(360, Math.min(820, edgeDist));
            ex = Math.max(105, Math.min(ws - 105, p.x + Math.cos(ang) * dist));
            ey = Math.max(105, Math.min(ws - 105, p.y + Math.sin(ang) * dist));
        }

        if (kind === 'boss_kaiser') {
            const hpVal = Math.round(st.bossHp * (run.isEndless ? (1 + Math.floor(run.time / 90) * 0.45) : 1.0));
            const boss = {
                id: run.nextEnemyId++,
                kind: 'boss_kaiser',
                charId: 'boss_kaiser',
                name: st.bossName,
                tier: st.bossTier || 1,
                x: ex, y: ey,
                r: 40,
                hp: hpVal,
                maxHp: hpVal,
                spd: 92 * st.enemySpdMult,
                dmg: 22,
                xpVal: 90,
                isElite: true,
                isBoss: true,
                ranged: true,
                facing: ex < p.x ? 1 : -1,
                seed: Math.random() * 10,
                hitFlash: 0,
                stickerTimer: 0,
                shootCd: 2.0,
                telegraphTimer: 0,
                dashTimer: 0,
                dashVx: 0, dashVy: 0,
                awakenedDone: false,
                orbitHitCd: 0,
                dead: false
            };
            clampToSupermarket(boss, boss.r, true);
            run.enemies.push(boss);
            return;
        }

        const defs = window.SS_DATA.HUMANOID_ENEMIES;
        const d = defs[kind] || defs.ume;
        const hpVal = Math.round(d.hp * st.enemyHpMult * tScale);

        const ent = {
            id: run.nextEnemyId++,
            kind,
            charId: d.charId,
            name: d.name,
            drawScale: d.drawScale || 0.42,
            x: ex, y: ey,
            r: d.r,
            hp: hpVal,
            maxHp: hpVal,
            spd: d.spd * st.enemySpdMult * (run.isEndless ? (1 + Math.min(0.45, run.time / 480)) : 1.0),
            dmg: d.dmg,
            xpVal: d.xp,
            bpBonus: d.bpBonus || 0.09,
            ranged: !!d.ranged,
            bulletCol: d.bulletCol || '#38bdf8',
            isElite: !!d.elite,
            isBoss: false,
            facing: ex < p.x ? 1 : -1,
            seed: Math.random() * 10,
            hitFlash: 0,
            stickerTimer: 0,
            shootCd: 2.2 + Math.random() * 1.4,
            telegraphTimer: 0,
            orbitHitCd: 0,
            dead: false
        };
        clampToSupermarket(ent, ent.r, false);
        run.enemies.push(ent);
    }

    function findNearestEnemy(maxDist) {
        if (!run || !run.enemies.length) return null;
        const p = run.player;
        let best = null, bestD2 = (maxDist || 900) * (maxDist || 900);
        for (let i = 0; i < run.enemies.length; i++) {
            const e = run.enemies[i];
            if (e.dead) continue;
            const dx = e.x - p.x, dy = e.y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) { bestD2 = d2; best = e; }
        }
        return best;
    }

    function stepWeapons(dt) {
        const p = run.player;
        const might = getMightMult();

        // 1. 🥬 長ネギブーメラン (leek)
        if (run.weapons.leek) {
            const lv = run.weapons.leek;
            const cfg = window.SS_DATA.WEAPONS[0].levels[lv - 1];
            run.weaponCd.leek -= dt;
            if (run.weaponCd.leek <= 0) {
                run.weaponCd.leek = cfg.cd;
                const tgt = findNearestEnemy(Math.max(620, Math.max(canvasCssW, canvasCssH) / (viewZoom || 1) * 0.58));
                const baseAng = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : p.aimAngle;
                for (let k = 0; k < cfg.count; k++) {
                    const spread = cfg.count === 1 ? 0 : ((k - (cfg.count - 1) * 0.5) * 0.34);
                    const ang = baseAng + spread;
                    run.projectiles.push({
                        id: run.nextProjId++,
                        kind: 'leek',
                        x: p.x, y: p.y,
                        vx: Math.cos(ang) * cfg.spd,
                        vy: Math.sin(ang) * cfg.spd,
                        spd: cfg.spd,
                        r: cfg.rad,
                        dmg: cfg.dmg * might,
                        life: 1.35,
                        age: 0,
                        returning: false,
                        hitSet: new Set()
                    });
                }
            }
        }

        // 2. 🧺 買い物カゴ・オービット (basket)
        run.orbitals.length = 0;
        if (run.weapons.basket) {
            const lv = run.weapons.basket;
            const cfg = window.SS_DATA.WEAPONS[1].levels[lv - 1];
            run.basketAngle += dt * cfg.rotSpd;
            for (let i = 0; i < cfg.count; i++) {
                const ang = run.basketAngle + (i / cfg.count) * Math.PI * 2;
                const ox = p.x + Math.cos(ang) * cfg.orbitR;
                const oy = p.y + Math.sin(ang) * cfg.orbitR;
                run.orbitals.push({ idx: i, x: ox, y: oy, r: cfg.rad, lv });

                for (let j = 0; j < run.enemies.length; j++) {
                    const e = run.enemies[j];
                    if (e.dead || e.orbitHitCd > 0) continue;
                    const dx = e.x - ox, dy = e.y - oy;
                    const rr = e.r + cfg.rad;
                    if (dx * dx + dy * dy <= rr * rr) {
                        e.orbitHitCd = 0.24;
                        const d = Math.hypot(dx, dy) || 1;
                        damageEnemy(e, cfg.dmg * might, (dx / d) * 14, (dy / d) * 14, false, false);
                    }
                }
            }
        }

        // 3. 🏷️ 半額シール衝撃波 (sticker)
        if (run.weapons.sticker) {
            const lv = run.weapons.sticker;
            const cfg = window.SS_DATA.WEAPONS[2].levels[lv - 1];
            run.weaponCd.sticker -= dt;
            if (run.weaponCd.sticker <= 0) {
                run.weaponCd.sticker = cfg.cd;
                if (window.SS_AUDIO) window.SS_AUDIO.playStickerPulse();
                run.effects.push({ kind: 'sticker_wave', x: p.x, y: p.y, maxR: cfg.radius, life: 0.42, maxLife: 0.42 });
                const r2 = cfg.radius * cfg.radius;
                for (let j = 0; j < run.enemies.length; j++) {
                    const e = run.enemies[j];
                    if (e.dead) continue;
                    const dx = e.x - p.x, dy = e.y - p.y;
                    if (dx * dx + dy * dy <= r2) {
                        const d = Math.hypot(dx, dy) || 1;
                        damageEnemy(e, cfg.dmg * might, (dx / d) * 18, (dy / d) * 18, true, false);
                    }
                }
            }
        }

        // 4. 🐟 巨大冷凍ブリ・スラム (fish)
        if (run.weapons.fish) {
            const lv = run.weapons.fish;
            const cfg = window.SS_DATA.WEAPONS[3].levels[lv - 1];
            run.weaponCd.fish -= dt;
            if (run.weaponCd.fish <= 0) {
                run.weaponCd.fish = cfg.cd;
                const fishR = Math.max(440, Math.min(canvasCssW, canvasCssH) / (viewZoom || 1) * 0.62);
                const alive = run.enemies.filter((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < fishR);
                for (let k = 0; k < cfg.count; k++) {
                    let tx, ty;
                    if (alive.length) {
                        const pick = alive[Math.floor(Math.random() * alive.length)];
                        tx = pick.x; ty = pick.y;
                    } else {
                        const a = Math.random() * Math.PI * 2;
                        tx = p.x + Math.cos(a) * 130; ty = p.y + Math.sin(a) * 130;
                    }
                    run.effects.push({
                        kind: 'fish_drop', x: tx, y: ty,
                        maxR: cfg.aoe, dmg: cfg.dmg * might,
                        impacted: false, life: 0.56, maxLife: 0.56
                    });
                }
            }
        }

        // 5. 🗞️ 特売チラシ手裏剣 (flyer)
        if (run.weapons.flyer) {
            const lv = run.weapons.flyer;
            const cfg = window.SS_DATA.WEAPONS[4].levels[lv - 1];
            run.weaponCd.flyer -= dt;
            if (run.weaponCd.flyer <= 0) {
                run.weaponCd.flyer = cfg.cd;
                const baseAng = p.aimAngle;
                for (let k = 0; k < cfg.count; k++) {
                    const spread = (k - (cfg.count - 1) * 0.5) * 0.16;
                    const ang = baseAng + spread;
                    run.projectiles.push({
                        id: run.nextProjId++,
                        kind: 'flyer',
                        x: p.x, y: p.y,
                        vx: Math.cos(ang) * cfg.spd,
                        vy: Math.sin(ang) * cfg.spd,
                        r: 12,
                        dmg: cfg.dmg * might,
                        pierce: cfg.pierce,
                        life: 0.85,
                        hitSet: new Set()
                    });
                }
            }
        }

        // 6. 🛒 暴走カート・突貫召喚 (cart)
        if (run.weapons.cart) {
            const lv = run.weapons.cart;
            const cfg = window.SS_DATA.WEAPONS[5].levels[lv - 1];
            run.weaponCd.cart -= dt;
            if (run.weaponCd.cart <= 0) {
                run.weaponCd.cart = cfg.cd;
                const tgt = findNearestEnemy(560);
                const baseAng = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : p.aimAngle;
                for (let k = 0; k < cfg.count; k++) {
                    const ang = baseAng + (k === 0 ? 0 : (k === 1 ? Math.PI : Math.PI * 0.5));
                    run.projectiles.push({
                        id: run.nextProjId++,
                        kind: 'cart',
                        x: p.x, y: p.y,
                        vx: Math.cos(ang) * cfg.spd,
                        vy: Math.sin(ang) * cfg.spd,
                        r: cfg.size,
                        dmg: cfg.dmg * might,
                        pierce: 99,
                        life: 1.4,
                        hitSet: new Set()
                    });
                }
            }
        }
    }

    function hurtPlayer(dmg) {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.invuln > 0 || p.rushTimer > 0) return;
        p.hp = Math.max(0, p.hp - dmg);
        p.invuln = 0.52 + (saveData.upgrades.hp - 1) * 0.06;
        run.hurtFlash = 1.0;
        run.shake = 12;
        if (window.SS_AUDIO) window.SS_AUDIO.playHurt();
        spawnPopup(p.x, p.y - 24, `-${dmg}`, '#f87171', true);
        if (p.hp <= 0) {
            finishRun(false);
        }
    }

    function stepRun(dt) {
        if (!run || run.finished) return;
        const p = run.player;
        const st = run.stage;
        const ws = window.SS_DATA.WORLD_SIZE;

        run.time += dt;
        if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 36);
        if (run.hurtFlash > 0) run.hurtFlash = Math.max(0, run.hurtFlash - dt * 3.0);
        if (run.bannerTimer > 0) run.bannerTimer = Math.max(0, run.bannerTimer - dt);
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
        if (p.rushTimer > 0) p.rushTimer = Math.max(0, p.rushTimer - dt);

        // 1. 360° Player Movement (Floating Touch Joystick OR Keyboard)
        let ix = 0, iy = 0;
        if (run.joy.active) {
            ix = run.joy.dx;
            iy = run.joy.dy;
        } else {
            if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA'))  ix -= 1;
            if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) ix += 1;
            if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW'))    iy -= 1;
            if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS'))  iy += 1;
            const len = Math.hypot(ix, iy);
            if (len > 1) { ix /= len; iy /= len; }
        }
        const spd = getMoveSpeed();
        p.vx = ix * spd;
        p.vy = iy * spd;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        clampToSupermarket(p, 18, false);
        p.moving = Math.hypot(ix, iy) > 0.12;
        if (Math.abs(ix) > 0.1) p.facing = ix > 0 ? 1 : -1;
        if (p.moving) p.aimAngle = Math.atan2(iy, ix);

        // Cart Rush Bulldoze contact damage!
        if (p.rushTimer > 0) {
            if (Math.random() < 0.5) spawnParticles(p.x, p.y + 8, '#fb923c', 1);
            for (let i = 0; i < run.enemies.length; i++) {
                const e = run.enemies[i];
                if (e.dead || e.orbitHitCd > 0) continue;
                const dx = e.x - p.x, dy = e.y - p.y;
                const rr = e.r + 44;
                if (dx * dx + dy * dy <= rr * rr) {
                    e.orbitHitCd = 0.18;
                    const d = Math.hypot(dx, dy) || 1;
                    damageEnemy(e, 58 * getMightMult(), (dx / d) * 26, (dy / d) * 26, true, true);
                }
            }
        }

        // 2. Authentic Main-Game Humanoid Wave Spawner & New Boss 『極安大帝・レジ皇帝』
        if (!run.isEndless) {
            if (!run.midBossSpawned && run.time >= st.midBossAt) {
                run.midBossSpawned = true;
                const mk = st.midBossKind || 'mid_kinoko';
                spawnEnemy(mk);
                run.bannerText = mk === 'mid_matron'
                    ? '👓 乱入中ボス『特売巡回・総看護師長』出現!!'
                    : '🍄 乱入中ボス『巨大・激おこキノコばぁ』出現!!';
                run.bannerTimer = 3.0;
                if (window.SS_AUDIO) window.SS_AUDIO.playBossAlarm();
            }
            if (!run.finalBossSpawned && run.time >= st.durationSec) {
                run.finalBossSpawned = true;
                run.bossActive = true;
                spawnEnemy('boss_kaiser');
                run.bannerText = `👑 新ボス降臨!!『${st.bossName}』を撃破せよ!!`;
                run.bannerTimer = 3.8;
                if (window.SS_AUDIO) {
                    window.SS_AUDIO.playBossAlarm();
                    window.SS_AUDIO.setBossBgm(true);
                }
            }
        } else {
            if (run.time >= run.nextEndlessBossAt) {
                const waveNo = Math.round(run.nextEndlessBossAt / 90);
                run.nextEndlessBossAt += 90;
                const isKaiser = (waveNo % 2 === 0);
                const mk = isKaiser ? 'boss_kaiser' : (waveNo % 4 === 1 ? 'mid_kinoko' : 'mid_matron');
                spawnEnemy(mk);
                if (isKaiser) run.bossActive = true;
                run.bannerText = isKaiser
                    ? '👑 極安大帝・レジ皇帝 深夜降臨!!'
                    : (mk === 'mid_matron' ? '👓 総看護師長 深夜巡回乱入!!' : '🍄 巨大キノコばぁ 深夜乱入!!');
                run.bannerTimer = 3.2;
                if (window.SS_AUDIO) {
                    window.SS_AUDIO.playBossAlarm();
                    if (isKaiser) window.SS_AUDIO.setBossBgm(true);
                }
            }
        }

        const maxEnemies = run.bossActive ? 54 : 74;
        if (run.enemies.length < maxEnemies) {
            const perSec = (1.30 + (run.time / 50) * 0.90) * st.spawnRate;
            run.spawnAcc += perSec * dt;
            while (run.spawnAcc >= 1.0 && run.enemies.length < maxEnemies) {
                run.spawnAcc -= 1.0;
                const r = Math.random();
                let k = (r < 0.52) ? 'ume' : 'kinokobaa';
                if (run.time > 80 && r < 0.11) k = 'gigapump';
                else if (run.time > 60 && r < 0.22) k = 'incho';
                else if (run.time > 45 && r < 0.34) k = 'totonoi';
                else if (run.time > 32 && r < 0.46) k = 'mira';
                else if (run.time > 20 && r < 0.58) k = 'gensan';
                else if (run.time > 12 && r < 0.72) k = 'tanaka';
                spawnEnemy(k);
            }
        }

        // 3. Fire Auto-Weapons
        stepWeapons(dt);

        // 4. Update Projectiles
        for (let i = run.projectiles.length - 1; i >= 0; i--) {
            const pr = run.projectiles[i];
            pr.life -= dt;
            if (pr.kind === 'leek') {
                pr.age += dt;
                if (!pr.returning && pr.age >= 0.42) {
                    pr.returning = true;
                    pr.hitSet.clear(); // Can hit again on return trip!
                }
                if (pr.returning) {
                    const dx = p.x - pr.x, dy = p.y - pr.y;
                    const d = Math.hypot(dx, dy) || 1;
                    pr.vx = (dx / d) * pr.spd * 1.18;
                    pr.vy = (dy / d) * pr.spd * 1.18;
                    if (d < 24) pr.life = 0;
                }
            }
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;

            for (let j = 0; j < run.enemies.length; j++) {
                const e = run.enemies[j];
                if (e.dead || pr.hitSet.has(e.id)) continue;
                const dx = e.x - pr.x, dy = e.y - pr.y;
                const rr = e.r + pr.r;
                if (dx * dx + dy * dy <= rr * rr) {
                    pr.hitSet.add(e.id);
                    const d = Math.hypot(pr.vx, pr.vy) || 1;
                    const kb = pr.kind === 'cart' ? 24 : 8;
                    damageEnemy(e, pr.dmg, (pr.vx / d) * kb, (pr.vy / d) * kb, false, pr.kind === 'cart');
                    if (pr.pierce !== undefined) {
                        pr.pierce--;
                        if (pr.pierce <= 0) { pr.life = 0; break; }
                    }
                }
            }
            if (pr.life <= 0) run.projectiles.splice(i, 1);
        }

        // 5. Update Ground Effects (Fish Slams + Boss Laser Telegraphs)
        for (let i = run.effects.length - 1; i >= 0; i--) {
            const fx = run.effects[i];
            fx.life -= dt;
            const prog = 1 - fx.life / fx.maxLife;
            if (fx.kind === 'fish_drop' && !fx.impacted && prog >= 0.34) {
                fx.impacted = true;
                run.shake = Math.max(run.shake, 5);
                if (window.SS_AUDIO) window.SS_AUDIO.playFishSlam();
                spawnParticles(fx.x, fx.y, '#93c5fd', 10);
                const r2 = fx.maxR * fx.maxR;
                for (let j = 0; j < run.enemies.length; j++) {
                    const e = run.enemies[j];
                    if (e.dead) continue;
                    const dx = e.x - fx.x, dy = e.y - fx.y;
                    if (dx * dx + dy * dy <= r2) {
                        const d = Math.hypot(dx, dy) || 1;
                        damageEnemy(e, fx.dmg, (dx / d) * 16, (dy / d) * 16, false, true);
                    }
                }
            }
            if (fx.life <= 0) {
                if (fx.kind === 'boss_warn' && (!fx.owner || !fx.owner.dead)) {
                    const len = fx.len || 680;
                    run.effects.push({ kind: 'boss_laser', x: fx.x, y: fx.y, angle: fx.angle, width: 26, len, life: 0.32, maxLife: 0.32 });
                    if (window.SS_AUDIO) window.SS_AUDIO.playStickerPulse();
                    const lx = Math.cos(fx.angle), ly = Math.sin(fx.angle);
                    const px = p.x - fx.x, py = p.y - fx.y;
                    const proj = px * lx + py * ly;
                    if (proj > 0 && proj < len) {
                        const perp = Math.abs(px * ly - py * lx);
                        if (perp < 26) hurtPlayer(20);
                    }
                } else if (fx.kind === 'boss_dash_warn' && fx.owner && !fx.owner.dead) {
                    // Launch Imperial Halberd Charge Dash!
                    fx.owner.dashTimer = 0.56;
                    fx.owner.dashVx = Math.cos(fx.angle) * 580;
                    fx.owner.dashVy = Math.sin(fx.angle) * 580;
                    if (window.SS_AUDIO) window.SS_AUDIO.playBossDash();
                }
                run.effects.splice(i, 1);
            }
        }

        // 6. Update Enemies (Chase, Soft Separation, Boss Attacks & Contact Damage)
        for (let i = run.enemies.length - 1; i >= 0; i--) {
            const e = run.enemies[i];
            if (e.dead) { run.enemies.splice(i, 1); continue; }
            if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
            if (e.stickerTimer > 0) e.stickerTimer = Math.max(0, e.stickerTimer - dt);
            if (e.orbitHitCd > 0) e.orbitHitCd = Math.max(0, e.orbitHitCd - dt);
            if (e.telegraphTimer > 0) e.telegraphTimer = Math.max(0, e.telegraphTimer - dt);

            const dx = p.x - e.x, dy = p.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            const slowMult = e.stickerTimer > 0 ? 0.80 : 1.0;

            if (e.kind === 'boss_kaiser') {
                const awak = (e.hp / e.maxHp) <= 0.50;
                if (awak && !e.awakenedDone) {
                    e.awakenedDone = true;
                    run.shake = 16;
                    run.bannerText = '🔥 レジ皇帝『閉店3分前・赤札覚醒!! 全品定価3倍!!』🔥';
                    run.bannerTimer = 3.2;
                    if (window.SS_AUDIO) window.SS_AUDIO.playBossAlarm();
                    spawnParticles(e.x, e.y, '#ef4444', 24);
                }
                if (e.dashTimer > 0) {
                    e.dashTimer = Math.max(0, e.dashTimer - dt);
                    e.x += e.dashVx * dt;
                    e.y += e.dashVy * dt;
                    if (Math.random() < 0.6) spawnParticles(e.x, e.y, awak ? '#ef4444' : '#facc15', 1);
                } else if (e.telegraphTimer <= 0) {
                    const bMult = awak ? 1.24 : 1.0;
                    e.x += (dx / d) * e.spd * slowMult * bMult * dt;
                    e.y += (dy / d) * e.spd * slowMult * bMult * dt;
                }
                clampToSupermarket(e, e.r, true);
                if (Math.abs(dx) > 4 && e.dashTimer <= 0) e.facing = dx > 0 ? 1 : -1;

                // Varied Telegraphed Imperial Boss Moveset!
                e.shootCd -= dt;
                if (e.shootCd <= 0 && e.dashTimer <= 0 && e.telegraphTimer <= 0) {
                    e.shootCd = awak ? 1.95 : 2.75;
                    const ang = Math.atan2(dy, dx);
                    const roll = Math.random();
                    if (roll < 0.34) {
                        // 1. Barcode Scanner Laser (3-way fan when Awakened!)
                        e.telegraphTimer = 0.72;
                        const fans = awak ? [-0.28, 0, 0.28] : [0];
                        fans.forEach((off) => {
                            run.effects.push({ kind: 'boss_warn', x: e.x, y: e.y, angle: ang + off, width: 22, len: 680, owner: e, life: 0.72, maxLife: 0.72 });
                        });
                    } else if (roll < 0.64 && (e.tier >= 2 || awak)) {
                        // 2. Imperial Halberd Charge Dash!
                        e.telegraphTimer = 0.64;
                        run.effects.push({ kind: 'boss_dash_warn', x: e.x, y: e.y, angle: ang, owner: e, life: 0.64, maxLife: 0.64 });
                    } else if (roll < 0.84) {
                        // 3. Red 3x Price-Tag Spread!
                        const cnt = awak ? 7 : 5;
                        for (let k = 0; k < cnt; k++) {
                            const a = ang + (k - (cnt - 1) * 0.5) * 0.22;
                            run.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 9, dmg: 15, shape: 'tag', color: '#dc2626', life: 3.0 });
                        }
                    } else {
                        // 4. Full-Store Price-Hike Ring Barrage!
                        const cnt = awak ? 14 : 10;
                        for (let k = 0; k < cnt; k++) {
                            const a = ang + (k / cnt) * Math.PI * 2;
                            run.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 8, dmg: 14, color: '#f59e0b', life: 3.2 });
                        }
                    }
                }
            } else {
                const stepD = e.spd * slowMult * dt;
                e.x += (dx / d) * stepD;
                e.y += (dy / d) * stepD;
                const hitIsl = clampToSupermarket(e, e.r, false);
                if (hitIsl) {
                    // Smooth tangent slide around supermarket gondola so enemies NEVER stall on shelves!
                    const isHoriz = hitIsl.w >= hitIsl.h;
                    if (isHoriz) {
                        const goRight = Math.abs(e.x - hitIsl.x) > 1 ? (e.x > hitIsl.x) : (p.x !== hitIsl.x ? p.x > hitIsl.x : (e.id & 1) === 0);
                        e.x += (goRight ? 1 : -1) * stepD * 0.95;
                    } else {
                        const goDown = Math.abs(e.y - hitIsl.y) > 1 ? (e.y > hitIsl.y) : (p.y !== hitIsl.y ? p.y > hitIsl.y : (e.id & 1) === 0);
                        e.y += (goDown ? 1 : -1) * stepD * 0.95;
                    }
                    clampToSupermarket(e, e.r, false);
                }
                if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;

                // Ranged main-game humanoids (バズ姫ミラ / 成金院長 / 総看護師長)
                if (e.ranged && d < 370) {
                    e.shootCd -= dt;
                    if (e.shootCd <= 0) {
                        e.shootCd = (e.kind === 'mid_matron') ? 2.4 : 3.2;
                        const ang = Math.atan2(dy, dx);
                        const cnt = (e.kind === 'mid_matron') ? 3 : 1;
                        for (let k = 0; k < cnt; k++) {
                            const a = ang + (cnt === 1 ? 0 : (k - 1) * 0.24);
                            run.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, r: 7.5, dmg: 11, color: e.bulletCol || '#38bdf8', life: 2.6 });
                        }
                    }
                }
            }

            // Contact hit with player
            const hitR = e.r + 14;
            if (d < hitR) {
                hurtPlayer(e.dmg);
            }
        }

        // Light O(N) neighbor push to prevent enemies stacking into 1 pixel
        const eLen = run.enemies.length;
        for (let i = 0; i < eLen; i++) {
            const a = run.enemies[i];
            for (let j = i + 1; j < Math.min(eLen, i + 7); j++) {
                const b = run.enemies[j];
                const dx = b.x - a.x, dy = b.y - a.y;
                const minD = (a.r + b.r) * 0.72;
                const d2 = dx * dx + dy * dy;
                if (d2 > 0.01 && d2 < minD * minD) {
                    const dist = Math.sqrt(d2);
                    const push = (minD - dist) * 0.35;
                    const nx = dx / dist, ny = dy / dist;
                    a.x -= nx * push; a.y -= ny * push;
                    b.x += nx * push; b.y += ny * push;
                }
            }
        }

        // 7. Update Enemy Bullets
        for (let i = run.enemyBullets.length - 1; i >= 0; i--) {
            const b = run.enemyBullets[i];
            b.life -= dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            const d = Math.hypot(p.x - b.x, p.y - b.y);
            if (d < (b.r || 8) + 13) {
                hurtPlayer(b.dmg || 12);
                run.enemyBullets.splice(i, 1);
                continue;
            }
            if (b.life <= 0) run.enemyBullets.splice(i, 1);
        }

        // 8. Pickups & Magnet Vacuum
        const magR = getMagnetRadius();
        for (let i = run.pickups.length - 1; i >= 0; i--) {
            const pk = run.pickups[i];
            const dx = p.x - pk.x, dy = p.y - pk.y;
            const d = Math.hypot(dx, dy) || 1;
            if (pk.magnetized || d < magR) {
                pk.magnetized = true;
                const pullSpd = 460;
                pk.x += (dx / d) * pullSpd * dt;
                pk.y += (dy / d) * pullSpd * dt;
            }
            if (d < 24) {
                if (pk.kind === 'xp') {
                    p.xp += pk.val;
                    if (window.SS_AUDIO) window.SS_AUDIO.playGem(pk.val >= 20);
                } else if (pk.kind === 'bp') {
                    const gain = Math.max(1, Math.round(pk.val * run.stats.bpMult));
                    run.liveBP += gain;
                    if (window.SS_AUDIO) window.SS_AUDIO.playGem(true);
                    spawnPopup(p.x, p.y - 26, `+${gain}BP`, '#fde047', false);
                } else if (pk.kind === 'bento') {
                    p.hp = Math.min(p.maxHp, p.hp + pk.val);
                    if (window.SS_AUDIO) window.SS_AUDIO.playGem(true);
                    spawnPopup(p.x, p.y - 28, `🍱 HP+${pk.val}`, '#4ade80', true);
                } else if (pk.kind === 'magnet') {
                    run.pickups.forEach((other) => { if (other.kind === 'xp' || other.kind === 'bp') other.magnetized = true; });
                    if (window.SS_AUDIO) window.SS_AUDIO.playLevelUp();
                    spawnPopup(p.x, p.y - 28, '🧲 全アイテム回収!!', '#e879f9', true);
                }
                run.pickups.splice(i, 1);
            }
        }
        if (run.pickups.length > 220) {
            // Merge excess oldest XP gems cleanly so performance stays 60fps
            const old = run.pickups.shift();
            if (old && old.kind === 'xp' && run.pickups.length) run.pickups[0].val += old.val;
        }

        // 9. Particles & Popups
        for (let i = run.particles.length - 1; i >= 0; i--) {
            const pt = run.particles[i];
            pt.life -= dt;
            pt.x += pt.vx * dt; pt.y += pt.vy * dt;
            pt.vx *= 0.92; pt.vy *= 0.92;
            if (pt.life <= 0) run.particles.splice(i, 1);
        }
        for (let i = run.popups.length - 1; i >= 0; i--) {
            const pp = run.popups[i];
            pp.life -= dt;
            pp.y += pp.vy * dt;
            if (pp.life <= 0) run.popups.splice(i, 1);
        }

        // 10. Check Level Up!
        if (p.xp >= p.xpNext) {
            p.xp -= p.xpNext;
            p.level++;
            p.xpNext = Math.round(14 + p.level * 11 + Math.pow(p.level, 1.32) * 3.2);
            openLevelUpModal();
            return;
        }

        updatePlayHud();
    }

    // =========================================================================
    // 4. Level-Up 3-Choice Build Selector
    // =========================================================================
    function buildUpgradeChoices() {
        const pool = [];
        window.SS_DATA.WEAPONS.forEach((w) => {
            const lv = run.weapons[w.id] || 0;
            if (lv < 5) {
                const nxt = w.levels[lv];
                pool.push({
                    type: 'weapon', id: w.id, icon: w.icon, name: w.name, color: w.color,
                    badge: lv === 0 ? 'NEW 武器!!' : `Lv.${lv} ➔ Lv.${lv + 1}`,
                    desc: lv === 0 ? w.short : nxt.desc,
                    weight: lv === 0 ? 1.2 : 1.5
                });
            }
        });
        window.SS_DATA.PASSIVES.forEach((ps) => {
            const lv = run.passives[ps.id] || 0;
            if (lv < ps.maxLv) {
                pool.push({
                    type: 'passive', id: ps.id, icon: ps.icon, name: ps.name, color: ps.color,
                    badge: lv === 0 ? 'NEW パッシブ' : `Lv.${lv} ➔ Lv.${lv + 1}`,
                    desc: ps.desc,
                    weight: 0.9
                });
            }
        });

        // Shuffle & pick 3 distinct options
        const picked = [];
        while (picked.length < 3 && pool.length > 0) {
            const totalW = pool.reduce((a, b) => a + b.weight, 0);
            let r = Math.random() * totalW;
            let idx = 0;
            for (let i = 0; i < pool.length; i++) {
                r -= pool[i].weight;
                if (r <= 0) { idx = i; break; }
            }
            picked.push(pool.splice(idx, 1)[0]);
        }
        // Fallback if all weapons & passives are maxed!
        while (picked.length < 3) {
            picked.push({
                type: 'bonus', id: picked.length === 0 ? 'heal' : 'bp',
                icon: picked.length === 0 ? '🍱' : '💰',
                name: picked.length === 0 ? '特上タイムセール弁当' : 'おつり臨時ボーナス',
                color: '#fde047', badge: 'MAX BONUS',
                desc: picked.length === 0 ? 'HPを50回復＆ラッシュゲージ+40%!' : '即座に +40 BP 獲得!'
            });
        }
        return picked;
    }

    function openLevelUpModal() {
        appState = 'levelup';
        run.joy.active = false;
        joyPointerId = null;
        if (window.SS_AUDIO) window.SS_AUDIO.playLevelUp();

        const choices = buildUpgradeChoices();
        run.pendingChoices = choices;

        const lvLbl = document.getElementById('lvup-title');
        if (lvLbl) lvLbl.textContent = `⬆️ LEVEL UP!! (Lv.${run.player.level})`;

        const grid = document.getElementById('lvup-choices');
        if (grid) {
            grid.innerHTML = choices.map((c, idx) => `
                <button type="button" class="lvup-card" style="--cc:${c.color};" onclick="SS_APP.pickLevelChoice(${idx})">
                    <div class="lvc-top">
                        <span class="lvc-ico">${c.icon}</span>
                        <span class="lvc-badge">${c.badge}</span>
                    </div>
                    <div class="lvc-name">${c.name}</div>
                    <div class="lvc-desc">${c.desc}</div>
                </button>
            `).join('');
        }
        document.getElementById('levelup-overlay').classList.remove('hidden');
        updatePlayHud();
    }

    function applyLevelChoice(idx) {
        if (!run || appState !== 'levelup') return;
        const c = run.pendingChoices[idx];
        if (!c) return;
        if (c.type === 'weapon') {
            const nxtLv = (run.weapons[c.id] || 0) + 1;
            run.weapons[c.id] = nxtLv;
            if (nxtLv >= 5) run.maxWeaponReached = true;
        } else if (c.type === 'passive') {
            run.passives[c.id] = (run.passives[c.id] || 0) + 1;
            if (c.id === 'bento') {
                run.player.maxHp += 24;
                run.player.hp = Math.min(run.player.maxHp, run.player.hp + 35);
            }
        } else if (c.type === 'bonus') {
            if (c.id === 'heal') {
                run.player.hp = Math.min(run.player.maxHp, run.player.hp + 50);
                run.player.rushGauge = Math.min(100, run.player.rushGauge + 40);
            } else {
                run.liveBP += Math.round(40 * run.stats.bpMult);
            }
        }
        document.getElementById('levelup-overlay').classList.add('hidden');
        appState = 'playing';
        lastTs = performance.now();
        if (window.SS_AUDIO) window.SS_AUDIO.playClick(920);
        updatePlayHud();
    }

    function activateCartRush() {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.rushGauge < 100 || p.rushTimer > 0) return;
        p.rushGauge = 0;
        p.rushTimer = 4.5;
        run.rushesUsed++;
        run.shake = 14;
        run.bannerText = '🛒🔥 閉店5分前・暴走カート無双ラッシュ!! (4.5秒無敵!)';
        run.bannerTimer = 2.4;
        if (window.SS_AUDIO) window.SS_AUDIO.playRushStart();
        spawnParticles(p.x, p.y, '#fde047', 22);
        updatePlayHud();
    }

    // =========================================================================
    // 5. Finish Run, Save Stats, Award BP & Check 14 Titles!
    // =========================================================================
    function finishRun(won) {
        if (!run || run.finished) return;
        run.finished = true;
        appState = 'result';
        run.joy.active = false;
        joyPointerId = null;
        if (window.SS_AUDIO) {
            window.SS_AUDIO.stopBgm();
            window.SS_AUDIO.playFanfare(won || run.isEndless);
        }

        const st = run.stage;
        const killBP = Math.round(run.kills * 0.45 * run.stats.bpMult);
        const clearBP = (!run.isEndless && won) ? Math.round(st.clearBP * run.stats.bpMult) : 0;
        const survBP = run.isEndless ? Math.round((run.time / 10) * 8 * run.stats.bpMult) : Math.round((run.time / 30) * 15 * run.stats.bpMult);
        const earnedBP = run.liveBP + killBP + clearBP + survBP;

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalKills = (saveData.totalKills || 0) + run.kills;
        saveData.totalStickers = (saveData.totalStickers || 0) + run.stickersApplied;
        saveData.totalRushes = (saveData.totalRushes || 0) + run.rushesUsed;
        if (run.kills > (saveData.bestKills || 0)) saveData.bestKills = run.kills;

        if (run.isEndless) {
            if (run.time > (saveData.endlessBestSec || 0)) saveData.endlessBestSec = Math.floor(run.time);
            if (run.kills > (saveData.endlessBestKills || 0)) saveData.endlessBestKills = run.kills;
        } else if (won && run.stageIdx >= 0 && run.stageIdx < 3) {
            saveData.clearedStages[run.stageIdx] = true;
        }
        persistSave();

        // Check & unlock new titles!
        const newTitles = [];
        if (!run.isEndless && won) {
            unlockTitleIfNew('first_clear', newTitles);
            if (run.stageIdx === 1) unlockTitleIfNew('stage2_clear', newTitles);
            if (run.stageIdx === 2) unlockTitleIfNew('stage3_clear', newTitles);
            if (saveData.clearedStages.every(Boolean)) unlockTitleIfNew('all3_clear', newTitles);
        }
        if (run.kills >= 250) unlockTitleIfNew('kills_250', newTitles);
        if (run.kills >= 600) unlockTitleIfNew('kills_600', newTitles);
        if (saveData.totalKills >= 2000) unlockTitleIfNew('total_2000', newTitles);
        if (run.player.level >= 14) unlockTitleIfNew('lv_14', newTitles);
        if (run.maxWeaponReached) unlockTitleIfNew('weapon_max', newTitles);
        if (saveData.totalStickers >= 100) unlockTitleIfNew('sticker_100', newTitles);
        if (saveData.totalRushes >= 5) unlockTitleIfNew('rush_5', newTitles);
        if (run.isEndless && run.time >= 180) unlockTitleIfNew('endless_180', newTitles);
        if (run.isEndless && run.time >= 300) unlockTitleIfNew('endless_300', newTitles);

        const titleBonus = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGain = earnedBP + titleBonus;

        const mm = Math.floor(run.time / 60);
        const ss = Math.floor(run.time % 60).toString().padStart(2, '0');

        document.getElementById('res-kicker').textContent = run.isEndless
            ? '♾️ ENDLESS OVERTIME — 深夜の棚卸し耐久'
            : `${st.icon} STAGE ${st.num}：${st.name}`;
        document.getElementById('res-title').textContent = run.isEndless
            ? `🛍️ 耐久記録 ${mm}:${ss}（${run.kills.toLocaleString()}体撃破!!）`
            : (won ? '👑 タイムセール完全制覇!! BOSS撃破!!' : '💦 閉店タイムアウト…（もう一度挑戦！）');

        const banner = document.getElementById('res-bp-banner');
        banner.className = `res-banner ${(won || run.isEndless) ? 'win' : 'lose'}`;
        banner.innerHTML = `💰 獲得おつりBP：<b>+${totalGain.toLocaleString()} BP</b>（おつり倍率 ×${run.stats.bpMult.toFixed(2)} 反映済！）`;

        const weaponListTxt = Object.keys(run.weapons).map((wid) => {
            const w = window.SS_DATA.WEAPONS.find((x) => x.id === wid);
            return w ? `${w.icon}Lv${run.weapons[wid]}` : '';
        }).join(' ');

        document.getElementById('res-stats-grid').innerHTML = `
            <div class="rs-box"><span>生存時間</span><b>${mm}:${ss}</b></div>
            <div class="rs-box"><span>撃破数</span><b>${run.kills.toLocaleString()}体</b></div>
            <div class="rs-box"><span>到達レベル</span><b>Lv.${run.player.level}</b></div>
            <div class="rs-box"><span>半額シール</span><b>${run.stickersApplied}体</b></div>
            <div class="rs-box"><span>暴走ラッシュ</span><b>${run.rushesUsed}回</b></div>
            <div class="rs-box"><span>装備構成</span><b style="font-size:10px;">${weaponListTxt || '-'}</b></div>
        `;

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:5px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }

        document.getElementById('levelup-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.remove('hidden');
        refreshTopHud();
    }

    function updatePlayHud() {
        if (!run) return;
        const p = run.player;
        const st = run.stage;

        const tLbl = document.getElementById('hud-timer');
        if (tLbl) {
            if (run.isEndless) {
                const m = Math.floor(run.time / 60), s = Math.floor(run.time % 60).toString().padStart(2, '0');
                tLbl.textContent = `♾️ ${m}:${s}`;
            } else if (run.bossActive) {
                tLbl.textContent = '🚨 BOSS戦!!';
            } else {
                const rem = Math.max(0, Math.ceil(st.durationSec - run.time));
                const m = Math.floor(rem / 60), s = (rem % 60).toString().padStart(2, '0');
                tLbl.textContent = `⏱ 残 ${m}:${s}`;
            }
        }
        const kLbl = document.getElementById('hud-kills');
        if (kLbl) kLbl.textContent = `💥 ${run.kills}`;
        const lvLbl = document.getElementById('hud-lv');
        if (lvLbl) lvLbl.textContent = `Lv.${p.level}`;

        const xpFill = document.getElementById('xp-fill');
        if (xpFill) xpFill.style.width = `${Math.min(100, (p.xp / Math.max(1, p.xpNext)) * 100).toFixed(1)}%`;

        const hpFill = document.getElementById('hp-fill');
        const hpTxt = document.getElementById('hp-txt');
        if (hpFill) hpFill.style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100)).toFixed(1)}%`;
        if (hpTxt) hpTxt.textContent = `HP ${Math.ceil(p.hp)}/${p.maxHp}`;

        // Active weapons compact icons strip (Memoized — zero 60fps DOM thrashing!)
        const wBar = document.getElementById('hud-weapons');
        if (wBar) {
            const wKey = Object.keys(run.weapons).map((wid) => `${wid}:${run.weapons[wid]}`).join('|');
            if (wKey !== lastWeaponsKey) {
                lastWeaponsKey = wKey;
                wBar.innerHTML = Object.keys(run.weapons).map((wid) => {
                    const w = window.SS_DATA.WEAPONS.find((x) => x.id === wid);
                    const lv = run.weapons[wid];
                    return w ? `<span class="hw-pill ${lv >= 5 ? 'max' : ''}">${w.icon}${lv >= 5 ? 'M' : lv}</span>` : '';
                }).join('');
            }
        }

        // Boss HP bar
        const bossBar = document.getElementById('boss-hp-wrap');
        const boss = run.enemies.find((e) => !e.dead && e.isBoss);
        if (bossBar) {
            if (boss) {
                const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
                const bKey = `${boss.id}:${Math.ceil(pct)}`;
                if (bKey !== lastBossKey) {
                    lastBossKey = bKey;
                    bossBar.classList.remove('hidden');
                    document.getElementById('boss-hp-fill').style.width = `${pct.toFixed(1)}%`;
                    document.getElementById('boss-hp-lbl').textContent = `👑 ${st.bossName} (${Math.ceil(pct)}%)`;
                }
            } else if (lastBossKey !== '') {
                lastBossKey = '';
                bossBar.classList.add('hidden');
            }
        }

        // Cart Rush Special Button (Memoized — never destroys child span mid-tap on iOS!)
        const rBtn = document.getElementById('btn-cart-rush');
        if (rBtn) {
            const pct = Math.floor(p.rushGauge);
            const rKey = p.rushTimer > 0 ? `A:${p.rushTimer.toFixed(1)}` : (pct >= 100 ? 'R:100' : `C:${pct}`);
            if (rKey !== lastRushKey) {
                lastRushKey = rKey;
                if (p.rushTimer > 0) {
                    rBtn.className = 'rush-btn active';
                    rBtn.disabled = false;
                    rBtn.innerHTML = `🛒 暴走中!!<br><span>${p.rushTimer.toFixed(1)}s</span>`;
                } else if (pct >= 100) {
                    rBtn.className = 'rush-btn ready';
                    rBtn.disabled = false;
                    rBtn.innerHTML = '🛒 暴走ラッシュ<br><span>TAP!!</span>';
                } else {
                    rBtn.className = 'rush-btn';
                    rBtn.disabled = true;
                    rBtn.innerHTML = `🛒 ラッシュ<br><span>${pct}%</span>`;
                }
            }
        }
    }

    // =========================================================================
    // 6. True-DPR Canvas Sizing & Floating 360° Touch Joystick / Keyboard
    // =========================================================================
    function syncArenaCanvas() {
        const cv = document.getElementById('arenaCanvas');
        const wrap = document.getElementById('arena-wrap');
        if (!cv || !wrap) return false;
        const sw = Math.floor(wrap.clientWidth);
        const sh = Math.floor(wrap.clientHeight);
        if (sw < 20 || sh < 20) return false;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const pw = Math.round(sw * dpr), ph = Math.round(sh * dpr);
        if (cv.width !== pw || cv.height !== ph || canvasCssW !== sw || canvasCssH !== sh) {
            cv.width = pw; cv.height = ph;
            canvasCssW = sw; canvasCssH = sh; canvasDpr = dpr;
        }
        viewZoom = computeViewZoom(sw, sh);
        return true;
    }

    function bindInputs() {
        const cv = document.getElementById('arenaCanvas');
        if (cv) {
            const startJoy = (id, clientX, clientY) => {
                if (!run || appState !== 'playing' || joyPointerId !== null) return;
                const rect = cv.getBoundingClientRect();
                const lx = clientX - rect.left;
                const ly = clientY - rect.top;
                joyPointerId = id;
                run.joy.active = true;
                run.joy.ox = lx; run.joy.oy = ly;
                run.joy.kx = lx; run.joy.ky = ly;
                run.joy.dx = 0;  run.joy.dy = 0;
            };
            const moveJoy = (id, clientX, clientY) => {
                if (!run || joyPointerId !== id || !run.joy.active) return;
                const rect = cv.getBoundingClientRect();
                const lx = clientX - rect.left;
                const ly = clientY - rect.top;
                const vx = lx - run.joy.ox, vy = ly - run.joy.oy;
                const dist = Math.hypot(vx, vy);
                const maxR = run.joy.maxR;
                if (dist > 0) {
                    const cl = Math.min(dist, maxR);
                    run.joy.kx = run.joy.ox + (vx / dist) * cl;
                    run.joy.ky = run.joy.oy + (vy / dist) * cl;
                    run.joy.dx = (vx / dist) * (cl / maxR);
                    run.joy.dy = (vy / dist) * (cl / maxR);
                }
            };
            const endJoy = (id) => {
                if (joyPointerId !== id) return;
                joyPointerId = null;
                if (run && run.joy) {
                    run.joy.active = false;
                    run.joy.dx = 0; run.joy.dy = 0;
                }
            };

            cv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (joyPointerId === null) startJoy(`t_${tc.identifier}`, tc.clientX, tc.clientY);
                }
            }, { passive: false });
            cv.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    moveJoy(`t_${tc.identifier}`, tc.clientX, tc.clientY);
                }
            }, { passive: false });
            const onTouchEnd = (e) => {
                for (let i = 0; i < e.changedTouches.length; i++) endJoy(`t_${e.changedTouches[i].identifier}`);
            };
            cv.addEventListener('touchend', onTouchEnd, { passive: true });
            cv.addEventListener('touchcancel', onTouchEnd, { passive: true });

            cv.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch') return;
                e.preventDefault();
                try { cv.setPointerCapture(e.pointerId); } catch (_) {}
                startJoy(`p_${e.pointerId}`, e.clientX, e.clientY);
            });
            cv.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'touch') return;
                moveJoy(`p_${e.pointerId}`, e.clientX, e.clientY);
            });
            const onPtrEnd = (e) => { if (e.pointerType !== 'touch') endJoy(`p_${e.pointerId}`); };
            cv.addEventListener('pointerup', onPtrEnd);
            cv.addEventListener('pointercancel', onPtrEnd);
        }

        // Instant multi-touch Rush button (works simultaneously while moving joystick with other thumb!)
        const rushBtn = document.getElementById('btn-cart-rush');
        if (rushBtn) {
            let lastRushTouch = 0;
            rushBtn.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                if (e.cancelable) e.preventDefault();
                lastRushTouch = performance.now();
                activateCartRush();
            }, { passive: false });
            rushBtn.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastRushTouch < 500) return;
                e.stopPropagation();
                e.preventDefault();
                activateCartRush();
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && (appState === 'playing' || appState === 'paused')) {
                e.preventDefault();
                window.SS_APP.togglePause();
                return;
            }
            if (appState !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            heldKeys.add(e.code);
            if (e.code === 'Space') activateCartRush();
        });
        window.addEventListener('keyup', (e) => { heldKeys.delete(e.code); });
        window.addEventListener('blur', () => {
            heldKeys.clear();
            joyPointerId = null;
            if (run && run.joy) { run.joy.active = false; run.joy.dx = 0; run.joy.dy = 0; }
        });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'levelup' || appState === 'paused' || appState === 'result') && run) {
            if (appState === 'playing') stepRun(dt);
            const cv = document.getElementById('arenaCanvas');
            if (cv && syncArenaCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) window.SS_RENDER.render(ctx, canvasCssW, canvasCssH, run, canvasDpr, viewZoom);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 7. Public Controls (window.SS_APP)
    // =========================================================================
    window.SS_APP = {
        setTab(tab) {
            activeTab = tab;
            if (window.SS_AUDIO) window.SS_AUDIO.playClick(760);
            renderMenu();
        },
        startStage(idx) { startRun(idx, false); },
        startEndless()  { startRun(99, true); },
        retryRun() {
            if (!run) return;
            startRun(run.stageIdx, run.isEndless);
        },
        pickLevelChoice(idx) { applyLevelChoice(idx); },
        triggerRush() { activateCartRush(); },
        cycleZoomMode() {
            const cur = (saveData && saveData.zoomMode) || 'wide';
            const idx = ZOOM_MODES.findIndex((m) => m.id === cur);
            const nxt = ZOOM_MODES[(idx + 1) % ZOOM_MODES.length];
            if (saveData) {
                saveData.zoomMode = nxt.id;
                persistSave();
            }
            viewZoom = computeViewZoom(canvasCssW, canvasCssH);
            refreshZoomBtnUI();
            if (window.SS_AUDIO) window.SS_AUDIO.playClick(820);
        },
        togglePause() {
            if (!run) return;
            if (appState === 'playing') {
                appState = 'paused';
                run.joy.active = false; joyPointerId = null; heldKeys.clear();
                document.getElementById('pause-overlay').classList.remove('hidden');
                if (window.SS_AUDIO) window.SS_AUDIO.playClick(620);
            } else if (appState === 'paused') {
                appState = 'playing';
                lastTs = performance.now();
                document.getElementById('pause-overlay').classList.add('hidden');
                if (window.SS_AUDIO) window.SS_AUDIO.playClick(840);
            }
        },
        returnToMenu() {
            if (window.SS_AUDIO) window.SS_AUDIO.stopBgm();
            appState = 'menu';
            run = null;
            heldKeys.clear();
            joyPointerId = null;
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('levelup-overlay').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            renderMenu();
        },
        buyUpgrade(uid) {
            const u = window.SS_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (window.SS_AUDIO) window.SS_AUDIO.playFanfare(true);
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
            if (window.SS_AUDIO) window.SS_AUDIO.playClick(880);
            renderMenu();
        },
        toggleMute() {
            if (!window.SS_AUDIO) return;
            const m = window.SS_AUDIO.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        goHub()  { if (window.SS_AUDIO) window.SS_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (window.SS_AUDIO) window.SS_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isSachikoUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindInputs();
        window.addEventListener('resize', () => { if (appState !== 'menu') syncArenaCanvas(); });
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (appState !== 'menu') syncArenaCanvas(); }, 120);
            setTimeout(() => { if (appState !== 'menu') syncArenaCanvas(); }, 340);
        });
        renderMenu();
        requestAnimationFrame(tickLoop);
    });
})();
