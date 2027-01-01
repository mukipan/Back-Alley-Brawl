// ============================================================================
// 観測者グレイの星屑サバイバー — メインエンジン・育成ラボ・2操作切替・宝箱＆ボス (v1)
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const GRAY_SAVE_KEY = 'back_alley_gray_survivor_save_v1';

    let saveData = null;
    const GRAY_CHAR_ID = 'zeta00';
    let appState = 'menu'; // 'menu' | 'playing' | 'result'
    let activeTab = 'play'; // 'play' | 'lab' | 'titles'
    let selectedMode = 'mission';
    let play = null;
    let lastTs = 0;
    let canvasW = 480, canvasH = 720;
    const keys = {};

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function loadMainSave() {
        try { const raw = localStorage.getItem(MAIN_SAVE_KEY); if (raw) return JSON.parse(raw); } catch (_) {}
        return null;
    }

    function isGrayUnlocked() {
        try { if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true; } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked[GRAY_CHAR_ID]) ||
            (ms.challengeUnlocked && ms.challengeUnlocked[GRAY_CHAR_ID])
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

    function loadSave() {
        const def = {
            dust: 0,
            missionClears: 0,
            bestEndlessSec: 0,
            bestKills: 0,
            totalKills: 0,
            totalCameoKills: 0,
            totalPlays: 0,
            controlMode: 'stick', // 'stick' (追従仮想スティック) | 'follow' (指先追従)
            showMinimap: true,
            lab: { atk: 0, hp: 0, spd: 0, pickup: 0, reroll: 0, xp: 0 },
            titles: {}
        };
        try {
            const raw = localStorage.getItem(GRAY_SAVE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                const m = Object.assign({}, def, p);
                m.lab = Object.assign({}, def.lab, p.lab || {});
                m.titles = Object.assign({}, p.titles || {});
                if (m.controlMode !== 'follow') m.controlMode = 'stick';
                if (typeof m.showMinimap !== 'boolean') m.showMinimap = true;
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        try { localStorage.setItem(GRAY_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getAffordableLabCount() {
        if (!saveData) return 0;
        let cnt = 0;
        for (const u of window.GS_DATA.LAB_UPGRADES) {
            const lv = saveData.lab[u.id] || 0;
            if (lv < u.maxLv && saveData.dust >= u.baseCost + lv * u.stepCost) cnt++;
        }
        return cnt;
    }

    function getObserverRankInfo() {
        const totalLv = Object.values(saveData.lab || {}).reduce((s, v) => s + (v || 0), 0);
        const ranks = window.GS_DATA.OBSERVER_RANKS;
        let cur = ranks[0];
        for (const r of ranks) { if (totalLv >= r.minLv) cur = r; }
        return { totalLv, maxLv: 28, ...cur };
    }

    function refreshBpDisplay() {
        const bp = getBP().toLocaleString();
        const el1 = document.getElementById('menu-bp-val');
        const el2 = document.getElementById('menu-dust-val');
        if (el1) el1.textContent = `💰 ${bp} BP`;
        if (el2 && saveData) el2.textContent = `✨ ダスト ${saveData.dust.toLocaleString()}`;
    }

    // Tuned XP Curve for rich 3-minute build progression (Lv.23-29 by 3:00!)
    function xpNeededFor(lv) {
        return Math.round(8 + (lv - 1) * 7.5 + Math.pow(lv - 1, 1.48) * 2.2);
    }

    function recalcPlayerStats() {
        if (!play) return;
        const p = play.player, lab = saveData.lab, pas = play.passives;
        const oldMax = p.maxHp;
        p.maxHp = 110 + (lab.hp || 0) * 28 + (pas.regen || 0) * 22;
        if (p.maxHp > oldMax) p.hp += (p.maxHp - oldMax);
        p.hp = Math.min(p.maxHp, p.hp);

        const stoneBoost = (play.stoneBoostTimer || 0) > 0 ? 1.28 : 1.0;
        p.dmgMult = (1 + (lab.atk || 0) * 0.12) * (1 + (pas.core || 0) * 0.16) * stoneBoost;
        p.cdMult  = Math.max(0.36, Math.pow(0.88, pas.accel || 0));
        p.areaMult = 1 + (pas.lens || 0) * 0.16;
        p.speed   = 176 * (1 + (lab.spd || 0) * 0.06) * (1 + (pas.reactor || 0) * 0.09);
        p.pickupR = 64 * (1 + (lab.pickup || 0) * 0.24) * (1 + (pas.magnet || 0) * 0.30);
        p.regenPerSec = (pas.regen || 0) * 0.7;
        p.warpChargeMult = 1 + (pas.reactor || 0) * 0.18;
        p.xpMult = 1 + (lab.xp || 0) * 0.14;
    }

    function syncCanvasSize() {
        const cv = document.getElementById('game-canvas');
        if (!cv) return;
        const rect = cv.getBoundingClientRect();
        const w = Math.max(260, Math.floor(rect.width));
        const h = Math.max(240, Math.floor(rect.height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvasW = w; canvasH = h;
        if (cv.width !== Math.floor(w * dpr) || cv.height !== Math.floor(h * dpr)) {
            cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
        }
        cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function syncControlModeLabels() {
        const fullTxt  = saveData.controlMode === 'follow' ? '👆 指先追従' : '🕹️ 追従スティック';
        const shortTxt = saveData.controlMode === 'follow' ? '👆追' : '🕹️棒';
        document.querySelectorAll('.ctrl-mode-btn').forEach((b) => {
            b.textContent = b.dataset.compact === '1' ? shortTxt : fullTxt;
        });
    }

    function startGameplay(modeId) {
        const D = window.GS_DATA;
        selectedMode = modeId || selectedMode || 'mission';
        const modeObj = D.MODES.find((m) => m.id === selectedMode) || D.MODES[0];

        window.GS_AUDIO.init();
        window.GS_AUDIO.setBossMode(false);
        window.GS_AUDIO.startBgm();

        play = {
            mode: modeObj,
            grayCharId: GRAY_CHAR_ID,
            controlMode: saveData.controlMode,
            subModal: null,
            ended: false,
            victory: false,
            elapsed: 0,
            noDmgStreak: 0,
            maxNoDmgStreak: 0,
            showMinimap: saveData.showMinimap !== false,
            stoneBoostTimer: 0,
            powerStoneTimer: 11,
            player: {
                x: 0, y: 0, r: 16, facing: 1, moveAngle: 0,
                hp: 110, maxHp: 110,
                dmgMult: 1, cdMult: 1, areaMult: 1, speed: 176, pickupR: 64,
                regenPerSec: 0, warpChargeMult: 1, xpMult: 1,
                hurtTimer: 0, invulnTimer: 0
            },
            camX: 0, camY: 0,
            level: 1, xp: 0, xpNeed: xpNeededFor(1),
            pendingLevels: 0,
            rerollsLeft: 3 + (saveData.lab.reroll || 0),
            currentLevelChoices: [],
            warpGauge: 40, warpFlash: 0,
            weapons: { plasma: 1 },
            passives: {},
            weaponCds: { plasma: 0.2, drone: 0, tesla: 0.4, blackhole: 1.0, meteor: 0.8, abduct: 0.5 },
            enemies: [], activeBoss: null, bossIntro: null,
            projectiles: [], enemyBullets: [], drones: [], lightnings: [],
            blackholes: [], meteors: [], abductWaves: [],
            gems: [], powerStones: [], chests: [], particles: [], dmgTexts: [],
            kills: 0, cameoKillsInRun: 0,
            midBossDefeated: false, finalBossDefeated: false, zenonDefeated: false, jackpot5Hit: false,
            midBossSpawned: false, finalBossSpawned: false, nextEndlessBossAt: 180,
            spawnTimer: 0.3, eliteTimer: 44, shake: 0,
            joy: { active: false, id: null, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0 },
            chestState: null
        };

        recalcPlayerStats();
        play.player.hp = play.player.maxHp;
        spawnPowerStone(true);
        spawnPowerStone(true);

        appState = 'playing';
        document.getElementById('menu-screen').classList.add('hidden');
        document.getElementById('play-screen').classList.remove('hidden');
        document.getElementById('btn-warp-skill').classList.remove('hidden');
        document.getElementById('levelup-overlay').classList.add('hidden');
        document.getElementById('chest-overlay').classList.add('hidden');
        document.getElementById('boss-intro-banner').classList.add('hidden');
        document.getElementById('boss-hp-wrap').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        syncControlModeLabels();
        const mBtn = document.getElementById('btn-map-toggle');
        if (mBtn) mBtn.textContent = play.showMinimap ? '🗺️ON' : '🗺️OFF';
        syncCanvasSize();
        requestAnimationFrame(syncCanvasSize);
        updatePlayHud();
    }

    function addParticles(x, y, color, count, ringR) {
        if (!play) return;
        if (ringR) play.particles.push({ x, y, color, ring: true, r0: ringR * 0.3, rGrow: ringR * 1.1, life: 0.28, maxLife: 0.28 });
        const cap = Math.min(count, Math.max(0, 140 - play.particles.length));
        for (let i = 0; i < cap; i++) {
            const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 170;
            play.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 2.5 + Math.random() * 3.5, color, life: 0.32 + Math.random() * 0.22, maxLife: 0.54 });
        }
    }

    function addDmgText(x, y, text, color, size) {
        if (!play || play.dmgTexts.length > 42) return;
        play.dmgTexts.push({ x, y, text, color: color || '#fff', size: size || 13, life: 0.58, maxLife: 0.58 });
    }

    function damageTarget(target, rawDmg, isBoss, knockX, knockY) {
        if (!target || target.dead) return;
        const dmg = Math.max(1, Math.round(rawDmg * play.player.dmgMult));
        target.hp -= dmg;
        target.hitFlash = 0.09;
        if (!isBoss && (knockX || knockY)) { target.x += (knockX || 0); target.y += (knockY || 0); }
        if (isBoss || Math.random() < 0.36) {
            addDmgText(target.x + (Math.random() - 0.5) * 14, target.y - target.r * 0.6, String(dmg), isBoss ? '#fde047' : '#e0f2fe', isBoss ? 15 : 12);
        }
        if (target.hp <= 0) {
            target.dead = true;
            if (isBoss) onBossDefeated(target);
            else onEnemyDefeated(target);
        }
    }

    function onEnemyDefeated(e) {
        play.kills++;
        if (e.isCameo) play.cameoKillsInRun++;
        play.warpGauge = Math.min(100, play.warpGauge + (e.isElite ? 16 : 0.85) * play.player.warpChargeMult);
        addParticles(e.x, e.y, e.color, e.isElite ? 18 : 6, e.isElite ? e.r * 1.4 : 0);
        if (e.isElite) {
            window.GS_AUDIO.playExplosionSfx(true);
            play.chests.push({ x: e.x, y: e.y, isBossChest: false });
            addDmgText(e.x, e.y - 20, '🎁 宝箱ドロップ!!', '#fde047', 16);
        } else if (play.gems.length < 220) {
            play.gems.push({ x: e.x, y: e.y, xp: e.xp, seed: Math.random() * 10, sucked: false });
        }
        if (play.weapons.abduct >= 6 && Math.random() < 0.14) {
            play.player.hp = Math.min(play.player.maxHp, play.player.hp + 2);
        }
    }

    function spawnPowerStone(nearStart) {
        if (!play || play.powerStones.length >= 6) return;
        const ang = Math.random() * Math.PI * 2;
        const dist = nearStart ? (240 + Math.random() * 240) : (340 + Math.random() * 520);
        const r = Math.random();
        const kind = r < 0.42 ? 'blue' : (r < 0.74 ? 'purple' : 'gold');
        play.powerStones.push({
            x: play.player.x + Math.cos(ang) * dist,
            y: play.player.y + Math.sin(ang) * dist,
            kind,
            seed: Math.random() * 10
        });
    }

    function spawnEnemy(forceElite) {
        const D = window.GS_DATA, sec = play.elapsed;
        const scale = 1 + (sec / 60) * 0.58 + (sec > 180 ? ((sec - 180) / 60) * 0.75 : 0);

        let typeId = 'slime';
        if (Math.random() < 0.18 && sec >= 16) {
            const cameos = sec < 65 ? ['kinokobaa', 'unko'] : (sec < 120 ? ['kinokobaa', 'unko', 'error98'] : ['kinokobaa', 'unko', 'error98', 'locker404']);
            typeId = cameos[Math.floor(Math.random() * cameos.length)];
        } else {
            const pool = sec < 35 ? ['slime', 'ufo'] : (sec < 75 ? ['slime', 'ufo', 'jelly'] : (sec < 125 ? ['ufo', 'jelly', 'beetle', 'stalker'] : ['jelly', 'beetle', 'golem', 'stalker', 'ufo']));
            typeId = pool[Math.floor(Math.random() * pool.length)];
        }
        const spec = D.ENEMIES[typeId];
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.max(canvasW, canvasH) * 0.58 + 45;
        const isElite = !!forceElite;
        const hp = Math.round(spec.hp * scale * (isElite ? 7.2 : 1));

        play.enemies.push({
            typeId: spec.id, charId: spec.charId || null, isCameo: !!spec.isCameo,
            isElite, shooter: !!spec.shooter, shootCd: 1.6 + Math.random() * 1.4,
            x: play.player.x + Math.cos(ang) * dist, y: play.player.y + Math.sin(ang) * dist,
            r: spec.r * (isElite ? 1.38 : 1), hp, maxHp: hp,
            spd: spec.spd * (isElite ? 1.08 : (0.94 + Math.random() * 0.14)),
            dmg: spec.dmg * (isElite ? 1.35 : 1), xp: spec.xp * (isElite ? 5 : 1),
            color: spec.color, hitFlash: 0, seed: Math.random() * 10, dead: false
        });
    }

    function triggerBossIntro(bossKey, endlessScale) {
        const spec = window.GS_DATA.BOSSES[bossKey];
        if (!spec) return;
        const mult = endlessScale || 1.0;

        play.enemyBullets = [];
        play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0;
        for (const e of play.enemies) {
            const dx = e.x - play.player.x, dy = e.y - play.player.y, d = Math.hypot(dx, dy) || 1;
            if (d < 160) { e.x += (dx / d) * 140; e.y += (dy / d) * 140; }
        }

        const bossObj = {
            id: spec.id, kind: spec.kind, name: spec.name, shortName: spec.shortName,
            r: spec.r, hp: Math.round(spec.hp * mult), maxHp: Math.round(spec.hp * mult),
            spd: spec.spd, dmg: spec.dmg, bp: Math.round(spec.bp * mult), dust: Math.round(spec.dust * mult),
            color: spec.color, accent: spec.accent, guaranteedChest: spec.guaranteedChest,
            startX: play.player.x, startY: play.player.y - Math.max(240, canvasH * 0.55),
            targetX: play.player.x, targetY: play.player.y - Math.min(130, canvasH * 0.24),
            x: play.player.x, y: play.player.y - Math.max(240, canvasH * 0.55),
            atkTimer: 1.6, atkPhase: 0, dashVx: 0, dashVy: 0, dashTimer: 0, hitFlash: 0, dead: false
        };

        play.subModal = 'boss_intro';
        play.bossIntro = { spec, boss: bossObj, timer: 3.6, maxTimer: 3.6, appealPlayed: false };
        play.shake = 0.85;
        window.GS_AUDIO.setBossMode(true);
        window.GS_AUDIO.playWarningSirenSfx();

        // Hide warp button during boss intro so ZERO overlap with bottom banner!
        document.getElementById('btn-warp-skill').classList.add('hidden');
        const banner = document.getElementById('boss-intro-banner');
        document.getElementById('bi-threat').textContent = spec.threat;
        document.getElementById('bi-name').textContent = spec.name;
        document.getElementById('bi-title').textContent = spec.title;
        document.getElementById('bi-quote').textContent = spec.quote;
        document.getElementById('bi-sig').textContent = `必殺パターン：${spec.signature}`;
        banner.style.borderColor = spec.color;
        banner.classList.remove('hidden');
    }

    function finishBossIntro() {
        if (!play || !play.bossIntro) return;
        play.activeBoss = play.bossIntro.boss;
        play.bossIntro = null;
        play.subModal = null;
        play.player.invulnTimer = Math.max(play.player.invulnTimer, 1.0);
        document.getElementById('boss-intro-banner').classList.add('hidden');
        document.getElementById('btn-warp-skill').classList.remove('hidden');

        const wrap = document.getElementById('boss-hp-wrap');
        document.getElementById('boss-hp-name').textContent = `🚨 ${play.activeBoss.shortName}`;
        wrap.classList.remove('hidden');
        updateBossHpHud();
    }

    function updateBossHpHud() {
        if (!play || !play.activeBoss) return;
        const b = play.activeBoss;
        const pct = Math.max(0, (b.hp / b.maxHp) * 100);
        const fill = document.getElementById('boss-hp-fill'), txt = document.getElementById('boss-hp-txt'), nm = document.getElementById('boss-hp-name');
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
        if (nm) nm.textContent = pct <= 50 ? `💀🔥 ${b.shortName} [PHASE 2 暴走]` : `💀 ${b.shortName}`;
        if (txt) txt.textContent = `${Math.ceil(pct)}% (${Math.max(0, b.hp).toLocaleString()})`;
    }

    function onBossDefeated(boss) {
        window.GS_AUDIO.playExplosionSfx(true);
        window.GS_AUDIO.setBossMode(false);
        play.shake = 1.0;
        addParticles(boss.x, boss.y, boss.color, 36, boss.r * 2.2);
        addParticles(boss.x, boss.y, '#fde047', 24, boss.r * 1.4);
        addDmgText(boss.x, boss.y, `💥 ${boss.shortName} 撃破!!`, '#fde047', 20);
        play.enemyBullets = [];
        play.activeBoss = null;
        document.getElementById('boss-hp-wrap').classList.add('hidden');

        if (boss.id === 'mid') {
            play.midBossDefeated = true;
            play.chests.push({ x: boss.x, y: boss.y, isBossChest: true });
        } else if (boss.id === 'final') {
            play.finalBossDefeated = true;
            if (!play.mode.isEndless) {
                play.victory = true;
                play.player.invulnTimer = 5.0;
                // Dramatic victory shockwave clears remaining mobs so player can NEVER die during celebration!
                for (const e of play.enemies) {
                    if (!e.dead) { e.dead = true; addParticles(e.x, e.y, e.color, 4, 0); }
                }
                play.enemies = [];
                const runRef = play;
                setTimeout(() => { if (play === runRef && !play.ended) finishRun(true); }, 700);
            } else {
                play.chests.push({ x: boss.x, y: boss.y, isBossChest: true });
            }
        } else if (boss.id === 'zenon') {
            play.zenonDefeated = true;
            play.chests.push({ x: boss.x, y: boss.y, isBossChest: true });
        }
    }

    function findNearestEnemy(maxDist) {
        let best = null, bestD = maxDist || 540;
        if (play.activeBoss && !play.activeBoss.dead) {
            const db = Math.hypot(play.activeBoss.x - play.player.x, play.activeBoss.y - play.player.y);
            if (db < bestD) { best = play.activeBoss; bestD = db; }
        }
        for (const e of play.enemies) {
            if (e.dead) continue;
            const d = Math.hypot(e.x - play.player.x, e.y - play.player.y);
            if (d < bestD) { best = e; bestD = d; }
        }
        return best;
    }

    function updateWeapons(dt) {
        const p = play.player, ws = play.weapons;

        if (ws.plasma) {
            const lv = ws.plasma, evo = lv >= 6;
            play.weaponCds.plasma -= dt;
            if (play.weaponCds.plasma <= 0) {
                const target = findNearestEnemy(560);
                const baseAng = target ? Math.atan2(target.y - p.y, target.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
                const shots = (evo || lv >= 5) ? 4 : (lv >= 4 ? 3 : (lv >= 2 ? 2 : 1));
                const dmg = evo ? 58 : (16 + lv * 7), pierce = evo ? 5 : (lv >= 5 ? 2 : 1), spd = evo ? 680 : (460 + lv * 22);
                const spread = evo ? 0.11 : 0.16;
                for (let s = 0; s < shots; s++) {
                    const ang = baseAng + (s - (shots - 1) * 0.5) * spread;
                    play.projectiles.push({
                        x: p.x, y: p.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                        r: (evo ? 10 : 6) * p.areaMult, dmg, pierce, isEvo: evo, life: 1.35, hitSet: new Set()
                    });
                }
                window.GS_AUDIO.playLaserSfx(evo);
                play.weaponCds.plasma = (evo ? 0.25 : Math.max(0.36, 0.58 - lv * 0.035)) * p.cdMult;
            }
        }

        play.drones = [];
        if (ws.drone) {
            const lv = ws.drone, evo = lv >= 6;
            const cnt = evo ? 6 : Math.min(5, lv + 1), orbitR = (evo ? 86 : (62 + lv * 5)) * p.areaMult;
            const rotSpd = evo ? 5.6 : (2.9 + lv * 0.35), dmg = evo ? 38 : (14 + lv * 5), drR = (evo ? 15 : 11) * p.areaMult;
            for (let k = 0; k < cnt; k++) {
                const a = play.elapsed * rotSpd + (k / cnt) * Math.PI * 2;
                const dx = p.x + Math.cos(a) * orbitR, dy = p.y + Math.sin(a) * orbitR;
                play.drones.push({ x: dx, y: dy, r: drR, isEvo: evo });
                for (const e of play.enemies) {
                    if (e.dead || (e.droneCd && e.droneCd > 0)) continue;
                    if (Math.hypot(e.x - dx, e.y - dy) < e.r + drR) {
                        e.droneCd = evo ? 0.16 : 0.26;
                        const ang = Math.atan2(e.y - p.y, e.x - p.x);
                        damageTarget(e, dmg, false, Math.cos(ang) * 14, Math.sin(ang) * 14);
                    }
                }
                if (play.activeBoss && !play.activeBoss.dead && !(play.activeBoss.droneCd > 0)) {
                    const b = play.activeBoss;
                    if (Math.hypot(b.x - dx, b.y - dy) < b.r + drR) { b.droneCd = evo ? 0.18 : 0.28; damageTarget(b, dmg, true, 0, 0); }
                }
            }
        }

        if (ws.tesla) {
            const lv = ws.tesla, evo = lv >= 6;
            play.weaponCds.tesla -= dt;
            if (play.weaponCds.tesla <= 0) {
                const inRange = play.enemies.filter((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 340);
                if (play.activeBoss && !play.activeBoss.dead && Math.hypot(play.activeBoss.x - p.x, play.activeBoss.y - p.y) < 420) inRange.push(play.activeBoss);
                if (inRange.length) {
                    const strikes = evo ? 7 : Math.min(5, lv + 1), dmg = evo ? 82 : (28 + lv * 10);
                    for (let k = 0; k < Math.min(strikes, inRange.length); k++) {
                        const tgt = inRange[Math.floor(Math.random() * inRange.length)];
                        play.lightnings.push({ x1: p.x, y1: p.y, x2: tgt.x, y2: tgt.y, isEvo: evo, life: 0.18, maxLife: 0.18 });
                        damageTarget(tgt, dmg, tgt === play.activeBoss, 0, 0);
                        addParticles(tgt.x, tgt.y, evo ? '#f0abfc' : '#fde047', 4, 0);
                        if (evo || lv >= 5) {
                            const sec = inRange.find((o) => o !== tgt && !o.dead && Math.hypot(o.x - tgt.x, o.y - tgt.y) < 150);
                            if (sec) {
                                play.lightnings.push({ x1: tgt.x, y1: tgt.y, x2: sec.x, y2: sec.y, isEvo: evo, life: 0.18, maxLife: 0.18 });
                                damageTarget(sec, dmg * 0.72, sec === play.activeBoss, 0, 0);
                            }
                        }
                    }
                    play.weaponCds.tesla = (evo ? 0.72 : Math.max(0.95, 1.55 - lv * 0.11)) * p.cdMult;
                } else { play.weaponCds.tesla = 0.25; }
            }
        }

        if (ws.blackhole) {
            const lv = ws.blackhole, evo = lv >= 6;
            play.weaponCds.blackhole -= dt;
            if (play.weaponCds.blackhole <= 0) {
                const count = (evo || lv >= 4) ? 2 : 1;
                for (let k = 0; k < count; k++) {
                    const ang = Math.random() * Math.PI * 2, d = 100 + Math.random() * 120, dur = evo ? 3.2 : (2.1 + lv * 0.25);
                    play.blackholes.push({
                        x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d,
                        r: (evo ? 112 : (64 + lv * 8)) * p.areaMult,
                        dmg: evo ? 26 : (10 + lv * 3.5), novaDmg: evo ? 155 : 0,
                        isEvo: evo, life: dur, maxLife: dur, tickCd: 0
                    });
                }
                play.weaponCds.blackhole = (evo ? 3.2 : Math.max(3.4, 4.6 - lv * 0.2)) * p.cdMult;
            }
        }

        if (ws.meteor) {
            const lv = ws.meteor, evo = lv >= 6;
            play.weaponCds.meteor -= dt;
            if (play.weaponCds.meteor <= 0) {
                const count = evo ? 4 : (lv >= 5 ? 3 : (lv >= 3 ? 2 : 1));
                for (let k = 0; k < count; k++) {
                    const tgt = play.enemies.length ? play.enemies[Math.floor(Math.random() * play.enemies.length)] : null;
                    const tx = (tgt && Math.hypot(tgt.x - p.x, tgt.y - p.y) < 360) ? tgt.x : (p.x + (Math.random() - 0.5) * 320);
                    const ty = (tgt && Math.hypot(tgt.x - p.x, tgt.y - p.y) < 360) ? tgt.y : (p.y + (Math.random() - 0.5) * 320);
                    play.meteors.push({
                        tx, ty, blastR: (evo ? 96 : (58 + lv * 7)) * p.areaMult,
                        dmg: evo ? 135 : (45 + lv * 16), isEvo: evo, eta: 0.42 + k * 0.12, maxEta: 0.42 + k * 0.12
                    });
                }
                play.weaponCds.meteor = (evo ? 1.05 : Math.max(1.5, 2.35 - lv * 0.16)) * p.cdMult;
            }
        }

        if (ws.abduct) {
            const lv = ws.abduct, evo = lv >= 6;
            play.weaponCds.abduct -= dt;
            if (play.weaponCds.abduct <= 0) {
                const maxR = (evo ? 175 : (96 + lv * 14)) * p.areaMult, dmg = evo ? 64 : (20 + lv * 8);
                play.abductWaves.push({ x: p.x, y: p.y, maxR, isEvo: evo, life: 0.34, maxLife: 0.34 });
                for (const e of play.enemies) {
                    if (e.dead) continue;
                    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
                    if (d <= maxR + e.r) damageTarget(e, dmg, false, (dx / d) * 28, (dy / d) * 28);
                }
                if (play.activeBoss && !play.activeBoss.dead && Math.hypot(play.activeBoss.x - p.x, play.activeBoss.y - p.y) <= maxR + play.activeBoss.r) {
                    damageTarget(play.activeBoss, dmg, true, 0, 0);
                }
                play.weaponCds.abduct = (evo ? 1.05 : Math.max(1.35, 2.1 - lv * 0.14)) * p.cdMult;
            }
        }
    }

    // Level-Up 3-Choice + Reroll
    function buildUpgradePool(excludeKeys) {
        const D = window.GS_DATA, pool = [];
        for (const wid of Object.keys(play.weapons)) {
            const w = D.WEAPONS[wid];
            if (play.weapons[wid] === 5 && (play.passives[w.passiveId] || 0) >= 1) {
                pool.push({ key: `evo_${wid}`, kind: 'evo', id: wid, icon: w.evoIcon, title: `⚡超進化: ${w.evoName}`, badge: 'OVERCLOCK!!', badgeCol: '#fde047', desc: w.evoDesc, weight: 8 });
            }
        }
        for (const wid of D.WEAPON_IDS) {
            const cur = play.weapons[wid] || 0;
            if (cur >= 5) continue;
            const w = D.WEAPONS[wid], pairP = D.PASSIVES[w.passiveId];
            pool.push({
                key: `w_${wid}`, kind: 'weapon', id: wid, icon: w.icon,
                title: `${w.name} ${cur === 0 ? 'NEW!' : 'Lv.' + (cur + 1)}`,
                badge: cur === 0 ? '新武装' : `Lv.${cur}→${cur + 1}`, badgeCol: w.color,
                desc: `${w.lvDesc[cur]}（超進化：${pairP.icon}${pairP.name}）`, weight: cur > 0 ? 3.2 : 2.2
            });
        }
        for (const pid of D.PASSIVE_IDS) {
            const cur = play.passives[pid] || 0;
            if (cur >= 5) continue;
            const pas = D.PASSIVES[pid], pairW = D.WEAPONS[pas.pairWeapon];
            const hasPair = (play.weapons[pas.pairWeapon] || 0) >= 1;
            pool.push({
                key: `p_${pid}`, kind: 'passive', id: pid, icon: pas.icon,
                title: `${pas.name} ${cur === 0 ? 'NEW!' : 'Lv.' + (cur + 1)}`,
                badge: hasPair ? `🔗${pairW.icon}超進化対応` : (cur === 0 ? '新強化' : `Lv.${cur}→${cur + 1}`),
                badgeCol: pas.color, desc: pas.desc, weight: hasPair ? 3.0 : 1.7
            });
        }
        let filtered = excludeKeys && pool.length >= 6 ? pool.filter((c) => !excludeKeys.has(c.key)) : pool.slice();
        if (filtered.length < 3) filtered = pool.slice();
        const picks = [];
        while (picks.length < 3 && filtered.length > 0) {
            const sumW = filtered.reduce((s, x) => s + x.weight, 0);
            let r = Math.random() * sumW, chosenIdx = 0;
            for (let i = 0; i < filtered.length; i++) { r -= filtered[i].weight; if (r <= 0) { chosenIdx = i; break; } }
            picks.push(filtered.splice(chosenIdx, 1)[0]);
        }
        if (!picks.length) {
            picks.push(
                { key: 'heal_full', kind: 'bonus', id: 'heal', icon: '💚', title: 'ナノ完全修復', badge: 'MAX BONUS', badgeCol: '#34d399', desc: 'HP50回復＆ワープゲージ+40%!' },
                { key: 'bp_pack',   kind: 'bonus', id: 'bp',   icon: '💰', title: '銀河BPコンテナ', badge: 'MAX BONUS', badgeCol: '#fde047', desc: '即時 +40 BP ＆ +30 ダスト獲得！' }
            );
        }
        return picks;
    }

    function openLevelUpModal(excludeKeys) {
        play.subModal = 'levelup';
        play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0;
        play.currentLevelChoices = buildUpgradePool(excludeKeys);
        window.GS_AUDIO.playLevelUpSfx();

        document.getElementById('lu-lv-badge').textContent = `LEVEL UP!! → Lv.${play.level}`;
        document.getElementById('lu-cards').innerHTML = play.currentLevelChoices.map((c, idx) => `
            <button type="button" class="lu-card ${c.kind === 'evo' ? 'evo' : ''}" onclick="GS_APP.pickLevelUpgrade(${idx})">
                <div class="lu-ic">${c.icon}</div>
                <div class="lu-body">
                    <div class="lu-top">
                        <span class="lu-name">${escHtml(c.title)}</span>
                        <span class="lu-tag" style="color:${c.badgeCol};border-color:${c.badgeCol};">${escHtml(c.badge)}</span>
                    </div>
                    <div class="lu-desc">${escHtml(c.desc)}</div>
                </div>
            </button>
        `).join('');

        const rrBtn = document.getElementById('btn-lu-reroll');
        if (rrBtn) {
            rrBtn.disabled = play.rerollsLeft <= 0;
            rrBtn.textContent = play.rerollsLeft > 0 ? `🎲 リロール（引き直し 残${play.rerollsLeft}回）` : '🎲 リロール残数なし';
        }
        document.getElementById('levelup-overlay').classList.remove('hidden');
    }

    function applyUpgradeChoice(c) {
        if (c.kind === 'evo') {
            play.weapons[c.id] = 6;
            addDmgText(play.player.x, play.player.y - 34, `⚡超進化!! ${window.GS_DATA.WEAPONS[c.id].evoName}`, '#fde047', 17);
            play.shake = 0.55;
        } else if (c.kind === 'weapon') {
            play.weapons[c.id] = (play.weapons[c.id] || 0) + 1;
        } else if (c.kind === 'passive') {
            play.passives[c.id] = (play.passives[c.id] || 0) + 1;
        } else if (c.kind === 'bonus') {
            if (c.id === 'heal') { play.player.hp = Math.min(play.player.maxHp, play.player.hp + 50); play.warpGauge = Math.min(100, play.warpGauge + 40); }
            else { addBP(40); saveData.dust += 30; persistSave(); }
        }
        recalcPlayerStats();
        updatePlayHud();
    }

    // 🎰 Treasure Chest Roulette (1 / 3 / 5 SUPER JACKPOT!)
    function pickSingleChestReward() {
        const D = window.GS_DATA;
        for (const wid of Object.keys(play.weapons)) {
            const w = D.WEAPONS[wid];
            if (play.weapons[wid] === 5 && (play.passives[w.passiveId] || 0) >= 1) {
                play.weapons[wid] = 6; recalcPlayerStats();
                return { icon: w.evoIcon, title: `⚡超進化!! ${w.evoName}`, sub: 'OVERCLOCK 解放！', isEvo: true };
            }
        }
        const cands = [];
        for (const wid of Object.keys(play.weapons)) if (play.weapons[wid] < 5) cands.push({ kind: 'w', id: wid });
        for (const pid of Object.keys(play.passives)) if (play.passives[pid] < 5) cands.push({ kind: 'p', id: pid });
        if (cands.length) {
            const pick = cands[Math.floor(Math.random() * cands.length)];
            if (pick.kind === 'w') {
                play.weapons[pick.id]++; const w = D.WEAPONS[pick.id]; recalcPlayerStats();
                return { icon: w.icon, title: `${w.name} Lv.${play.weapons[pick.id]}`, sub: '武装レベルアップ！', isEvo: false };
            } else {
                play.passives[pick.id]++; const pas = D.PASSIVES[pick.id]; recalcPlayerStats();
                return { icon: pas.icon, title: `${pas.name} Lv.${play.passives[pick.id]}`, sub: 'パッシブ強化！', isEvo: false };
            }
        }
        addBP(60); saveData.dust += 45; persistSave();
        return { icon: '💰', title: '+60 BP ＆ +45 ダスト', sub: '銀河ボーナス！', isEvo: false };
    }

    function openChestRoulette(isBossChest) {
        play.subModal = 'chest';
        play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0;
        const r = Math.random();
        const tierCount = isBossChest ? (r < 0.36 ? 5 : 3) : (r < 0.14 ? 5 : (r < 0.48 ? 3 : 1));
        if (tierCount >= 5) play.jackpot5Hit = true;

        const bonusBP = tierCount === 5 ? 180 : (tierCount === 3 ? 90 : 40);
        const bonusDust = tierCount === 5 ? 110 : (tierCount === 3 ? 55 : 28);
        addBP(bonusBP); saveData.dust += bonusDust; persistSave();

        const rewards = [];
        for (let i = 0; i < tierCount; i++) rewards.push(pickSingleChestReward());

        const tierLabel = tierCount === 5 ? '🌟 5連 SUPER JACKPOT!! 🌟' : (tierCount === 3 ? '💜 3連 TRIPLE REWARD!!' : '💎 COSMIC CHEST');
        const tierCol = tierCount === 5 ? '#fde047' : (tierCount === 3 ? '#e879f9' : '#38bdf8');

        const ov = document.getElementById('chest-overlay');
        const hdr = document.getElementById('ch-tier-title');
        const reel = document.getElementById('ch-reel-icon');
        const listEl = document.getElementById('ch-reward-list');
        const bonusEl = document.getElementById('ch-bonus-line');
        const closeBtn = document.getElementById('btn-ch-close');

        hdr.textContent = '🎰 宝箱解析ルーレット回転中…'; hdr.style.color = '#38bdf8';
        listEl.innerHTML = ''; bonusEl.textContent = '';
        closeBtn.disabled = true; closeBtn.textContent = '⏳ ルーレット回転中…';
        ov.classList.remove('hidden');

        const spinIcons = ['🔫', '🛸', '⚡', '🕳️', '☄️', '📡', '💎', '🚀', '🌟', '🎰'];
        let ticks = 0;
        if (play.chestState && play.chestState.timer) clearInterval(play.chestState.timer);

        const timer = setInterval(() => {
            ticks++;
            reel.textContent = spinIcons[ticks % spinIcons.length];
            window.GS_AUDIO.playRouletteTickSfx(ticks);
            if (ticks >= 18) {
                clearInterval(timer);
                hdr.textContent = tierLabel; hdr.style.color = tierCol;
                reel.textContent = tierCount === 5 ? '👑' : (tierCount === 3 ? '🎰' : '🎁');
                window.GS_AUDIO.playJackpotFanfareSfx(tierCount);
                listEl.innerHTML = rewards.map((rw) => `
                    <div class="ch-item ${rw.isEvo ? 'evo' : ''}">
                        <span class="ch-ic">${rw.icon}</span>
                        <div style="min-width:0;"><b>${escHtml(rw.title)}</b><div style="font-size:10px;color:#cbd5e1;">${escHtml(rw.sub)}</div></div>
                    </div>
                `).join('');
                bonusEl.textContent = `🎁 ボーナス：+${bonusBP} BP ／ +${bonusDust} 星屑ダスト`;
                closeBtn.disabled = false; closeBtn.textContent = '✨ 報酬を受け取って戦場へ戻る！';
                updatePlayHud();
            }
        }, 65);
        play.chestState = { timer };
    }

    function activateWarpFlash() {
        if (!play || play.subModal || play.ended || play.warpGauge < 100) return;
        play.warpGauge = 0; play.warpFlash = 1.0; play.player.invulnTimer = 1.8;
        play.enemyBullets = []; play.shake = 0.7;
        window.GS_AUDIO.playWarpFlashSfx();
        for (const gm of play.gems) gm.sucked = true;
        for (const e of play.enemies) {
            if (e.dead) continue;
            const dx = e.x - play.player.x, dy = e.y - play.player.y, d = Math.hypot(dx, dy) || 1;
            if (d < 250) damageTarget(e, 75, false, (dx / d) * 60, (dy / d) * 60);
        }
        addParticles(play.player.x, play.player.y, '#38bdf8', 24, 170);
        addDmgText(play.player.x, play.player.y - 36, '🛸 ワープフラッシュ!! 全ジェム吸引!', '#fde047', 16);
        updatePlayHud();
    }

    function unlockTitleIfNew(id, outList) {
        if (saveData.titles[id]) return;
        const t = window.GS_DATA.TITLES.find((x) => x.id === id);
        if (!t) return;
        saveData.titles[id] = true; outList.push(t);
    }

    function finishRun(isVictory) {
        if (!play || play.ended) return;
        play.ended = true; play.victory = !!isVictory; appState = 'result';
        window.GS_AUDIO.setBossMode(false); window.GS_AUDIO.stopBgm();

        saveData.totalPlays = (saveData.totalPlays || 0) + 1;
        saveData.totalKills = (saveData.totalKills || 0) + play.kills;
        saveData.totalCameoKills = (saveData.totalCameoKills || 0) + play.cameoKillsInRun;
        if (play.kills > saveData.bestKills) saveData.bestKills = play.kills;
        if (isVictory && !play.mode.isEndless) saveData.missionClears = (saveData.missionClears || 0) + 1;
        if (play.mode.isEndless && play.elapsed > saveData.bestEndlessSec) saveData.bestEndlessSec = Math.floor(play.elapsed);

        const evoCount = Object.values(play.weapons).filter((lv) => lv >= 6).length;
        const labTotal = Object.values(saveData.lab).reduce((s, v) => s + (v || 0), 0);
        const newTitles = [];
        unlockTitleIfNew('first_sortie', newTitles);
        if (evoCount >= 1) unlockTitleIfNew('first_evo', newTitles);
        if (evoCount >= 3) unlockTitleIfNew('triple_evo', newTitles);
        if (play.midBossDefeated) unlockTitleIfNew('mid_clear', newTitles);
        if (play.finalBossDefeated && !play.mode.isEndless) unlockTitleIfNew('mission_clear', newTitles);
        if (play.jackpot5Hit) unlockTitleIfNew('jackpot_5', newTitles);
        if (play.kills >= 500) unlockTitleIfNew('kills_500', newTitles);
        if (play.kills >= 1200) unlockTitleIfNew('kills_1200', newTitles);
        if (play.level >= 25) unlockTitleIfNew('lv_25', newTitles);
        if (play.maxNoDmgStreak >= 60) unlockTitleIfNew('no_dmg_60', newTitles);
        if (play.mode.isEndless && play.elapsed >= 300) unlockTitleIfNew('endless_5m', newTitles);
        if (play.zenonDefeated) unlockTitleIfNew('zenon_clear', newTitles);
        if (labTotal >= 10) unlockTitleIfNew('lab_max', newTitles);
        if (saveData.totalCameoKills >= 50) unlockTitleIfNew('cameo_hunter', newTitles);

        const titleBP = newTitles.reduce((s, t) => s + t.bonusBP, 0);
        const clearBP = isVictory ? 450 : 0;
        const bossBP  = (play.midBossDefeated ? 150 : 0) + (play.zenonDefeated ? 380 : 0);
        const killBP  = Math.floor(play.kills * 0.45 + play.elapsed * 0.55);
        const earnedBP = Math.max(30, Math.round((killBP + clearBP + bossBP) * play.mode.bpMult) + titleBP);
        // Generous Starlight Dust payout so EVERY run meaningfully powers up Space Lab!
        const earnedDust = Math.max(35, Math.round((play.kills * 0.36 + play.elapsed * 0.72 + (play.midBossDefeated ? 70 : 0) + (isVictory ? 240 : 0)) * play.player.xpMult));

        saveData.dust += earnedDust;
        addBP(earnedBP);
        persistSave();

        const mm = Math.floor(play.elapsed / 60), ss = Math.floor(play.elapsed % 60);
        document.getElementById('res-kicker').textContent = `${play.mode.icon} ${play.mode.name}`;
        document.getElementById('res-heading').textContent = isVictory ? '👑 MISSION COMPLETE!!' : '🛸 観測ミッション終了';
        document.getElementById('res-heading').style.color = isVictory ? '#fde047' : '#f87171';
        document.getElementById('res-stats').innerHTML = `
            <div class="rs-box"><span>生存時間</span><b>${mm}:${String(ss).padStart(2, '0')}</b></div>
            <div class="rs-box"><span>撃破数</span><b>${play.kills.toLocaleString()} 体</b></div>
            <div class="rs-box"><span>到達Lv</span><b>Lv.${play.level}</b></div>
            <div class="rs-box"><span>超進化</span><b>${evoCount} 種</b></div>
            <div class="rs-box"><span>獲得ダスト</span><b style="color:#38bdf8;">+${earnedDust}</b></div>
            <div class="rs-box"><span>獲得BP</span><b style="color:#fde047;">+${earnedBP.toLocaleString()}</b></div>
        `;

        // Strong Growth Cue: tell player immediately how many Space Lab upgrades they can now unlock!
        const labPrompt = document.getElementById('res-lab-prompt');
        const affCnt = getAffordableLabCount();
        if (labPrompt) {
            if (affCnt > 0) {
                labPrompt.classList.remove('hidden');
                labPrompt.innerHTML = `🔬 宇宙ラボで今すぐ <b>${affCnt}項目</b> 強化できます！（所持ダスト ✨${saveData.dust.toLocaleString()}）`;
            } else {
                labPrompt.classList.add('hidden');
            }
        }

        const ntBox = document.getElementById('res-titles');
        if (newTitles.length) {
            ntBox.classList.remove('hidden');
            ntBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:4px;">🏆 新称号獲得！</div>` +
                newTitles.map((t) => `<div style="font-size:12px;">${t.icon} <b>${escHtml(t.name)}</b> <span style="color:#fde047;">(+${t.bonusBP}BP)</span></div>`).join('');
        } else {
            ntBox.classList.add('hidden');
        }
        document.getElementById('result-overlay').classList.remove('hidden');
    }

    function updatePlayHud() {
        if (!play) return;
        const mm = Math.floor(play.elapsed / 60), ss = Math.floor(play.elapsed % 60);
        const tEl = document.getElementById('hud-time'), kEl = document.getElementById('hud-kills'), lEl = document.getElementById('hud-lv');
        const xpFill = document.getElementById('hud-xp-fill'), wBtn = document.getElementById('btn-warp-skill');
        const wFill = document.getElementById('warp-fill'), wBar = document.getElementById('hud-loadout');

        if (tEl) tEl.textContent = `${mm}:${String(ss).padStart(2, '0')}`;
        if (kEl) kEl.textContent = `☄️ ${play.kills}`;
        if (lEl) lEl.textContent = `Lv.${play.level}`;
        if (xpFill) xpFill.style.width = `${Math.min(100, (play.xp / Math.max(1, play.xpNeed)) * 100).toFixed(1)}%`;

        const wpPct = Math.min(100, Math.floor(play.warpGauge));
        if (wFill) wFill.style.width = `${wpPct}%`;
        if (wBtn) {
            wBtn.disabled = wpPct < 100;
            wBtn.classList.toggle('ready', wpPct >= 100);
            const sp = wBtn.querySelector('.w-pct');
            if (sp) sp.textContent = wpPct >= 100 ? 'READY!!' : `${wpPct}%`;
        }
        if (wBar) {
            const D = window.GS_DATA;
            wBar.innerHTML = Object.keys(play.weapons).map((wid) => {
                const w = D.WEAPONS[wid], lv = play.weapons[wid];
                return `<span class="ld-chip ${lv >= 6 ? 'evo' : ''}">${lv >= 6 ? w.evoIcon : w.icon}${lv >= 6 ? 'MAX' : lv}</span>`;
            }).join('');
        }
    }

    function stepGameplay(dt) {
        const p = play.player;

        if (play.subModal === 'boss_intro' && play.bossIntro) {
            const bi = play.bossIntro;
            bi.timer -= dt;
            const prog = 1 - Math.max(0, bi.timer / bi.maxTimer);
            const b = bi.boss, ease = 1 - Math.pow(1 - Math.min(1, prog * 2.1), 3);
            b.x = b.startX + (b.targetX - b.startX) * ease;
            b.y = b.startY + (b.targetY - b.startY) * ease;
            play.camX += (p.x - play.camX) * 0.12;
            play.camY += ((p.y - 45) - play.camY) * 0.10;
            if (prog > 0.35 && !bi.appealPlayed) { bi.appealPlayed = true; window.GS_AUDIO.playBossAppealSfx(); play.shake = 0.65; }
            if (bi.timer <= 0) finishBossIntro();
            return;
        }
        if (play.subModal || play.ended) return;

        play.elapsed += dt;
        play.noDmgStreak += dt;
        if (play.noDmgStreak > play.maxNoDmgStreak) play.maxNoDmgStreak = play.noDmgStreak;
        if (play.shake > 0) play.shake = Math.max(0, play.shake - dt * 2.4);
        if (play.warpFlash > 0) play.warpFlash = Math.max(0, play.warpFlash - dt * 2.2);
        if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (play.stoneBoostTimer > 0) {
            play.stoneBoostTimer = Math.max(0, play.stoneBoostTimer - dt);
            if (play.stoneBoostTimer === 0) recalcPlayerStats();
        }
        if (p.regenPerSec > 0) p.hp = Math.min(p.maxHp, p.hp + p.regenPerSec * dt);
        play.warpGauge = Math.min(100, play.warpGauge + 2.2 * p.warpChargeMult * dt);

        // 1. Movement (Supports both Auto-Recenter Stick & Direct Finger Follow!)
        let mx = 0, my = 0;
        if (play.joy.active) {
            if (play.controlMode === 'follow') {
                const wx = play.camX + (play.joy.cx - canvasW * 0.5);
                const wy = play.camY + (play.joy.cy - canvasH * 0.5);
                const vx = wx - p.x, vy = wy - p.y, d = Math.hypot(vx, vy);
                if (d > 10) {
                    const strength = Math.min(1, (d - 8) / 48);
                    mx = (vx / d) * strength; my = (vy / d) * strength;
                }
            } else {
                mx = play.joy.dx; my = play.joy.dy;
            }
        }
        if (keys.ArrowLeft || keys.KeyA) mx -= 1;
        if (keys.ArrowRight || keys.KeyD) mx += 1;
        if (keys.ArrowUp || keys.KeyW) my -= 1;
        if (keys.ArrowDown || keys.KeyS) my += 1;
        const mLen = Math.hypot(mx, my);
        if (mLen > 0.05) {
            const nx = mx / Math.max(1, mLen), ny = my / Math.max(1, mLen);
            p.x += nx * p.speed * dt; p.y += ny * p.speed * dt;
            p.moveAngle = Math.atan2(ny, nx);
            if (Math.abs(nx) > 0.1) p.facing = nx > 0 ? 1 : -1;
        }
        play.camX += (p.x - play.camX) * 0.18;
        play.camY += (p.y - play.camY) * 0.18;

        // 2. Boss & Wave Schedule
        if (!play.midBossSpawned && play.elapsed >= 90 && !play.activeBoss) { play.midBossSpawned = true; triggerBossIntro('mid', 1.0); return; }
        if (!play.mode.isEndless && !play.finalBossSpawned && play.elapsed >= 180 && !play.activeBoss) { play.finalBossSpawned = true; triggerBossIntro('final', 1.0); return; }
        if (play.mode.isEndless && play.elapsed >= play.nextEndlessBossAt && !play.activeBoss) {
            const cycle = Math.floor(play.nextEndlessBossAt / 180);
            play.nextEndlessBossAt += 180;
            triggerBossIntro(cycle === 1 ? 'final' : 'zenon', 1 + (cycle - 1) * 0.45);
            return;
        }

        play.spawnTimer -= dt;
        if (play.spawnTimer <= 0 && play.enemies.length < 115) {
            const rate = Math.min(9.5, 2.1 + (play.elapsed / 30) * 1.15);
            const batch = play.elapsed > 110 ? 2 : 1;
            for (let k = 0; k < batch; k++) spawnEnemy(false);
            play.spawnTimer = 1 / rate;
        }
        play.eliteTimer -= dt;
        if (play.eliteTimer <= 0) { play.eliteTimer = 46; spawnEnemy(true); }
        play.powerStoneTimer -= dt;
        if (play.powerStoneTimer <= 0) { play.powerStoneTimer = 14.5; spawnPowerStone(false); }

        // 3. Weapons & Projectiles
        updateWeapons(dt);

        for (let i = play.projectiles.length - 1; i >= 0; i--) {
            const pr = play.projectiles[i];
            pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
            if (pr.life <= 0) { play.projectiles.splice(i, 1); continue; }
            let done = false;
            if (play.activeBoss && !play.activeBoss.dead && !pr.hitSet.has('boss')) {
                const b = play.activeBoss;
                if (Math.hypot(b.x - pr.x, b.y - pr.y) < b.r + pr.r) { pr.hitSet.add('boss'); damageTarget(b, pr.dmg, true, 0, 0); if (--pr.pierce <= 0) done = true; }
            }
            if (!done) {
                for (const e of play.enemies) {
                    if (e.dead || pr.hitSet.has(e)) continue;
                    if (Math.hypot(e.x - pr.x, e.y - pr.y) < e.r + pr.r) { pr.hitSet.add(e); damageTarget(e, pr.dmg, false, pr.vx * 0.015, pr.vy * 0.015); if (--pr.pierce <= 0) { done = true; break; } }
                }
            }
            if (done) play.projectiles.splice(i, 1);
        }

        for (let i = play.blackholes.length - 1; i >= 0; i--) {
            const bh = play.blackholes[i]; bh.life -= dt; bh.tickCd -= dt;
            const tk = bh.tickCd <= 0; if (tk) bh.tickCd = 0.28;
            for (const e of play.enemies) {
                if (e.dead) continue;
                const dx = bh.x - e.x, dy = bh.y - e.y, d = Math.hypot(dx, dy) || 1;
                if (d < bh.r) {
                    const pull = (bh.isEvo ? 165 : 105) * (1 - d / bh.r);
                    e.x += (dx / d) * pull * dt; e.y += (dy / d) * pull * dt;
                    if (tk) damageTarget(e, bh.dmg, false, 0, 0);
                }
            }
            if (tk && play.activeBoss && !play.activeBoss.dead && Math.hypot(play.activeBoss.x - bh.x, play.activeBoss.y - bh.y) < bh.r + play.activeBoss.r) damageTarget(play.activeBoss, bh.dmg, true, 0, 0);
            if (bh.life <= 0) {
                if (bh.isEvo && bh.novaDmg > 0) {
                    window.GS_AUDIO.playExplosionSfx(false); addParticles(bh.x, bh.y, '#f0abfc', 16, bh.r * 1.15);
                    for (const e of play.enemies) if (!e.dead && Math.hypot(e.x - bh.x, e.y - bh.y) < bh.r * 1.15) damageTarget(e, bh.novaDmg, false, 0, 0);
                    if (play.activeBoss && !play.activeBoss.dead && Math.hypot(play.activeBoss.x - bh.x, play.activeBoss.y - bh.y) < bh.r * 1.15 + play.activeBoss.r) damageTarget(play.activeBoss, bh.novaDmg, true, 0, 0);
                }
                play.blackholes.splice(i, 1);
            }
        }

        for (let i = play.meteors.length - 1; i >= 0; i--) {
            const mt = play.meteors[i]; mt.eta -= dt;
            if (mt.eta <= 0) {
                window.GS_AUDIO.playExplosionSfx(false); addParticles(mt.tx, mt.ty, mt.isEvo ? '#fde047' : '#f97316', 14, mt.blastR);
                for (const e of play.enemies) if (!e.dead && Math.hypot(e.x - mt.tx, e.y - mt.ty) <= mt.blastR + e.r) damageTarget(e, mt.dmg, false, 0, 0);
                if (play.activeBoss && !play.activeBoss.dead && Math.hypot(play.activeBoss.x - mt.tx, play.activeBoss.y - mt.ty) <= mt.blastR + play.activeBoss.r) damageTarget(play.activeBoss, mt.dmg, true, 0, 0);
                play.meteors.splice(i, 1);
            }
        }

        // 4. Enemies, Boss & Bullets
        for (let i = play.enemies.length - 1; i >= 0; i--) {
            const e = play.enemies[i];
            if (e.dead) { play.enemies.splice(i, 1); continue; }
            if (e.hitFlash > 0) e.hitFlash -= dt; if (e.droneCd > 0) e.droneCd -= dt;
            const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
            if (d > 960 && !e.isElite) { play.enemies.splice(i, 1); continue; }
            e.x += (dx / d) * e.spd * dt; e.y += (dy / d) * e.spd * dt;
            if (e.shooter && d < 320) {
                e.shootCd -= dt;
                if (e.shootCd <= 0) { e.shootCd = 2.6; play.enemyBullets.push({ x: e.x, y: e.y, vx: (dx / d) * 195, vy: (dy / d) * 195, r: 5.5, dmg: 12, color: '#ef4444', life: 2.8 }); }
            }
            if (d < p.r + e.r - 3) hurtPlayer(e.dmg);
        }

        if (play.activeBoss && !play.activeBoss.dead) {
            const b = play.activeBoss;
            if (b.hitFlash > 0) b.hitFlash -= dt; if (b.droneCd > 0) b.droneCd -= dt;
            const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
            if (b.dashTimer > 0) { b.dashTimer -= dt; b.x += b.dashVx * dt; b.y += b.dashVy * dt; }
            else { b.x += (dx / d) * b.spd * dt; b.y += (dy / d) * b.spd * dt; }
            b.atkTimer -= dt;
            if (b.atkTimer <= 0) {
                b.atkPhase = (b.atkPhase + 1) % 3;
                if (b.atkPhase === 0) {
                    const count = b.id === 'mid' ? 10 : 14, baseA = Math.atan2(dy, dx);
                    for (let k = 0; k < count; k++) { const a = baseA + (k / count) * Math.PI * 2; play.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 6.5, dmg: 16, color: b.color, life: 3.4 }); }
                    b.atkTimer = 2.5;
                } else if (b.atkPhase === 1) {
                    const baseA = Math.atan2(dy, dx);
                    for (let k = -2; k <= 2; k++) { const a = baseA + k * 0.22; play.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 6.5, dmg: 18, color: b.accent, life: 3.2 }); }
                    b.atkTimer = 2.2;
                } else {
                    b.dashVx = (dx / d) * 255; b.dashVy = (dy / d) * 255; b.dashTimer = 0.65;
                    addParticles(b.x, b.y, b.accent, 12, b.r * 1.2); b.atkTimer = 2.6;
                }
            }
            if (d < p.r + b.r - 6) hurtPlayer(b.dmg);
            updateBossHpHud();
        }

        for (let i = play.enemyBullets.length - 1; i >= 0; i--) {
            const eb = play.enemyBullets[i]; eb.x += eb.vx * dt; eb.y += eb.vy * dt; eb.life -= dt;
            if (eb.life <= 0) { play.enemyBullets.splice(i, 1); continue; }
            if (Math.hypot(eb.x - p.x, eb.y - p.y) < p.r + eb.r - 2) { hurtPlayer(eb.dmg); play.enemyBullets.splice(i, 1); }
        }

        // 5. Gems & Chests
        for (let i = play.gems.length - 1; i >= 0; i--) {
            const gm = play.gems[i], dx = p.x - gm.x, dy = p.y - gm.y, d = Math.hypot(dx, dy) || 1;
            if (d < p.pickupR) gm.sucked = true;
            if (gm.sucked) { gm.x += (dx / d) * 460 * dt; gm.y += (dy / d) * 460 * dt; }
            if (d < p.r + 12) {
                play.xp += gm.xp * p.xpMult; play.gems.splice(i, 1); window.GS_AUDIO.playGemSfx();
                while (play.xp >= play.xpNeed) { play.xp -= play.xpNeed; play.level++; play.xpNeed = xpNeededFor(play.level); play.pendingLevels++; }
            }
        }
        // Collect Rare Enhancement Stones (強化石)!
        for (let i = play.powerStones.length - 1; i >= 0; i--) {
            const ps = play.powerStones[i];
            const dx = p.x - ps.x, dy = p.y - ps.y, d = Math.hypot(dx, dy) || 1;
            if (d > 2100) { play.powerStones.splice(i, 1); continue; }
            if (d < p.pickupR * 1.15) {
                ps.x += (dx / d) * 340 * dt; ps.y += (dy / d) * 340 * dt;
            }
            if (d < p.r + 18) {
                play.powerStones.splice(i, 1);
                window.GS_AUDIO.playLevelUpSfx();
                if (ps.kind === 'gold') {
                    play.xp += 25 * p.xpMult;
                    p.hp = Math.min(p.maxHp, p.hp + 28);
                    saveData.dust += 18;
                    persistSave();
                    addParticles(ps.x, ps.y, '#fde047', 16, 48);
                    addDmgText(p.x, p.y - 34, '🟡 金の強化石!! HP+28 & ダスト+18', '#fde047', 15);
                } else if (ps.kind === 'purple') {
                    play.xp += 22 * p.xpMult;
                    play.stoneBoostTimer = 10.0;
                    recalcPlayerStats();
                    addParticles(ps.x, ps.y, '#e879f9', 16, 48);
                    addDmgText(p.x, p.y - 34, '🟣 紫の強化石!! 10秒間 火力+28%!', '#f0abfc', 15);
                } else {
                    play.xp += 32 * p.xpMult;
                    play.warpGauge = Math.min(100, play.warpGauge + 15);
                    addParticles(ps.x, ps.y, '#38bdf8', 16, 48);
                    addDmgText(p.x, p.y - 34, '🔵 蒼の強化石!! 大量XP & ワープ+15%', '#7dd3fc', 15);
                }
                while (play.xp >= play.xpNeed) {
                    play.xp -= play.xpNeed; play.level++; play.xpNeed = xpNeededFor(play.level); play.pendingLevels++;
                }
            }
        }

        for (let i = play.chests.length - 1; i >= 0; i--) {
            const ch = play.chests[i];
            if (Math.hypot(ch.x - p.x, ch.y - p.y) < p.r + 22) { play.chests.splice(i, 1); openChestRoulette(ch.isBossChest); return; }
        }
        if (play.pendingLevels > 0 && !play.subModal) { play.pendingLevels--; openLevelUpModal(null); return; }

        // 6. Decay FX
        for (let i = play.lightnings.length - 1; i >= 0; i--) { play.lightnings[i].life -= dt; if (play.lightnings[i].life <= 0) play.lightnings.splice(i, 1); }
        for (let i = play.abductWaves.length - 1; i >= 0; i--) { play.abductWaves[i].life -= dt; if (play.abductWaves[i].life <= 0) play.abductWaves.splice(i, 1); }
        for (let i = play.particles.length - 1; i >= 0; i--) {
            const pt = play.particles[i]; pt.life -= dt;
            if (!pt.ring) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
            if (pt.life <= 0) play.particles.splice(i, 1);
        }
        for (let i = play.dmgTexts.length - 1; i >= 0; i--) {
            const f = play.dmgTexts[i]; f.life -= dt; f.y -= 28 * dt;
            if (f.life <= 0) play.dmgTexts.splice(i, 1);
        }
        updatePlayHud();
    }

    function hurtPlayer(dmg) {
        if (!play || play.victory || play.ended) return;
        const p = play.player;
        if (p.hurtTimer > 0 || p.invulnTimer > 0) return;
        p.hp = Math.max(0, p.hp - dmg); p.hurtTimer = 0.48; play.noDmgStreak = 0; play.shake = Math.max(play.shake, 0.42);
        window.GS_AUDIO.playHitPlayerSfx(); addDmgText(p.x, p.y - 24, `-${Math.round(dmg)}`, '#f87171', 15);
        if (p.hp <= 0) finishRun(false);
    }

    function tick(ts) {
        requestAnimationFrame(tick);
        const dt = lastTs ? Math.min(0.04, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        if (appState === 'playing' && play) {
            stepGameplay(dt);
            const cv = document.getElementById('game-canvas');
            if (cv) window.GS_RENDERER.renderWorld(cv.getContext('2d'), canvasW, canvasH, play, ts / 1000);
        }
    }

    function renderMenu() {
        const D = window.GS_DATA;
        refreshBpDisplay();
        syncControlModeLabels();

        const affCnt = getAffordableLabCount();
        const labTabBtn = document.querySelector('.tab-btn[data-tab="lab"]');
        if (labTabBtn) {
            labTabBtn.innerHTML = affCnt > 0 ? `🔬 宇宙ラボ <span class="tab-badge">${affCnt}</span>` : '🔬 宇宙ラボ';
        }

        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
        document.getElementById('tab-play').classList.toggle('hidden', activeTab !== 'play');
        document.getElementById('tab-lab').classList.toggle('hidden', activeTab !== 'lab');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        // Observer Rank & Cumulative Growth Summary Banner!
        const rk = getObserverRankInfo();
        const rkEl = document.getElementById('lab-rank-banner');
        if (rkEl) {
            const lb = saveData.lab;
            rkEl.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                    <span style="font-size:13px;font-weight:900;color:${rk.color};">🎖️ ${rk.rank} — ${rk.title}</span>
                    <span style="font-size:11px;font-weight:900;color:#fde047;">総研究Lv ${rk.totalLv} / ${rk.maxLv}</span>
                </div>
                <div style="font-size:10.5px;color:#cbd5e1;display:flex;gap:8px;flex-wrap:wrap;">
                    <span>⚔️火力+${(lb.atk||0)*12}%</span>
                    <span>❤️HP+${(lb.hp||0)*28}</span>
                    <span>🚀速度+${(lb.spd||0)*6}%</span>
                    <span>🧲吸引+${(lb.pickup||0)*24}%</span>
                    <span>🎲引直${3+(lb.reroll||0)}回</span>
                    <span>✨XP+${(lb.xp||0)*14}%</span>
                </div>
            `;
        }

        const mList = document.getElementById('mode-list');
        if (mList) {
            mList.innerHTML = D.MODES.map((m) => {
                const stat = m.isEndless ? `最長 ${Math.floor(saveData.bestEndlessSec / 60)}:${String(saveData.bestEndlessSec % 60).padStart(2, '0')}` : `クリア ${saveData.missionClears}回`;
                return `
                    <div class="mode-card ${selectedMode === m.id ? 'selected' : ''}" onclick="GS_APP.selectMode('${m.id}')">
                        <div class="mc-top"><span class="mc-title">${m.icon} ${escHtml(m.name)}</span><span class="mc-stat">${stat}</span></div>
                        <div class="mc-sub">${escHtml(m.sub)}</div>
                    </div>
                `;
            }).join('');
        }

        const labGrid = document.getElementById('lab-grid');
        if (labGrid && activeTab === 'lab') {
            labGrid.innerHTML = D.LAB_UPGRADES.map((u) => {
                const lv = saveData.lab[u.id] || 0, isMax = lv >= u.maxLv, cost = u.baseCost + lv * u.stepCost;
                const canBuy = !isMax && saveData.dust >= cost;
                const pips = Array.from({ length: u.maxLv }, (_, i) => `<span class="lab-pip ${i < lv ? 'on' : ''}"></span>`).join('');
                return `
                    <div class="lab-card ${canBuy ? 'can-buy' : ''}">
                        <div class="lc-top">
                            <span class="lc-name">${u.icon} ${escHtml(u.name)} <b style="color:#38bdf8;">Lv.${lv}/${u.maxLv}</b></span>
                            <button type="button" class="lab-buy-btn" ${canBuy ? '' : 'disabled'} onclick="GS_APP.buyLab('${u.id}')">${isMax ? 'MAX' : `✨${cost}`}</button>
                        </div>
                        <div class="lab-pips">${pips}</div>
                        <div class="lc-desc">${escHtml(u.desc)}</div>
                    </div>
                `;
            }).join('');
        }

        const tGrid = document.getElementById('titles-grid');
        if (tGrid && activeTab === 'titles') {
            const uCnt = D.TITLES.filter((t) => saveData.titles[t.id]).length;
            document.getElementById('titles-prog').textContent = `獲得称号：${uCnt} / ${D.TITLES.length} 種`;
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

    // Silky Mobile Touch Controls: Auto-Recenter Floating Joystick + Direct Follow!
    function bindInputs() {
        const cv = document.getElementById('game-canvas');
        if (!cv) return;
        function getRelPos(clientX, clientY) {
            const rect = cv.getBoundingClientRect();
            return { x: clientX - rect.left, y: clientY - rect.top };
        }
        function updateStickDrag(pos) {
            const vx = pos.x - play.joy.ox, vy = pos.y - play.joy.oy;
            const d = Math.hypot(vx, vy) || 1, maxR = 46;
            if (play.controlMode === 'stick' && d > maxR) {
                // Smoothly drag origin along with thumb so reversing direction is INSTANT (zero dead-zone lag!)
                play.joy.ox = pos.x - (vx / d) * maxR;
                play.joy.oy = pos.y - (vy / d) * maxR;
                play.joy.cx = pos.x; play.joy.cy = pos.y;
                play.joy.dx = vx / d; play.joy.dy = vy / d;
            } else {
                const clamped = Math.min(d, maxR);
                play.joy.cx = play.controlMode === 'follow' ? pos.x : (play.joy.ox + (vx / d) * clamped);
                play.joy.cy = play.controlMode === 'follow' ? pos.y : (play.joy.oy + (vy / d) * clamped);
                play.joy.dx = (vx / d) * (clamped / maxR);
                play.joy.dy = (vy / d) * (clamped / maxR);
            }
        }

        cv.addEventListener('touchstart', (e) => {
            if (!play || play.subModal || play.ended) return;
            if (e.cancelable) e.preventDefault();
            window.GS_AUDIO.init();
            if (play.joy.active) return; // Keep existing thumb stick locked cleanly while other thumb taps Warp!
            const t0 = e.changedTouches[0];
            if (!t0) return;
            const pos = getRelPos(t0.clientX, t0.clientY);
            play.joy = { active: true, id: t0.identifier, ox: pos.x, oy: pos.y, cx: pos.x, cy: pos.y, dx: 0, dy: 0 };
        }, { passive: false });

        cv.addEventListener('touchmove', (e) => {
            if (!play || !play.joy.active) return;
            if (e.cancelable) e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier !== play.joy.id) continue;
                updateStickDrag(getRelPos(e.changedTouches[i].clientX, e.changedTouches[i].clientY));
            }
        }, { passive: false });

        const endTouch = (e) => {
            if (!play || !play.joy.active) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === play.joy.id) { play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0; }
            }
        };
        cv.addEventListener('touchend', endTouch, { passive: true });
        cv.addEventListener('touchcancel', endTouch, { passive: true });

        let mDrag = false;
        cv.addEventListener('mousedown', (e) => {
            if (!play || play.subModal || play.ended) return;
            window.GS_AUDIO.init(); mDrag = true;
            const pos = getRelPos(e.clientX, e.clientY);
            play.joy = { active: true, id: -1, ox: pos.x, oy: pos.y, cx: pos.x, cy: pos.y, dx: 0, dy: 0 };
        });
        window.addEventListener('mousemove', (e) => {
            if (!mDrag || !play || !play.joy.active) return;
            updateStickDrag(getRelPos(e.clientX, e.clientY));
        });
        window.addEventListener('mouseup', () => {
            if (!mDrag) return; mDrag = false;
            if (play) { play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0; }
        });

        window.addEventListener('keydown', (e) => {
            keys[e.code] = true;
            if (e.code === 'Space' && play && !play.subModal && !play.ended) { e.preventDefault(); activateWarpFlash(); }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    }

    window.GS_APP = {
        setTab(tab) { activeTab = tab; window.GS_AUDIO.playUiClick(740); renderMenu(); },
        selectMode(m) { selectedMode = m; window.GS_AUDIO.playUiClick(820); renderMenu(); },
        toggleControlMode() {
            saveData.controlMode = saveData.controlMode === 'stick' ? 'follow' : 'stick';
            if (play) { play.controlMode = saveData.controlMode; play.joy.active = false; play.joy.dx = 0; play.joy.dy = 0; }
            persistSave();
            window.GS_AUDIO.playUiClick(780);
            syncControlModeLabels();
        },
        toggleMinimap() {
            saveData.showMinimap = !saveData.showMinimap;
            if (play) play.showMinimap = saveData.showMinimap;
            persistSave();
            window.GS_AUDIO.playUiClick(700);
            const btn = document.getElementById('btn-map-toggle');
            if (btn) btn.textContent = saveData.showMinimap ? '🗺️ON' : '🗺️OFF';
        },
        buyLab(id) {
            const u = window.GS_DATA.LAB_UPGRADES.find((x) => x.id === id);
            if (!u) return;
            const lv = saveData.lab[id] || 0, cost = u.baseCost + lv * u.stepCost;
            if (lv >= u.maxLv || saveData.dust < cost) return;
            saveData.dust -= cost; saveData.lab[id] = lv + 1;
            const labTotal = Object.values(saveData.lab).reduce((s, v) => s + (v || 0), 0);
            if (labTotal >= 10 && !saveData.titles.lab_max) {
                const nt = [];
                unlockTitleIfNew('lab_max', nt);
                if (nt.length) {
                    addBP(nt[0].bonusBP);
                    const toast = document.getElementById('lab-toast');
                    if (toast) {
                        toast.textContent = `🏆 称号獲得『${nt[0].name}』(+${nt[0].bonusBP} BP)!!`;
                        toast.classList.remove('hidden');
                    }
                }
            }
            persistSave();
            window.GS_AUDIO.playLevelUpSfx(); renderMenu();
        },
        startSelected() { window.GS_AUDIO.playUiClick(900); startGameplay(selectedMode); },
        retry() { startGameplay(play ? play.mode.id : selectedMode); },
        openLabFromResult() {
            activeTab = 'lab';
            window.GS_APP.returnToMenu();
        },
        pickLevelUpgrade(idx) {
            if (!play || play.subModal !== 'levelup') return;
            const c = play.currentLevelChoices[idx]; if (!c) return;
            window.GS_AUDIO.playUiClick(920); applyUpgradeChoice(c);
            document.getElementById('levelup-overlay').classList.add('hidden');
            play.subModal = null;
        },
        rerollLevelUp() {
            if (!play || play.subModal !== 'levelup' || play.rerollsLeft <= 0) return;
            play.rerollsLeft--;
            const prevKeys = new Set(play.currentLevelChoices.map((c) => c.key));
            window.GS_AUDIO.playRouletteTickSfx(4); openLevelUpModal(prevKeys);
        },
        closeChestModal() {
            if (!play || play.subModal !== 'chest') return;
            document.getElementById('chest-overlay').classList.add('hidden');
            play.subModal = null; window.GS_AUDIO.playUiClick(860);
        },
        skipBossIntro() { if (play && play.subModal === 'boss_intro') finishBossIntro(); },
        useWarpFlash() { activateWarpFlash(); },
        toggleMute() {
            const m = !window.GS_AUDIO.isMuted(); window.GS_AUDIO.setMuted(m);
            document.querySelectorAll('.mute-btn').forEach((b) => {
                b.textContent = b.dataset.compact === '1' ? (m ? '🔇' : '🔊') : (m ? '🔇 音OFF' : '🔊 音ON');
            });
        },
        returnToMenu() {
            window.GS_AUDIO.stopBgm();
            if (play && play.chestState && play.chestState.timer) clearInterval(play.chestState.timer);
            appState = 'menu'; play = null;
            document.getElementById('play-screen').classList.add('hidden');
            document.getElementById('levelup-overlay').classList.add('hidden');
            document.getElementById('chest-overlay').classList.add('hidden');
            document.getElementById('boss-intro-banner').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-screen').classList.remove('hidden');
            renderMenu();
        },
        goHub()  { window.GS_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { window.GS_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { if (window.GS_AUDIO) window.GS_AUDIO.suspend(); }
        else { lastTs = 0; if (window.GS_AUDIO) window.GS_AUDIO.resume(); if (appState === 'playing') requestAnimationFrame(syncCanvasSize); }
    });
    window.addEventListener('resize', () => { if (appState === 'playing') syncCanvasSize(); });
    window.addEventListener('orientationchange', () => {
        setTimeout(() => { if (appState === 'playing') syncCanvasSize(); }, 140);
        setTimeout(() => { if (appState === 'playing') syncCanvasSize(); }, 340);
    });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (appState === 'playing') syncCanvasSize(); });
    window.addEventListener('beforeunload', () => { if (window.GS_AUDIO) window.GS_AUDIO.stopBgm(); });

    window.addEventListener('DOMContentLoaded', () => {
        if (!isGrayUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindInputs();
        renderMenu();
        requestAnimationFrame(tick);
    });
})();
