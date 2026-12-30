// ============================================================================
// 深夜の路地裏かくれんぼ脱出!! — 見下ろしステルス脱出＆新ボス『這い怨霊・ヨミバイ』本体エンジン
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const SAYURI_SAVE_KEY = 'back_alley_sayuri_hide_save_v1';

    let saveData = null;
    let activeTab = 'stages'; // 'stages' | 'shop' | 'titles'
    let appState = 'menu';    // 'menu' | 'playing' | 'paused' | 'result'
    let run = null;
    let lastTs = 0;

    let canvasCssW = 800;
    let canvasCssH = 540;
    let canvasDpr = 1;
    let viewZoom = 1.0;

    const ZOOM_MODES = [
        { id: 'wide',   label: '🔍 広域',   mult: 1.00 },
        { id: 'ultra',  label: '🔍 超広域', mult: 0.80 },
        { id: 'normal', label: '🔍 近め',   mult: 1.22 }
    ];

    const heldKeys = new Set();
    let joyPointerId = null;
    let sprintBtnHeld = false;
    let sprintTouchId = null;
    let lastHudKey = '';
    let lastActionKey = '';

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 1. Main Save (BP & SAYURI Unlock) + Minigame Save Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isSayuriUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.sayuri) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.sayuri)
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
            upgrades: { light: 1, sneak: 1, flash: 1, vital: 1, bp: 1 },
            zoomMode: 'wide',
            padSide: 'right',
            clearedStages: [false, false, false],
            bestTimes: [0, 0, 0],
            endlessBestFloor: 0,
            totalLockers: 0,
            totalStuns: 0,
            totalCharts: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(SAYURI_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['light', 'sneak', 'flash', 'vital', 'bp'].forEach((k) => {
                    m.upgrades[k] = Math.max(1, Math.min(5, Number(m.upgrades[k]) || 1));
                });
                if (!Array.isArray(m.clearedStages) || m.clearedStages.length < 3) m.clearedStages = [false, false, false];
                if (!Array.isArray(m.bestTimes) || m.bestTimes.length < 3) m.bestTimes = [0, 0, 0];
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(SAYURI_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(tid, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(tid)) return null;
        const tObj = window.SH_DATA.TITLES.find((t) => t.id === tid);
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
        return window.SH_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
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
    // 2. Menu Rendering (Stages + Endless / Permanent Shop / 14 Titles)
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
        const mods = window.SH_DATA.getPlayerMods(saveData.upgrades);
        const sumEl = document.getElementById('menu-summary-bar');
        if (sumEl) {
            const clr = saveData.clearedStages.filter(Boolean).length;
            sumEl.innerHTML = `
                <span>🔦 脱出 <b>${clr}/3</b></span>
                <span>♾️ 最深 <b>${saveData.endlessBestFloor || 0}F</b></span>
                <span>💰 手当倍率 <b style="color:#4ade80;">×${mods.bpMult.toFixed(2)}</b></span>
            `;
        }

        const listEl = document.getElementById('stage-list');
        if (listEl) {
            listEl.innerHTML = window.SH_DATA.STAGES.map((st, idx) => {
                const clr = !!saveData.clearedStages[idx];
                const best = saveData.bestTimes[idx] || 0;
                const estBP = Math.round(st.clearBP * mods.bpMult);
                return `<div class="stage-card" style="--accent:${st.accent};" onclick="SH_APP.startStage(${idx})">
                    <div class="sc-bar"></div>
                    <div class="sc-body">
                        <div class="sc-top">
                            <span class="sc-tag">${st.icon} STAGE ${st.num}</span>
                            <span class="sc-status ${clr ? 'clr' : ''}">${clr ? `👑 脱出済 (${best}秒)` : `🔑 鍵${st.keysNeeded}本`}</span>
                        </div>
                        <div class="sc-title">${escHtml(st.name)}</div>
                        <div class="sc-sub">${escHtml(st.sub)}</div>
                        <div class="sc-meta">
                            <span>👁️ ${st.bossSpawnAtKeysLeft >= 0 ? '新ボス『這い怨霊・ヨミバイ』出現!' : '追跡：HANAKO・零号室'}</span>
                            <span style="color:#4ade80;">💰 脱出目安 ~${estBP.toLocaleString()} BP</span>
                        </div>
                    </div>
                    <button type="button" class="sc-go-btn">潜入 ▶</button>
                </div>`;
            }).join('');
        }

        const eBox = document.getElementById('endless-box');
        if (eBox) {
            eBox.innerHTML = `
                <div class="eb-left">
                    <div class="eb-kicker">♾️ ENDLESS NIGHT SHIFT — 無限深夜回診!!</div>
                    <div class="eb-title">無限深夜回診・エンドレス脱出</div>
                    <div class="eb-sub">脱出するたびに次の病棟フロアへ！2Fごとに新ボス『這い怨霊・ヨミバイ』が参戦＆BP倍率アップ！</div>
                    <div class="eb-stats">
                        <span>🏥 最高記録 <b>${saveData.endlessBestFloor || 0}F 突破</b></span>
                        <span>📋 累計カルテ <b>${saveData.totalCharts || 0}枚</b></span>
                    </div>
                </div>
                <button type="button" class="eb-btn" onclick="SH_APP.startEndless()">♾️ 無限潜入 ▶</button>
            `;
        }
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.SH_DATA.SHOP_UPGRADES.map((u) => {
            const lv = saveData.upgrades[u.id] || 1;
            const isMax = lv >= 5;
            const curVal = u.fmt(u.vals[lv - 1], lv - 1);
            const nxtVal = isMax ? 'MAX' : u.fmt(u.vals[lv], lv);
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
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="SH_APP.buyUpgrade('${u.id}')">${canBuy ? `強化する (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.SH_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.SH_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>${got ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="SH_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>` : '<span class="tc-un">未達成</span>'}</div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Map Loader, Collision, Line-of-Sight Raycast & Fast BFS Grid Pathing!
    // =========================================================================
    function shuffleArr(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function isSolidTile(grid, c, r) {
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return true;
        const ch = grid[r][c];
        return (ch === '#' || ch === 'B');
    }

    function isOpaqueTile(grid, c, r) {
        // Beds ('B') are low obstacles you can see over, concrete walls ('#') block sight!
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return true;
        return grid[r][c] === '#';
    }

    function hasLineOfSight(grid, x0, y0, x1, y1) {
        const T = window.SH_DATA.TILE;
        const dx = x1 - x0, dy = y1 - y0;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(2, Math.ceil(dist / 20));
        for (let i = 1; i < steps; i++) {
            const u = i / steps;
            const cx = Math.floor((x0 + dx * u) / T);
            const cy = Math.floor((y0 + dy * u) / T);
            if (isOpaqueTile(grid, cx, cy)) return false;
        }
        return true;
    }

    // Smooth circle-vs-grid sliding collision (never snags on door corners!)
    function moveWithWallSlide(ent, dx, dy, rad, grid) {
        const T = window.SH_DATA.TILE;
        const resolveAxis = (nx, ny) => {
            let x = nx, y = ny;
            const c0 = Math.floor((x - rad) / T), c1 = Math.floor((x + rad) / T);
            const r0 = Math.floor((y - rad) / T), r1 = Math.floor((y + rad) / T);
            for (let r = r0; r <= r1; r++) {
                for (let c = c0; c <= c1; c++) {
                    if (!isSolidTile(grid, c, r)) continue;
                    const rx0 = c * T, rx1 = rx0 + T, ry0 = r * T, ry1 = ry0 + T;
                    const cx = Math.max(rx0, Math.min(x, rx1));
                    const cy = Math.max(ry0, Math.min(y, ry1));
                    const vx = x - cx, vy = y - cy;
                    const d2 = vx * vx + vy * vy;
                    if (d2 < rad * rad) {
                        if (d2 > 0.0001) {
                            const d = Math.sqrt(d2);
                            const push = rad - d;
                            x += (vx / d) * push;
                            y += (vy / d) * push;
                        } else {
                            x += (x < (rx0 + rx1) * 0.5 ? -rad : rad);
                        }
                    }
                }
            }
            return { x, y };
        };
        const step1 = resolveAxis(ent.x + dx, ent.y);
        const step2 = resolveAxis(step1.x, step1.y + dy);
        ent.x = step2.x;
        ent.y = step2.y;
    }

    // Fast BFS next-tile step on 24x18 grid (~432 cells -> <0.05ms!) so stalkers navigate hallways cleanly!
    function bfsNextTile(grid, sc, sr, tc, tr) {
        const rows = grid.length, cols = grid[0].length;
        if (sc === tc && sr === tr) return { c: tc, r: tr };
        const total = rows * cols;
        const parent = new Int16Array(total);
        parent.fill(-1);
        const startIdx = sr * cols + sc;
        const targetIdx = tr * cols + tc;
        const queue = new Int16Array(total);
        let qh = 0, qt = 0;
        queue[qt++] = startIdx;
        parent[startIdx] = startIdx;

        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let found = false;
        while (qh < qt) {
            const cur = queue[qh++];
            if (cur === targetIdx) { found = true; break; }
            const cc = cur % cols, cr = (cur / cols) | 0;
            for (let d = 0; d < 4; d++) {
                const nc = cc + dirs[d][0], nr = cr + dirs[d][1];
                if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
                const nIdx = nr * cols + nc;
                if (parent[nIdx] !== -1 || isSolidTile(grid, nc, nr)) continue;
                parent[nIdx] = cur;
                queue[qt++] = nIdx;
            }
        }
        if (!found) return null;
        let step = targetIdx;
        while (parent[step] !== startIdx && parent[step] !== step) {
            step = parent[step];
        }
        return { c: step % cols, r: (step / cols) | 0 };
    }

    // =========================================================================
    // 4. Start Stage / Endless Floor Builder
    // =========================================================================
    function createStalker(defId, spawnNode, floorScale) {
        const d = window.SH_DATA.STALKER_DEFS[defId] || window.SH_DATA.STALKER_DEFS.hanako;
        const spdM = floorScale || 1.0;
        return {
            id: defId,
            charId: d.charId,
            name: d.name,
            color: d.color,
            isBoss: !!d.isBoss,
            x: spawnNode.x, y: spawnNode.y,
            facing: 1,
            lookAngle: Math.random() * Math.PI * 2,
            patrolSpd: d.patrolSpd * spdM,
            chaseSpd: d.chaseSpd * spdM,
            dashSpd: (d.dashSpd || 0) * spdM,
            visionRange: d.visionRange,
            visionCos: d.visionCos,
            hearRange: d.hearRange,
            dmg: d.dmg || 1,
            state: 'patrol', // 'patrol' | 'investigate' | 'chase'
            targetX: spawnNode.x, targetY: spawnNode.y,
            chaseTimer: 0,
            pathTimer: 0,
            nextStepX: spawnNode.x, nextStepY: spawnNode.y,
            stunTimer: 0,
            dashWarnTimer: 0,
            dashTimer: 0,
            dashCd: 3.5,
            shriekCd: 9.5,         // Yomibai wailing shriek sense!
            phaseLungeCd: 5.5,     // Shadow-melt lunge cooldown!
            phaseLungeTimer: 0,
            neckTwitch: 0,
            twitchTimer: 0.25,
            afterimages: [],
            afterimageCd: 0,
            stepRippleCd: 0.4 + Math.random() * 0.4,
            awakened: false,
            seed: Math.random() * 10
        };
    }

    function setupFloor(stageIdx, isEndless, endlessFloorNum, carryStats) {
        const mapIdx = isEndless ? ((endlessFloorNum - 1) % 3) : Math.max(0, Math.min(2, stageIdx));
        const baseStage = window.SH_DATA.STAGES[mapIdx];
        const stage = isEndless
            ? Object.assign({}, baseStage, {
                name: `無限深夜回診 ${endlessFloorNum}F`,
                keysNeeded: Math.min(6, 3 + Math.floor((endlessFloorNum - 1) / 2)),
                bossSpawnAtKeysLeft: (endlessFloorNum % 2 === 0) ? 99 : 1,
                clearBP: Math.round(240 + endlessFloorNum * 95)
            })
            : baseStage;

        const grid = window.SH_DATA.STAGE_MAPS[mapIdx].map((row) => row.split(''));
        const rows = grid.length, cols = grid[0].length;
        const T = window.SH_DATA.TILE;

        let spawnPos = { x: T * 1.5, y: T * 1.5 };
        let exitPos = { x: (cols - 1.5) * T, y: T * 1.5 };
        const lockers = [];
        const keySpots = [];
        const itemSpots = [];
        const patrolNodes = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const ch = grid[r][c];
                const cx = (c + 0.5) * T, cy = (r + 0.5) * T;
                if (ch === 'S') spawnPos = { x: cx, y: cy };
                else if (ch === 'E') exitPos = { x: cx, y: cy };
                else if (ch === 'L') lockers.push({ id: lockers.length, x: cx, y: cy });
                else if (ch === 'K') keySpots.push({ x: cx, y: cy });
                else if (ch === 'I') itemSpots.push({ x: cx, y: cy });
                else if (ch === 'P') patrolNodes.push({ x: cx, y: cy });
            }
        }

        // Place required Keys on randomized well-spread spots + BP Charts / Batteries / Heals!
        const items = [];
        const pickedKeys = shuffleArr(keySpots).slice(0, stage.keysNeeded);
        pickedKeys.forEach((pt, idx) => items.push({ kind: 'key', x: pt.x, y: pt.y, collected: false, phase: idx * 1.2 }));

        const extraItemSpots = shuffleArr(itemSpots.concat(keySpots.filter((k) => !pickedKeys.includes(k))));
        extraItemSpots.slice(0, 6).forEach((pt, idx) => {
            const kind = idx === 0 ? 'battery' : (idx === 1 ? 'heal' : 'chart');
            items.push({ kind, x: pt.x, y: pt.y, collected: false, phase: idx * 0.9 });
        });

        // Pick distant patrol nodes for initial stalker spawns (always >= 420px from SAYURI!)
        const farNodes = shuffleArr(patrolNodes.filter((n) => Math.hypot(n.x - spawnPos.x, n.y - spawnPos.y) >= 380));
        const fallbackNodes = farNodes.length ? farNodes : patrolNodes;
        const floorScale = isEndless ? (1.0 + Math.min(0.32, (endlessFloorNum - 1) * 0.055)) : 1.0;

        const stalkers = [];
        const stalkerIds = isEndless
            ? (endlessFloorNum >= 3 ? ['hanako', 'stretcher', 'matron'] : ['hanako', 'stretcher'])
            : stage.stalkers;
        stalkerIds.forEach((sid, idx) => {
            const nd = fallbackNodes[idx % fallbackNodes.length];
            stalkers.push(createStalker(sid, nd, floorScale));
        });

        const mods = window.SH_DATA.getPlayerMods(saveData.upgrades);
        const startBossNow = stage.bossSpawnAtKeysLeft >= stage.keysNeeded;
        if (startBossNow) {
            const bNode = fallbackNodes[fallbackNodes.length - 1];
            stalkers.push(createStalker('yomibai', bNode, floorScale));
        }

        const prev = carryStats || {};
        run = {
            isEndless: !!isEndless,
            stageIdx: isEndless ? 99 : stageIdx,
            endlessFloor: endlessFloorNum || 1,
            stage,
            mods,
            grid, cols, rows,
            spawnPos, exitPos,
            lockers, items, patrolNodes, stalkers,
            bossSpawned: startBossNow,
            codeRedActive: false,

            time: prev.time || 0,
            floorTime: 0,
            keysGot: 0,
            keysNeeded: stage.keysNeeded,
            chartsGot: prev.chartsGot || 0,
            liveBP: prev.liveBP || 0,
            hitsTaken: prev.hitsTaken || 0,
            stunsLanded: prev.stunsLanded || 0,
            bossStunned: prev.bossStunned || false,
            lockersUsed: prev.lockersUsed || 0,
            closeLockerEscape: prev.closeLockerEscape || false,

            player: {
                x: spawnPos.x, y: spawnPos.y,
                facing: 1, aimAngle: 0,
                moving: false,
                sneaking: false,
                sprinting: false,
                hp: prev.hp !== undefined ? prev.hp : mods.maxHp,
                maxHp: mods.maxHp,
                stamina: 100,
                flashCharges: prev.flashCharges !== undefined ? Math.min(3, prev.flashCharges + 1) : 2,
                flashCd: 0,
                invuln: 1.0,
                noiseRadius: 0,
                stepSfxCd: 0,
                hidingLocker: null,
                hideTimer: 0,
                rattleWarned: false
            },

            tension: 0,
            bossProximity: 0,
            scareTimer: 0,
            lockerNearMissCd: 0,
            heartbeatCd: 0.6,
            shake: 0,
            hurtFlash: 0,
            flashScreen: 0,
            bannerText: startBossNow
                ? '🚨 新ボス『這い怨霊・ヨミバイ』徘徊中!! 鍵を集めて脱出せよ!!'
                : `${stage.icon} ${stage.name} — 非常口の鍵を${stage.keysNeeded}本集めろ!!`,
            bannerTimer: 3.0,

            ripples: [],
            effects: [],
            popups: [],
            joy: { active: false, ox: 0, oy: 0, kx: 0, ky: 0, dx: 0, dy: 0, maxR: 46 },
            finished: false
        };

        heldKeys.clear();
        joyPointerId = null;
        sprintBtnHeld = false;
        lastHudKey = '';
        lastActionKey = '';
        appState = 'playing';

        document.body.classList.add('in-play');
        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        applyPadSideUI();
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        syncPlayCanvas();
        refreshZoomBtnUI();
        if (window.SH_AUDIO) {
            window.SH_AUDIO.init();
            window.SH_AUDIO.startAmbience();
            if (startBossNow) window.SH_AUDIO.playGhostShriek();
        }
        updatePlayHud();
    }

    function spawnPopup(x, y, text, color) {
        if (!run) return;
        if (run.popups.length > 26) run.popups.shift();
        run.popups.push({ x, y: y - 14, vy: -28, text, color: color || '#fef08a', life: 1.0, maxLife: 1.0 });
    }

    function spawnRipple(x, y, color, maxR, big) {
        if (!run) return;
        if (run.ripples.length > 28) run.ripples.shift();
        run.ripples.push({ x, y, color: color || '#ef4444', maxR: maxR || 46, big: !!big, life: 0.75, maxLife: 0.75 });
    }

    function spawnYomibaiBoss() {
        if (!run || run.bossSpawned) return;
        run.bossSpawned = true;
        const p = run.player;
        // Spawn far from player!
        const far = run.patrolNodes.slice().sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y));
        const nd = far[0] || run.exitPos;
        const flScale = run.isEndless ? (1.0 + Math.min(0.32, (run.endlessFloor - 1) * 0.055)) : 1.0;
        const boss = createStalker('yomibai', nd, flScale);
        run.stalkers.push(boss);
        run.shake = 14;
        run.bannerText = '🚨 新ボス『這い怨霊・ヨミバイ』降臨!!';
        run.bannerTimer = 3.5;
        if (window.SH_AUDIO) window.SH_AUDIO.playGhostShriek();
        spawnRipple(boss.x, boss.y, '#ef4444', 120, true);
    }

    // =========================================================================
    // 5. Player Actions (404 Locker Hide/Exit, Flashbang Stun, Sneak/Sprint!)
    // =========================================================================
    function findNearestLocker(maxDist) {
        if (!run) return null;
        const p = run.player;
        let best = null, bd = maxDist || 56;
        run.lockers.forEach((lk) => {
            const d = Math.hypot(p.x - lk.x, p.y - lk.y);
            if (d < bd) { bd = d; best = lk; }
        });
        return best;
    }

    function toggleLockerHide() {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.hidingLocker) {
            // Exit locker! Check if exited right before 404 force-eject for title!
            if (p.hideTimer >= run.mods.lockerMaxSec * 0.72) run.closeLockerEscape = true;
            p.hidingLocker = null;
            p.hideTimer = 0;
            p.rattleWarned = false;
            if (window.SH_AUDIO) window.SH_AUDIO.playLocker(false);
            spawnPopup(p.x, p.y, '🚪 ロッカーから出た!', '#bae6fd');
            updatePlayHud();
            return;
        }
        const lk = findNearestLocker(68);
        if (!lk) return;
        p.hidingLocker = lk;
        p.x = lk.x; p.y = lk.y;
        p.hideTimer = 0;
        p.rattleWarned = false;
        p.noiseRadius = 0;
        run.lockersUsed++;
        if (window.SH_AUDIO) window.SH_AUDIO.playLocker(true);
        spawnPopup(lk.x, lk.y - 14, '🚪 404番へ隠れた!', '#fde047');

        // Stalkers who don't see you directly lose aggro after a brief search!
        run.stalkers.forEach((e) => {
            if (e.state === 'chase' && Math.hypot(e.x - lk.x, e.y - lk.y) > 130) {
                e.state = 'investigate';
                e.chaseTimer = 2.0;
            }
        });
        updatePlayHud();
    }

    function triggerFlashbang() {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.hidingLocker || p.flashCharges <= 0 || p.flashCd > 0) return;

        p.flashCharges--;
        p.flashCd = 1.4;
        run.flashScreen = 1.0;
        run.shake = 10;
        const radius = 215 + (saveData.upgrades.flash - 1) * 24;
        run.effects.push({ kind: 'flash', x: p.x, y: p.y, maxR: radius, life: 0.45, maxLife: 0.45 });
        if (window.SH_AUDIO) window.SH_AUDIO.playFlashbang();

        let hitCnt = 0;
        run.stalkers.forEach((e) => {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d <= radius && hasLineOfSight(run.grid, p.x, p.y, e.x, e.y)) {
                e.stunTimer = run.mods.flashStunSec * (e.isBoss ? 0.78 : 1.0);
                e.state = 'patrol';
                e.dashTimer = 0;
                e.dashWarnTimer = 0;
                hitCnt++;
                run.stunsLanded++;
                if (e.isBoss) run.bossStunned = true;
                spawnPopup(e.x, e.y - 24, `⚡ スタン ${e.stunTimer.toFixed(1)}s!!`, '#fde047');
            }
        });
        if (hitCnt === 0) {
            spawnPopup(p.x, p.y - 18, '⚡ 閃光フラッシュ!', '#fef08a');
        }
        updatePlayHud();
    }

    function hurtPlayer(dmg, attackerName) {
        if (!run || appState !== 'playing') return;
        const p = run.player;
        if (p.invuln > 0 || p.hidingLocker) return;
        p.hp = Math.max(0, p.hp - (dmg || 1));
        p.invuln = 2.0; // Generous escape grace period so player can sprint to a 404 locker!
        run.hitsTaken++;
        run.hurtFlash = 1.0;
        run.shake = 15;
        if (window.SH_AUDIO) window.SH_AUDIO.playHurt();
        spawnPopup(p.x, p.y - 20, `💢 被弾!! -${dmg || 1}♥`, '#f87171');
        if (p.hp <= 0) {
            finishRun(false, `${attackerName || '怪異'}に捕まってしまった…`);
        }
        updatePlayHud();
    }

    // =========================================================================
    // 6. Main 60FPS Stealth & AI Simulation Step
    // =========================================================================
    function stepRun(dt) {
        if (!run || run.finished) return;
        const p = run.player;
        const T = window.SH_DATA.TILE;

        run.time += dt;
        run.floorTime += dt;
        if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 36);
        if (run.hurtFlash > 0) run.hurtFlash = Math.max(0, run.hurtFlash - dt * 2.5);
        if (run.flashScreen > 0) run.flashScreen = Math.max(0, run.flashScreen - dt * 2.8);
        if (run.scareTimer > 0) run.scareTimer = Math.max(0, run.scareTimer - dt);
        if (run.lockerNearMissCd > 0) run.lockerNearMissCd = Math.max(0, run.lockerNearMissCd - dt);
        if (run.bannerTimer > 0) run.bannerTimer = Math.max(0, run.bannerTimer - dt);
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
        if (p.flashCd > 0) p.flashCd = Math.max(0, p.flashCd - dt);

        // 1. Player Movement OR 404 Locker Anomaly Tension!
        if (p.hidingLocker) {
            p.moving = false;
            p.sprinting = false;
            p.noiseRadius = 0;
            p.stamina = Math.min(100, p.stamina + dt * 22);
            p.hideTimer += dt;

            // 404番 Locker starts rattling at 70% capacity, forces player out at 100%!
            if (p.hideTimer >= run.mods.lockerMaxSec * 0.70 && !p.rattleWarned) {
                p.rattleWarned = true;
                if (window.SH_AUDIO) window.SH_AUDIO.playLockerRattle();
                run.shake = 7;
            }
            if (p.hideTimer >= run.mods.lockerMaxSec) {
                // Ejected by 404番 with loud metallic clank!
                const lk = p.hidingLocker;
                p.hidingLocker = null;
                p.hideTimer = 0;
                p.rattleWarned = false;
                run.shake = 12;
                if (window.SH_AUDIO) window.SH_AUDIO.playLockerRattle();
                spawnRipple(lk.x, lk.y, '#ef4444', 180, true);
                spawnPopup(lk.x, lk.y - 24, '👁️ 404番に追い出された!!', '#ef4444');
                run.stalkers.forEach((e) => {
                    if (e.stunTimer <= 0 && Math.hypot(e.x - lk.x, e.y - lk.y) < 420) {
                        e.state = 'investigate';
                        e.targetX = lk.x; e.targetY = lk.y;
                    }
                });
            }
        } else {
            let ix = 0, iy = 0;
            if (run.joy.active) {
                ix = run.joy.dx; iy = run.joy.dy;
            } else {
                if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA'))  ix -= 1;
                if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) ix += 1;
                if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW'))    iy -= 1;
                if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS'))  iy += 1;
                const len = Math.hypot(ix, iy);
                if (len > 1) { ix /= len; iy /= len; }
            }
            const moving = Math.hypot(ix, iy) > 0.10;
            const wantSprint = (sprintBtnHeld || heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight')) && !p.sneaking;
            p.sprinting = !!(moving && wantSprint && p.stamina > 4);
            if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt * 32);
            else p.stamina = Math.min(100, p.stamina + dt * (moving ? 12 : 24));

            const baseSpd = (p.sneaking ? 112 : (p.sprinting ? 236 : 164)) * run.mods.speedMult;
            p.moving = moving;
            if (moving) {
                moveWithWallSlide(p, ix * baseSpd * dt, iy * baseSpd * dt, 15, run.grid);
                if (Math.abs(ix) > 0.1) p.facing = ix > 0 ? 1 : -1;
                p.aimAngle = Math.atan2(iy, ix);
                p.noiseRadius = p.sneaking ? 0 : (p.sprinting ? 245 : 95);
                p.stepSfxCd -= dt;
                if (p.stepSfxCd <= 0 && !p.sneaking) {
                    p.stepSfxCd = p.sprinting ? 0.24 : 0.42;
                    if (window.SH_AUDIO) window.SH_AUDIO.playFootstep(p.sprinting);
                }
            } else {
                p.noiseRadius = 0;
            }
        }

        // 2. Collect Keys, BP Charts, Batteries & Heals!
        if (!p.hidingLocker) {
            for (let i = 0; i < run.items.length; i++) {
                const it = run.items[i];
                if (it.collected) continue;
                if (Math.hypot(p.x - it.x, p.y - it.y) < 30) {
                    it.collected = true;
                    if (it.kind === 'key') {
                        run.keysGot++;
                        const left = Math.max(0, run.keysNeeded - run.keysGot);
                        const allDone = left === 0;
                        if (window.SH_AUDIO) window.SH_AUDIO.playKeyPickup(allDone);
                        spawnPopup(it.x, it.y, allDone ? '🔓 非常口が開いた!!' : `🔑 鍵GET! (残${left})`, allDone ? '#4ade80' : '#fde047');

                        if (!run.bossSpawned && run.stage.bossSpawnAtKeysLeft >= 0 && left <= run.stage.bossSpawnAtKeysLeft) {
                            spawnYomibaiBoss();
                        }
                        if (allDone) {
                            run.codeRedActive = true;
                            run.bannerText = '🚨 非常口解錠!! 緑の『EXIT』へ駆け抜けろ!!';
                            run.bannerTimer = 3.5;
                            run.stalkers.forEach((e) => {
                                if (e.isBoss) {
                                    e.awakened = true;
                                    e.chaseSpd *= 1.18;
                                    e.patrolSpd *= 1.18;
                                }
                            });
                        }
                    } else if (it.kind === 'chart') {
                        run.chartsGot++;
                        const gain = Math.round(35 * run.mods.bpMult);
                        run.liveBP += gain;
                        if (window.SH_AUDIO) window.SH_AUDIO.playItemPickup();
                        spawnPopup(it.x, it.y, `📋 カルテ +${gain}BP`, '#fde047');
                    } else if (it.kind === 'battery') {
                        p.flashCharges = Math.min(3, p.flashCharges + 1);
                        if (window.SH_AUDIO) window.SH_AUDIO.playItemPickup();
                        spawnPopup(it.x, it.y, '⚡ 閃光チャージ+1!', '#38bdf8');
                    } else if (it.kind === 'heal') {
                        p.hp = Math.min(p.maxHp, p.hp + 1);
                        if (window.SH_AUDIO) window.SH_AUDIO.playItemPickup();
                        spawnPopup(it.x, it.y, '💉 ライフ+1♥', '#4ade80');
                    }
                }
            }

            // 3. Check Emergency Exit Escape!
            if (run.keysGot >= run.keysNeeded && Math.hypot(p.x - run.exitPos.x, p.y - run.exitPos.y) < 34) {
                if (run.isEndless) {
                    const floorBP = Math.round(run.stage.clearBP * run.mods.bpMult);
                    run.liveBP += floorBP;
                    if (window.SH_AUDIO) window.SH_AUDIO.playFanfare(true);
                    const nextF = run.endlessFloor + 1;
                    setupFloor(99, true, nextF, {
                        time: run.time,
                        chartsGot: run.chartsGot,
                        liveBP: run.liveBP,
                        hitsTaken: run.hitsTaken,
                        stunsLanded: run.stunsLanded,
                        bossStunned: run.bossStunned,
                        lockersUsed: run.lockersUsed,
                        closeLockerEscape: run.closeLockerEscape,
                        hp: Math.min(p.maxHp, p.hp + 1),
                        flashCharges: p.flashCharges
                    });
                    run.bannerText = `🏥 ${nextF}F 突入!! (+${floorBP} BP ＆ ♥+1回復!!)`;
                    run.bannerTimer = 3.0;
                    return;
                } else {
                    finishRun(true, '');
                    return;
                }
            }
        }

        // 4. Update Stalkers & Terrifying Ghost-Creature Boss 『這い怨霊・ヨミバイ』 AI!
        let minDist = 9999;
        let minBossDist = 9999;
        let anyChasing = false;

        for (let i = 0; i < run.stalkers.length; i++) {
            const e = run.stalkers[i];
            const dxP = p.x - e.x, dyP = p.y - e.y;
            const distP = Math.hypot(dxP, dyP);
            if (distP < minDist) minDist = distP;
            if (e.isBoss && distP < minBossDist) minBossDist = distP;

            // Fade ghost afterimages
            if (e.afterimages && e.afterimages.length) {
                for (let ai = e.afterimages.length - 1; ai >= 0; ai--) {
                    e.afterimages[ai].life -= dt;
                    if (e.afterimages[ai].life <= 0) e.afterimages.splice(ai, 1);
                }
            }

            // 404番ロッカー・ニアミスやり過ごしボーナス (Thrilling close-call reward!)
            if (p.hidingLocker && run.lockerNearMissCd <= 0 && distP < 122 && e.stunTimer <= 0) {
                run.lockerNearMissCd = 5.5;
                const bonus = Math.round((e.isBoss ? 55 : 35) * run.mods.bpMult);
                run.liveBP += bonus;
                p.stamina = 100;
                if (window.SH_AUDIO) window.SH_AUDIO.playNearMissBonus();
                spawnPopup(p.x, p.y - 30, `😱 やり過ごし!! +${bonus}BP & スタミナ全快!`, '#4ade80');
            }

            if (e.stunTimer > 0) {
                e.stunTimer = Math.max(0, e.stunTimer - dt);
                continue;
            }

            // Footstep / Crawling acoustic ripple visible through darkness when stalker is near!
            e.stepRippleCd -= dt;
            if (e.stepRippleCd <= 0 && distP < 440) {
                e.stepRippleCd = e.state === 'chase' ? 0.34 : 0.62;
                spawnRipple(e.x, e.y, e.isBoss ? '#dc2626' : e.color, e.isBoss ? 58 : 42, e.isBoss);
            }

            // YOMIBAI Terrifying Ghost-Creature Signature Behaviors:
            if (e.isBoss) {
                // (a) Unnatural Broken-Neck Twitching Snap!
                e.twitchTimer -= dt;
                if (e.twitchTimer <= 0) {
                    const isC = (e.state === 'chase' || e.awakened);
                    e.twitchTimer = isC ? (0.10 + Math.random() * 0.22) : (0.28 + Math.random() * 0.55);
                    const snapSide = (Math.random() < 0.5 ? -1 : 1);
                    e.neckTwitch = snapSide * (isC ? (0.45 + Math.random() * 0.72) : (0.25 + Math.random() * 0.50));
                }

                // (b) Eerie Ghostly Afterimage Trail during jerky crawl & lunge!
                e.afterimageCd -= dt;
                if (e.afterimageCd <= 0) {
                    e.afterimageCd = e.phaseLungeTimer > 0 ? 0.045 : (e.state === 'chase' ? 0.09 : 0.18);
                    e.afterimages.push({ x: e.x, y: e.y, twist: e.neckTwitch * 0.3, life: 0.38, maxLife: 0.38 });
                    if (e.afterimages.length > 7) e.afterimages.shift();
                }

                // (c) Wailing Ghost Shriek Sense (Replaces mechanical sensor!)
                e.shriekCd -= dt;
                if (e.shriekCd <= 0) {
                    e.shriekCd = e.awakened ? 8.0 : 11.2;
                    if (window.SH_AUDIO) window.SH_AUDIO.playGhostShriek();
                    run.effects.push({ kind: 'ghost_shriek', x: e.x, y: e.y, life: 0.75, maxLife: 0.75 });
                    if (!p.hidingLocker && !p.sneaking) {
                        e.state = 'investigate';
                        e.targetX = p.x; e.targetY = p.y;
                        spawnRipple(p.x, p.y, '#ef4444', 76, true);
                        run.bannerText = '👻 ヨミバイの怨念絶叫!! 気配を察知された!! 忍び足か404番へ!!';
                        run.bannerTimer = 2.4;
                    } else {
                        spawnPopup(p.x, p.y - 22, '🔇 息を殺して回避!!', '#4ade80');
                    }
                }

                // (d) Shadow-Melt Phase Lunge during chase (briefly melts into hair & surges!)
                if (e.phaseLungeCd > 0) e.phaseLungeCd -= dt;
                if (e.phaseLungeTimer > 0) e.phaseLungeTimer = Math.max(0, e.phaseLungeTimer - dt);
                if (e.state === 'chase' && e.phaseLungeCd <= 0 && distP > 105 && distP < 310) {
                    e.phaseLungeCd = e.awakened ? 5.2 : 7.0;
                    e.phaseLungeTimer = 0.65;
                    if (window.SH_AUDIO) window.SH_AUDIO.playPhaseCrawl();
                    spawnPopup(e.x, e.y - 42, '🕷️ ギギギ…急接近!!', '#ef4444');
                }
            }

            // Vision & Hearing Detection (cannot detect player safely hidden inside 404 locker!)
            let spotted = false;
            if (!p.hidingLocker) {
                const effRange = e.visionRange * (p.sneaking ? 0.74 : 1.0);
                if (distP < effRange && hasLineOfSight(run.grid, e.x, e.y, p.x, p.y)) {
                    const dirX = dxP / Math.max(1, distP), dirY = dyP / Math.max(1, distP);
                    const dot = dirX * Math.cos(e.lookAngle) + dirY * Math.sin(e.lookAngle);
                    if (dot >= e.visionCos || distP < 76) {
                        spotted = true;
                    }
                }
                // Noise hearing check (especially Matron!)
                if (!spotted && p.noiseRadius > 0 && distP < Math.min(e.hearRange, p.noiseRadius + 75)) {
                    if (e.state !== 'chase') {
                        e.state = 'investigate';
                        e.targetX = p.x; e.targetY = p.y;
                    }
                }
            }

            if (spotted) {
                if (e.state !== 'chase') {
                    if (e.isBoss) {
                        run.scareTimer = 0.34;
                        run.shake = Math.max(run.shake, 10);
                        if (window.SH_AUDIO) window.SH_AUDIO.playGhostSpot();
                        spawnPopup(e.x, e.y - 40, '👁️ ミツケタ……!!', '#ef4444');
                    } else {
                        if (window.SH_AUDIO) window.SH_AUDIO.playAlert();
                        spawnPopup(e.x, e.y - 36, '❗ 見つかった!!', '#ef4444');
                    }
                }
                e.state = 'chase';
                e.targetX = p.x; e.targetY = p.y;
                e.chaseTimer = e.isBoss ? 5.2 : 3.8;
            } else if (e.state === 'chase') {
                e.chaseTimer -= dt;
                if (e.chaseTimer <= 0) {
                    e.state = 'investigate';
                }
            }

            if (e.state === 'chase') anyChasing = true;

            // Stretcher straight-corridor Siren Dash!
            if (e.id === 'stretcher') {
                if (e.dashCd > 0) e.dashCd -= dt;
                if (e.dashWarnTimer > 0) {
                    e.dashWarnTimer -= dt;
                    if (e.dashWarnTimer <= 0) {
                        e.dashTimer = 0.62;
                        if (window.SH_AUDIO) window.SH_AUDIO.playSirenDash();
                    }
                    continue;
                }
                if (e.dashTimer > 0) {
                    e.dashTimer -= dt;
                    moveWithWallSlide(e, Math.cos(e.lookAngle) * e.dashSpd * dt, Math.sin(e.lookAngle) * e.dashSpd * dt, 16, run.grid);
                    if (!p.hidingLocker && Math.hypot(p.x - e.x, p.y - e.y) < 30) hurtPlayer(e.dmg, e.name);
                    continue;
                }
                if (spotted && e.dashCd <= 0 && distP > 110 && distP < 290) {
                    e.dashCd = 5.2;
                    e.dashWarnTimer = 0.50;
                    e.lookAngle = Math.atan2(dyP, dxP);
                    continue;
                }
            }

            // Pick Patrol Target when arrived
            if (e.state === 'patrol' && Math.hypot(e.targetX - e.x, e.targetY - e.y) < 28) {
                const nd = run.patrolNodes[Math.floor(Math.random() * run.patrolNodes.length)] || run.exitPos;
                e.targetX = nd.x; e.targetY = nd.y;
            } else if (e.state === 'investigate' && Math.hypot(e.targetX - e.x, e.targetY - e.y) < 28) {
                e.state = 'patrol';
                const nd = run.patrolNodes[Math.floor(Math.random() * run.patrolNodes.length)] || run.exitPos;
                e.targetX = nd.x; e.targetY = nd.y;
            }

            // BFS Grid Steering toward targetX/targetY (recomputed every 0.22s for silky 60fps!)
            e.pathTimer -= dt;
            if (e.pathTimer <= 0) {
                e.pathTimer = 0.22;
                const sc = Math.max(0, Math.min(run.cols - 1, Math.floor(e.x / T)));
                const sr = Math.max(0, Math.min(run.rows - 1, Math.floor(e.y / T)));
                const tc = Math.max(0, Math.min(run.cols - 1, Math.floor(e.targetX / T)));
                const tr = Math.max(0, Math.min(run.rows - 1, Math.floor(e.targetY / T)));
                const nxt = bfsNextTile(run.grid, sc, sr, tc, tr);
                if (nxt) {
                    e.nextStepX = (nxt.c + 0.5) * T;
                    e.nextStepY = (nxt.r + 0.5) * T;
                } else {
                    e.nextStepX = e.targetX;
                    e.nextStepY = e.targetY;
                }
            }

            const mx = (e.state === 'chase' && hasLineOfSight(run.grid, e.x, e.y, e.targetX, e.targetY)) ? e.targetX : e.nextStepX;
            const my = (e.state === 'chase' && hasLineOfSight(run.grid, e.x, e.y, e.targetX, e.targetY)) ? e.targetY : e.nextStepY;
            const dmx = mx - e.x, dmy = my - e.y;
            const dm = Math.hypot(dmx, dmy) || 1;
            let spd = (e.state === 'chase' ? e.chaseSpd : (e.state === 'investigate' ? e.patrolSpd * 1.18 : e.patrolSpd));
            if (e.isBoss) {
                // Creepy J-horror stutter-pause -> sudden spider-lurch cadence!
                const lurchPulse = 0.62 + 0.72 * Math.pow(Math.max(0, Math.sin(run.time * (e.state === 'chase' ? 6.8 : 3.6) + e.seed)), 1.6);
                spd *= lurchPulse;
                if (e.phaseLungeTimer > 0) spd *= 1.42;
            }
            moveWithWallSlide(e, (dmx / dm) * spd * dt, (dmy / dm) * spd * dt, 15, run.grid);

            // Smoothly rotate facing & boss sweeping searchlight!
            const desiredAng = Math.atan2(dmy, dmx);
            let diffA = desiredAng - e.lookAngle;
            while (diffA > Math.PI) diffA -= Math.PI * 2;
            while (diffA < -Math.PI) diffA += Math.PI * 2;
            e.lookAngle += diffA * Math.min(1, dt * 6.5);
            if (e.isBoss && e.state === 'patrol') {
                e.lookAngle += Math.sin(run.time * 2.2) * dt * 1.1; // Sweeping crimson lantern!
            }
            if (Math.abs(dmx) > 4) e.facing = dmx >= 0 ? 1 : -1;

            // Contact catch check!
            if (!p.hidingLocker && Math.hypot(p.x - e.x, p.y - e.y) < (e.isBoss ? 32 : 28)) {
                if (e.isBoss && p.invuln <= 0) run.scareTimer = 0.36;
                hurtPlayer(e.dmg, e.name);
            }
        }

        // Compute boss proximity (0..1) for eerie paranormal flashlight flicker!
        run.bossProximity = Math.max(0, Math.min(1, 1 - (minBossDist - 85) / 275));

        // 5. Heartbeat Proximity Audio & Tension Vignette
        const proxT = Math.max(0, Math.min(1, 1 - (minDist - 70) / 300));
        run.tension = anyChasing ? Math.max(0.75, proxT) : proxT;
        if (window.SH_AUDIO) window.SH_AUDIO.setTension(run.tension);

        if (run.tension > 0.18) {
            run.heartbeatCd -= dt;
            if (run.heartbeatCd <= 0) {
                run.heartbeatCd = Math.max(0.36, 1.05 - run.tension * 0.65);
                if (window.SH_AUDIO) window.SH_AUDIO.playHeartbeat(run.tension);
            }
        }

        // 6. Step Ripples, Effects & Popups
        for (let i = run.ripples.length - 1; i >= 0; i--) {
            run.ripples[i].life -= dt;
            if (run.ripples[i].life <= 0) run.ripples.splice(i, 1);
        }
        for (let i = run.effects.length - 1; i >= 0; i--) {
            run.effects[i].life -= dt;
            if (run.effects[i].life <= 0) run.effects.splice(i, 1);
        }
        for (let i = run.popups.length - 1; i >= 0; i--) {
            const pp = run.popups[i];
            pp.life -= dt; pp.y += pp.vy * dt;
            if (pp.life <= 0) run.popups.splice(i, 1);
        }

        updatePlayHud();
    }

    // =========================================================================
    // 7. Finish Run, Save Stats, Award BP & Unlock 14 Titles!
    // =========================================================================
    function finishRun(won, failReason) {
        if (!run || run.finished) return;
        run.finished = true;
        appState = 'result';
        run.joy.active = false;
        joyPointerId = null;
        sprintBtnHeld = false;
        if (window.SH_AUDIO) {
            window.SH_AUDIO.stopAmbience();
            window.SH_AUDIO.playFanfare(won || (run.isEndless && run.endlessFloor > 1));
        }

        const st = run.stage;
        const floorsCleared = run.isEndless ? Math.max(0, run.endlessFloor - 1) : (won ? 1 : 0);
        const clearBP = (!run.isEndless && won) ? Math.round(st.clearBP * run.mods.bpMult) : 0;
        const noDmgBP = (!run.isEndless && won && run.hitsTaken === 0) ? Math.round(120 * run.mods.bpMult) : 0;
        const keyBP = Math.round(run.keysGot * 22 * run.mods.bpMult);
        const earnedBP = run.liveBP + clearBP + noDmgBP + keyBP;

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalLockers = (saveData.totalLockers || 0) + run.lockersUsed;
        saveData.totalStuns = (saveData.totalStuns || 0) + run.stunsLanded;
        saveData.totalCharts = (saveData.totalCharts || 0) + run.chartsGot;

        if (run.isEndless) {
            if (floorsCleared > (saveData.endlessBestFloor || 0)) saveData.endlessBestFloor = floorsCleared;
        } else if (won && run.stageIdx >= 0 && run.stageIdx < 3) {
            saveData.clearedStages[run.stageIdx] = true;
            const sec = Math.max(1, Math.round(run.time));
            if (!saveData.bestTimes[run.stageIdx] || sec < saveData.bestTimes[run.stageIdx]) {
                saveData.bestTimes[run.stageIdx] = sec;
            }
        }
        persistSave();

        const newTitles = [];
        if (!run.isEndless && won) {
            unlockTitleIfNew('first_escape', newTitles);
            if (run.stageIdx === 1) unlockTitleIfNew('stage2_clear', newTitles);
            if (run.stageIdx === 2) unlockTitleIfNew('stage3_clear', newTitles);
            if (saveData.clearedStages.every(Boolean)) unlockTitleIfNew('all3_clear', newTitles);
            if (run.hitsTaken === 0) unlockTitleIfNew('no_damage', newTitles);
            if (run.time <= 75) unlockTitleIfNew('speed_escape', newTitles);
        }
        if (saveData.totalLockers >= 5) unlockTitleIfNew('locker_5', newTitles);
        if (run.closeLockerEscape) unlockTitleIfNew('locker_close', newTitles);
        if (saveData.totalStuns >= 10) unlockTitleIfNew('stun_10', newTitles);
        if (run.bossStunned) unlockTitleIfNew('stun_boss', newTitles);
        if (saveData.totalCharts >= 25) unlockTitleIfNew('charts_25', newTitles);
        if (run.isEndless && floorsCleared >= 3) unlockTitleIfNew('endless_3f', newTitles);
        if (run.isEndless && floorsCleared >= 6) unlockTitleIfNew('endless_6f', newTitles);

        const titleBonus = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGain = earnedBP + titleBonus;
        const mm = Math.floor(run.time / 60), ss = Math.floor(run.time % 60).toString().padStart(2, '0');

        document.getElementById('res-kicker').textContent = run.isEndless
            ? `♾️ ENDLESS NIGHT SHIFT — 到達 ${run.endlessFloor}F`
            : `${st.icon} STAGE ${st.num}：${st.name}`;
        document.getElementById('res-title').textContent = run.isEndless
            ? `🏥 深夜回診 ${floorsCleared}フロア突破!!`
            : (won ? '🔓 深夜病棟から完全脱出!!' : `💀 ${failReason || '捕まってしまった…'}`);

        const ban = document.getElementById('res-bp-banner');
        ban.className = `res-banner ${(won || floorsCleared > 0) ? 'win' : 'lose'}`;
        ban.innerHTML = `💰 獲得夜勤手当：<b>+${totalGain.toLocaleString()} BP</b>（本編へ即加算！）`;

        document.getElementById('res-stats-grid').innerHTML = `
            <div class="rs-box"><span>脱出タイム</span><b>${mm}:${ss}</b></div>
            <div class="rs-box"><span>回収した鍵</span><b>${run.keysGot}/${run.keysNeeded}</b></div>
            <div class="rs-box"><span>被弾回数</span><b>${run.hitsTaken}回</b></div>
            <div class="rs-box"><span>404隠れ</span><b>${run.lockersUsed}回</b></div>
            <div class="rs-box"><span>閃光スタン</span><b>${run.stunsLanded}体</b></div>
            <div class="rs-box"><span>BPカルテ</span><b>${run.chartsGot}枚</b></div>
        `;

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:5px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }
        document.getElementById('result-overlay').classList.remove('hidden');
        refreshTopHud();
    }

    // =========================================================================
    // 8. Memoized HUD + Adaptive Mobile Zoom + Multi-Touch Controls
    // =========================================================================
    function computeViewZoom(sw, sh) {
        const base = Math.min(1.0, Math.max(0.58, Math.min(sw / 640, sh / 520)));
        const modeId = (saveData && saveData.zoomMode) || 'wide';
        const modeObj = ZOOM_MODES.find((m) => m.id === modeId) || ZOOM_MODES[0];
        return Math.max(0.48, Math.min(1.05, base * modeObj.mult));
    }

    function applyPadSideUI() {
        const isLeft = !!(saveData && saveData.padSide === 'left');
        const wrap = document.getElementById('ward-wrap');
        if (wrap) wrap.classList.toggle('pad-left', isLeft);
        const btn = document.getElementById('btn-pad-side');
        if (btn) btn.textContent = isLeft ? '⇄ ボタン位置：左側' : '⇄ ボタン位置：右側';
    }

    function refreshZoomBtnUI() {
        const b = document.getElementById('btn-zoom-mode');
        if (!b) return;
        const modeId = (saveData && saveData.zoomMode) || 'wide';
        const modeObj = ZOOM_MODES.find((m) => m.id === modeId) || ZOOM_MODES[0];
        b.textContent = modeObj.label;
    }

    function updatePlayHud() {
        if (!run) return;
        const p = run.player;
        const nearLk = !!findNearestLocker(68);
        const mm = Math.floor(run.time / 60), ss = Math.floor(run.time % 60).toString().padStart(2, '0');
        const hKey = `${p.hp}/${p.maxHp}|${run.keysGot}/${run.keysNeeded}|${mm}:${ss}|${Math.floor(p.stamina/5)}|${run.endlessFloor}`;
        if (hKey !== lastHudKey) {
            lastHudKey = hKey;
            const hpEl = document.getElementById('hud-hp');
            if (hpEl) hpEl.textContent = '♥'.repeat(p.hp) + '♡'.repeat(Math.max(0, p.maxHp - p.hp));
            const kEl = document.getElementById('hud-keys');
            if (kEl) {
                kEl.textContent = run.keysGot >= run.keysNeeded ? '🔓 非常口へ!!' : `🔑 ${run.keysGot}/${run.keysNeeded}`;
                kEl.style.color = run.keysGot >= run.keysNeeded ? '#4ade80' : '#fde047';
            }
            const tEl = document.getElementById('hud-time');
            if (tEl) tEl.textContent = run.isEndless ? `♾️${run.endlessFloor}F ${mm}:${ss}` : `⏱ ${mm}:${ss}`;
            const stFill = document.getElementById('stam-fill');
            if (stFill) stFill.style.width = `${Math.round(p.stamina)}%`;
        }

        // Fade idle joystick guide ring when thumb is dragging or hiding inside 404 locker
        const jHint = document.getElementById('joy-hint-pad');
        if (jHint) jHint.classList.toggle('faded', !!(run.joy.active || p.hidingLocker));

        // Floating Arc Action Buttons memoized state (never thrashes DOM mid-tap!)
        const aKey = `${p.sneaking}|${!!p.hidingLocker}|${nearLk}|${p.flashCharges}|${p.flashCd > 0 ? 1 : 0}`;
        if (aKey !== lastActionKey) {
            lastActionKey = aKey;
            const snBtn = document.getElementById('btn-sneak');
            const snLbl = document.getElementById('lbl-sneak');
            if (snBtn) snBtn.classList.toggle('on', p.sneaking);
            if (snLbl) snLbl.textContent = p.sneaking ? '忍びON' : '忍び足';

            const flBtn = document.getElementById('btn-flash');
            const flBadge = document.getElementById('badge-flash');
            if (flBtn) flBtn.disabled = (p.flashCharges <= 0 || p.flashCd > 0 || !!p.hidingLocker);
            if (flBadge) flBadge.textContent = String(p.flashCharges);

            const lkBtn = document.getElementById('btn-hide');
            const lkLbl = document.getElementById('lbl-hide');
            if (lkBtn) {
                if (p.hidingLocker) {
                    lkBtn.disabled = false;
                    lkBtn.className = 'fab-btn hide-out';
                    if (lkLbl) lkLbl.textContent = '出る!!';
                } else if (nearLk) {
                    lkBtn.disabled = false;
                    lkBtn.className = 'fab-btn hide-ready';
                    if (lkLbl) lkLbl.textContent = '隠れる!!';
                } else {
                    lkBtn.disabled = true;
                    lkBtn.className = 'fab-btn';
                    if (lkLbl) lkLbl.textContent = '404';
                }
            }
        }
    }

    function syncPlayCanvas() {
        const cv = document.getElementById('wardCanvas');
        const wrap = document.getElementById('ward-wrap');
        if (!cv || !wrap) return false;
        const sw = Math.floor(wrap.clientWidth), sh = Math.floor(wrap.clientHeight);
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
        const cv = document.getElementById('wardCanvas');
        if (cv) {
            const startJoy = (id, cx, cy) => {
                if (!run || appState !== 'playing' || joyPointerId !== null) return;
                const rect = cv.getBoundingClientRect();
                const lx = cx - rect.left, ly = cy - rect.top;
                joyPointerId = id;
                run.joy.active = true;
                run.joy.ox = lx; run.joy.oy = ly; run.joy.kx = lx; run.joy.ky = ly;
                run.joy.dx = 0; run.joy.dy = 0;
            };
            const moveJoy = (id, cx, cy) => {
                if (!run || joyPointerId !== id || !run.joy.active) return;
                const rect = cv.getBoundingClientRect();
                const lx = cx - rect.left, ly = cy - rect.top;
                const vx = lx - run.joy.ox, vy = ly - run.joy.oy;
                const d = Math.hypot(vx, vy);
                const maxR = run.joy.maxR;
                if (d > 0) {
                    const cl = Math.min(d, maxR);
                    run.joy.kx = run.joy.ox + (vx / d) * cl;
                    run.joy.ky = run.joy.oy + (vy / d) * cl;
                    run.joy.dx = (vx / d) * (cl / maxR);
                    run.joy.dy = (vy / d) * (cl / maxR);
                }
            };
            const endJoy = (id) => {
                if (joyPointerId !== id) return;
                joyPointerId = null;
                if (run && run.joy) { run.joy.active = false; run.joy.dx = 0; run.joy.dy = 0; }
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
            const onTEnd = (e) => { for (let i = 0; i < e.changedTouches.length; i++) endJoy(`t_${e.changedTouches[i].identifier}`); };
            cv.addEventListener('touchend', onTEnd, { passive: true });
            cv.addEventListener('touchcancel', onTEnd, { passive: true });

            cv.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch') return;
                e.preventDefault();
                try { cv.setPointerCapture(e.pointerId); } catch (_) {}
                startJoy(`p_${e.pointerId}`, e.clientX, e.clientY);
            });
            cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') moveJoy(`p_${e.pointerId}`, e.clientX, e.clientY); });
            const onPEnd = (e) => { if (e.pointerType !== 'touch') endJoy(`p_${e.pointerId}`); };
            cv.addEventListener('pointerup', onPEnd);
            cv.addEventListener('pointercancel', onPEnd);
        }

        // Multi-touch instant action pads (work simultaneously with left-thumb joystick!)
        const bindTap = (id, fn) => {
            const el = document.getElementById(id);
            if (!el) return;
            let lastT = 0;
            el.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); lastT = performance.now(); fn(); }, { passive: false });
            el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || performance.now() - lastT < 500) return; e.stopPropagation(); e.preventDefault(); fn(); });
        };
        bindTap('btn-sneak', () => { if (run && appState === 'playing') { run.player.sneaking = !run.player.sneaking; if (window.SH_AUDIO) window.SH_AUDIO.playClick(680); updatePlayHud(); } });
        bindTap('btn-flash', () => triggerFlashbang());
        bindTap('btn-hide',  () => toggleLockerHide());

        // Bulletproof Multi-Touch Sprint Hold Button (tracks its own touch identifier!)
        const spBtn = document.getElementById('btn-sprint');
        if (spBtn) {
            const setSp = (on) => {
                sprintBtnHeld = on;
                spBtn.classList.toggle('on', on);
                if (on && run && run.player) {
                    run.player.sneaking = false;
                    updatePlayHud();
                }
            };
            spBtn.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                if (e.cancelable) e.preventDefault();
                if (e.changedTouches && e.changedTouches[0]) {
                    sprintTouchId = e.changedTouches[0].identifier;
                }
                setSp(true);
            }, { passive: false });
            const endSpTouch = (e) => {
                e.stopPropagation();
                if (!e.changedTouches) { sprintTouchId = null; setSp(false); return; }
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (sprintTouchId === null || e.changedTouches[i].identifier === sprintTouchId) {
                        sprintTouchId = null;
                        setSp(false);
                        break;
                    }
                }
            };
            spBtn.addEventListener('touchend', endSpTouch, { passive: true });
            spBtn.addEventListener('touchcancel', endSpTouch, { passive: true });
            spBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); setSp(true); });
            window.addEventListener('mouseup', () => { if (sprintTouchId === null) setSp(false); });
        }

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && (appState === 'playing' || appState === 'paused')) { e.preventDefault(); window.SH_APP.togglePause(); return; }
            if (appState !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            heldKeys.add(e.code);
            if (e.code === 'KeyE') toggleLockerHide();
            if (e.code === 'Space') triggerFlashbang();
            if (e.code === 'KeyC') { if (run) { run.player.sneaking = !run.player.sneaking; updatePlayHud(); } }
        });
        window.addEventListener('keyup', (e) => heldKeys.delete(e.code));
        window.addEventListener('blur', () => {
            heldKeys.clear(); sprintBtnHeld = false; joyPointerId = null;
            if (run && run.joy) { run.joy.active = false; run.joy.dx = 0; run.joy.dy = 0; }
        });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'paused' || appState === 'result') && run) {
            if (appState === 'playing') stepRun(dt);
            const cv = document.getElementById('wardCanvas');
            if (cv && syncPlayCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) window.SH_RENDER.render(ctx, canvasCssW, canvasCssH, run, canvasDpr, viewZoom);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 9. Public App Controls (`window.SH_APP`)
    // =========================================================================
    window.SH_APP = {
        setTab(t) { activeTab = t; if (window.SH_AUDIO) window.SH_AUDIO.playClick(740); renderMenu(); },
        startStage(idx) { setupFloor(idx, false, 1, null); },
        startEndless()  { setupFloor(99, true, 1, null); },
        retryRun() {
            if (!run) return;
            if (run.isEndless) setupFloor(99, true, 1, null);
            else setupFloor(run.stageIdx, false, 1, null);
        },
        togglePadSide() {
            if (!saveData) return;
            saveData.padSide = (saveData.padSide === 'left') ? 'right' : 'left';
            persistSave();
            applyPadSideUI();
            if (window.SH_AUDIO) window.SH_AUDIO.playClick(820);
        },
        cycleZoomMode() {
            const cur = (saveData && saveData.zoomMode) || 'wide';
            const idx = ZOOM_MODES.findIndex((m) => m.id === cur);
            const nxt = ZOOM_MODES[(idx + 1) % ZOOM_MODES.length];
            if (saveData) { saveData.zoomMode = nxt.id; persistSave(); }
            viewZoom = computeViewZoom(canvasCssW, canvasCssH);
            refreshZoomBtnUI();
            if (window.SH_AUDIO) window.SH_AUDIO.playClick(820);
        },
        togglePause() {
            if (!run) return;
            if (appState === 'playing') {
                appState = 'paused';
                run.joy.active = false; joyPointerId = null; sprintBtnHeld = false; heldKeys.clear();
                document.getElementById('pause-overlay').classList.remove('hidden');
            } else if (appState === 'paused') {
                appState = 'playing';
                lastTs = performance.now();
                document.getElementById('pause-overlay').classList.add('hidden');
            }
        },
        returnToMenu() {
            if (window.SH_AUDIO) window.SH_AUDIO.stopAmbience();
            appState = 'menu';
            run = null;
            sprintBtnHeld = false; sprintTouchId = null;
            document.body.classList.remove('in-play');
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            renderMenu();
        },
        buyUpgrade(uid) {
            const u = window.SH_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (window.SH_AUDIO) window.SH_AUDIO.playFanfare(true);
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
            if (window.SH_AUDIO) window.SH_AUDIO.playClick(860);
            renderMenu();
        },
        toggleMute() {
            if (!window.SH_AUDIO) return;
            const m = window.SH_AUDIO.toggleMute();
            const txt = m ? '🔇 音OFF' : '🔊 音ON';
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = txt;
            const pb = document.getElementById('btn-pause-mute');
            if (pb) pb.textContent = txt;
        },
        goHub()  { if (window.SH_AUDIO) window.SH_AUDIO.stopAmbience(); window.location.href = '../hub.html'; },
        goMain() { if (window.SH_AUDIO) window.SH_AUDIO.stopAmbience(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isSayuriUnlocked()) {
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
