// 魔界サウナ村!! DX v5 — AIKI Exclusive Super Ghouls 'n Ghosts Style Action Minigame
// v5 Upgrades: Long-Range Multi-Hit Bucket Boomerang (~400-480px + Y-Track Return), Safe Zone Removed,
//              8-Pattern Boss Moveset (Bouncing Handcuffs, Destructible Homing Tags, Multi-Slam Quakes, Laser-Telegraphed Cross Storm),
//              Balanced Boss HP Pool (68 / 96 / 135 HP) + Rage Mode at 50% HP!
(function () {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const V_W = 960;
    const V_H = 540;
    const TILE = 48;
    const GROUND_Y = 456;
    const GRAVITY = 0.62;
    const MAX_FALL = 14.2;

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const MAKAI_SAVE_KEY = 'back_alley_aiki_makai_save_v1';
    const DARKUNKO_UNLOCK_KEY = 'back_alley_aiki_makai_unlocked_v1';
    const COIN_TO_BP_RATE = 10;

    // =========================================================================
    // 1. STRICT MAIN-GAME AIKI UNLOCK CHECK & SAVE SYNC
    // =========================================================================
    function isAikiUnlockedInMainGame() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return !!(
                (parsed.vsUnlocked && parsed.vsUnlocked.aiki) ||
                (parsed.challengeUnlocked && parsed.challengeUnlocked.aiki)
            );
        } catch (e) { return false; }
    }

    function loadMakaiSave() {
        try {
            const raw = localStorage.getItem(MAKAI_SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    cleared: Array.isArray(parsed.cleared) ? parsed.cleared : [false, false, false],
                    bestScores: Array.isArray(parsed.bestScores) ? parsed.bestScores : [0, 0, 0],
                    princessRescued: !!parsed.princessRescued
                };
            }
        } catch (e) {}
        return { cleared: [false, false, false], bestScores: [0, 0, 0], princessRescued: false };
    }

    function saveMakaiSave(data) {
        try { localStorage.setItem(MAKAI_SAVE_KEY, JSON.stringify(data)); } catch (e) {}
    }

    function syncMainGameSave(bpGain, unlockDarkUnko) {
        const gain = Math.max(0, Math.round(bpGain || 0));
        if (unlockDarkUnko) {
            try { localStorage.setItem(DARKUNKO_UNLOCK_KEY, '1'); } catch (e) {}
        }
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return { synced: false, totalBp: null, unlockedNow: !!unlockDarkUnko };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return { synced: false, totalBp: null, unlockedNow: !!unlockDarkUnko };
            if (gain > 0) parsed.brawlPoints = (Number(parsed.brawlPoints) || 0) + gain;
            if (unlockDarkUnko) {
                parsed.vsUnlocked = Object.assign({}, parsed.vsUnlocked || {}, { darkunko: true });
                parsed.challengeUnlocked = Object.assign({}, parsed.challengeUnlocked || {}, { darkunko: true });
            }
            localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(parsed));
            return { synced: true, totalBp: parsed.brawlPoints, unlockedNow: !!unlockDarkUnko };
        } catch (e) {
            return { synced: false, totalBp: null, unlockedNow: !!unlockDarkUnko };
        }
    }

    let makaiSave = loadMakaiSave();
    let currentStageIdx = 0;

    // =========================================================================
    // 2. GOTHIC RETRO WEBAUDIO SFX & BGM
    // =========================================================================
    const audio = (() => {
        let actx = null;
        let bgmOn = true;
        let bgmTimer = null;
        let stepIdx = 0;

        function ensureCtx() {
            if (!actx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) actx = new AC();
            }
            if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
            return actx;
        }

        function tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
            const c = ensureCtx();
            if (!c) return;
            const now = c.currentTime + delay;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(g); g.connect(c.destination);
            osc.start(now); osc.stop(now + dur + 0.02);
        }

        function noise(dur = 0.14, vol = 0.10) {
            const c = ensureCtx();
            if (!c) return;
            const len = Math.max(1, Math.floor(c.sampleRate * dur));
            const buf = c.createBuffer(1, len, c.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
            const src = c.createBufferSource();
            src.buffer = buf;
            const g = c.createGain();
            g.gain.setValueAtTime(vol, c.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
            src.connect(g); g.connect(c.destination);
            src.start();
        }

        const STAGE_MELS = [
            // STAGE 1: 呪いの墓場（王道ゴシック・マイナー）
            [294, 0, 349, 440, 415, 0, 349, 330, 294, 0, 262, 294, 349, 0, 440, 0,
             523, 0, 494, 440, 415, 0, 440, 349, 330, 349, 294, 0, 220, 0, 294, 0],
            // STAGE 2: 血の廃病院（不気味な緊張シンセ＆半音進行）
            [330, 0, 349, 330, 311, 0, 294, 0, 330, 392, 466, 0, 440, 0, 392, 0,
             349, 0, 330, 311, 294, 0, 262, 247, 294, 0, 330, 0, 311, 294, 247, 0],
            // STAGE 3: 万引き魔界城（勇壮＆切迫ラストマーチ）
            [440, 440, 523, 0, 587, 0, 659, 587, 523, 494, 440, 0, 392, 440, 523, 0,
             659, 0, 622, 659, 784, 0, 659, 587, 523, 587, 659, 523, 494, 0, 440, 0]
        ];
        const STAGE_BASS = [
            [147, 147, 110, 147, 139, 139, 110, 139, 131, 131, 98, 131, 110, 110, 131, 139],
            [165, 0, 165, 156, 147, 0, 147, 139, 131, 0, 131, 123, 110, 123, 131, 156],
            [220, 220, 165, 220, 196, 196, 147, 196, 175, 175, 131, 175, 165, 165, 196, 208]
        ];

        function startBgm() {
            stopBgm();
            if (!bgmOn) return;
            ensureCtx();
            bgmTimer = setInterval(() => {
                if (!bgmOn || gamePhase !== 'playing') return;
                const mel = STAGE_MELS[currentStageIdx] || STAGE_MELS[0];
                const bas = STAGE_BASS[currentStageIdx] || STAGE_BASS[0];
                const m = mel[stepIdx % mel.length];
                const b = bas[stepIdx % bas.length];
                const pitch = bossActive ? 1.12 : 1.0;
                const wave = currentStageIdx === 1 ? 'square' : 'sawtooth';
                if (m > 0) tone(m * pitch, 0.11, wave, 0.022);
                if (stepIdx % 2 === 0 && b > 0) tone(b * pitch, 0.14, 'triangle', 0.044);
                stepIdx++;
            }, currentStageIdx === 2 ? 124 : 135);
        }
        function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

        return {
            init: ensureCtx,
            toggleBgm() {
                bgmOn = !bgmOn;
                if (bgmOn && gamePhase === 'playing') startBgm();
                else stopBgm();
                return bgmOn;
            },
            startBgm, stopBgm,
            jump(isDouble) { tone(isDouble ? 460 : 270, 0.13, 'square', 0.075, isDouble ? 920 : 580); },
            throwWep(kind) {
                if (kind === 'hamburg') tone(220, 0.12, 'triangle', 0.09, 440);
                else if (kind === 'knife') tone(920, 0.06, 'square', 0.065, 420);
                else if (kind === 'spear') tone(440, 0.12, 'sawtooth', 0.075, 190);
                else if (kind === 'bucket') tone(520, 0.11, 'square', 0.075, 290);
                else tone(680, 0.08, 'square', 0.075, 340);
            },
            explode() { noise(0.18, 0.13); tone(160, 0.16, 'sawtooth', 0.08, 55); },
            crumble() { noise(0.11, 0.08); tone(150, 0.12, 'triangle', 0.07, 70); },
            dart() { tone(760, 0.07, 'sawtooth', 0.05, 320); },
            chargeTick(lv) { tone(lv >= 2 ? 880 : 540, 0.07, 'triangle', 0.07, lv >= 2 ? 1320 : 720); },
            skillCast() { [440, 660, 880].forEach((f, idx) => tone(f, 0.11, 'square', 0.07, f * 1.15, idx * 0.04)); },
            magicCast() {
                noise(0.28, 0.15);
                [392, 523, 659, 784, 1046, 1318].forEach((f, idx) => tone(f, 0.18, 'sawtooth', 0.075, f * 1.15, idx * 0.05));
            },
            bossBreak() {
                noise(0.22, 0.16);
                [784, 988, 1318].forEach((f, i) => tone(f, 0.14, 'square', 0.09, null, i * 0.05));
            },
            slamQuake() { noise(0.20, 0.14); tone(120, 0.22, 'sawtooth', 0.10, 42); },
            shieldBlock() { tone(1200, 0.09, 'square', 0.09, 1760); },
            chestReveal() { [330, 440, 587, 784].forEach((f, idx) => tone(f, 0.09, 'triangle', 0.08, null, idx * 0.04)); },
            hitEnemy() { noise(0.08, 0.10); tone(320, 0.09, 'square', 0.08, 130); },
            armorBreak() {
                noise(0.24, 0.15);
                [620, 440, 290, 160].forEach((f, idx) => tone(f, 0.09, 'sawtooth', 0.09, f * 0.7, idx * 0.045));
            },
            armorEquip(lv) {
                const notes = lv >= 3 ? [523, 659, 784, 1046, 1318] : (lv === 2 ? [440, 554, 659, 880] : [392, 523, 659]);
                notes.forEach((f, idx) => tone(f, 0.11, 'square', 0.08, null, idx * 0.055));
            },
            chestOpen() { [440, 587, 880].forEach((f, idx) => tone(f, 0.10, 'triangle', 0.085, null, idx * 0.05)); },
            coin() { tone(988, 0.06, 'square', 0.07); tone(1319, 0.14, 'square', 0.075, null, 0.055); },
            bossAlarm() { tone(1100, 0.07, 'sawtooth', 0.075); tone(820, 0.09, 'sawtooth', 0.075, null, 0.07); },
            bossHit() { noise(0.11, 0.12); tone(210, 0.12, 'sawtooth', 0.09, 95); },
            bossDefeat() {
                noise(0.32, 0.15);
                [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, 'square', 0.085, null, i * 0.11));
            },
            die() { [330, 294, 247, 196, 147].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.085, f * 0.85, i * 0.12)); },
            zap() { noise(0.10, 0.07); tone(1480, 0.09, 'sawtooth', 0.06, 620); },
            endingFanfare() {
                const notes = [523, 659, 784, 1046, 988, 1046, 1319];
                notes.forEach((f, i) => tone(f, i === 6 ? 0.45 : 0.18, 'triangle', 0.09, null, i * 0.16));
            },
            kissChime() {
                [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.34, 'sine', 0.085, f * 1.02, i * 0.075));
            }
        };
    })();

    // =========================================================================
    // 3. MAIN-GAME CHARACTER VISUAL BRIDGE (AIKI + Monsters via renderFighter!)
    // =========================================================================
    const MainCharVisuals = (() => {
        const dummyCache = Object.create(null);

        function hasRendererFor(charId) {
            if (typeof renderFighter !== 'function') return false;
            const hasBuiltin = (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && !!CHARACTER_BODY_RENDERERS[charId]);
            const hasAddon = (typeof BABCharRegistry !== 'undefined' && typeof BABCharRegistry.isRegistered === 'function' && BABCharRegistry.isRegistered(charId));
            return hasBuiltin || hasAddon;
        }

        function getDummy(charId) {
            if (!dummyCache[charId]) {
                const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
                dummyCache[charId] = {
                    id: charId, name: charId, isP1: true, x: 0, y: gY, vx: 0, vy: 0, facing: 1,
                    hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0, state: 'idle', _trueState: 'idle',
                    stateTimer: 0, animTime: 0, attackType: null, attackVariant: null, attackFrame: 0,
                    isGrounded: true, auraId: 'none', afterimages: [], customState: {}, eyeSwellLevel: 0,
                    invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0, freezeTimer: 0, burnTimer: 0,
                    timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0, isDashing: false, dashDir: 0,
                    isInvisible: false, isFlying: false, knockdownLanded: false, wakeupType: null,
                    wakeupTimer: 0, justLinkFlashTimer: 0, commandFlashTimer: 0, _hairSpringAngle: 0
                };
            }
            return dummyCache[charId];
        }

        const FIXED_CHAR_HEIGHTS = {
            baby: 138,
            drskull: 176,
            dragon: 240,
            bacteria: 148
        };
        function getMetrics(charId) {
            return { height: FIXED_CHAR_HEIGHTS[charId] || 185 };
        }

        function draw(targetCtx, charId, footX, footY, targetHeight, opts = {}) {
            if (!hasRendererFor(charId)) return false;
            const d = getDummy(charId);
            const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
            const m = getMetrics(charId);
            const scale = targetHeight / m.height;
            const sx = (opts.scaleX || 1.15) * scale;
            const sy = (opts.scaleY || 1.0) * scale;

            d.x = 0; d.y = gY; d.facing = opts.facing === -1 ? -1 : 1;
            d.state = opts.state || 'idle'; d._trueState = d.state;
            d.attackType = opts.attackType || null; d.attackVariant = opts.attackVariant || null;
            d.attackFrame = opts.attackFrame || 0;
            d.animTime = opts.animTime !== undefined ? opts.animTime : frameCount;
            d.isGrounded = opts.isGrounded !== undefined ? !!opts.isGrounded : true;
            d.hp = opts.hp !== undefined ? opts.hp : 1000;
            d.maxHp = opts.maxHp !== undefined ? opts.maxHp : 1000;
            d.eyeSwellLevel = opts.eyeSwellLevel || 0;
            d.isFlying = !!opts.isFlying;
            window.frameCounter = frameCount;
            window.gameState = 'playing';

            targetCtx.save();
            targetCtx.translate(footX, footY);
            if (opts.rotation) {
                targetCtx.translate(0, -targetHeight * 0.5);
                targetCtx.rotate(opts.rotation);
                targetCtx.translate(0, targetHeight * 0.5);
            }
            if (opts.clipBottom) {
                targetCtx.beginPath();
                targetCtx.rect(-targetHeight * 1.8, -targetHeight * 2.0, targetHeight * 3.6, targetHeight * 2.0 + 1);
                targetCtx.clip();
            }
            targetCtx.scale(sx, sy);
            targetCtx.translate(0, -gY);
            try { renderFighter(d, targetCtx); } catch (e) { targetCtx.restore(); return false; }
            targetCtx.restore();
            return true;
        }
        return { draw, hasRendererFor };
    })();

    // =========================================================================
    // 4. 5 WEAPONS (EACH WITH UNIQUE LV.1 & LV.2 CHARGE!), RANDOM CHESTS & STAGES
    // =========================================================================
    const WEAPONS = {
        phone:   { id: 'phone',   name: 'スマホ',           icon: '📱', dmg: 1, cd: 12, lv1Name: '📶5G追尾ミサイル×3', lv2Name: '⚡緊急通報サンダー' },
        hamburg: { id: 'hamburg', name: '煮込みハンバーグ', icon: '🍖', dmg: 2, cd: 18, lv1Name: '🍳鉄板ジャンボ爆弾', lv2Name: '☄️デミグラス・メテオ' },
        knife:   { id: 'knife',   name: 'ナイフ',           icon: '🗡', dmg: 1, cd: 8,  lv1Name: '✨5方向ファンダガー', lv2Name: '🌪熱波トルネード' },
        spear:   { id: 'spear',   name: 'やり',             icon: '🔱', dmg: 2, cd: 17, lv1Name: '⚡雷鳴ドリルランス', lv2Name: '🐉聖槍サウナドラゴン' },
        bucket:  { id: 'bucket',  name: '桶ブーメラン',     icon: '🪣', dmg: 2, cd: 17, lv1Name: '🌀回転桶バリア×3',  lv2Name: '☀️ロウリュ・サンフレア' }
    };
    const WEAPON_IDS = ['phone', 'hamburg', 'knife', 'spear', 'bucket'];
    const ARMOR_NAMES = ['🍓パンツ一丁!!', '🛡銀の騎士鎧', '💚緑の熱波鎧', '👑黄金のサウナ鎧'];

    function buildMakaiStage(idx) {
        const solids = [];
        const moving = [];
        const crumble = [];
        const spikes = [];
        const pendulums = [];
        const geysers = [];
        const turrets = [];
        const wisps = [];       // STAGE 1固有：浮遊人魂（武器で撃墜可！）
        const stretchers = [];  // STAGE 2固有：暴走無人ストレッチャー
        const shockFloors = []; // STAGE 2固有：漏電・高圧電気ショック床
        const laserGates = [];  // STAGE 3固有：万引き防犯赤外線レーザーゲート
        const chests = [];
        const enemies = [];
        const graves = [];
        const checkpoints = [];

        const addGround = (tx, tw, topY = GROUND_Y) => {
            solids.push({ x: tx * TILE, y: topY, w: tw * TILE, h: V_H - topY + 60, kind: 'ground' });
        };
        const addLedge = (tx, ty, tw) => {
            solids.push({ x: tx * TILE, y: GROUND_Y - ty * TILE, w: tw * TILE, h: 26, kind: 'ledge' });
        };
        const addCrumble = (tx, ty, tw = 2.2) => {
            crumble.push({ x: tx * TILE, y: GROUND_Y - ty * TILE, w: tw * TILE, h: 24, state: 'solid', timer: 0 });
        };
        const addSpikes = (tx, tw = 2, tilesUp = 0, phase = 0, period = 156) => {
            spikes.push({ x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 24, w: tw * TILE, h: 24, period, phase, activeStart: 84, activeDur: 54, state: 'down' });
        };
        // ★振り子ギロチン：最下端が GROUND_Y - 68 を通過（立ちAIKIには当たり、深いしゃがみAIKIの頭上16pxを余裕で抜ける！）
        const addPendulum = (tx, len = 185, speed = 0.042, phase = 0, maxAng = 0.92) => {
            const pivotX = tx * TILE;
            const pivotY = GROUND_Y - 88 - len;
            pendulums.push({ pivotX, pivotY, len, maxAng, speed, phase, bobR: 20, bx: pivotX, by: pivotY + len });
        };
        const addGeyser = (tx, phase = 0, maxH = 165, period = 170) => {
            geysers.push({ x: tx * TILE, y: GROUND_Y, w: 46, maxH, period, phase, curH: 0, state: 'idle' });
        };
        // ★ガーゴイル矢罠：GROUND_Y - 80（立ちAIKIの胸高・しゃがみAIKIの頭上20px以上を明確に飛び越える！）
        const addTurret = (tx, dir = -1, tilesUp = 0, phase = 0, period = 112) => {
            turrets.push({ x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 86, w: 42, h: 86, dir, period, phase });
        };
        // ★STAGE 1固有：ゆらゆら漂う呪いの人魂（武器で撃墜すれば+150点！）
        const addWisp = (tx, tilesUp = 1.6, ampY = 34, speed = 0.055, phase = 0) => {
            const bx = tx * TILE, by = GROUND_Y - tilesUp * TILE;
            wisps.push({ x: bx, y: by, baseX: bx, baseY: by, w: 26, h: 26, ampY, speed, phase, alive: true, respawnTimer: 0 });
        };
        // ★STAGE 2固有：廊下を往復暴走する無人ストレッチャー（ジャンプで飛び越えろ！）
        const addStretcher = (txMin, txMax, speed = 3.2, startDir = -1) => {
            const xMin = txMin * TILE, xMax = txMax * TILE;
            stretchers.push({ x: startDir < 0 ? xMax : xMin, y: GROUND_Y - 40, w: 72, h: 40, xMin, xMax, vx: startDir * speed });
        };
        // ★STAGE 2固有：漏電・高圧電気ショック床（黄色スパーク予兆 ➔ 青白電撃！）
        const addShockFloor = (tx, tw = 2.6, phase = 0, period = 152) => {
            shockFloors.push({ x: tx * TILE, y: GROUND_Y - 20, w: tw * TILE, h: 20, phase, period, state: 'idle' });
        };
        // ★STAGE 3固有：防犯赤外線レーザーゲート（mode:'crouch'=高レーザーしゃがみ回避 / mode:'gate'=点滅バリア！）
        const addLaserGate = (tx, mode = 'crouch', phase = 0, period = 136) => {
            laserGates.push({ x: tx * TILE, y: GROUND_Y - 128, w: 96, h: 128, mode, phase, period, active: false, warn: false });
        };
        // ★宝箱：中身は毎回開封時にランダム抽選（'random'）！
        const addChest = (tx, tilesUp, hidden = false, triggerTx = null, triggerJump = false) => {
            chests.push({
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 48, w: 56, h: 48,
                opened: false, reward: 'random',
                hidden: !!hidden,
                revealed: !hidden,
                triggerX: (triggerTx !== null ? triggerTx : tx - 1.5) * TILE,
                triggerJump: !!triggerJump,
                riseAnim: hidden ? 0 : 1
            });
        };
        const addEnemy = (kind, tx, tilesUp = 0) => {
            if (kind === 'zombie') {
                enemies.push({ kind, charId: 'baby', x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 84, w: 48, h: 84, vx: -1.65, vy: 0, facing: -1, hp: 2, maxHp: 2, hurtFlash: 0, state: 'alive' });
            } else if (kind === 'skull') {
                enemies.push({ kind, charId: 'drskull', x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 98, w: 50, h: 98, vx: -1.4, vy: 0, facing: -1, hp: 3, maxHp: 3, shootCd: 72 + Math.floor(Math.random() * 35), hurtFlash: 0, state: 'alive' });
            } else if (kind === 'dragon') {
                const bx = tx * TILE, by = GROUND_Y - tilesUp * TILE - 92;
                enemies.push({ kind, charId: 'dragon', x: bx, y: by, baseX: bx, baseY: by, w: 66, h: 82, vx: -2.25, vy: 0, facing: -1, hp: 3, maxHp: 3, phase: Math.random() * 6, swoopCd: 62, hurtFlash: 0, state: 'alive' });
            } else if (kind === 'slime') {
                enemies.push({ kind, charId: 'bacteria', x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 76, w: 48, h: 76, vx: -1.85, vy: 0, facing: -1, hp: 2, maxHp: 2, hopCd: 44, hurtFlash: 0, state: 'alive' });
            }
        };
        const addCP = (tx, label) => checkpoints.push({ x: tx * TILE, reached: false, label });

        const worldTiles = (idx === 2 ? 176 : (idx === 1 ? 166 : 156));
        const worldW = worldTiles * TILE;
        const bossArenaX = worldW - 20 * TILE;
        const arenaStartTx = Math.round(bossArenaX / TILE);

        if (idx === 0) {
            // === STAGE 1: 呪いの墓場サウナ ===
            addGround(0, 24); addGround(28, 22); addGround(56, 20);
            addGround(82, 24); addGround(112, 20); addGround(136, 22);

            addCrumble(24.6, 0.9, 2.4);
            addCrumble(51.4, 1.3, 2.2); addCrumble(53.9, 2.1, 2.0);
            addCrumble(107.2, 1.4, 2.4);

            moving.push({ x: 77.6 * TILE, y: GROUND_Y - 1.6 * TILE, w: 118, h: 24, x0: 76.8 * TILE, y0: GROUND_Y - 1.2 * TILE, x1: 79.4 * TILE, y1: GROUND_Y - 2.8 * TILE, speed: 0.030, phase: 0, prevX: 77.6 * TILE, prevY: GROUND_Y - 1.6 * TILE });
            moving.push({ x: 133.2 * TILE, y: GROUND_Y - 1.8 * TILE, w: 114, h: 24, x0: 132.6 * TILE, y0: GROUND_Y - 1.2 * TILE, x1: 134.2 * TILE, y1: GROUND_Y - 2.8 * TILE, speed: 0.032, phase: 1.0, prevX: 133.2 * TILE, prevY: GROUND_Y - 1.8 * TILE });

            addLedge(8, 2.5, 5); addLedge(16, 3.8, 5);
            addLedge(32, 2.6, 5); addLedge(39, 4.0, 5);
            addLedge(60, 2.6, 5); addLedge(68, 3.8, 5);
            addLedge(88, 2.7, 5); addLedge(96, 4.0, 5);
            addLedge(116, 2.6, 5); addLedge(123, 4.0, 4);

            addSpikes(13.5, 2, 0, 0); addSpikes(36.0, 2, 0, 60);
            addTurret(22.5, -1, 0, 20, 118);
            addPendulum(65.0, 175, 0.040, 0);
            addGeyser(73.5, 10, 160);
            addTurret(103.5, -1, 0, 40, 112);
            addSpikes(92.0, 2, 0, 30);
            addPendulum(119.5, 180, 0.044, 1.2);
            // STAGE 1固有：漂う墓場の人魂（撃ち落とせる！）
            addWisp(15.5, 1.9, 32, 0.055, 0); addWisp(26.0, 2.3, 38, 0.06, 1.4);
            addWisp(52.8, 2.5, 36, 0.058, 2.1); addWisp(74.0, 2.0, 34, 0.055, 0.8);
            addWisp(95.0, 2.2, 36, 0.06, 3.0); addWisp(109.0, 2.4, 38, 0.055, 1.0);
            addWisp(129.8, 1.9, 32, 0.06, 2.5);

            addChest(6.5, 0, false);
            addChest(18.0, 3.8, true, 16.8, true);
            addChest(34.0, 2.6, false);
            addChest(40.5, 4.0, false);
            addChest(62.0, 0, false);
            addChest(70.0, 3.8, true, 68.8, false);
            addChest(90.0, 2.7, false);
            addChest(98.0, 4.0, true, 96.8, true);
            addChest(118.0, 2.6, false);
            addChest(128.5, 0, true, 127.2, false);

            addCP(45.5, '🚩 中間1'); addCP(84.5, '🚩 中間2'); addCP(125.0, '🚩 ボス前');

            addEnemy('zombie', 10); addEnemy('slime', 19); addEnemy('dragon', 26.2, 4.0);
            addEnemy('skull', 31); addEnemy('zombie', 39); addEnemy('dragon', 53.0, 4.2);
            addEnemy('zombie', 59); addEnemy('skull', 69); addEnemy('dragon', 78.5, 4.0);
            addEnemy('slime', 89); addEnemy('zombie', 95); addEnemy('skull', 99);
            addEnemy('dragon', 109.0, 4.2); addEnemy('zombie', 115); addEnemy('slime', 121);

            for (let gx = 4; gx < 134; gx += 6) graves.push({ x: gx * TILE, kind: gx % 2 === 0 ? 'grave' : 'torch' });
        } else if (idx === 1) {
            // === STAGE 2: 血の廃病院回廊 ===
            addGround(0, 20); addGround(26, 26); addGround(58, 24);
            addGround(88, 26); addGround(120, 22); addGround(146, 22);

            addCrumble(21.4, 1.3, 2.2); addCrumble(23.9, 2.2, 2.0);
            addCrumble(83.2, 1.4, 2.2); addCrumble(85.7, 2.4, 2.0);
            addCrumble(142.8, 1.8, 2.2);

            moving.push({ x: 53.6 * TILE, y: GROUND_Y - 1.8 * TILE, w: 118, h: 24, x0: 52.8 * TILE, y0: GROUND_Y - 1.4 * TILE, x1: 55.6 * TILE, y1: GROUND_Y - 3.1 * TILE, speed: 0.032, phase: 0, prevX: 53.6 * TILE, prevY: GROUND_Y - 1.8 * TILE });
            moving.push({ x: 115.6 * TILE, y: GROUND_Y - 2.0 * TILE, w: 118, h: 24, x0: 114.8 * TILE, y0: GROUND_Y - 3.2 * TILE, x1: 117.6 * TILE, y1: GROUND_Y - 1.4 * TILE, speed: 0.034, phase: 0.8, prevX: 115.6 * TILE, prevY: GROUND_Y - 2.0 * TILE });

            addLedge(7, 2.6, 5); addLedge(14, 4.1, 4);
            addLedge(30, 2.7, 5); addLedge(38, 4.1, 6);
            addLedge(63, 2.7, 5); addLedge(71, 4.1, 5);
            addLedge(96, 2.8, 5); addLedge(104, 4.2, 5);
            addLedge(124, 2.7, 5); addLedge(132, 4.1, 4);

            // STAGE 2固有：暴走ストレッチャー＆漏電ショック床＆手術室メス振り子！
            addPendulum(11.5, 175, 0.044, 0);
            addShockFloor(15.2, 2.5, 10);
            addStretcher(27.5, 43.0, 3.3, -1);
            addTurret(37.5, -1, 0, 15, 112);
            addShockFloor(42.0, 2.6, 55);
            addPendulum(65.0, 180, 0.046, 0.5);
            addStretcher(60.0, 78.5, 3.6, 1);
            addShockFloor(75.5, 2.6, 30);
            addTurret(102.0, -1, 0, 0, 106);
            addShockFloor(107.5, 2.8, 0);
            addStretcher(96.0, 112.0, 3.8, -1);
            addShockFloor(125.5, 2.6, 40);
            addPendulum(131.5, 178, 0.048, 1.0);
            addShockFloor(138.8, 2.4, 70);

            addChest(8.5, 2.6, false); addChest(15.5, 4.1, true, 14.5, true);
            addChest(31.5, 0, false); addChest(40.0, 4.1, true, 38.8, false);
            addChest(64.5, 2.7, false); addChest(73.0, 4.1, false);
            addChest(98.0, 2.8, false); addChest(106.0, 4.2, true, 104.8, true);
            addChest(125.5, 0, false); addChest(137.5, 0, true, 136.5, false);

            addCP(48.5, '🚩 中間1'); addCP(91.5, '🚩 中間2'); addCP(135.5, '🚩 院長室前');

            addEnemy('skull', 9); addEnemy('slime', 18); addEnemy('dragon', 23.0, 4.2);
            addEnemy('zombie', 29); addEnemy('skull', 33); addEnemy('dragon', 44.0, 4.2);
            addEnemy('dragon', 55.0, 4.2); addEnemy('zombie', 61); addEnemy('slime', 68);
            addEnemy('skull', 75); addEnemy('dragon', 85.0, 4.2); addEnemy('zombie', 95);
            addEnemy('skull', 100); addEnemy('dragon', 110.0, 4.2); addEnemy('dragon', 117.0, 4.3);
            addEnemy('slime', 123); addEnemy('skull', 130);

            for (let gx = 4; gx < 144; gx += 6) graves.push({ x: gx * TILE, kind: gx % 2 === 0 ? 'pillar' : 'torch' });
        } else {
            // === STAGE 3: 万引き魔界城・玉座 ===
            addGround(0, 20); addGround(26, 26); addGround(58, 26);
            addGround(90, 26); addGround(122, 26); addGround(154, 24);

            addCrumble(21.4, 1.3, 2.2); addCrumble(23.9, 2.3, 2.0);
            addCrumble(53.4, 1.5, 2.2); addCrumble(55.9, 2.5, 2.0);
            addCrumble(117.4, 1.5, 2.2); addCrumble(119.9, 2.5, 2.0);

            moving.push({ x: 85.6 * TILE, y: GROUND_Y - 2.0 * TILE, w: 118, h: 24, x0: 84.8 * TILE, y0: GROUND_Y - 1.5 * TILE, x1: 87.6 * TILE, y1: GROUND_Y - 3.3 * TILE, speed: 0.034, phase: 0, prevX: 85.6 * TILE, prevY: GROUND_Y - 2.0 * TILE });
            moving.push({ x: 149.6 * TILE, y: GROUND_Y - 2.0 * TILE, w: 118, h: 24, x0: 148.8 * TILE, y0: GROUND_Y - 3.2 * TILE, x1: 151.6 * TILE, y1: GROUND_Y - 1.5 * TILE, speed: 0.036, phase: 1.0, prevX: 149.6 * TILE, prevY: GROUND_Y - 2.0 * TILE });

            addLedge(7, 2.8, 5); addLedge(14, 4.2, 4);
            addLedge(30, 2.8, 5); addLedge(38, 4.2, 5);
            addLedge(63, 2.8, 5); addLedge(72, 4.2, 5);
            addLedge(96, 2.8, 5); addLedge(104, 4.2, 5);
            addLedge(127, 2.8, 5); addLedge(135, 4.2, 5);

            // STAGE 3固有：万引き防犯赤外線レーザーゲート＆灼熱マグマ間欠泉＆魔界城2連ギロチン！
            addLaserGate(10.5, 'crouch', 0, 130);
            addTurret(18.5, -1, 0, 10, 104);
            addLaserGate(32.5, 'gate', 20, 136);
            addGeyser(40.5, 25, 175);
            addPendulum(45.5, 182, 0.048, 1.5);
            addLaserGate(65.5, 'crouch', 40, 128);
            addTurret(76.5, -1, 0, 30, 102);
            addGeyser(80.5, 0, 180);
            addPendulum(100.0, 180, 0.050, 0.4);
            addLaserGate(106.0, 'gate', 10, 132);
            addGeyser(112.0, 50, 180);
            addGeyser(129.0, 15, 180);
            addLaserGate(134.0, 'crouch', 30, 126);
            addTurret(140.0, -1, 0, 0, 98);

            addChest(8.0, 0, false); addChest(15.5, 4.2, true, 14.5, true);
            addChest(31.5, 2.8, false); addChest(39.5, 4.2, true, 38.5, false);
            addChest(64.5, 2.8, false); addChest(73.5, 4.2, true, 72.5, true);
            addChest(97.5, 0, false); addChest(105.5, 4.2, false);
            addChest(128.5, 2.8, false); addChest(136.5, 4.2, true, 135.5, true);
            addChest(155.8, 0, true, 155.0, false);

            addCP(49.5, '🚩 中間1'); addCP(93.0, '🚩 中間2'); addCP(144.0, '🚩 玉座前');

            addEnemy('zombie', 9); addEnemy('skull', 15); addEnemy('dragon', 23.0, 4.2);
            addEnemy('slime', 29); addEnemy('skull', 37); addEnemy('dragon', 43.0, 4.3);
            addEnemy('dragon', 55.0, 4.2); addEnemy('zombie', 61); addEnemy('skull', 70);
            addEnemy('slime', 74); addEnemy('dragon', 86.5, 4.4); addEnemy('zombie', 97);
            addEnemy('skull', 103); addEnemy('dragon', 110.0, 4.3); addEnemy('dragon', 119.0, 4.3);
            addEnemy('slime', 125); addEnemy('skull', 132);

            for (let gx = 4; gx < 170; gx += 6) graves.push({ x: gx * TILE, kind: 'torch' });
        }

        // ★全ステージ共通・ボスアリーナ立体回避足場×3（端ハメ解消＆立体戦術アリーナ！）
        const aLeftTx = arenaStartTx + 2.2;
        const aRightTx = arenaStartTx + (idx === 2 ? 11.4 : 12.6);
        const aHighTx = arenaStartTx + 6.8;
        addLedge(aLeftTx, 2.3, 3.6);
        addLedge(aRightTx, 2.3, 3.6);
        addLedge(aHighTx, 4.4, 4.6);

        // 救援宝箱が投下される6か所の戦略ポイント（毎回ランダム抽選！）
        const supplySpots = [
            { x: (arenaStartTx + 3.2) * TILE, y: GROUND_Y, label: '左下床' },
            { x: (arenaStartTx + 8.8) * TILE, y: GROUND_Y, label: '中央床' },
            { x: (arenaStartTx + (idx === 2 ? 13.0 : 14.4)) * TILE, y: GROUND_Y, label: '右下床' },
            { x: (aLeftTx + 1.8) * TILE, y: GROUND_Y - 2.3 * TILE, label: '左足場' },
            { x: (aRightTx + 1.8) * TILE, y: GROUND_Y - 2.3 * TILE, label: '右足場' },
            { x: (aHighTx + 2.3) * TILE, y: GROUND_Y - 4.4 * TILE, label: '中央上段' }
        ];

        const formNum = idx + 1;
        // ★いい塩梅のボスHP調整（第1:68 / 第2:96 / 最終:135 — 激闘が味わえる絶妙な手応え！）
        const bossHp = formNum === 3 ? 135 : (formNum === 2 ? 96 : 68);
        const bossW = formNum === 3 ? 136 : (formNum === 2 ? 114 : 104);
        const bossH = formNum === 3 ? 212 : (formNum === 2 ? 190 : 176);
        const boss = {
            form: formNum,
            name: formNum === 3 ? '闇落ちUNKO【最終形態】' : (formNum === 2 ? '闇落ちUNKO【第2形態】' : '闇落ちUNKO【第1形態】'),
            x: worldW - 6.5 * TILE,
            y: GROUND_Y - bossH,
            w: bossW, h: bossH,
            vx: 0, vy: 0, facing: -1,
            hp: bossHp, maxHp: bossHp,
            state: 'waiting',
            aiTimer: 45, rushTimer: 0, poseMode: 'idle', poseTimer: 0, hurtFlash: 0,
            attackCycle: 0,
            lastMoveId: -1,
            slamRemain: 0,
            ultPhase: 'none', // 'none' | 'charge' | 'active'
            ultTimer: 0,
            stunTimer: 0,
            exhaustTimer: 0,
            halfHpUltDone: false,
            rageMode: false,
            minX: bossArenaX + 24, maxX: worldW - bossW - (formNum === 3 ? 130 : 28)
        };

        return {
            idx,
            code: `STAGE ${idx + 1}`,
            name: idx === 0 ? '呪いの墓場サウナ' : (idx === 1 ? '血の廃病院回廊' : '万引き魔界城・玉座'),
            theme: idx === 0 ? 'graveyard' : (idx === 1 ? 'hospital' : 'castle'),
            worldW,
            bossArenaX,
            supplySpots,
            checkpoints,
            solids, moving, crumble, spikes, pendulums, geysers, turrets, wisps, stretchers, shockFloors, laserGates, chests, enemies, graves, boss,
            hasPrincess: (idx === 2),
            princessX: worldW - 76
        };
    }

    // =========================================================================
    // 5. GAME STATE & INPUTS
    // =========================================================================
    let gamePhase = 'title';
    let stage = null;
    let player = null;
    let bossActive = false;
    let cameraX = 0;
    let frameCount = 0;
    let hitStop = 0;
    let shakeTime = 0;
    let shakeMag = 0;
    let magicFlashTimer = 0;
    let magicFlashColor = '#fde047';
    let score = 0;
    let coinsCollected = 0;
    let checkpointReached = false;
    let respawnX = 110;
    let respawnY = GROUND_Y - 94;
    let clearAnimTimer = 0;
    let princessFreed = false;
    let endingState = null; // { timer, armorAtClear, hearts, kissTriggered, princessXCur, subtitle }

    // ボス戦・予告レーザー（回避型クロスストーム）＆救援宝箱システム
    let stormLasers = [];          // { x, timer, maxTimer, dropped }
    let bossSupplyTimer = 540;

    let projectiles = [];
    let orbitBuckets = [];         // 桶Lv.1チャージ：AIKI周囲を高速公転する防御＆攻撃バリア桶×3！
    let magicEffects = [];
    let enemyBullets = [];
    let pickups = [];
    let particles = [];
    let popups = [];

    const input = { left: false, right: false, down: false, jumpHeld: false, jumpPressed: false, throwPressed: false, throwHeld: false };
    const keys = {};
    const touchState = { left: false, right: false, up: false, down: false, jump: false, throw: false };

    function syncInputs() {
        input.left = !!(keys.ArrowLeft || keys.KeyA || touchState.left);
        input.right = !!(keys.ArrowRight || keys.KeyD || touchState.right);
        input.down = !!(keys.ArrowDown || keys.KeyS || touchState.down);
        input.jumpHeld = !!(keys.ArrowUp || keys.KeyW || keys.Space || touchState.jump || touchState.up);
        input.throwHeld = !!(keys.KeyZ || keys.KeyJ || keys.KeyK || keys.KeyX || keys.ShiftLeft || keys.ShiftRight || touchState.throw);
    }

    window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        const was = !!keys[e.code];
        keys[e.code] = true;
        if (!was) {
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') input.jumpPressed = true;
            if (e.code === 'KeyZ' || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.throwPressed = true;
        }
        syncInputs();
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; syncInputs(); });

    // ★フローティング式バーチャルスティック（左右＋しゃがみ特化・追従型）＆広判定斜めボタン！
    (function setupMakaiTouchControls() {
        const stickZone = document.getElementById('stick-zone');
        const stickBase = document.getElementById('stick-base');
        const stickKnob = document.getElementById('stick-knob');
        const dirIndL = document.getElementById('stick-dir-l');
        const dirIndR = document.getElementById('stick-dir-r');
        const dirIndD = document.getElementById('stick-dir-d');

        let lastStickTouch = 0;
        let stickTouchId = null;
        let stickPointerId = null;
        let anchorX = 0;
        let anchorY = 0;
        const MAX_R = 40;
        const FOLLOW_R = 52;
        const DEAD_X = 11;
        const DOWN_Y = 22;

        function clampBaseToZone(lx, ly, rect) {
            const pad = 54;
            return {
                x: Math.max(pad, Math.min(Math.max(pad, rect.width - pad), lx)),
                y: Math.max(pad, Math.min(Math.max(pad, rect.height - pad), ly))
            };
        }

        function applyStickVisual(kx, ky, leftOn, rightOn, downOn) {
            if (stickKnob) stickKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
            if (dirIndL) dirIndL.classList.toggle('on', !!leftOn);
            if (dirIndR) dirIndR.classList.toggle('on', !!rightOn);
            if (dirIndD) dirIndD.classList.toggle('on', !!downOn);
        }

        function applyStickDirs(leftOn, rightOn, downOn) {
            touchState.left = !!leftOn;
            touchState.right = !!rightOn;
            touchState.down = !!downOn;
            touchState.up = false; // スティック上での誤ジャンプを完全防止！
            syncInputs();
        }

        function startStickAt(clientX, clientY) {
            if (!stickZone || !stickBase) return;
            const rect = stickZone.getBoundingClientRect();
            const pos = clampBaseToZone(clientX - rect.left, clientY - rect.top, rect);
            anchorX = rect.left + pos.x;
            anchorY = rect.top + pos.y;
            stickBase.style.left = `${pos.x.toFixed(1)}px`;
            stickBase.style.top = `${pos.y.toFixed(1)}px`;
            stickZone.classList.add('active');
            applyStickVisual(0, 0, false, false, false);
            applyStickDirs(false, false, false);
        }

        function moveStickTo(clientX, clientY) {
            if (!stickZone || !stickBase) return;
            const rect = stickZone.getBoundingClientRect();
            let dx = clientX - anchorX;
            let dy = clientY - anchorY;
            let dist = Math.hypot(dx, dy);

            // 指を大きくスライドした際に中心も優しく追従（左右切り返しの反応速度を最大化！）
            if (dist > FOLLOW_R) {
                const shift = dist - FOLLOW_R;
                const nx = anchorX + (dx / dist) * shift;
                const ny = anchorY + (dy / dist) * shift;
                const clamped = clampBaseToZone(nx - rect.left, ny - rect.top, rect);
                anchorX = rect.left + clamped.x;
                anchorY = rect.top + clamped.y;
                stickBase.style.left = `${clamped.x.toFixed(1)}px`;
                stickBase.style.top = `${clamped.y.toFixed(1)}px`;
                dx = clientX - anchorX;
                dy = clientY - anchorY;
                dist = Math.hypot(dx, dy);
            }

            const kDist = Math.min(MAX_R, dist);
            const kx = dist > 0.001 ? (dx / dist) * kDist : 0;
            const ky = dist > 0.001 ? (dy / dist) * kDist : 0;

            const leftOn  = (dx <= -DEAD_X);
            const rightOn = (dx >= DEAD_X);
            const downOn  = (dy >= DOWN_Y) && (Math.abs(dy) >= Math.abs(dx) * 0.62);

            applyStickVisual(kx, ky, leftOn, rightOn, downOn);
            applyStickDirs(leftOn, rightOn, downOn);
        }

        function releaseStick() {
            if (stickZone) stickZone.classList.remove('active');
            if (stickBase) {
                stickBase.style.left = '';
                stickBase.style.top = '';
            }
            applyStickVisual(0, 0, false, false, false);
            applyStickDirs(false, false, false);
        }

        if (stickZone) {
            stickZone.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                audio.init();
                lastStickTouch = performance.now();
                if (stickTouchId === null && e.changedTouches && e.changedTouches.length > 0) {
                    const t = e.changedTouches[0];
                    stickTouchId = t.identifier;
                    startStickAt(t.clientX, t.clientY);
                }
            }, { passive: false });

            stickZone.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                lastStickTouch = performance.now();
                if (stickTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === stickTouchId) {
                        moveStickTo(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
                        break;
                    }
                }
            }, { passive: false });

            const endStickTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                lastStickTouch = performance.now();
                if (stickTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === stickTouchId) {
                        stickTouchId = null;
                        releaseStick();
                        break;
                    }
                }
            };
            stickZone.addEventListener('touchend', endStickTouch, { passive: false });
            stickZone.addEventListener('touchcancel', endStickTouch, { passive: false });

            stickZone.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastStickTouch < 450) return;
                e.preventDefault();
                audio.init();
                stickPointerId = e.pointerId;
                try { stickZone.setPointerCapture(e.pointerId); } catch (_) {}
                startStickAt(e.clientX, e.clientY);
            });
            stickZone.addEventListener('pointermove', (e) => {
                if (stickPointerId === null || e.pointerId !== stickPointerId) return;
                e.preventDefault();
                moveStickTo(e.clientX, e.clientY);
            });
            const endStickPtr = (e) => {
                if (stickPointerId === null || e.pointerId !== stickPointerId) return;
                stickPointerId = null;
                releaseStick();
            };
            stickZone.addEventListener('pointerup', endStickPtr);
            stickZone.addEventListener('pointercancel', endStickPtr);
        }

        function bindActionButton(id, keyName, triggerEdge) {
            const el = document.getElementById(id);
            if (!el) return;
            let activeTouchId = null;
            let activePtrId = null;
            let lastActTouch = 0;

            const press = () => {
                audio.init();
                if (!touchState[keyName]) {
                    touchState[keyName] = true;
                    el.classList.add('active', 'pressed');
                    if (triggerEdge === 'jump') input.jumpPressed = true;
                    if (triggerEdge === 'throw') input.throwPressed = true;
                    syncInputs();
                }
            };
            const release = () => {
                touchState[keyName] = false;
                el.classList.remove('active', 'pressed');
                syncInputs();
            };

            el.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastActTouch = performance.now();
                if (activeTouchId === null && e.changedTouches && e.changedTouches.length > 0) {
                    activeTouchId = e.changedTouches[0].identifier;
                    press();
                }
            }, { passive: false });
            const endT = (e) => {
                if (e.cancelable) e.preventDefault();
                lastActTouch = performance.now();
                if (activeTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === activeTouchId) {
                        activeTouchId = null;
                        release();
                        break;
                    }
                }
            };
            el.addEventListener('touchend', endT, { passive: false });
            el.addEventListener('touchcancel', endT, { passive: false });

            el.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastActTouch < 450) return;
                e.preventDefault();
                activePtrId = e.pointerId;
                try { el.setPointerCapture(e.pointerId); } catch (_) {}
                press();
            });
            const endP = (e) => {
                if (activePtrId === null || e.pointerId !== activePtrId) return;
                activePtrId = null;
                release();
            };
            el.addEventListener('pointerup', endP);
            el.addEventListener('pointercancel', endP);
        }

        bindActionButton('pad-jump', 'jump', 'jump');
        bindActionButton('pad-throw', 'throw', 'throw');

        // パッド表示モード（薄 → 濃 → OFF）をローカル保存して復元
        const PAD_MODE_KEY = 'bab_mg_pad_mode_v1';
        window.__mgApplyPadMode = function(modeVal) {
            const pad = document.getElementById('touch-controls');
            const btn = document.getElementById('btn-toggle-pad');
            const m = (modeVal === 'bold' || modeVal === 'off') ? modeVal : 'thin';
            if (pad) {
                pad.classList.toggle('hidden-pad', m === 'off');
                pad.classList.toggle('pad-bold', m === 'bold');
            }
            if (btn) {
                btn.textContent = m === 'thin' ? '🎮 パッド:薄' : (m === 'bold' ? '🎮 パッド:濃' : '🎮 パッド:OFF');
            }
            try { localStorage.setItem(PAD_MODE_KEY, m); } catch (_) {}
            return m;
        };
        try {
            window.__mgApplyPadMode(localStorage.getItem(PAD_MODE_KEY) || 'thin');
        } catch (_) {}

        const resetAllInputs = () => {
            stickTouchId = null;
            stickPointerId = null;
            releaseStick();
            touchState.jump = false;
            touchState.throw = false;
            ['pad-jump', 'pad-throw'].forEach((id) => {
                const b = document.getElementById(id);
                if (b) b.classList.remove('active', 'pressed');
            });
            Object.keys(keys).forEach((k) => { keys[k] = false; });
            syncInputs();
        };
        window.addEventListener('blur', resetAllInputs);
        document.addEventListener('visibilitychange', () => { if (document.hidden) resetAllInputs(); });
    })();

    function rectOverlap(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    // ★深いしゃがみ視覚（高さ52px）に完全一致する低姿勢当たり判定！
    function getPlayerHurtbox() {
        if (player.crouching) {
            return { x: player.x + 5, y: player.y + 42, w: player.w - 10, h: 44 };
        }
        return { x: player.x + 6, y: player.y + 6, w: player.w - 12, h: player.h - 10 };
    }

    function spawnParticles(x, y, color, count = 10, spd = 5.5) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const s = (0.35 + Math.random() * 0.85) * spd;
            if (particles.length < 90) particles.push({ x, y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s - 2.2, size: 3 + Math.random() * 4, color, life: 18 + Math.floor(Math.random() * 14), maxLife: 32 });
        }
    }

    function spawnPopup(text, x, y, color = '#fde047', sub = '') {
        popups.push({ text, sub, x, y, vy: -1.5, color, life: 54, maxLife: 54 });
    }

    function createAikiPlayer(x, y) {
        return {
            x, y, w: 44, h: 86,
            vx: 0, vy: 0, facing: 1,
            grounded: false, crouching: false,
            coyote: 0, jumpBuf: 0, jumpsUsed: 0,
            armor: 1,
            hasShield: false,
            weapon: 'phone',
            chargeFrames: 0,
            chargeNotifiedLv: 0,
            throwCd: 0, throwAnim: 0, invuln: 0, walkPhase: 0,
            dead: false
        };
    }

    function updateWeaponIconUI() {
        const el = document.getElementById('pad-weapon-icon');
        if (el && player && WEAPONS[player.weapon]) el.textContent = WEAPONS[player.weapon].icon;
    }

    function initMakaiStage(idx, fromCheckpoint = false, carryLoadout = null) {
        if (!isAikiUnlockedInMainGame()) { showLockOverlay(); return; }
        currentStageIdx = idx;
        stage = buildMakaiStage(idx);
        if (!fromCheckpoint) {
            checkpointReached = false;
            respawnX = 110;
            respawnY = GROUND_Y - 94;
            score = 0;
            coinsCollected = 0;
        } else {
            for (let i = 0; i < stage.checkpoints.length; i++) {
                if (stage.checkpoints[i].x <= respawnX + 40) stage.checkpoints[i].reached = true;
            }
            stage.enemies = stage.enemies.filter((e) => Math.abs((e.x + e.w * 0.5) - respawnX) > 340);
        }
        player = createAikiPlayer(respawnX, respawnY);
        if (!fromCheckpoint && carryLoadout) {
            // ステージクリアから連続進行時：鎧状態（0=パンツ一丁〜3=黄金鎧）＆武器をそのまま継続！
            player.armor = Math.max(0, Math.min(3, Number(carryLoadout.armor) || 0));
            player.hasShield = !!(player.armor >= 3 && carryLoadout.hasShield);
            if (carryLoadout.weapon && WEAPONS[carryLoadout.weapon]) {
                player.weapon = carryLoadout.weapon;
            }
        }
        if (fromCheckpoint) {
            player.invuln = 110;
        }
        bossActive = false;
        princessFreed = false;
        endingState = null;
        stormLasers = [];
        bossSupplyTimer = 540;
        cameraX = Math.max(0, player.x - 220);
        projectiles = [];
        orbitBuckets = [];
        magicEffects = [];
        enemyBullets = [];
        pickups = [];
        particles = [];
        popups = [];
        hitStop = 0; shakeTime = 0; magicFlashTimer = 0;
        gamePhase = 'playing';
        updateWeaponIconUI();

        if (fromCheckpoint) {
            spawnPopup('🚩 チェックポイント再開!', respawnX + 22, respawnY - 26, '#86efac', '安全無敵タイム中!');
        } else if (carryLoadout) {
            const wSpec = WEAPONS[player.weapon] || WEAPONS.phone;
            if (player.armor === 0) {
                spawnPopup('🍓 パンツのまま突入!!', respawnX + 22, respawnY - 26, '#fb7185', `${wSpec.icon} ${wSpec.name} 継続!`);
            } else {
                spawnPopup(`${ARMOR_NAMES[player.armor]} 継続!!`, respawnX + 22, respawnY - 26, player.armor >= 3 ? '#fde047' : '#86efac', `${wSpec.icon} ${wSpec.name} 装備中!`);
            }
        }

        document.getElementById('title-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');
        document.getElementById('lock-overlay').classList.add('hidden');
        audio.init();
        audio.startBgm();
    }

    // =========================================================================
    // 6. RANDOM CHESTS, EXPLOSIVE HAMBURG, 5 UNIQUE LV1 & LV2 CHARGE SKILLS!
    // =========================================================================
    function damageAiki(sourceX, reason, isBullet = false) {
        if (player.invuln > 0 || player.dead || gamePhase !== 'playing') return;

        if (isBullet && player.armor >= 3 && player.hasShield) {
            player.hasShield = false;
            player.invuln = 36;
            audio.shieldBlock();
            spawnParticles(player.x + 22, player.y + 40, '#fde047', 16, 6.2);
            spawnPopup('🛡 黄金の盾ガード!!', player.x + 22, player.y - 18, '#fef08a');
            return;
        }

        hitStop = 6; shakeTime = 14; shakeMag = 9;
        player.chargeFrames = 0;
        player.chargeNotifiedLv = 0;
        player.crouching = false;
        player.vy = -8.8;
        player.vx = (player.x + player.w * 0.5 < sourceX) ? -5.8 : 5.8;

        if (player.armor > 0) {
            const brokenCol = player.armor >= 3 ? '#facc15' : (player.armor === 2 ? '#4ade80' : '#cbd5e1');
            player.armor = 0;
            player.hasShield = false;
            player.invuln = 96;
            audio.armorBreak();
            spawnParticles(player.x + 22, player.y + 42, brokenCol, 22, 7.6);
            spawnPopup('鎧が砕けた!!', player.x + 22, player.y - 16, '#fb7185', '🍓パンツ一丁＆出目金MAX!');
        } else {
            player.dead = true;
            audio.die();
            spawnParticles(player.x + 22, player.y + 42, '#f8fafc', 22, 6.8);
            triggerMakaiGameOver(reason || 'パンツ一丁で倒れてしまった…！');
        }
    }

    // ★毎回ランダムに中身が決まる宝箱抽選！（隠し宝箱は鎧UP率優遇、通常宝箱は5武器・鎧・コインがランダム出現！）
    function rollRandomChestReward(ch) {
        const roll = Math.random();
        const needArmor = player.armor < 3;
        if (ch.hidden) {
            if (needArmor && roll < 0.58) return 'armor';
            if (roll < 0.84) {
                const others = WEAPON_IDS.filter((w) => w !== player.weapon);
                return others[Math.floor(Math.random() * others.length)];
            }
            return 'coins_big';
        }
        if (ch.isSupply) {
            if (needArmor && roll < 0.55) return 'armor';
            if (roll < 0.88) {
                const others = WEAPON_IDS.filter((w) => w !== player.weapon);
                return others[Math.floor(Math.random() * others.length)];
            }
            return 'coins_big';
        }
        if (needArmor && roll < 0.30) return 'armor';
        if (roll < 0.78) {
            const others = WEAPON_IDS.filter((w) => w !== player.weapon);
            return others[Math.floor(Math.random() * others.length)];
        }
        return 'coins';
    }

    function openChest(ch) {
        if (ch.opened || !ch.revealed) return;
        ch.opened = true;
        audio.chestOpen();
        spawnParticles(ch.x + 28, ch.y + 18, '#fde047', 16, 5.8);
        const rw = (ch.reward && ch.reward !== 'random') ? ch.reward : rollRandomChestReward(ch);

        if (rw === 'armor') {
            if (player.armor >= 3) {
                for (let k = 0; k < 7; k++) {
                    pickups.push({ kind: 'coin', x: ch.x + 16, y: ch.y - 20, w: 24, h: 24, vx: (k - 3) * 2.0, vy: -6.5 - Math.random() * 2, life: 440 });
                }
                player.hasShield = true;
                spawnPopup('👑 黄金鎧MAX! 盾回復＆財宝×7!', ch.x + 28, ch.y - 26, '#fde047');
            } else {
                const nextLv = player.armor + 1;
                pickups.push({ kind: 'armor', armorLv: nextLv, x: ch.x + 11, y: ch.y - 34, w: 34, h: 34, vy: -5.8, life: 560 });
                const lbl = nextLv === 3 ? '👑 黄金のサウナ鎧出現!!' : (nextLv === 2 ? '💚 緑の熱波鎧出現!!' : '🛡 銀の騎士鎧出現!!');
                spawnPopup(lbl, ch.x + 28, ch.y - 26, nextLv === 3 ? '#fde047' : (nextLv === 2 ? '#4ade80' : '#bae6fd'));
            }
        } else if (WEAPONS[rw]) {
            pickups.push({ kind: 'weapon', weaponId: rw, x: ch.x + 11, y: ch.y - 34, w: 34, h: 34, vy: -5.8, life: 560 });
            spawnPopup(`${WEAPONS[rw].icon} ${WEAPONS[rw].name} 出現!`, ch.x + 28, ch.y - 26, '#c084fc');
        } else {
            const cnt = rw === 'coins_big' ? 8 : 5;
            for (let k = 0; k < cnt; k++) {
                pickups.push({ kind: 'coin', x: ch.x + 16, y: ch.y - 20, w: 24, h: 24, vx: (k - (cnt - 1) * 0.5) * 1.9, vy: -6.5 - Math.random() * 2.2, life: 440 });
            }
            spawnPopup(`💰 財宝コイン×${cnt}!`, ch.x + 28, ch.y - 26, '#fde047');
        }
    }

    function damageEnemyOrBoss(target, dmg, hitX, hitY, isBoss, isChargedHit = false) {
        if (isBoss) {
            if (target.state !== 'active') return;
            // ★戦略ブレイク：ボスの大技チャージ中・突進中にため技(チャージ/魔法)を当てると気絶スタン!!
            if (isChargedHit && target.stunTimer <= 0 && (target.ultPhase === 'charge' || target.rushTimer > 0)) {
                target.stunTimer = 105;
                target.ultPhase = 'none';
                target.ultTimer = 0;
                target.rushTimer = 0;
                target.slamRemain = 0;
                stormLasers = [];
                audio.bossBreak();
                hitStop = 6; shakeTime = 16; shakeMag = 9;
                spawnParticles(target.x + target.w * 0.5, target.y + 60, '#fde047', 24, 7.2);
                spawnPopup('💥 BREAK!! 気絶スタン!!', target.x + target.w * 0.5, target.y - 32, '#fde047', '今だ!! ダメージ1.5倍!!');
                for (let k = 0; k < 3; k++) {
                    pickups.push({ kind: 'coin', x: target.x + target.w * 0.5, y: target.y + 40, w: 24, h: 24, vx: (k - 1) * 2.8, vy: -6.5, life: 360 });
                }
            }
            const mult = target.stunTimer > 0 ? 1.5 : (target.exhaustTimer > 0 ? 1.25 : 1.0);
            const finalDmg = Math.max(1, Math.round(dmg * mult));
            target.hp -= finalDmg;
            target.hurtFlash = 10;
            score += 250 * finalDmg;
            audio.bossHit();
            spawnParticles(hitX, hitY, mult > 1 ? '#fde047' : '#f43f5e', 10, 5.5);
            if (target.hp <= 0) defeatDarkUnkoBoss();
        } else {
            if (target.state !== 'alive') return;
            target.hp -= dmg;
            target.hurtFlash = 10;
            audio.hitEnemy();
            spawnParticles(hitX, hitY, '#fde047', 8, 4.8);
            if (target.hp <= 0) {
                target.state = 'dead'; score += 500;
                pickups.push({ kind: 'coin', x: target.x + 12, y: target.y + 20, w: 24, h: 24, vx: (Math.random() - 0.5) * 2.5, vy: -5.5, life: 360 });
                spawnParticles(target.x + target.w * 0.5, target.y + target.h * 0.5, '#c084fc', 14, 6.0);
            }
        }
    }

    // ★煮込みハンバーグ着弾爆発（広範囲爆風＋熱々デミグラス肉汁スプラッシュ×2＋多段ヒット炎上床！）
    function triggerHamburgExplosion(cx, cy, powered, isJumbo = false) {
        if (gamePhase !== 'playing') return;
        audio.explode();
        const blastR = isJumbo ? 96 : (powered ? 78 : 64);
        const blastDmg = isJumbo ? 3 : (powered ? 2 : 1);
        spawnParticles(cx, cy, '#f97316', isJumbo ? 18 : 12, 6.2);
        spawnParticles(cx, cy, '#fef08a', 8, 4.5);

        // 爆風範囲内の宝箱・敵・ボスへ即座に爆風ダメージ！
        const box = { x: cx - blastR * 0.5, y: cy - blastR * 0.5, w: blastR, h: blastR };
        for (let c = 0; c < stage.chests.length; c++) {
            const ch = stage.chests[c];
            if (ch.revealed && !ch.opened && rectOverlap(box, ch)) openChest(ch);
        }
        for (let ei = stage.enemies.length - 1; ei >= 0; ei--) {
            const e = stage.enemies[ei];
            if (e.state === 'alive' && rectOverlap(box, e)) damageEnemyOrBoss(e, blastDmg, e.x + e.w * 0.5, e.y + 28, false, isJumbo);
        }
        if (stage.boss.state === 'active' && rectOverlap(box, stage.boss)) {
            damageEnemyOrBoss(stage.boss, blastDmg, cx, cy, true, isJumbo);
            if (gamePhase !== 'playing') return;
        }

        // 左右へ飛び散る熱々デミグラス肉汁スプラッシュ×2！
        [-1, 1].forEach((sd) => {
            projectiles.push({
                kind: 'sauce_drop',
                x: cx - 9, y: cy - 12, w: 18, h: 18,
                vx: sd * (isJumbo ? 4.4 : 3.4), vy: isJumbo ? -7.2 : -5.8,
                dir: sd, dmg: isJumbo ? 2 : 1, life: 42, hitSet: new Set(), powered, pierce: false, isCharged: isJumbo
            });
        });

        // グツグツ多段ヒット継続ダメージのデミグラス炎上床！
        const fw = isJumbo ? 104 : (powered ? 82 : 66);
        const fh = isJumbo ? 46 : 36;
        projectiles.push({
            kind: 'fire',
            x: cx - fw * 0.5, y: Math.min(GROUND_Y - fh, cy - fh * 0.5),
            w: fw, h: fh, vx: 0, vy: 0, dir: 1,
            dmg: isJumbo ? 2 : 1,
            tickCd: 0,
            life: isJumbo ? 90 : (powered ? 72 : 56),
            hitSet: new Set(), powered, pierce: true, isCharged: isJumbo
        });
    }

    function fireAikiWeapon() {
        const wSpec = WEAPONS[player.weapon] || WEAPONS.phone;
        const powered = player.armor >= 2;
        const isGold = player.armor >= 3;
        const isCrouch = !!player.crouching;
        player.throwCd = powered ? Math.max(6, wSpec.cd - 3) : wSpec.cd;
        player.throwAnim = 11;
        audio.throwWep(player.weapon);

        const dir = player.facing;
        const sx = player.x + (dir > 0 ? player.w : -18);
        const sy = isCrouch ? (player.y + 58) : (player.y + 26);
        const bonusDmg = isGold ? 1 : 0;

        if (player.weapon === 'phone') {
            projectiles.push({ kind: 'phone', x: sx, y: sy, w: 22, h: 26, vx: dir * (powered ? 13.2 : 11.4), vy: 0, dir, dmg: wSpec.dmg + bonusDmg, life: 56, hitSet: new Set(), powered, pierce: false });
            if (powered) {
                projectiles.push({ kind: 'phone', x: sx, y: sy - (isCrouch ? 8 : 14), w: 20, h: 24, vx: dir * 13.2, vy: isCrouch ? -0.35 : -1.1, dir, dmg: 1, life: 50, hitSet: new Set(), powered: true, pierce: false });
            }
        } else if (player.weapon === 'hamburg') {
            // ★攻撃性UPした煮込みハンバーグ：勢いある放物線＋敵直撃でも床着弾でも大爆発＆スプラッシュ＆多段炎上床！
            projectiles.push({
                kind: 'hamburg', x: sx, y: sy - 8, w: powered ? 34 : 30, h: powered ? 28 : 24,
                vx: dir * (powered ? 8.8 : 7.8), vy: isCrouch ? -5.8 : -8.5,
                dir, dmg: wSpec.dmg + bonusDmg, life: 110, hitSet: new Set(), powered, bounces: 0
            });
        } else if (player.weapon === 'knife') {
            projectiles.push({ kind: 'knife', x: sx, y: sy + 2, w: 32, h: 12, vx: dir * (powered ? 16.8 : 14.8), vy: 0, dir, dmg: wSpec.dmg + bonusDmg, life: 48, hitSet: new Set(), powered, pierce: powered });
        } else if (player.weapon === 'spear') {
            projectiles.push({ kind: 'spear', x: sx, y: sy, w: powered ? 58 : 48, h: 14, vx: dir * (powered ? 12.8 : 11.0), vy: 0, dir, dmg: wSpec.dmg + bonusDmg, life: 64, hitSet: new Set(), powered, pierce: true });
        } else {
            // ★大幅強化・長射程おけブーメラン（約400〜480px飛距離＋頂点滞空＋往復最大3ヒット＋帰還時Y追尾！）
            projectiles.push({
                kind: 'bucket', x: sx, y: sy - 6,
                w: powered ? 44 : 38, h: powered ? 38 : 34,
                vx: dir * (powered ? 15.2 : 13.6), vy: 0,
                decel: powered ? 0.24 : 0.23,
                dir, returnPhase: 0, apexHold: 0, apexResetDone: false, returnResetDone: false,
                dmg: wSpec.dmg + bonusDmg, life: 150, hitSet: new Set(), powered, pierce: true
            });
        }
    }

    // ★武器別 Lv.1 ため技（緑鎧・黄金鎧の短チャージで発動！全5武器でギミック＆攻撃方法が完全別物！）
    function fireWeaponChargeSkill() {
        const wSpec = WEAPONS[player.weapon] || WEAPONS.phone;
        const dir = player.facing;
        const isCrouch = !!player.crouching;
        const sx = player.x + (dir > 0 ? player.w : -18);
        const sy = isCrouch ? (player.y + 56) : (player.y + 26);
        player.throwCd = 14;
        player.throwAnim = 15;
        audio.skillCast();
        spawnPopup(`💚 ${wSpec.lv1Name}!!`, player.x + 22, player.y - 20, '#4ade80', '武器固有ため技!');

        if (player.weapon === 'phone') {
            // 📱 5G追尾スマホミサイル×3（敵・ボスを自動ロックオンして曲がる！）
            [-1, 0, 1].forEach((k) => {
                projectiles.push({
                    kind: 'homing_phone', x: sx, y: sy + k * 14, w: 24, h: 26,
                    vx: dir * 7.5, vy: k * 3.8, dir, dmg: 3, life: 105,
                    hitSet: new Set(), powered: true, pierce: false, isCharged: true
                });
            });
        } else if (player.weapon === 'hamburg') {
            // 🍖 鉄板ジャンボハンバーグ爆弾（2回バウンドしながら毎回大爆発＋スプラッシュ＋炎上床！）
            projectiles.push({
                kind: 'jumbo_hamburg', x: sx, y: sy - 12, w: 46, h: 38,
                vx: dir * 7.6, vy: isCrouch ? -6.5 : -9.4,
                dir, dmg: 4, life: 160, hitSet: new Set(), powered: true, pierce: false, bounces: 2, isCharged: true
            });
        } else if (player.weapon === 'knife') {
            // 🗡 5方向ファン・ダガー（扇状に貫通レーザーナイフ5連射！）
            [-0.36, -0.18, 0, 0.18, 0.36].forEach((ang) => {
                const spd = 15.8;
                projectiles.push({
                    kind: 'knife', x: sx, y: sy, w: 34, h: 12,
                    vx: dir * Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                    dir, dmg: 2, life: 52, hitSet: new Set(), powered: true, pierce: true, isCharged: true
                });
            });
        } else if (player.weapon === 'spear') {
            // 🔱 雷鳴ドリルランス（敵弾を打ち消しながら多段ヒット貫通する超高速ドリル槍！）
            projectiles.push({
                kind: 'drill_spear', x: sx, y: sy - 10, w: 78, h: 30,
                vx: dir * 13.8, vy: 0, dir, dmg: 2, tickCd: 0,
                life: 72, hitSet: new Set(), powered: true, pierce: true, isCharged: true
            });
        } else {
            // 🪣 回転サウナ桶バリア×3（AIKIの周囲を4.5秒間高速公転し、敵弾迎撃＋体当たり攻撃！）
            orbitBuckets = [];
            for (let k = 0; k < 3; k++) {
                orbitBuckets.push({ ang: (k * Math.PI * 2) / 3, life: 270, hitCd: 0 });
            }
            spawnParticles(player.x + 22, player.y + 42, '#fde047', 16, 5.5);
        }
    }

    // ★武器別 Lv.2 黄金鎧・全体魔法奥義
    function castGoldArmorMagic() {
        const wSpec = WEAPONS[player.weapon] || WEAPONS.phone;
        player.invuln = Math.max(player.invuln, 64);
        player.throwAnim = 18;
        hitStop = 5; shakeTime = 24; shakeMag = 10;
        magicFlashTimer = 26;
        magicFlashColor = player.weapon === 'phone' ? '#fde047' : (player.weapon === 'hamburg' ? '#f97316' : (player.weapon === 'knife' ? '#38bdf8' : (player.weapon === 'spear' ? '#facc15' : '#f43f5e')));

        audio.magicCast();
        spawnParticles(player.x + 22, player.y + 42, '#fde047', 28, 8.5);
        spawnPopup(`👑 黄金奥義!! ${wSpec.lv2Name}!!`, player.x + 22, player.y - 30, '#fef08a', '黄金のサウナ鎧・全体魔法!');

        const cx = player.x + 22, cy = player.y + 42;
        if (player.weapon === 'phone') {
            const targets = stage.enemies.filter((e) => e.state === 'alive' && e.x >= cameraX - 40 && e.x <= cameraX + V_W + 40);
            targets.forEach((e) => {
                magicEffects.push({ kind: 'thunder', x: e.x + e.w * 0.5, y: 0, w: 54, h: V_H, life: 30, maxLife: 30 });
                damageEnemyOrBoss(e, 6, e.x + e.w * 0.5, e.y + 30, false, true);
            });
            if (stage.boss.state === 'active') {
                magicEffects.push({ kind: 'thunder', x: stage.boss.x + stage.boss.w * 0.5, y: 0, w: 72, h: V_H, life: 34, maxLife: 34 });
                damageEnemyOrBoss(stage.boss, 6, stage.boss.x + stage.boss.w * 0.5, stage.boss.y + 60, true, true);
            }
            magicEffects.push({ kind: 'thunder', x: cx + player.facing * 170, y: 0, w: 44, h: V_H, life: 26, maxLife: 26 });
            magicEffects.push({ kind: 'thunder', x: cx - player.facing * 120, y: 0, w: 44, h: V_H, life: 26, maxLife: 26 });
        } else if (player.weapon === 'hamburg') {
            for (let k = 0; k < 6; k++) {
                magicEffects.push({ kind: 'meteor', x: cameraX + 120 + k * 145, y: -60 - k * 48, vx: player.facing * 2.2, vy: 10.8, w: 66, h: 66, dmg: 5, hitSet: new Set(), life: 85, maxLife: 85 });
            }
        } else if (player.weapon === 'knife') {
            [-1, 1].forEach((d) => {
                magicEffects.push({ kind: 'tornado', x: cx + d * 30, y: GROUND_Y - 196, vx: d * 8.0, w: 80, h: 196, dmg: 3, tickCd: 0, hitSet: new Set(), life: 74, maxLife: 74 });
            });
        } else if (player.weapon === 'spear') {
            magicEffects.push({ kind: 'dragon_wave', x: cx, y: cy - 20, baseY: cy - 20, vx: player.facing * 10.0, w: 116, h: 88, dmg: 3, tickCd: 0, hitSet: new Set(), life: 90, maxLife: 90 });
        } else {
            magicEffects.push({ kind: 'sunflare', x: cx, y: cy, r: 20, maxR: 560, life: 38, maxLife: 38 });
            player.hasShield = true;
            stage.enemies.forEach((e) => {
                if (e.state === 'alive' && e.x >= cameraX - 50 && e.x <= cameraX + V_W + 50) damageEnemyOrBoss(e, 6, e.x + e.w * 0.5, e.y + 30, false, true);
            });
            if (stage.boss.state === 'active') damageEnemyOrBoss(stage.boss, 6, stage.boss.x + stage.boss.w * 0.5, stage.boss.y + 60, true, true);
        }
        enemyBullets = [];
    }

    // ★ボス戦：ランダムな足場へ『救援宝箱』を投下！
    function spawnBossSupplyChest() {
        const spots = stage.supplySpots || [];
        if (spots.length === 0) return;
        // 既に未開封の救援宝箱があれば重複させない
        if (stage.chests.some((c) => c.isSupply && !c.opened)) return;
        const sp = spots[Math.floor(Math.random() * spots.length)];
        stage.chests.push({
            x: sp.x - 28, y: sp.y - 48, w: 56, h: 48,
            opened: false, reward: 'random',
            hidden: false, revealed: true, isSupply: true,
            triggerX: 0, triggerJump: false, riseAnim: 0.05
        });
        audio.chestReveal();
        spawnParticles(sp.x, sp.y - 24, '#fde047', 16, 5.2);
        spawnPopup(`🎁 救援宝箱【${sp.label}】投下!!`, sp.x, sp.y - 84, '#86efac', '撃って鎧や武器を補給しろ!');
    }

    // =========================================================================
    // 7. BOSS DEFEAT, STAGE CLEAR & GAME OVER
    // =========================================================================
    function defeatDarkUnkoBoss() {
        const b = stage.boss;
        b.hp = 0; b.state = 'ko'; b.vx = 0; b.vy = 0; b.ultPhase = 'none'; b.slamRemain = 0;
        stormLasers = [];
        audio.stopBgm(); audio.bossDefeat();
        hitStop = 8; shakeTime = 24; shakeMag = 12;

        coinsCollected += (b.form * 12);
        score += b.form * 5000;
        spawnParticles(b.x + b.w * 0.5, b.y + b.h * 0.5, '#fde047', 30, 8.0);
        spawnParticles(b.x + b.w * 0.5, b.y + b.h * 0.5, '#f43f5e', 24, 7.5);
        spawnPopup(`${b.name} 撃破!!`, b.x + b.w * 0.5, b.y - 24, '#fde047', `🪙+${b.form * 12}`);

        if (stage.hasPrincess) {
            princessFreed = true;
            gamePhase = 'ending';
            enemyBullets = [];
            projectiles = [];
            orbitBuckets = [];
            magicEffects = [];
            player.vx = 0;
            player.crouching = false;
            player.invuln = 0;
            player.chargeFrames = 0;
            endingState = {
                timer: 0,
                armorAtClear: player.armor,
                kissTriggered: false,
                princessXCur: stage.princessX,
                zoom: 1.0,
                hearts: []
            };
            spawnParticles(stage.princessX, GROUND_Y - 70, '#7dd3fc', 24, 6.5);
            spawnPopup('👑 姫を救出した!!', stage.princessX, GROUND_Y - 150, '#fef08a', 'エンディングへ…');
            setTimeout(() => { if (gamePhase === 'ending') audio.endingFanfare(); }, 650);
        } else {
            gamePhase = 'boss_clear';
            clearAnimTimer = 95;
        }
    }

    function finishMakaiStageClear() {
        gamePhase = 'clear';
        const wasUnlockedBefore = !!makaiSave.princessRescued;
        makaiSave.cleared[currentStageIdx] = true;
        if (score > (makaiSave.bestScores[currentStageIdx] || 0)) makaiSave.bestScores[currentStageIdx] = score;

        const clearedAll3 = !!(makaiSave.cleared[0] && makaiSave.cleared[1] && makaiSave.cleared[2]);
        if (currentStageIdx === 2 || clearedAll3) makaiSave.princessRescued = true;
        saveMakaiSave(makaiSave);

        const coinBp = coinsCollected * COIN_TO_BP_RATE;
        const stageBonus = currentStageIdx === 2 ? 450 : (currentStageIdx === 1 ? 260 : 180);
        const armorBonus = player.armor >= 3 ? 200 : (player.armor === 2 ? 120 : (player.armor === 1 ? 60 : 0));
        const totalBp = coinBp + stageBonus + armorBonus;
        const justUnlockedDarkUnko = makaiSave.princessRescued && !wasUnlockedBefore;
        const syncRes = syncMainGameSave(totalBp, makaiSave.princessRescued);

        refreshMakaiTitleUI();

        const imgs = window.MAKAI_SPRITE_DATA || {};
        const heroImg = document.getElementById('res-hero-img');
        if (heroImg) {
            heroImg.src = stage.hasPrincess ? (imgs.princess && imgs.princess.happy) : (imgs['f' + (currentStageIdx + 1)] && imgs['f' + (currentStageIdx + 1)].ko);
            heroImg.style.display = heroImg.src ? 'block' : 'none';
        }

        document.getElementById('res-kicker').textContent = stage.hasPrincess ? '👑 ALL STAGES CLEAR & PRINCESS RESCUED!!' : `${stage.code} BOSS DEFEATED!!`;
        document.getElementById('res-title').textContent = justUnlockedDarkUnko ? '👹 闇落ちUNKO 本編解放!!' : (stage.hasPrincess ? '👑 美しき姫を救出!!' : `${stage.boss.name} 撃破!!`);
        const endLabel = player.armor >= 3 ? '👑黄金鎧キスEND達成!!' : (player.armor === 2 ? '💚緑鎧キスEND達成!!' : (player.armor === 1 ? '🛡銀鎧キスEND達成!!' : '🍓パンツ一丁キスEND達成!!'));
        const wNow = WEAPONS[player.weapon] || WEAPONS.phone;
        const carryArmorTxt = player.armor === 0 ? '🍓パンツ一丁' : ARMOR_NAMES[player.armor];
        document.getElementById('res-sub').textContent = stage.hasPrincess
            ? `【${endLabel}】最終形態の闇落ちUNKOを倒し、愛のキスで姫を救い出した！`
            : `AIKIが『${stage.name}』を突破！（次ステージへ ${carryArmorTxt}＆${wNow.icon}${wNow.name} を継続！）`;
        document.getElementById('res-score').textContent = score.toLocaleString();
        document.getElementById('res-coins').textContent = `🪙${coinsCollected} (+${coinBp}BP)`;
        document.getElementById('res-armor').textContent = ARMOR_NAMES[player.armor] + (armorBonus > 0 ? ` (+${armorBonus}BP)` : '');
        document.getElementById('res-bp-gain').textContent = `+${totalBp} BP`;

        const syncEl = document.getElementById('res-bp-sync');
        if (justUnlockedDarkUnko) syncEl.textContent = `🎉 姫救出達成!! 本編格闘モードに No.76『闇落ちUNKO』が解放されました！（+${totalBp} BP 加算済）`;
        else if (syncRes.synced) syncEl.textContent = `✨ 1🪙=10BP含む +${totalBp} BP を本編へ加算完了！（現在 ${syncRes.totalBp.toLocaleString()} BP）`;
        else syncEl.textContent = `✨ 獲得 +${totalBp} BP！（本編を一度起動すると自動でBP＆解放が同期されます）`;

        const pBtn = document.getElementById('res-primary-btn');
        if (currentStageIdx < 2) { pBtn.textContent = `▶ STAGE ${currentStageIdx + 2}（さらなる異形）へ進む`; pBtn.dataset.action = 'next'; }
        else { pBtn.textContent = '🏠 本編へ戻って『闇落ちUNKO』を使う！'; pBtn.dataset.action = 'main'; }
        document.getElementById('result-overlay').classList.remove('hidden');
    }

    function triggerMakaiGameOver(reason) {
        gamePhase = 'gameover';
        audio.stopBgm();
        const consBp = Math.round(coinsCollected * COIN_TO_BP_RATE * 0.5);
        const syncRes = syncMainGameSave(consBp, false);

        const heroImg = document.getElementById('res-hero-img');
        if (heroImg) heroImg.style.display = 'none';

        document.getElementById('res-kicker').textContent = 'GAME OVER...';
        document.getElementById('res-title').textContent = '魔界サウナ村でダウン!!';
        document.getElementById('res-sub').textContent = reason;
        document.getElementById('res-score').textContent = score.toLocaleString();
        document.getElementById('res-coins').textContent = `🪙${coinsCollected}`;
        document.getElementById('res-armor').textContent = '💀 骨ダウン';
        document.getElementById('res-bp-gain').textContent = `+${consBp} BP`;
        document.getElementById('res-bp-sync').textContent = (syncRes.synced && consBp > 0)
            ? `💪 健闘ボーナス +${consBp} BP を本編へ加算しました！（現在 ${syncRes.totalBp.toLocaleString()} BP）`
            : (checkpointReached ? '🚩 安全無敵付きチェックポイントから再挑戦できます！' : '💡 ボス戦は3段足場としゃがみ回避を活用！追尾タグは撃墜可能＆大技はため技でBREAKできるぞ！');

        const pBtn = document.getElementById('res-primary-btn');
        pBtn.textContent = checkpointReached ? '🚩 チェックポイントから安全再開' : '🔁 もう1回リトライ';
        pBtn.dataset.action = checkpointReached ? 'checkpoint' : 'retry';
        document.getElementById('result-overlay').classList.remove('hidden');
    }

    // =========================================================================
    // 8. MAIN SIMULATION STEP (60 FPS)
    // =========================================================================
    function stepGame() {
        frameCount++;

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.life--;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y += pop.vy; pop.vy *= 0.94; pop.life--;
            if (pop.life <= 0) popups.splice(i, 1);
        }
        if (shakeTime > 0) shakeTime--;
        if (magicFlashTimer > 0) magicFlashTimer--;

        if (gamePhase === 'ending' && endingState) {
            const es = endingState;
            es.timer++;
            player.invuln = 0;
            player.crouching = false;
            // 重力で確実に着地させる
            if (player.y + player.h < GROUND_Y) {
                player.vy = Math.min(MAX_FALL, player.vy + GRAVITY);
                player.y = Math.min(GROUND_Y - player.h, player.y + player.vy);
            } else {
                player.y = GROUND_Y - player.h; player.vy = 0; player.grounded = true;
            }

            // Phase 1 (0..110F): 姫とAIKIが歩み寄る（鎧／パンツ一丁そのままの姿で！）
            const kissMeetX = stage.princessX - 66;
            if (es.timer <= 110) {
                const diffX = kissMeetX - player.x;
                if (Math.abs(diffX) > 3) {
                    const step = Math.sign(diffX) * Math.min(3.2, Math.abs(diffX));
                    player.x += step;
                    player.facing = step >= 0 ? 1 : -1;
                    player.vx = step;
                    player.walkPhase += 0.22;
                } else {
                    player.x = kissMeetX;
                    player.vx = 0;
                    player.facing = 1;
                }
                if (es.timer > 45 && es.princessXCur > stage.princessX - 18) {
                    es.princessXCur -= 0.35;
                }
                es.zoom = 1.0 + Math.min(1, es.timer / 100) * 0.52;
            } else {
                // Phase 2 & 3 (111..350F): 距離を詰めて愛のキス!! 💋
                player.vx = 0;
                player.facing = 1;
                const kissTargetX = es.princessXCur - 44;
                if (player.x < kissTargetX) player.x = Math.min(kissTargetX, player.x + 1.2);
                es.zoom = Math.min(1.62, es.zoom + 0.008);

                if (!es.kissTriggered && es.timer >= 122) {
                    es.kissTriggered = true;
                    audio.kissChime();
                    magicFlashTimer = 22;
                    magicFlashColor = '#f472b6';
                    const kx = (player.x + player.w * 0.5 + es.princessXCur) * 0.5;
                    for (let h = 0; h < 14; h++) {
                        es.hearts.push({
                            x: kx + (Math.random() - 0.5) * 34,
                            y: GROUND_Y - 82 + (Math.random() - 0.5) * 18,
                            vx: (Math.random() - 0.5) * 1.4,
                            vy: -1.1 - Math.random() * 1.6,
                            size: 12 + Math.random() * 14,
                            life: 95 + Math.floor(Math.random() * 55),
                            maxLife: 150,
                            col: h % 3 === 0 ? '#fef08a' : (h % 2 === 0 ? '#f43f5e' : '#f472b6')
                        });
                    }
                }
                if (es.kissTriggered && es.timer % 12 === 0) {
                    const kx = (player.x + player.w * 0.5 + es.princessXCur) * 0.5;
                    es.hearts.push({
                        x: kx + (Math.random() - 0.5) * 50,
                        y: GROUND_Y - 84,
                        vx: (Math.random() - 0.5) * 0.9,
                        vy: -1.0 - Math.random() * 1.1,
                        size: 11 + Math.random() * 12,
                        life: 100, maxLife: 100,
                        col: es.timer % 24 === 0 ? '#f43f5e' : '#f472b6'
                    });
                }
                if (es.timer % 24 === 0) {
                    const cols = ['#fde047', '#f472b6', '#7dd3fc', '#c084fc'];
                    spawnParticles(es.princessXCur + (Math.random() - 0.5) * 260, 120 + Math.random() * 150, cols[Math.floor(Math.random() * cols.length)], 12, 5.2);
                }
            }

            for (let i = es.hearts.length - 1; i >= 0; i--) {
                const ht = es.hearts[i];
                ht.x += ht.vx + Math.sin(es.timer * 0.08 + i) * 0.35;
                ht.y += ht.vy;
                ht.life--;
                if (ht.life <= 0) es.hearts.splice(i, 1);
            }

            // 355F（約6秒）でリザルト画面へ遷移（キス後の240F以降はボタン押しでスキップ可）
            if (es.timer >= 355 || (es.timer >= 240 && (input.jumpPressed || input.throwPressed))) {
                input.jumpPressed = false; input.throwPressed = false;
                finishMakaiStageClear();
            }
            return;
        }

        if (gamePhase === 'boss_clear') {
            clearAnimTimer--;
            if (clearAnimTimer <= 0) finishMakaiStageClear();
            return;
        }

        if (gamePhase !== 'playing') return;
        if (hitStop > 0) { hitStop--; return; }

        // Moving platforms
        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            m.prevX = m.x; m.prevY = m.y;
            m.phase += m.speed;
            const s = (Math.sin(m.phase) + 1) * 0.5;
            m.x = m.x0 + (m.x1 - m.x0) * s;
            m.y = m.y0 + (m.y1 - m.y0) * s;
        }

        // Crumbling stone platforms
        for (let i = 0; i < stage.crumble.length; i++) {
            const cr = stage.crumble[i];
            if (cr.state === 'shaking') {
                cr.timer--;
                if (cr.timer % 8 === 0) spawnParticles(cr.x + Math.random() * cr.w, cr.y + cr.h, '#94a3b8', 2, 2.2);
                if (cr.timer <= 0) {
                    cr.state = 'gone'; cr.timer = 175; audio.crumble();
                    spawnParticles(cr.x + cr.w * 0.5, cr.y + 12, '#cbd5e1', 10, 4.5);
                }
            } else if (cr.state === 'gone') {
                cr.timer--; if (cr.timer <= 0) cr.state = 'solid';
            }
        }

        // Crouch & Movement
        player.crouching = !!(player.grounded && input.down && !player.dead);

        const moveSpd = 5.1;
        if (player.crouching) {
            if (input.left && !input.right) player.facing = -1;
            else if (input.right && !input.left) player.facing = 1;
            player.vx *= 0.45;
            if (Math.abs(player.vx) < 0.15) player.vx = 0;
        } else {
            if (input.left && !input.right) { player.vx = -moveSpd; player.facing = -1; }
            else if (input.right && !input.left) { player.vx = moveSpd; player.facing = 1; }
            else { player.vx *= player.grounded ? 0.65 : 0.88; if (Math.abs(player.vx) < 0.15) player.vx = 0; }
        }

        if (input.jumpPressed) { player.jumpBuf = 8; input.jumpPressed = false; }
        else if (player.jumpBuf > 0) player.jumpBuf--;

        if (player.grounded) { player.coyote = 6; player.jumpsUsed = 0; }
        else if (player.coyote > 0) player.coyote--;

        if (player.jumpBuf > 0) {
            if (player.coyote > 0) {
                player.vy = -12.9; player.grounded = false; player.crouching = false; player.coyote = 0; player.jumpBuf = 0; player.jumpsUsed = 1;
                audio.jump(false);
            } else if (player.jumpsUsed < 2) {
                player.vy = -12.1; player.jumpBuf = 0; player.jumpsUsed = 2;
                audio.jump(true);
                spawnParticles(player.x + 22, player.y + player.h, '#c084fc', 8, 3.8);
            }
        }
        if (!input.jumpHeld && player.vy < -5.5) player.vy *= 0.84;

        if (player.throwCd > 0) player.throwCd--;
        if (player.throwAnim > 0) player.throwAnim--;
        if (player.invuln > 0) player.invuln--;

        // Weapon Fire + 2-Tier Charge Hold (Lv.1 Green Skill at 34F / Lv.2 Gold Magic at 56F; Safe Zone accelerates charge!)
        if (input.throwPressed) {
            input.throwPressed = false;
            if (player.throwCd <= 0) fireAikiWeapon();
        }
        if (input.throwHeld && player.armor >= 2) {
            player.chargeFrames++;
            if (player.chargeFrames >= 34 && player.chargeNotifiedLv < 1) {
                player.chargeNotifiedLv = 1; audio.chargeTick(1);
                spawnParticles(player.x + 22, player.y + 42, '#4ade80', 10, 4.5);
            }
            if (player.armor >= 3 && player.chargeFrames >= 56 && player.chargeNotifiedLv < 2) {
                player.chargeNotifiedLv = 2; audio.chargeTick(2);
                spawnParticles(player.x + 22, player.y + 42, '#fde047', 16, 5.5);
            }
        } else {
            if (player.chargeFrames >= 56 && player.armor >= 3) castGoldArmorMagic();
            else if (player.chargeFrames >= 34 && player.armor >= 2) fireWeaponChargeSkill();
            player.chargeFrames = 0; player.chargeNotifiedLv = 0;
            if (gamePhase !== 'playing') return;
        }

        player.vy = Math.min(MAX_FALL, player.vy + GRAVITY);

        const minWalkX = bossActive ? (stage.bossArenaX + 8) : 8;
        const maxWalkX = stage.worldW - player.w - (stage.hasPrincess ? 110 : 12);
        player.x = Math.max(minWalkX, Math.min(maxWalkX, player.x + player.vx));

        for (let i = 0; i < stage.solids.length; i++) {
            const b = stage.solids[i];
            if (b.kind === 'ledge') continue;
            if (rectOverlap(player, b)) {
                if (player.vx > 0) player.x = b.x - player.w;
                else if (player.vx < 0) player.x = b.x + b.w;
                player.vx = 0;
            }
        }

        const prevBottom = player.y + player.h;
        player.y += player.vy;
        player.grounded = false;
        for (let i = 0; i < stage.solids.length; i++) {
            const b = stage.solids[i];
            if (b.kind === 'ledge') {
                if (player.vy >= 0 && prevBottom <= b.y + 10 && player.y + player.h >= b.y && player.x + player.w > b.x + 4 && player.x < b.x + b.w - 4) {
                    player.y = b.y - player.h; player.vy = 0; player.grounded = true;
                }
            } else if (rectOverlap(player, b)) {
                if (player.vy >= 0) { player.y = b.y - player.h; player.vy = 0; player.grounded = true; }
                else if (player.vy < 0) { player.y = b.y + b.h; player.vy = 0.8; }
            }
        }
        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            if (player.vy >= 0 && prevBottom <= m.prevY + 10 && player.y + player.h >= m.y && player.x + player.w > m.x + 4 && player.x < m.x + m.w - 4) {
                player.y = m.y - player.h; player.vy = 0; player.grounded = true;
                player.x += (m.x - m.prevX);
            }
        }
        for (let i = 0; i < stage.crumble.length; i++) {
            const cr = stage.crumble[i];
            if (cr.state === 'gone') continue;
            if (player.vy >= 0 && prevBottom <= cr.y + 10 && player.y + player.h >= cr.y && player.x + player.w > cr.x + 4 && player.x < cr.x + cr.w - 4) {
                player.y = cr.y - player.h; player.vy = 0; player.grounded = true;
                if (cr.state === 'solid') { cr.state = 'shaking'; cr.timer = 38; }
            }
        }
        if (!player.grounded) player.crouching = false;

        if (player.grounded && Math.abs(player.vx) > 0.3 && !player.crouching) player.walkPhase += Math.abs(player.vx) * 0.07;
        else if (player.grounded) player.walkPhase = 0;

        if (player.y > V_H + 80) {
            player.dead = true; audio.die();
            triggerMakaiGameOver('魔界の奈落へ落ちてしまった…！');
            return;
        }

        const pHurt = getPlayerHurtbox();

        // === TRAPS UPDATE & COLLISIONS ===
        for (let i = 0; i < stage.spikes.length; i++) {
            const sp = stage.spikes[i];
            const m = (frameCount + sp.phase) % sp.period;
            if (m >= sp.activeStart && m < sp.activeStart + sp.activeDur) {
                sp.state = 'up';
                if (rectOverlap(pHurt, { x: sp.x + 6, y: sp.y + 4, w: sp.w - 12, h: sp.h - 4 })) {
                    damageAiki(sp.x + sp.w * 0.5, '呪いのトゲ罠に刺さった…！', false);
                }
            } else if (m >= sp.activeStart - 26 && m < sp.activeStart) sp.state = 'warn';
            else sp.state = 'down';
        }

        for (let i = 0; i < stage.pendulums.length; i++) {
            const pn = stage.pendulums[i];
            const ang = Math.sin(frameCount * pn.speed + pn.phase) * pn.maxAng;
            pn.bx = pn.pivotX + Math.sin(ang) * pn.len;
            pn.by = pn.pivotY + Math.cos(ang) * pn.len;
            const r = pn.bobR - 3;
            if (rectOverlap(pHurt, { x: pn.bx - r, y: pn.by - r, w: r * 2, h: r * 2 })) {
                damageAiki(pn.bx, '振り子ギロチンに斬られた…！（↓しゃがみでくぐれるぞ！）', false);
            }
        }

        for (let i = 0; i < stage.geysers.length; i++) {
            const gy = stage.geysers[i];
            const m = (frameCount + gy.phase) % gy.period;
            if (m >= 95 && m < 145) {
                gy.state = 'erupt';
                const pRatio = Math.min(1, (m - 95) / 10, (145 - m) / 10);
                gy.curH = gy.maxH * pRatio;
                if (gy.curH > 18 && rectOverlap(pHurt, { x: gy.x + 8, y: gy.y - gy.curH + 8, w: gy.w - 16, h: gy.curH - 8 })) {
                    damageAiki(gy.x + gy.w * 0.5, '灼熱サウナ間欠泉に吹き飛ばされた…！', false);
                }
            } else if (m >= 62 && m < 95) { gy.state = 'warn'; gy.curH = 14; }
            else { gy.state = 'idle'; gy.curH = 0; }
        }

        for (let i = 0; i < stage.turrets.length; i++) {
            const tu = stage.turrets[i];
            if (Math.abs(tu.x - player.x) > V_W * 0.85) continue;
            if ((frameCount + tu.phase) % tu.period === 0) {
                audio.dart();
                // ★GROUND_Y - 80 の高さへ発射！深いしゃがみAIKIの頭上を20px以上の余裕で飛び越える！
                enemyBullets.push({
                    kind: 'dart',
                    x: tu.x + (tu.dir > 0 ? tu.w : -24),
                    y: tu.y + 6,
                    w: 28, h: 10,
                    vx: tu.dir * 6.4, vy: 0, dir: tu.dir, life: 110
                });
            }
        }

        // ★STAGE 1固有：浮遊人魂（上下に揺れて漂う・撃墜可能！）
        for (let i = 0; i < stage.wisps.length; i++) {
            const ws = stage.wisps[i];
            if (!ws.alive) {
                ws.respawnTimer--;
                if (ws.respawnTimer <= 0) ws.alive = true;
                continue;
            }
            ws.y = ws.baseY + Math.sin(frameCount * ws.speed + ws.phase) * ws.ampY;
            ws.x = ws.baseX + Math.cos(frameCount * ws.speed * 0.7 + ws.phase) * 24;
            if (rectOverlap(pHurt, { x: ws.x - 11, y: ws.y - 11, w: 22, h: 22 })) {
                damageAiki(ws.x, '墓場の呪い人魂に触れてしまった…！（武器で撃ち落とせるぞ！）', true);
            }
        }

        // ★STAGE 2固有：暴走無人ストレッチャー（廊下を往復突進！）
        for (let i = 0; i < stage.stretchers.length; i++) {
            const st = stage.stretchers[i];
            st.x += st.vx;
            if (st.x <= st.xMin) { st.x = st.xMin; st.vx = Math.abs(st.vx); }
            else if (st.x + st.w >= st.xMax) { st.x = st.xMax - st.w; st.vx = -Math.abs(st.vx); }
            if (rectOverlap(pHurt, { x: st.x + 6, y: st.y + 6, w: st.w - 12, h: st.h - 6 })) {
                damageAiki(st.x + st.w * 0.5, '暴走ストレッチャーに轢かれた…！（ジャンプで飛び越えろ！）', false);
            }
        }

        // ★STAGE 2固有：漏電・高圧電気ショック床
        for (let i = 0; i < stage.shockFloors.length; i++) {
            const sf = stage.shockFloors[i];
            const m = (frameCount + sf.phase) % sf.period;
            if (m >= 84 && m < 134) {
                if (sf.state !== 'zap' && Math.abs(sf.x - player.x) < 420) audio.zap();
                sf.state = 'zap';
                if (rectOverlap(pHurt, { x: sf.x + 6, y: sf.y - 8, w: sf.w - 12, h: sf.h + 8 })) {
                    damageAiki(sf.x + sf.w * 0.5, '廃病院の漏電ショック床で感電した…！', false);
                }
            } else if (m >= 54 && m < 84) {
                sf.state = 'warn';
            } else {
                sf.state = 'idle';
            }
        }

        // ★STAGE 3固有：防犯赤外線レーザーゲート（mode:'crouch'=しゃがみ回避 / mode:'gate'=点滅バリア！）
        for (let i = 0; i < stage.laserGates.length; i++) {
            const lg = stage.laserGates[i];
            const m = (frameCount + lg.phase) % lg.period;
            if (lg.mode === 'crouch') {
                // 高レーザー常時照射（GROUND_Y - 78）：立ちだと当たり、しゃがみで下を華麗にくぐれる！
                lg.active = true; lg.warn = false;
                const beamBox = { x: lg.x + 8, y: GROUND_Y - 82, w: lg.w - 16, h: 12 };
                if (rectOverlap(pHurt, beamBox)) {
                    damageAiki(lg.x + lg.w * 0.5, '防犯赤外線レーザーに触れた…！（↓しゃがみでくぐれるぞ！）', true);
                }
            } else {
                if (m >= 76 && m < 120) {
                    lg.active = true; lg.warn = false;
                    const gateBox = { x: lg.x + 40, y: lg.y + 12, w: 16, h: lg.h - 12 };
                    if (rectOverlap(pHurt, gateBox)) {
                        damageAiki(lg.x + lg.w * 0.5, '万引き防犯レーザーゲートに引っかかった…！', true);
                    }
                } else if (m >= 52 && m < 76) {
                    lg.active = false; lg.warn = true;
                } else {
                    lg.active = false; lg.warn = false;
                }
            }
        }

        // Hidden Chest Reveal
        for (let i = 0; i < stage.chests.length; i++) {
            const ch = stage.chests[i];
            if (!ch.revealed) {
                const nearX = Math.abs((player.x + 22) - ch.triggerX) < 76;
                const jumpOk = !ch.triggerJump || !player.grounded;
                if (nearX && jumpOk) {
                    ch.revealed = true; ch.riseAnim = 0.05;
                    audio.chestReveal();
                    spawnParticles(ch.x + 28, ch.y + 42, '#fde047', 16, 5.2);
                    spawnPopup('✨ 隠し宝箱が出現!!', ch.x + 28, ch.y - 18, '#fef08a', 'しゃがみ攻撃で開けろ!');
                }
            } else if (ch.riseAnim < 1) {
                ch.riseAnim = Math.min(1, ch.riseAnim + 0.08);
            }
        }

        // Checkpoints
        for (let i = 0; i < stage.checkpoints.length; i++) {
            const cp = stage.checkpoints[i];
            if (!cp.reached && player.x >= cp.x) {
                cp.reached = true; checkpointReached = true;
                respawnX = cp.x; respawnY = GROUND_Y - 94;
                audio.chestOpen();
                spawnParticles(cp.x, GROUND_Y - 60, '#86efac', 18, 5.5);
                spawnPopup(`${cp.label} 到達!!`, cp.x, GROUND_Y - 125, '#86efac', 'ここから安全再開OK!');
            }
        }

        // Boss Arena Trigger
        if (!bossActive && player.x >= stage.bossArenaX + 60) {
            bossActive = true; stage.boss.state = 'active';
            audio.bossAlarm(); shakeTime = 16; shakeMag = 7;
            spawnPopup(`👹 ${stage.boss.name} 出現!!`, stage.boss.x + 40, stage.boss.y - 30, '#f43f5e', '3段足場＆ため技BREAKで撃破せよ!');
        }

        // Boss Cross-Storm Telegraph Lasers -> Drop Alarm Tags!
        for (let i = stormLasers.length - 1; i >= 0; i--) {
            const sl = stormLasers[i];
            sl.timer--;
            if (!sl.dropped && sl.timer <= 8) {
                sl.dropped = true;
                enemyBullets.push({
                    kind: 'alarm_tag', x: sl.x - 13, y: -26, w: 26, h: 30,
                    vx: 0, vy: 8.6 + stage.boss.form * 0.7, life: 95
                });
            }
            if (sl.timer <= 0) stormLasers.splice(i, 1);
        }

        // Orbiting Sauna Buckets (Bucket Lv.1 Charge Skill!)
        for (let i = orbitBuckets.length - 1; i >= 0; i--) {
            if (gamePhase !== 'playing') return;
            const ob = orbitBuckets[i];
            if (!ob) continue;
            ob.life--; ob.ang += 0.14;
            if (ob.hitCd > 0) ob.hitCd--;
            const ox = player.x + 22 + Math.cos(ob.ang) * 58;
            const oy = player.y + (player.crouching ? 56 : 42) + Math.sin(ob.ang) * 46;
            const oBox = { x: ox - 16, y: oy - 14, w: 32, h: 28 };
            // 敵弾を自動迎撃！
            for (let ebI = enemyBullets.length - 1; ebI >= 0; ebI--) {
                if (rectOverlap(oBox, enemyBullets[ebI])) {
                    spawnParticles(ox, oy, '#fde047', 6, 4.0);
                    enemyBullets.splice(ebI, 1);
                }
            }
            if (ob.hitCd <= 0) {
                for (let ei = stage.enemies.length - 1; ei >= 0; ei--) {
                    const e = stage.enemies[ei];
                    if (e.state === 'alive' && rectOverlap(oBox, e)) {
                        damageEnemyOrBoss(e, 2, ox, oy, false, true); ob.hitCd = 16; break;
                    }
                }
                if (stage.boss.state === 'active' && rectOverlap(oBox, stage.boss)) {
                    damageEnemyOrBoss(stage.boss, 2, ox, oy, true, true); ob.hitCd = 18;
                    if (gamePhase !== 'playing') return;
                }
            }
            if (ob.life <= 0) orbitBuckets.splice(i, 1);
        }

        // Magic Effects Update
        for (let i = magicEffects.length - 1; i >= 0; i--) {
            if (gamePhase !== 'playing') return;
            const mf = magicEffects[i];
            if (!mf) continue;
            mf.life--;
            if (mf.tickCd > 0) mf.tickCd--;
            if (mf.kind === 'meteor') {
                mf.x += mf.vx; mf.y += mf.vy;
                if (mf.y + mf.h >= GROUND_Y) {
                    mf.y = GROUND_Y - mf.h;
                    triggerHamburgExplosion(mf.x + 32, GROUND_Y - 10, true, false);
                    if (gamePhase !== 'playing') return;
                    mf.life = 0;
                }
            } else if (mf.kind === 'tornado') mf.x += mf.vx;
            else if (mf.kind === 'dragon_wave') { mf.x += mf.vx; mf.y = mf.baseY + Math.sin(frameCount * 0.28) * 62; }
            else if (mf.kind === 'sunflare') mf.r = mf.maxR * (1 - mf.life / mf.maxLife);

            if (mf.dmg && mf.hitSet) {
                const allowMulti = (mf.kind === 'tornado' || mf.kind === 'dragon_wave');
                if (allowMulti && mf.tickCd <= 0) { mf.hitSet.clear(); mf.tickCd = 14; }
                for (let ei = stage.enemies.length - 1; ei >= 0; ei--) {
                    const e = stage.enemies[ei];
                    if (e.state === 'alive' && rectOverlap(mf, e) && !mf.hitSet.has(e)) {
                        mf.hitSet.add(e); damageEnemyOrBoss(e, mf.dmg, e.x + e.w * 0.5, e.y + 30, false, true);
                    }
                }
                if (stage.boss.state === 'active' && rectOverlap(mf, stage.boss) && !mf.hitSet.has(stage.boss)) {
                    mf.hitSet.add(stage.boss); damageEnemyOrBoss(stage.boss, mf.dmg, stage.boss.x + stage.boss.w * 0.5, stage.boss.y + 60, true, true);
                    if (gamePhase !== 'playing') return;
                }
            }
            if (mf.life <= 0) magicEffects.splice(i, 1);
        }

        // Player Projectiles Update & Hits
        for (let i = projectiles.length - 1; i >= 0; i--) {
            if (gamePhase !== 'playing') return;
            const pr = projectiles[i];
            if (!pr) continue;
            pr.life--;
            if (pr.kind === 'hamburg' || pr.kind === 'jumbo_hamburg') {
                pr.vy += 0.38;
                pr.x += pr.vx; pr.y += pr.vy;
                if (pr.y + pr.h >= GROUND_Y) {
                    const isJ = (pr.kind === 'jumbo_hamburg');
                    triggerHamburgExplosion(pr.x + pr.w * 0.5, GROUND_Y - 12, pr.powered, isJ);
                    if (gamePhase !== 'playing') return;
                    if (pr.bounces > 0) {
                        pr.bounces--;
                        pr.y = GROUND_Y - pr.h - 2;
                        pr.vy = -8.6;
                        pr.vx *= 0.92;
                        pr.hitSet.clear();
                    } else {
                        pr.life = 0;
                    }
                }
            } else if (pr.kind === 'sauce_drop') {
                pr.vy += 0.42; pr.x += pr.vx; pr.y += pr.vy;
                if (pr.y > GROUND_Y) pr.life = 0;
            } else if (pr.kind === 'fire') {
                // グツグツ多段ヒット炎上床：16フレームごとに敵・ボスへ継続ダメージ！
                if (pr.tickCd > 0) pr.tickCd--;
                else { pr.hitSet.clear(); pr.tickCd = 22; }
            } else if (pr.kind === 'homing_phone') {
                // 5G追尾スマホ：一番近い敵・ボスを探して滑らかにホーミング！
                let bestT = null, bestD = 540;
                if (stage.boss.state === 'active') {
                    const d = Math.hypot((stage.boss.x + stage.boss.w * 0.5) - pr.x, (stage.boss.y + stage.boss.h * 0.45) - pr.y);
                    if (d < bestD) { bestD = d; bestT = { x: stage.boss.x + stage.boss.w * 0.5, y: stage.boss.y + stage.boss.h * 0.45 }; }
                }
                for (let ei = 0; ei < stage.enemies.length; ei++) {
                    const e = stage.enemies[ei];
                    if (e.state !== 'alive') continue;
                    const d = Math.hypot((e.x + e.w * 0.5) - pr.x, (e.y + e.h * 0.4) - pr.y);
                    if (d < bestD) { bestD = d; bestT = { x: e.x + e.w * 0.5, y: e.y + e.h * 0.4 }; }
                }
                if (bestT) {
                    const ang = Math.atan2(bestT.y - pr.y, bestT.x - pr.x);
                    pr.vx += (Math.cos(ang) * 11.5 - pr.vx) * 0.14;
                    pr.vy += (Math.sin(ang) * 11.5 - pr.vy) * 0.14;
                }
                pr.x += pr.vx; pr.y += pr.vy;
            } else if (pr.kind === 'drill_spear') {
                pr.x += pr.vx;
                if (pr.tickCd > 0) pr.tickCd--;
                else { pr.hitSet.clear(); pr.tickCd = 11; }
                // 雷鳴ドリルランスは進路上の敵弾をすべて粉砕！
                for (let ebI = enemyBullets.length - 1; ebI >= 0; ebI--) {
                    if (rectOverlap(pr, enemyBullets[ebI])) {
                        spawnParticles(enemyBullets[ebI].x, enemyBullets[ebI].y, '#fde047', 6, 4.5);
                        enemyBullets.splice(ebI, 1);
                    }
                }
            } else if (pr.kind === 'bucket') {
                pr.returnPhase++;
                // 頂点付近で少し滞空回転してゴリゴリ削る（最大3ヒット：往路→頂点→復路！）
                if (!pr.apexResetDone && Math.abs(pr.vx) < 2.2) {
                    if (pr.apexHold < 10) {
                        pr.apexHold++;
                        pr.vx *= 0.86;
                    } else {
                        pr.apexResetDone = true;
                        pr.hitSet.clear();
                    }
                } else {
                    pr.vx -= pr.dir * (pr.decel || 0.23);
                    const maxRet = pr.powered ? 15.5 : 13.8;
                    if (pr.vx * pr.dir < -maxRet) pr.vx = -pr.dir * maxRet;
                }
                // 復路に入ったらさらにhitSetリセット＆AIKIの高度へ滑らかに追尾帰還！
                if (!pr.returnResetDone && pr.vx * pr.dir < -3.8) {
                    pr.returnResetDone = true;
                    pr.hitSet.clear();
                }
                if (pr.vx * pr.dir < 0) {
                    const targetY = player.y + (player.crouching ? 48 : 26);
                    pr.vy = Math.max(-4.5, Math.min(4.5, (targetY - pr.y) * 0.08));
                    // 戻ってきた桶をキャッチするとクールダウン短縮！
                    if (pr.returnPhase > 30 && rectOverlap(pr, player)) {
                        player.throwCd = Math.min(player.throwCd, 4);
                        spawnParticles(player.x + 22, player.y + 36, '#fde047', 5, 3.2);
                        pr.life = 0;
                    }
                }
                pr.x += pr.vx;
                pr.y += pr.vy;
            } else {
                pr.x += pr.vx; pr.y += pr.vy;
            }

            // STAGE 1 浮遊人魂を武器で撃墜可能！
            for (let wi = 0; wi < stage.wisps.length; wi++) {
                const ws = stage.wisps[wi];
                if (ws.alive && rectOverlap(pr, { x: ws.x - 14, y: ws.y - 14, w: 28, h: 28 })) {
                    ws.alive = false; ws.respawnTimer = 260; score += 150;
                    audio.hitEnemy();
                    spawnParticles(ws.x, ws.y, '#5eead4', 10, 4.8);
                    if (!pr.pierce && pr.kind !== 'hamburg' && pr.kind !== 'jumbo_hamburg') { pr.life = 0; break; }
                }
            }
            if (pr.life <= 0) { projectiles.splice(i, 1); continue; }

            // ボスの追尾警報センサー弾(destructible)を武器で撃墜可能！
            for (let ebI = enemyBullets.length - 1; ebI >= 0; ebI--) {
                const eb = enemyBullets[ebI];
                if (eb.destructible && rectOverlap(pr, eb)) {
                    score += 150;
                    audio.hitEnemy();
                    spawnParticles(eb.x + 12, eb.y + 12, '#fde047', 10, 5.0);
                    enemyBullets.splice(ebI, 1);
                    if (!pr.pierce && pr.kind !== 'hamburg' && pr.kind !== 'jumbo_hamburg') { pr.life = 0; break; }
                }
            }
            if (pr.life <= 0) { projectiles.splice(i, 1); continue; }

            for (let c = 0; c < stage.chests.length; c++) {
                const ch = stage.chests[c];
                if (ch.revealed && !ch.opened && rectOverlap(pr, ch)) {
                    openChest(ch);
                    if (pr.kind === 'hamburg' || pr.kind === 'jumbo_hamburg') {
                        triggerHamburgExplosion(pr.x + pr.w * 0.5, pr.y + pr.h * 0.5, pr.powered, pr.kind === 'jumbo_hamburg');
                        pr.life = 0;
                    } else if (!pr.pierce) pr.life = 0;
                }
            }
            for (let ei = stage.enemies.length - 1; ei >= 0; ei--) {
                const e = stage.enemies[ei];
                if (e.state !== 'alive') continue;
                if (rectOverlap(pr, e) && !pr.hitSet.has(e)) {
                    pr.hitSet.add(e);
                    damageEnemyOrBoss(e, pr.dmg, e.x + e.w * 0.5, e.y + e.h * 0.4, false, !!pr.isCharged);
                    if (pr.kind === 'hamburg' || pr.kind === 'jumbo_hamburg') {
                        triggerHamburgExplosion(e.x + e.w * 0.5, e.y + e.h * 0.5, pr.powered, pr.kind === 'jumbo_hamburg');
                        if (pr.kind === 'hamburg') pr.life = 0;
                    } else if (!pr.pierce) pr.life = 0;
                }
            }
            const b = stage.boss;
            if (b.state === 'active' && rectOverlap(pr, b) && !pr.hitSet.has(b)) {
                pr.hitSet.add(b);
                damageEnemyOrBoss(b, pr.dmg, pr.x + pr.w * 0.5, pr.y + pr.h * 0.5, true, !!pr.isCharged);
                if (gamePhase !== 'playing') return;
                if (pr.kind === 'hamburg' || pr.kind === 'jumbo_hamburg') {
                    triggerHamburgExplosion(pr.x + pr.w * 0.5, pr.y + pr.h * 0.5, pr.powered, pr.kind === 'jumbo_hamburg');
                    if (gamePhase !== 'playing') return;
                    if (pr.kind === 'hamburg') pr.life = 0;
                } else if (!pr.pierce) pr.life = 0;
            }
            if (pr.life <= 0 || pr.x < cameraX - 160 || pr.x > cameraX + V_W + 160) projectiles.splice(i, 1);
        }
        stage.enemies = stage.enemies.filter((e) => e.state === 'alive');

        // Pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
            const pk = pickups[i];
            pk.life--;
            pk.vy = Math.min(9, (pk.vy || 0) + 0.42);
            pk.x += (pk.vx || 0); pk.y += pk.vy;
            for (let s = 0; s < stage.solids.length; s++) {
                const b = stage.solids[s];
                if (rectOverlap(pk, b) && pk.vy >= 0) { pk.y = b.y - pk.h; pk.vy = 0; pk.vx = (pk.vx || 0) * 0.7; break; }
            }
            if (rectOverlap(player, pk)) {
                if (pk.kind === 'armor') {
                    const lv = pk.armorLv || Math.min(3, player.armor + 1);
                    player.armor = Math.max(player.armor, lv);
                    if (player.armor >= 3) player.hasShield = true;
                    audio.armorEquip(player.armor);
                    spawnParticles(player.x + 22, player.y + 42, player.armor >= 3 ? '#fde047' : (player.armor === 2 ? '#4ade80' : '#bae6fd'), 18, 6.4);
                    const subTxt = player.armor >= 3 ? '長押しLv2で全体魔法＆盾ガード解放!!' : (player.armor === 2 ? '全武器強化＆長押しLv1ため技解放!' : '騎士鎧を装着!');
                    spawnPopup(`${ARMOR_NAMES[player.armor]} 装備!!`, player.x + 22, player.y - 18, player.armor >= 3 ? '#fde047' : '#86efac', subTxt);
                } else if (pk.kind === 'weapon') {
                    player.weapon = pk.weaponId; updateWeaponIconUI(); audio.armorEquip(2);
                    spawnPopup(`${WEAPONS[pk.weaponId].icon} ${WEAPONS[pk.weaponId].name}!`, player.x + 22, player.y - 16, '#c084fc', `Lv1:${WEAPONS[pk.weaponId].lv1Name}`);
                } else if (pk.kind === 'coin') {
                    coinsCollected++; score += 200; audio.coin();
                    spawnParticles(pk.x + 12, pk.y + 12, '#fde047', 6, 3.2);
                }
                pickups.splice(i, 1); continue;
            }
            if (pk.life <= 0 || pk.y > V_H + 80) pickups.splice(i, 1);
        }

        // Enemies Update
        for (let i = stage.enemies.length - 1; i >= 0; i--) {
            const e = stage.enemies[i];
            if (Math.abs(e.x - player.x) > V_W * 1.1) continue;
            if (e.hurtFlash > 0) e.hurtFlash--;

            if (e.kind === 'dragon') {
                e.phase += 0.06; e.x += e.vx; e.y = e.baseY + Math.sin(e.phase) * 44;
                if (Math.abs(e.x - e.baseX) > 150) { e.vx = -e.vx; e.facing = e.vx >= 0 ? 1 : -1; }
                e.swoopCd--;
                if (e.swoopCd <= 0 && Math.abs(e.x - player.x) < 340) {
                    e.swoopCd = 95;
                    const dx = player.x - e.x, dy = player.y - e.y, len = Math.max(1, Math.hypot(dx, dy));
                    enemyBullets.push({ kind: 'fireball', x: e.x + 24, y: e.y + 36, w: 20, h: 20, vx: (dx / len) * 5.2, vy: (dy / len) * 5.2, life: 95 });
                }
            } else {
                if (e.kind === 'slime') { e.hopCd--; if (e.hopCd <= 0 && e.vy === 0) { e.vy = -9.4; e.hopCd = 65; } }
                else if (e.kind === 'skull') {
                    e.shootCd--;
                    if (e.shootCd <= 0 && Math.abs(e.x - player.x) < 360) {
                        e.shootCd = 95;
                        const sDir = player.x < e.x ? -1 : 1;
                        enemyBullets.push({ kind: 'bone', x: e.x + 20, y: e.y + 34, w: 18, h: 18, vx: sDir * 5.6, vy: -2.2, grav: 0.14, life: 90 });
                    }
                }
                e.vy = Math.min(MAX_FALL, e.vy + GRAVITY);
                e.x += e.vx; e.y += e.vy;
                let eGround = false;
                for (let s = 0; s < stage.solids.length; s++) {
                    const b = stage.solids[s];
                    if (b.kind === 'ledge') continue;
                    if (rectOverlap(e, b) && e.vy >= 0) { e.y = b.y - e.h; e.vy = 0; eGround = true; }
                }
                if (eGround) {
                    const probeX = e.vx > 0 ? e.x + e.w + 4 : e.x - 4;
                    let hasFloor = false;
                    for (let s = 0; s < stage.solids.length; s++) {
                        const b = stage.solids[s];
                        if (b.kind !== 'ledge' && probeX >= b.x && probeX <= b.x + b.w && e.y + e.h + 6 >= b.y) { hasFloor = true; break; }
                    }
                    if (!hasFloor) { e.vx = -e.vx; e.facing = e.vx >= 0 ? 1 : -1; }
                }
            }
            if (rectOverlap(pHurt, e)) damageAiki(e.x + e.w * 0.5, '魔界のモンスターにやられた…！', false);
        }

        // === STRATEGIC BOSS AI (8-Pattern Moveset, Rage Mode at 50% HP, Multi-Slam Quakes, Anti-Camp Handcuffs, Destructible Homing Tags & Telegraphed Cross Storm!) ===
        const b = stage.boss;
        if (b.state === 'active') {
            if (b.hurtFlash > 0) b.hurtFlash--;
            const dx = (player.x + 22) - (b.x + b.w * 0.5);
            const playerOnHigh = (player.y + player.h < GROUND_Y - 50);
            if (!b.rageMode && b.hp <= b.maxHp * 0.5) {
                b.rageMode = true;
                shakeTime = 18; shakeMag = 8;
                audio.bossAlarm();
                spawnParticles(b.x + b.w * 0.5, b.y + b.h * 0.5, '#ef4444', 24, 7.5);
                spawnPopup(`🔥 ${b.name} 激怒モード突入!!`, b.x + b.w * 0.5, b.y - 30, '#f43f5e', '攻撃がさらに激化!!');
            }
            if (b.rushTimer <= 0 && b.stunTimer <= 0 && b.ultPhase === 'none' && b.slamRemain <= 0) {
                b.facing = dx >= 0 ? 1 : -1;
            }
            if (b.poseTimer > 0) { b.poseTimer--; if (b.poseTimer <= 0 && b.rushTimer <= 0) b.poseMode = 'idle'; }

            // ランダム救援宝箱の定期投下（パンツ一丁時は早めに出現！）
            bossSupplyTimer -= (player.armor === 0 ? 1.65 : 1.0);
            if (bossSupplyTimer <= 0) {
                bossSupplyTimer = 820;
                spawnBossSupplyChest();
            }

            const cdScale = b.rageMode ? 0.82 : 1.0;

            if (b.stunTimer > 0) {
                b.stunTimer--;
                b.vx *= 0.8;
            } else if (b.exhaustTimer > 0) {
                b.exhaustTimer--;
                b.vx *= 0.8;
                b.poseMode = 'idle';
            } else if (b.ultPhase === 'charge') {
                // ★大技予備動作（ため技を当てればBREAK阻止可能！）
                b.ultTimer--;
                b.vx *= 0.8;
                if (b.ultTimer % 24 === 0) audio.bossAlarm();
                if (b.ultTimer <= 0) {
                    b.ultPhase = 'active';
                    b.ultTimer = 112;
                    shakeTime = 20; shakeMag = 8;
                    audio.bossAlarm();
                    spawnPopup('🚨 万引き警報クロスストーム!!', b.x + b.w * 0.5, b.y - 26, '#f43f5e', '予告線の隙間＆足場で避けろ!!');
                }
            } else if (b.ultPhase === 'active') {
                // ★予告レーザー＋明確な隙間のある2波の警報雨＆低空蒸気ウェーブ！（足場と移動で見切り回避！）
                b.ultTimer--;
                if (b.ultTimer === 106 || b.ultTimer === 56) {
                    const cols = b.form === 3 ? 6 : 5;
                    const span = (V_W - 110) / cols;
                    const gapCol = Math.floor(Math.random() * cols); // 必ず広めの安全ギャップを確保！
                    const gapCol2 = (b.form < 3) ? ((gapCol + 2) % cols) : -1;
                    for (let c = 0; c < cols; c++) {
                        if (c === gapCol || c === gapCol2) continue;
                        const lx = stage.bossArenaX + 60 + c * span + (Math.random() * 24 - 12);
                        stormLasers.push({ x: lx, timer: 34, maxTimer: 34, dropped: false });
                    }
                    audio.bossAlarm();
                }
                if (b.ultTimer === 76 || b.ultTimer === 26) {
                    // 両端から走る低空蒸気波（足場へ乗るかジャンプで華麗に回避！）
                    enemyBullets.push({ kind: 'shockwave', x: stage.bossArenaX + 8, y: GROUND_Y - 38, w: 44, h: 38, vx: 6.4, vy: 0, life: 165 });
                    enemyBullets.push({ kind: 'shockwave', x: stage.worldW - 58, y: GROUND_Y - 38, w: 44, h: 38, vx: -6.4, vy: 0, life: 165 });
                }
                if (b.ultTimer <= 0) {
                    b.ultPhase = 'none';
                    b.exhaustTimer = 80;
                    b.aiTimer = 44;
                    spawnPopup('💦 闇落ちUNKO 息切れ!!', b.x + b.w * 0.5, b.y - 20, '#86efac', '反撃チャンス(1.25倍)!');
                }
            } else if (b.slamRemain > 0) {
                // ★パターン⑦：連続地震スタンプ！着地ごとに両側へ衝撃波を放つ！
                if (b.y + b.h >= GROUND_Y - 2 && b.vy >= 0) {
                    b.facing = dx >= 0 ? 1 : -1;
                    b.vy = -13.6;
                    b.vx = Math.max(-6.5, Math.min(6.5, dx * 0.024));
                    b.poseMode = 'slam'; b.poseTimer = 38;
                    b.slamRemain--;
                    audio.jump(true);
                }
            } else {
                // 通常8パターン行動サイクル
                const shouldHalfUlt = (!b.halfHpUltDone && b.hp <= b.maxHp * 0.52);
                b.aiTimer--;
                if (b.rushTimer > 0) {
                    b.rushTimer--; b.x += b.vx;
                    if (b.rushTimer <= 0) b.poseMode = 'idle';
                } else if (b.aiTimer <= 0) {
                    b.attackCycle++;
                    if (shouldHalfUlt || (b.attackCycle >= 5)) {
                        if (shouldHalfUlt) b.halfHpUltDone = true;
                        b.attackCycle = 0;
                        b.ultPhase = 'charge';
                        b.ultTimer = 115;
                        audio.bossAlarm();
                        spawnPopup('🚨 クロスストーム・チャージ!!', b.x + b.w * 0.5, b.y - 28, '#fde047', 'ため技で阻止 or 予告線を見切れ!');
                    } else if (Math.abs(dx) < 145 && Math.random() < 0.42) {
                        // 距離取りバック跳躍（端ハメ防止）
                        const arenaMid = (b.minX + b.maxX) * 0.5;
                        const jumpDir = (b.x < arenaMid) ? 1 : -1;
                        b.vx = jumpDir * 6.8; b.vy = -12.8;
                        b.rushTimer = 34; b.poseMode = 'kick'; b.poseTimer = 34;
                        b.aiTimer = Math.round(48 * cdScale);
                        spawnPopup('💨 距離取り大跳躍!!', b.x + b.w * 0.5, b.y - 16, '#c084fc');
                    } else {
                        // 連続同じ技を避けつつ、AIKIが足場上なら対空系（バウンド手錠・追尾タグ）の優先度UP！
                        let moveId;
                        if (playerOnHigh && Math.random() < 0.48) {
                            moveId = Math.random() < 0.55 ? 4 : 5;
                        } else {
                            moveId = Math.floor(Math.random() * 7);
                            if (moveId === b.lastMoveId) moveId = (moveId + 1 + Math.floor(Math.random() * 6)) % 7;
                        }
                        b.lastMoveId = moveId;

                        if (moveId === 0) {
                            // ① 狂気飛び蹴り / 噛みつき突進
                            const useKick = Math.random() < 0.5;
                            b.poseMode = useKick ? 'kick' : 'bite'; b.poseTimer = 36;
                            b.rushTimer = b.form === 3 ? 38 : 32;
                            b.vx = b.facing * (b.form === 3 ? 6.8 : (b.form === 2 ? 6.0 : 5.2));
                            if ((useKick || b.form >= 2) && b.y + b.h >= GROUND_Y - 2) b.vy = useKick ? -10.8 : -8.5;
                            b.aiTimer = Math.round((b.form === 3 ? 56 : 68) * cdScale);
                            audio.bossAlarm();
                            spawnPopup(useKick ? '🦵 狂気飛び蹴り!!' : '🦷 ガブッ!! 噛みつき突進!!', b.x + b.w * 0.5, b.y - 16, '#f43f5e');
                        } else if (moveId === 1) {
                            // ② 窃盗グラブ突進（被弾時ボス+5HP回復！）
                            b.poseMode = 'steal'; b.poseTimer = 34; b.rushTimer = 30;
                            b.vx = b.facing * (b.form === 3 ? 6.4 : 5.2);
                            b.aiTimer = Math.round((b.form === 3 ? 56 : 66) * cdScale);
                            audio.bossAlarm();
                            spawnPopup('💰 窃盗グラブ!!', b.x + b.w * 0.5, b.y - 16, '#4ade80');
                        } else if (moveId === 2) {
                            // ③ 扇状・防犯タグ連射
                            b.poseMode = 'scream'; b.poseTimer = 36;
                            const count = (b.form === 3 ? 4 : (b.form === 2 ? 3 : 2)) + (b.rageMode ? 1 : 0);
                            audio.bossAlarm();
                            for (let k = 0; k < count; k++) {
                                const spreadY = (k - (count - 1) * 0.5) * 1.45;
                                enemyBullets.push({ kind: 'alarm_tag', x: b.x + (b.facing > 0 ? b.w - 10 : 10), y: b.y + b.h * 0.42, w: 26, h: 30, vx: b.facing * (5.9 + b.form * 0.65), vy: spreadY, life: 115 });
                            }
                            b.aiTimer = Math.round((b.form === 3 ? 58 : 70) * cdScale);
                            spawnPopup('🚨 防犯タグ乱射!!', b.x + b.w * 0.5, b.y - 16, '#fde047');
                        } else if (moveId === 3) {
                            // ④ 2段構え・暗黒鼻息ウェーブ（しゃがみ回避の中段 or ジャンプ回避の低空！）
                            b.poseMode = 'scream'; b.poseTimer = 38;
                            const isHighWave = Math.random() < 0.5;
                            const y1 = isHighWave ? (GROUND_Y - 94) : (GROUND_Y - 42);
                            enemyBullets.push({ kind: 'steam', x: b.x + (b.facing > 0 ? b.w : -20), y: y1, w: 46, h: 38, vx: b.facing * (5.0 + b.form * 0.55), vy: 0, life: 105 });
                            if (b.form >= 2 || b.rageMode) {
                                // 時間差でもう一方の高さも発射（しゃがみ⇔ジャンプの揺さぶり！）
                                const y2 = isHighWave ? (GROUND_Y - 42) : (GROUND_Y - 94);
                                enemyBullets.push({ kind: 'steam', x: b.x + (b.facing > 0 ? b.w - 42 : 22), y: y2, w: 46, h: 38, vx: b.facing * (4.0 + b.form * 0.45), vy: 0, life: 115 });
                            }
                            b.aiTimer = Math.round((b.form === 3 ? 56 : 68) * cdScale);
                            spawnPopup(isHighWave ? '💨 中段鼻息!(しゃがみ回避!)' : '💨 低空鼻息!(ジャンプ回避!)', b.x + b.w * 0.5, b.y - 16, '#fb7185');
                        } else if (moveId === 4) {
                            // ⑤ 【新】手錠チェーン・バウンド弾（足場上まで跳ね上がる対空攻撃！）
                            b.poseMode = 'slash'; b.poseTimer = 36;
                            const cnt = (b.form >= 3 || b.rageMode) ? 3 : 2;
                            audio.bossAlarm();
                            for (let k = 0; k < cnt; k++) {
                                enemyBullets.push({
                                    kind: 'cuff_ball',
                                    x: b.x + (b.facing > 0 ? b.w - 14 : 6),
                                    y: b.y + 44,
                                    w: 28, h: 28,
                                    vx: b.facing * (4.4 + k * 2.1),
                                    vy: -10.4 - k * 1.4,
                                    grav: 0.34,
                                    bounces: 3,
                                    life: 165
                                });
                            }
                            b.aiTimer = Math.round((b.form === 3 ? 62 : 74) * cdScale);
                            spawnPopup('⛓️ 手錠バウンド弾!!', b.x + b.w * 0.5, b.y - 16, '#bae6fd');
                        } else if (moveId === 5) {
                            // ⑥ 【新】追尾・万引き警報センサー弾（AIKIの武器で撃墜可能！）
                            b.poseMode = 'scream'; b.poseTimer = 36;
                            const cnt = (b.form >= 3 || b.rageMode) ? 3 : 2;
                            audio.bossAlarm();
                            for (let k = 0; k < cnt; k++) {
                                enemyBullets.push({
                                    kind: 'homing_tag',
                                    x: b.x + b.w * 0.5 - 14,
                                    y: b.y + 26 + k * 24,
                                    w: 28, h: 28,
                                    vx: b.facing * 2.6,
                                    vy: -3.2 - k * 1.4,
                                    destructible: true,
                                    life: 155
                                });
                            }
                            b.aiTimer = Math.round((b.form === 3 ? 66 : 78) * cdScale);
                            spawnPopup('🎯 追尾警報センサー!(撃ち落とせ!)', b.x + b.w * 0.5, b.y - 16, '#fca5a5');
                        } else {
                            // ⑦ 【新】連続地震スタンプ＆両側衝撃波！（足場へ跳んで回避！）
                            b.slamRemain = (b.form === 3 || b.rageMode) ? 3 : 2;
                            b.aiTimer = Math.round((b.form === 3 ? 60 : 72) * cdScale);
                            spawnPopup(`🌋 連続地震スタンプ×${b.slamRemain}!!`, b.x + b.w * 0.5, b.y - 20, '#c084fc', '足場へ跳んで衝撃波を避けろ!');
                        }
                    }
                }
            }

            b.vy = Math.min(MAX_FALL, b.vy + GRAVITY);
            b.y += b.vy;
            if (b.y + b.h >= GROUND_Y) {
                const landedSlam = b.vy > 7.5 && b.stunTimer <= 0 && (b.poseMode === 'slam' || b.form === 3);
                b.y = GROUND_Y - b.h; b.vy = 0;
                if (b.slamRemain <= 0 && b.rushTimer <= 0) b.vx *= 0.6;
                if (landedSlam) {
                    shakeTime = 12; shakeMag = 8;
                    audio.slamQuake();
                    spawnParticles(b.x + b.w * 0.5, GROUND_Y - 8, '#c084fc', 14, 6.2);
                    const swSpd = 5.4 + b.form * 0.65;
                    enemyBullets.push({ kind: 'shockwave', x: b.x - 10, y: GROUND_Y - 38, w: 42, h: 38, vx: -swSpd, vy: 0, life: 130 });
                    enemyBullets.push({ kind: 'shockwave', x: b.x + b.w - 32, y: GROUND_Y - 38, w: 42, h: 38, vx: swSpd, vy: 0, life: 130 });
                }
            }
            b.x = Math.max(b.minX, Math.min(b.maxX, b.x));

            const bHit = { x: b.x + 14, y: b.y + 14, w: b.w - 28, h: b.h - 18 };
            if (b.stunTimer <= 0 && b.exhaustTimer <= 0 && rectOverlap(pHurt, bHit)) {
                if (b.poseMode === 'steal' && player.invuln <= 0) {
                    b.hp = Math.min(b.maxHp, b.hp + 5);
                    spawnPopup('💰 体力窃盗 +5!', b.x + b.w * 0.5, b.y - 24, '#4ade80');
                }
                damageAiki(b.x + b.w * 0.5, `${b.name} の猛攻に敗れた…！`, false);
            }
        }

        // Enemy Bullets (Supports Bouncing Handcuffs, Destructible Homing Tags, Shockwaves & Deep-Crouch Dodge!)
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];
            eb.life--;
            if (eb.kind === 'homing_tag') {
                const tx = player.x + 22, ty = player.y + (player.crouching ? 56 : 36);
                const ang = Math.atan2(ty - (eb.y + 14), tx - (eb.x + 14));
                const spd = 4.2 + (stage.boss.form * 0.35);
                eb.vx += (Math.cos(ang) * spd - eb.vx) * 0.055;
                eb.vy += (Math.sin(ang) * spd - eb.vy) * 0.055;
            } else if (eb.grav) {
                eb.vy += eb.grav;
            }
            eb.x += eb.vx; eb.y += eb.vy;

            if (eb.kind === 'cuff_ball' && eb.y + eb.h >= GROUND_Y) {
                if (eb.bounces > 0) {
                    eb.bounces--;
                    eb.y = GROUND_Y - eb.h;
                    eb.vy = -10.8;
                    spawnParticles(eb.x + 14, GROUND_Y - 4, '#cbd5e1', 5, 3.6);
                } else {
                    eb.life = 0;
                }
            }
            if (rectOverlap(pHurt, eb)) {
                const msg = eb.kind === 'alarm_tag' ? '闇落ちUNKOの防犯タグ弾に当たった…！'
                    : (eb.kind === 'cuff_ball' ? '手錠バウンド弾に当たった…！'
                    : (eb.kind === 'homing_tag' ? '追尾警報センサーに当たった…！（武器で撃ち落とせるぞ！）'
                    : (eb.kind === 'shockwave' ? '地震スタンプ衝撃波に当たった…！（足場へ跳んで避けろ！）'
                    : (eb.kind === 'dart' ? 'ガーゴイルの呪い矢に当たった…！（↓しゃがみで避けられるぞ！）' : '敵の攻撃を受けてしまった…！'))));
                damageAiki(eb.x, msg, true);
                enemyBullets.splice(i, 1); continue;
            }
            if (eb.life <= 0 || eb.x < cameraX - 140 || eb.x > cameraX + V_W + 140 || eb.y > V_H + 80) enemyBullets.splice(i, 1);
        }

        const targetCam = bossActive
            ? Math.max(0, stage.worldW - V_W)
            : Math.max(0, Math.min(stage.worldW - V_W, player.x - V_W * 0.34));
        cameraX += (targetCam - cameraX) * 0.12;
    }

    // =========================================================================
    // 9. RENDERING (ULTRA-LOW CROUCH, ARTICULATED SHORTS, SAFE ZONE, HD CHESTS)
    // =========================================================================
    const backdropCache = Object.create(null);
    function getBackdropLayers(th) {
        if (backdropCache[th]) return backdropCache[th];
        // 1) Static Sky Layer (960x540)
        const skyCv = document.createElement('canvas');
        skyCv.width = V_W; skyCv.height = V_H;
        const sctx = skyCv.getContext('2d');
        const skyG = sctx.createLinearGradient(0, 0, 0, V_H);
        if (th === 'graveyard') {
            // STAGE 1: 深いミッドナイト藍〜青緑の霧空＋蒼白い満月
            skyG.addColorStop(0, '#05091a'); skyG.addColorStop(0.55, '#132245'); skyG.addColorStop(1, '#1e3a4c');
            sctx.fillStyle = skyG; sctx.fillRect(0, 0, V_W, V_H);
            // 星空
            sctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
            for (let s = 0; s < 36; s++) sctx.fillRect((s * 97) % V_W, (s * 43) % 210, (s % 3) + 1, (s % 3) + 1);
            // 蒼白い巨大な満月
            const mg = sctx.createRadialGradient(740, 102, 18, 740, 102, 145);
            mg.addColorStop(0, 'rgba(236, 254, 255, 0.94)');
            mg.addColorStop(0.38, 'rgba(94, 234, 212, 0.28)');
            mg.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = mg; sctx.fillRect(0, 0, V_W, V_H);
            sctx.fillStyle = '#ecfeff'; sctx.beginPath(); sctx.arc(740, 102, 46, 0, Math.PI * 2); sctx.fill();
            sctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
            sctx.beginPath(); sctx.arc(726, 94, 10, 0, Math.PI * 2); sctx.arc(756, 114, 14, 0, Math.PI * 2); sctx.fill();
        } else if (th === 'hospital') {
            // STAGE 2: 廃病院の不気味な青緑タイル壁＋割れた大窓の外の嵐空
            skyG.addColorStop(0, '#071316'); skyG.addColorStop(0.55, '#11292e'); skyG.addColorStop(1, '#1a3538');
            sctx.fillStyle = skyG; sctx.fillRect(0, 0, V_W, V_H);
            // 病院のタイル壁グリッド（淡く清潔感と不気味さを両立）
            sctx.strokeStyle = 'rgba(148, 210, 210, 0.08)'; sctx.lineWidth = 1.5;
            for (let x = 0; x < V_W; x += 48) { sctx.beginPath(); sctx.moveTo(x, 0); sctx.lineTo(x, V_H); sctx.stroke(); }
            for (let y = 0; y < V_H; y += 48) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(V_W, y); sctx.stroke(); }
            // 壁の血痕・錆びた腰壁ライン
            sctx.fillStyle = 'rgba(127, 29, 29, 0.16)';
            sctx.fillRect(0, 290, V_W, 18);
            sctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
            sctx.fillRect(0, 308, V_W, V_H - 308);
        } else {
            // STAGE 3: 魔界城の深紅マグマ空＋血染めの紅月＋遠景マグマオーラ
            skyG.addColorStop(0, '#120309'); skyG.addColorStop(0.5, '#3b0816'); skyG.addColorStop(1, '#7c1618');
            sctx.fillStyle = skyG; sctx.fillRect(0, 0, V_W, V_H);
            const mg = sctx.createRadialGradient(720, 108, 18, 720, 108, 155);
            mg.addColorStop(0, 'rgba(254, 202, 202, 0.94)');
            mg.addColorStop(0.42, 'rgba(220, 38, 38, 0.42)');
            mg.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = mg; sctx.fillRect(0, 0, V_W, V_H);
            sctx.fillStyle = '#fca5a5'; sctx.beginPath(); sctx.arc(720, 108, 48, 0, Math.PI * 2); sctx.fill();
            // 下部の溶岩照り返し
            const lg = sctx.createLinearGradient(0, V_H - 140, 0, V_H);
            lg.addColorStop(0, 'rgba(234, 88, 12, 0)'); lg.addColorStop(1, 'rgba(234, 88, 12, 0.32)');
            sctx.fillStyle = lg; sctx.fillRect(0, V_H - 140, V_W, 140);
        }

        // 2) Seamlessly Tileable Parallax Layer (480px exact period!)
        const midCv = document.createElement('canvas');
        midCv.width = 480; midCv.height = 420;
        const mctx = midCv.getContext('2d');
        const H = midCv.height;

        if (th === 'graveyard') {
            // 遠景の丘・枯れ木・石の霊廟・鉄柵・地霧！
            mctx.fillStyle = '#0c182e';
            mctx.beginPath(); mctx.moveTo(0, H); mctx.quadraticCurveTo(120, H - 180, 240, H - 110);
            mctx.quadraticCurveTo(360, H - 200, 480, H - 110); mctx.lineTo(480, H); mctx.closePath(); mctx.fill();
            // 捻れた枯れ木×2
            [92, 340].forEach((tx, idx) => {
                mctx.strokeStyle = '#091122'; mctx.lineWidth = 14; mctx.lineCap = 'round';
                mctx.beginPath(); mctx.moveTo(tx, H - 40); mctx.quadraticCurveTo(tx - 12, H - 150, tx + 8, H - 250 - idx * 24); mctx.stroke();
                mctx.lineWidth = 7;
                mctx.beginPath();
                mctx.moveTo(tx - 2, H - 170); mctx.lineTo(tx - 54, H - 220);
                mctx.moveTo(tx + 4, H - 200); mctx.lineTo(tx + 58, H - 255);
                mctx.moveTo(tx - 24, H - 196); mctx.lineTo(tx - 38, H - 248);
                mctx.stroke();
            });
            // 石造りの霊廟シルエット
            mctx.fillStyle = '#111d36';
            mctx.fillRect(190, H - 175, 92, 130);
            mctx.beginPath(); mctx.moveTo(180, H - 175); mctx.lineTo(236, H - 230); mctx.lineTo(292, H - 175); mctx.closePath(); mctx.fill();
            // 鉄の墓地柵
            mctx.strokeStyle = '#1e293b'; mctx.lineWidth = 3;
            for (let fx = 10; fx < 480; fx += 24) {
                mctx.beginPath(); mctx.moveTo(fx, H - 42); mctx.lineTo(fx, H - 98); mctx.stroke();
            }
            mctx.fillStyle = 'rgba(94, 234, 212, 0.14)';
            mctx.fillRect(0, H - 72, 480, 38);
        } else if (th === 'hospital') {
            // 廃病院の割れた大窓・コンクリート柱・吊り蛍光灯・点滴スタンドシルエット！
            [40, 280].forEach((wx) => {
                // 窓枠＆外の稲妻夜空
                mctx.fillStyle = '#091a24'; mctx.fillRect(wx, 56, 150, 170);
                mctx.strokeStyle = '#334155'; mctx.lineWidth = 6; mctx.strokeRect(wx, 56, 150, 170);
                mctx.lineWidth = 3;
                mctx.beginPath(); mctx.moveTo(wx + 75, 56); mctx.lineTo(wx + 75, 226); mctx.moveTo(wx, 140); mctx.lineTo(wx + 150, 140); mctx.stroke();
                // 割れたガラスのギザギザ
                mctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
                mctx.beginPath(); mctx.moveTo(wx, 56); mctx.lineTo(wx + 48, 56); mctx.lineTo(wx + 24, 108); mctx.lineTo(wx, 94); mctx.closePath(); mctx.fill();
            });
            // 病院の病棟柱＆垂れ下がった蛍光灯
            mctx.fillStyle = '#1e293b';
            mctx.fillRect(216, 0, 34, H);
            mctx.fillStyle = '#0f172a'; mctx.fillRect(222, 0, 10, H);
            // 天井蛍光灯（片方傾いている！）
            mctx.strokeStyle = '#64748b'; mctx.lineWidth = 3;
            mctx.beginPath(); mctx.moveTo(92, 0); mctx.lineTo(92, 34); mctx.moveTo(148, 0); mctx.lineTo(148, 46); mctx.stroke();
            mctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
            mctx.save(); mctx.translate(120, 40); mctx.rotate(0.14); mctx.fillRect(-38, -5, 76, 10); mctx.restore();
            // 遠くの点滴スタンド＆赤十字看板
            mctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
            mctx.fillRect(229, 76, 8, 28); mctx.fillRect(219, 86, 28, 8);
        } else {
            // STAGE 3: 魔界城のゴシック石柱アーチ・ステンドグラス・遠景溶岩の滝・垂れ鎖！
            // 溶岩の滝（2本）
            [115, 355].forEach((lx) => {
                const lg = mctx.createLinearGradient(lx, 80, lx, H);
                lg.addColorStop(0, '#f97316'); lg.addColorStop(0.6, '#dc2626'); lg.addColorStop(1, '#fef08a');
                mctx.fillStyle = lg; mctx.fillRect(lx - 18, 90, 36, H - 90);
                mctx.fillStyle = 'rgba(254, 240, 138, 0.55)'; mctx.fillRect(lx - 6, 90, 12, H - 90);
            });
            // ゴシック石柱＆アーチ
            mctx.fillStyle = '#1c0916';
            mctx.fillRect(0, 0, 44, H); mctx.fillRect(218, 0, 44, H); mctx.fillRect(436, 0, 44, H);
            mctx.beginPath(); mctx.arc(131, 132, 92, Math.PI, 0); mctx.lineTo(223, 0); mctx.lineTo(39, 0); mctx.closePath(); mctx.fill();
            mctx.beginPath(); mctx.arc(349, 132, 92, Math.PI, 0); mctx.lineTo(441, 0); mctx.lineTo(257, 0); mctx.closePath(); mctx.fill();
            // 豪華ステンドグラス円窓
            mctx.fillStyle = 'rgba(168, 85, 247, 0.32)'; mctx.strokeStyle = '#7f1d1d'; mctx.lineWidth = 4;
            mctx.beginPath(); mctx.arc(240, 135, 34, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
            // 天井から垂れる鉄鎖
            mctx.strokeStyle = '#64748b'; mctx.lineWidth = 4;
            mctx.setLineDash([7, 5]);
            mctx.beginPath(); mctx.moveTo(86, 40); mctx.lineTo(86, 220); mctx.moveTo(394, 40); mctx.lineTo(394, 240); mctx.stroke();
            mctx.setLineDash([]);
        }

        backdropCache[th] = { skyCv, midCv };
        return backdropCache[th];
    }
    function drawGothicBackdrop() {
        const th = (stage && stage.theme) || 'graveyard';
        const { skyCv, midCv } = getBackdropLayers(th);
        ctx.drawImage(skyCv, 0, 0);
        // 廃病院のときどき走る稲妻フラッシュ演出
        if (th === 'hospital' && (frameCount % 260 === 0 || frameCount % 260 === 4)) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
            ctx.fillRect(0, 0, V_W, V_H);
        }
        const rawShift = -Math.round((cameraX * 0.18) % 480);
        const shift = rawShift > 0 ? rawShift - 480 : rawShift;
        const midY = V_H - midCv.height;
        ctx.drawImage(midCv, shift, midY);
        ctx.drawImage(midCv, shift + 480, midY);
        ctx.drawImage(midCv, shift + 960, midY);
    }
    function drawAikiWithArmor() {
        const p = player;
        const isEndingKiss = (gamePhase === 'ending' && endingState && endingState.timer > 110);
        if (!isEndingKiss && p.invuln > 0 && Math.floor(p.invuln / 3) % 2 === 0) return;

        const cx = p.x + p.w * 0.5;
        const by = p.y + p.h;
        const crouching = !!p.crouching;
        const running = p.grounded && !crouching && Math.abs(p.vx) > 0.35;
        const throwing = p.throwAnim > 0;
        const t = running ? (p.walkPhase * 12) : frameCount;
        const breath = Math.sin(t * 0.11) * 2.0;
        const isArmored = p.armor >= 1;
        const isGreen = p.armor === 2;
        const isGold = p.armor >= 3;

        let hipX = 0, hipY = -98 + breath * 0.5, torsoLean = 0.06;
        let lFootX = -24, lFootY = -6, rFootX = 26, rFootY = -6;
        let lHandX = -6, lHandY = -142 + breath, rHandX = 36, rHandY = -152 + breath;

        if (isEndingKiss) {
            // ★キスエンディング：鎧でもパンツ一丁でもそのままの姿で優しく前傾してキス！
            hipX = 4; hipY = -98 + breath * 0.3; torsoLean = 0.16;
            lFootX = -20; lFootY = -6; rFootX = 22; rFootY = -6;
            lHandX = 14; lHandY = -126; rHandX = 28; rHandY = -124;
        } else if (p.dead) {
            hipY = -92;
        } else if (crouching) {
            // ★頭上20px以上の余裕を確保する超低姿勢しゃがみ（ヘルメット頂点 約52px！）
            hipX = -8; hipY = -30 + breath * 0.2; torsoLean = 0.85;
            lFootX = -28; lFootY = -6;
            rFootX = 18;  rFootY = -6;
            lHandX = 6;   lHandY = -56;
            rHandX = 36;  rHandY = -54;
        } else if (!p.grounded) {
            lFootX = -18; lFootY = -22; rFootX = 22; rFootY = -28; torsoLean = 0.12;
            lHandX = -14; lHandY = -148; rHandX = 34; rHandY = -158;
        } else if (running) {
            const cycle = t * 0.28, stride = Math.sin(cycle) * 30;
            lFootX = -4 + stride; rFootX = 4 - stride;
            lFootY = -6 - Math.max(0, Math.cos(cycle) * 14); rFootY = -6 - Math.max(0, -Math.cos(cycle) * 14);
            hipY = -96 + Math.abs(Math.sin(cycle)) * 3.5; torsoLean = 0.14;
            lHandX = -10 - stride * 0.45; lHandY = -140; rHandX = 26 + stride * 0.45; rHandY = -148;
        }
        if (throwing && !p.dead) {
            const ext = Math.min(1, p.throwAnim / 7);
            if (crouching) {
                torsoLean = 0.88;
                rHandX = 38 + ext * 54; rHandY = -52 + (1 - ext) * 4;
                lHandX = -4; lHandY = -54;
            } else {
                torsoLean = 0.24 * ext;
                rHandX = 34 + ext * 58; rHandY = -150 + (1 - ext) * 8;
                lHandX = -14; lHandY = -136;
            }
        }

        const sinT = Math.sin(torsoLean), cosT = Math.cos(torsoLean);
        const toWorld = (lx, ly) => ({ x: hipX + lx * cosT - ly * sinT, y: hipY + lx * sinT + ly * cosT });
        const lSh = toWorld(-14, -62), rSh = toWorld(14, -62);

        const ik = (x1, y1, x2, y2, l1, l2, bend, kind) => (typeof solveIK === 'function') ? solveIK(x1, y1, x2, y2, l1, l2, bend, kind) : { jx: (x1 + x2) * 0.5, jy: (y1 + y2) * 0.5 };
        const limb = (x1, y1, x2, y2, r1, r2, fill, stroke) => {
            if (typeof drawRoundedLimb === 'function') drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke);
            else { ctx.save(); ctx.strokeStyle = fill; ctx.lineWidth = r1 + r2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); }
        };

        const armorLight  = isGold ? '#fef08a' : (isGreen ? '#86efac' : '#f1f5f9');
        const armorMid    = isGold ? '#eab308' : (isGreen ? '#16a34a' : '#94a3b8');
        const armorDark   = isGold ? '#a16207' : (isGreen ? '#14532d' : '#475569');
        const armorStroke = isGold ? '#451a03' : (isGreen ? '#052e16' : '#0f172a');
        const capeCol     = isGold ? '#dc2626' : (isGreen ? '#059669' : '#2563eb');
        const capeDark    = isGold ? '#7f1d1d' : (isGreen ? '#064e3b' : '#1e3a8a');

        ctx.save();
        ctx.translate(cx, by);

        // チャージリング（Lv1=緑 / Lv2=黄金、しゃがみ時は低位置に追従！）
        const ringCY = crouching ? -26 : -48;
        if (p.chargeFrames > 8 && p.armor >= 2 && !p.dead) {
            const isLv2Ready = (p.armor >= 3 && p.chargeFrames >= 56);
            const isLv1Ready = (p.chargeFrames >= 34);
            const req = p.armor >= 3 ? 56 : 34;
            const ratio = Math.min(1, p.chargeFrames / req);
            const ringCol = isLv2Ready ? '#fde047' : (isLv1Ready ? '#4ade80' : '#bae6fd');
            ctx.save();
            ctx.strokeStyle = ringCol;
            ctx.lineWidth = (isLv1Ready || isLv2Ready) ? 4.5 : 2.8;
            ctx.globalAlpha = (isLv1Ready || isLv2Ready) ? (0.65 + Math.sin(frameCount * 0.5) * 0.35) : 0.72;
            ctx.beginPath();
            ctx.arc(0, ringCY, 34 + (1 - ratio) * 22, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
            ctx.stroke();
            if (isLv2Ready || isLv1Ready) {
                ctx.fillStyle = isLv2Ready ? 'rgba(250, 204, 21, 0.22)' : 'rgba(74, 222, 128, 0.18)';
                ctx.beginPath(); ctx.arc(0, ringCY, 38, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // 黄金鎧の盾バリア
        if (isGold && p.hasShield && !p.dead) {
            ctx.save();
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
            ctx.lineWidth = 2.6; ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.ellipse(0, ringCY, 30, crouching ? 28 : 48, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        if (p.grounded) {
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.beginPath(); ctx.ellipse(0, 1, crouching ? 30 : 24, 6, 0, 0, Math.PI * 2); ctx.fill();
        }

        const sc = crouching ? 0.55 : 0.59;
        ctx.scale(p.facing * sc * 1.12, sc);
        if (p.dead) { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

        // 1. 騎士マント
        if (isArmored && !p.dead) {
            const wave1 = Math.sin(frameCount * 0.22) * (running ? 14 : 6);
            const wave2 = Math.cos(frameCount * 0.18) * (running ? 10 : 4);
            const shBack = toWorld(-16, -66);
            ctx.save();
            const cg = ctx.createLinearGradient(shBack.x, shBack.y, shBack.x - 52, hipY + 28);
            cg.addColorStop(0, capeCol); cg.addColorStop(1, capeDark);
            ctx.fillStyle = cg; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(shBack.x, shBack.y);
            ctx.quadraticCurveTo(shBack.x - 32 - (running ? 16 : 0), shBack.y + 32 + wave1 * 0.4, shBack.x - 46 - (running ? 24 : 0) + wave1, Math.min(-6, hipY + 30 + wave2));
            ctx.lineTo(shBack.x - 16 + wave2 * 0.5, Math.min(-6, hipY + 24));
            ctx.lineTo(shBack.x + 8, shBack.y + 10);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // 2. 腕ヘルパー＆後ろ腕
        const drawArm = (sx, sy, hx, hy, isFront) => {
            const el = ik(sx, sy, hx, hy, 33, 33, 1, 'arm');
            if (isArmored) {
                limb(sx, sy, el.jx, el.jy, 11.5, 9.5, isFront ? armorMid : armorDark, armorStroke);
                limb(el.jx, el.jy, hx, hy, 9.5, 7.8, isFront ? armorLight : armorMid, armorStroke);
                ctx.fillStyle = armorLight; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(el.jx, el.jy, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = isFront ? armorLight : armorMid;
                ctx.beginPath(); ctx.arc(hx, hy, 7.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(sx, sy - 2, 13.5, 10.5, isFront ? 0.25 : -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                const skinCol = isFront ? '#efc19e' : '#d59f79', skinStroke = '#7c4a2d';
                limb(sx, sy, el.jx, el.jy, 10.6, 8.8, skinCol, skinStroke);
                limb(el.jx, el.jy, hx, hy, 8.6, 6.6, skinCol, skinStroke);
                ctx.fillStyle = skinCol; ctx.strokeStyle = skinStroke; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.arc(hx, hy, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        };
        drawArm(lSh.x, lSh.y, lHandX, lHandY, false);

        // 3. 脚＆太もも完全追従イチゴ柄ボクサーパンツ
        const legLen1 = crouching ? 34 : 48;
        const legLen2 = crouching ? 32 : 46;
        const lKnee = ik(hipX - 9, hipY, lFootX, lFootY, legLen1, legLen2, 1, 'leg');
        const rKnee = ik(hipX + 9, hipY, rFootX, rFootY, legLen1, legLen2, 1, 'leg');

        const drawStrawberry = (sx, sy, r = 2.9) => {
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e'; ctx.fillRect(sx - r * 0.5, sy - r * 1.4, r, r * 0.65);
        };

        const drawShortsLeg = (hx, hy, kx, ky, isFront) => {
            const ang = Math.atan2(ky - hy, kx - hx);
            const len = Math.hypot(kx - hx, ky - hy);
            const cuffLen = Math.min(31, len * 0.64);
            ctx.save();
            ctx.translate(hx, hy);
            ctx.rotate(ang);
            ctx.fillStyle = isFront ? '#f8fafc' : '#dde3ea';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.85;
            ctx.beginPath();
            ctx.moveTo(-4, -14.8);
            ctx.lineTo(cuffLen, -13.6);
            ctx.quadraticCurveTo(cuffLen + 2.5, 0, cuffLen, 13.6);
            ctx.lineTo(-4, 14.8);
            ctx.quadraticCurveTo(-8, 0, -4, -14.8);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(cuffLen - 3.5, -12.5); ctx.lineTo(cuffLen - 3.5, 12.5); ctx.stroke();
            drawStrawberry(cuffLen * 0.36, -4.5, 2.7);
            drawStrawberry(cuffLen * 0.72, 4.8, 2.6);
            ctx.restore();
        };

        const drawLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
            if (isArmored) {
                limb(hx, hy, kx, ky, 13.8, 10.5, isFront ? armorMid : armorDark, armorStroke);
                limb(kx, ky, fx, fy, 10.8, 8.2, isFront ? armorLight : armorMid, armorStroke);
                ctx.fillStyle = armorLight; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.7;
                ctx.beginPath(); ctx.ellipse(kx + 2, ky, 8.2, 6.8, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = isFront ? armorMid : armorDark;
                ctx.beginPath(); ctx.roundRect(fx - 10, fy - 7, 29, 11, [4, 7, 3, 3]); ctx.fill(); ctx.stroke();
                ctx.fillStyle = armorLight; ctx.fillRect(fx - 6, fy - 5, 16, 3);
            } else {
                const skinCol = isFront ? '#efc19e' : '#d59f79', skinStroke = '#7c4a2d';
                limb(hx, hy, kx, ky, 12.8, 9.5, skinCol, skinStroke);
                limb(kx, ky, fx, fy, 9.4, 7.0, skinCol, skinStroke);
                ctx.fillStyle = skinCol; ctx.strokeStyle = skinStroke; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(fx - 8, fy - 4, 24, 9, [3, 6, 3, 3]); ctx.fill(); ctx.stroke();
                drawShortsLeg(hx, hy, kx, ky, isFront);
            }
        };

        drawLeg(hipX - 9, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
        if (isArmored) drawLeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

        // 4. 胴体＆頭部
        ctx.save();
        ctx.translate(hipX, hipY);
        ctx.rotate(torsoLean);
        if (isArmored) {
            ctx.fillStyle = '#334155'; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-19, -4, 38, 17, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = armorMid;
            ctx.beginPath(); ctx.roundRect(-20, -6, 13, 18, 3); ctx.roundRect(-6, -6, 12, 18, 3); ctx.roundRect(7, -6, 13, 18, 3); ctx.fill(); ctx.stroke();
            const plateG = ctx.createLinearGradient(-22, -74, 22, -2);
            plateG.addColorStop(0, armorLight); plateG.addColorStop(0.45, armorMid); plateG.addColorStop(1, armorDark);
            ctx.fillStyle = plateG; ctx.strokeStyle = armorStroke; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-22, -68); ctx.quadraticCurveTo(0, -76, 22, -68); ctx.quadraticCurveTo(24, -46, 18, -24);
            ctx.lineTo(17, -4); ctx.lineTo(-17, -4); ctx.lineTo(-18, -24); ctx.quadraticCurveTo(-24, -46, -22, -68);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = armorLight; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, -10); ctx.stroke();
            ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#291507'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-18, -11, 36, 7, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.fillRect(-4, -10, 8, 5);
        } else {
            const chestG = ctx.createLinearGradient(-20, -72, 20, 0);
            chestG.addColorStop(0, '#f6cfb0'); chestG.addColorStop(0.55, '#efc19e'); chestG.addColorStop(1, '#d39772');
            ctx.fillStyle = chestG; ctx.strokeStyle = '#7c4a2d'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-20, -68); ctx.quadraticCurveTo(0, -74, 20, -68); ctx.quadraticCurveTo(21, -48, 16.5, -26);
            ctx.lineTo(15.5, -2); ctx.lineTo(-15.5, -2); ctx.lineTo(-16.5, -26); ctx.quadraticCurveTo(-21, -48, -20, -68);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(138, 78, 46, 0.65)'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-15, -48); ctx.quadraticCurveTo(-7, -43, -1, -47);
            ctx.moveTo(15, -48);  ctx.quadraticCurveTo(7, -43, 1, -47);
            ctx.moveTo(0, -45); ctx.lineTo(0, -12); ctx.moveTo(-8, -34); ctx.lineTo(8, -34); ctx.moveTo(-7, -23); ctx.lineTo(7, -23);
            ctx.stroke();

            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.85;
            ctx.beginPath();
            ctx.moveTo(-17, -10); ctx.lineTo(17, -10); ctx.quadraticCurveTo(18, 4, 12, 11);
            ctx.quadraticCurveTo(0, 14, -12, 11); ctx.quadraticCurveTo(-18, 4, -17, -10);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            drawStrawberry(-3, 2, 2.7);
        }

        // しゃがみ時は顔を少し前傾させて正面を見るように角度補正！（頭頂も低く収まる）
        const headLocalX = crouching ? 6 : 2;
        const headLocalY = crouching ? -64 : -75;
        const headScale = 0.80;
        const faceSt = isEndingKiss ? 'win' : (p.dead ? 'ko' : (throwing ? 'attack' : (p.armor === 0 ? 'hit' : 'normal')));
        ctx.save();
        if (crouching) {
            ctx.translate(headLocalX, headLocalY);
            ctx.rotate(-0.55);
            ctx.translate(-headLocalX, -headLocalY);
        }
        if (typeof drawRealisticHead === 'function') {
            drawRealisticHead(ctx, 'aiki', headLocalX, headLocalY, headScale, p.dead, {
                faceState: faceSt, isLowHp: p.armor === 0,
                hairSway: running ? Math.sin(t * 0.25) * 0.12 : 0,
                eyeSwellLevel: (p.armor === 0 && !isEndingKiss) ? 4 : 0, isSuperLaser: false
            });
        }
        if (isArmored && !p.dead) {
            ctx.save();
            ctx.translate(headLocalX, headLocalY - 22);
            ctx.scale(headScale, headScale);
            const helmG = ctx.createLinearGradient(-22, -32, 22, 0);
            helmG.addColorStop(0, armorLight); helmG.addColorStop(0.5, armorMid); helmG.addColorStop(1, armorDark);
            ctx.fillStyle = helmG; ctx.strokeStyle = armorStroke; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, -10, 23, Math.PI * 1.06, Math.PI * 1.96);
            ctx.lineTo(18, -14); ctx.quadraticCurveTo(0, -24, -22, -12); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = capeCol; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-4, -33); ctx.quadraticCurveTo(-24, -44, -30, -24 + Math.sin(frameCount * 0.24) * 3);
            ctx.quadraticCurveTo(-16, -24, -6, -28); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        if (isEndingKiss) {
            ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
            ctx.beginPath(); ctx.ellipse(headLocalX + 10, headLocalY - 12, 6, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.restore(); // end torso

        if (!isArmored) {
            drawLeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#e11d48'; ctx.strokeStyle = '#881337'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-17.5, -11.5, 35, 6.2, 2.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-15, -10.5, 30, 1.8);
            ctx.restore();
        }

        drawArm(rSh.x, rSh.y, rHandX, rHandY, true);
        ctx.restore();
    }

    function drawBossAuraFlame(x, y, scale, t, phase, form) {
        const life = ((t * (0.045 + form * 0.01) + phase) % 1 + 1) % 1;
        const sway = Math.sin(t * 0.22 + phase * 11) * (8 + life * 9) * scale;
        const rise = life * (42 + form * 12) * scale;
        const r = (1 - life) * (14 + form * 4) * scale;
        if (r < 1.5) return;
        ctx.save();
        ctx.translate(x + sway * 0.6, y - rise * 0.35);
        ctx.globalAlpha = Math.sin(life * Math.PI) * (form === 3 ? 0.78 : 0.62);
        const fg = ctx.createRadialGradient(0, 0, r * 0.15, 0, -r * 0.4, r * 1.45);
        fg.addColorStop(0, form === 3 ? '#f43f5e' : '#c026d3');
        fg.addColorStop(0.5, form === 3 ? '#7f1d1d' : '#581c87');
        fg.addColorStop(1, 'rgba(15, 5, 25, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-r * 0.85, r * 0.4);
        ctx.quadraticCurveTo(-r * 0.9 + sway * 0.35, -r * 0.7, sway * 0.55, -r * 2.1);
        ctx.quadraticCurveTo(r * 0.9 + sway * 0.25, -r * 0.65, r * 0.85, r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawDarkUnkoBoss(b) {
        const fk = 'f' + b.form;
        const imgs = (window.MAKAI_SPRITE_IMGS && window.MAKAI_SPRITE_IMGS[fk]) || {};
        const cx = b.x + b.w * 0.5;
        const by = b.y + b.h;
        const t = frameCount;

        ctx.save();
        ctx.translate(cx, by);
        ctx.imageSmoothingEnabled = true;
        if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

        // Ground Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath(); ctx.ellipse(0, 2, b.w * 0.45, 10, 0, 0, Math.PI * 2); ctx.fill();

        if (b.state === 'ko') {
            const koImg = imgs.ko || imgs.idle;
            if (koImg && koImg.complete && koImg.naturalWidth > 0) {
                const dh = b.h * 0.72;
                const dw = dh * (koImg.naturalWidth / koImg.naturalHeight);
                ctx.drawImage(koImg, -dw * 0.5, -dh + 8 + Math.sin(t * 0.14) * 1.5, dw, dh);
            }
            for (let s = 0; s < 3; s++) {
                const a = t * 0.20 + s * (Math.PI * 2 / 3);
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(Math.cos(a) * 32, -b.h * 0.68 + Math.sin(a) * 8, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
            return;
        }

        // Back-layer Living Dark Aura Flames & Rising Embers!
        const backFlames = b.form === 3 ? 6 : 4;
        for (let fi = 0; fi < backFlames; fi++) {
            const fx = ((fi / Math.max(1, backFlames - 1)) - 0.5) * b.w * 1.05;
            const fy = -16 - (fi % 3) * 34;
            drawBossAuraFlame(fx, fy, b.form === 3 ? 1.15 : 0.88, t, fi * 0.24, b.form);
        }
        for (let ei = 0; ei < (b.form === 3 ? 10 : 6); ei++) {
            const ph = (ei * 0.317 + t * 0.028) % 1;
            ctx.save();
            ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8;
            ctx.fillStyle = b.poseMode === 'steal' ? '#4ade80' : ((ei % 2 === 0) ? '#fda4af' : '#e879f9');
            ctx.beginPath(); ctx.arc(Math.sin(ei * 4.1 + t * 0.09) * b.w * 0.55, -ph * b.h * 1.15, (1 - ph) * 3.4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        const rushing = b.rushTimer > 0;
        const poseKey = b.stunTimer > 0 ? 'ko' : (b.ultPhase !== 'none' ? 'scream' : (b.poseMode || 'idle'));
        // All 8 poses are normalized to face RIGHT (+1)!
        const spImg = imgs[poseKey] || imgs.idle;
        const flip = (b.facing < 0) ? -1 : 1;
        const breath = Math.sin(t * (b.form === 3 ? 0.22 : 0.16));
        const sx = (1.0 - breath * 0.04) * (rushing ? 1.08 : 1.0);
        const sy = (1.0 + breath * 0.045) * (rushing ? 0.94 : 1.0);
        const tremble = Math.sin(t * 1.35) * (b.form === 3 ? 2.0 : 1.1);
        const bob = rushing ? Math.abs(Math.sin(t * 0.35)) * 7 : 0;
        const heightMult = (poseKey === 'kick') ? 0.96 : 1.20;
        const dh = b.h * heightMult;
        const dw = (spImg && spImg.naturalHeight > 0) ? (dh * (spImg.naturalWidth / spImg.naturalHeight)) : b.w;
        const ix = -dw * 0.5, iy = -dh + 8;

        if (rushing && spImg && spImg.complete && spImg.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = 0.28;
            ctx.translate(-b.facing * 18, -bob);
            ctx.scale(flip * sx, sy);
            ctx.drawImage(spImg, ix, iy, dw, dh);
            ctx.restore();
        }

        ctx.translate(tremble, -bob);
        ctx.scale(flip * sx, sy);

        if (spImg && spImg.complete && spImg.naturalWidth > 0) {
            ctx.drawImage(spImg, ix, iy, dw, dh);
            if (b.hurtFlash > 0 && Math.floor(b.hurtFlash / 2) % 2 === 0) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 0.72;
                ctx.drawImage(spImg, ix, iy, dw, dh);
                ctx.restore();
            }

            // Front-layer Living Hand/Foot Flames + Live Nose Steam
            drawBossAuraFlame(ix + dw * 0.84, iy + dh * 0.52, b.form === 3 ? 0.92 : 0.72, t, 0.15, b.form);
            drawBossAuraFlame(ix + dw * 0.18, iy + dh * 0.62, b.form === 3 ? 0.85 : 0.66, t, 0.52, b.form);
            const nx = ix + dw * 0.62, ny = iy + dh * 0.28;
            const puffs = (rushing || poseKey === 'scream') ? 4 : 3;
            for (let pi = 0; pi < puffs; pi++) {
                const ph = ((t * (rushing ? 0.07 : 0.05)) + pi / puffs) % 1;
                const px = nx + ph * (rushing ? 52 : 36);
                const py = ny - Math.pow(ph, 1.3) * 22;
                const rad = 5 + ph * (12 + b.form * 3);
                ctx.save();
                ctx.globalAlpha = Math.sin(ph * Math.PI) * (rushing ? 0.75 : 0.56);
                const sg = ctx.createRadialGradient(px, py, rad * 0.2, px, py, rad);
                sg.addColorStop(0, 'rgba(244, 63, 94, 0.88)');
                sg.addColorStop(0.55, 'rgba(136, 19, 55, 0.56)');
                sg.addColorStop(1, 'rgba(30, 8, 28, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }
        ctx.restore();
        // Boss Stunned / Exhausted / Ultimate Charge Indicator
        if (b.state === 'active') {
            ctx.save();
            ctx.translate(cx, b.y - 12);
            if (b.stunTimer > 0) {
                for (let s = 0; s < 3; s++) {
                    const a = t * 0.22 + s * (Math.PI * 2 / 3);
                    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.arc(Math.cos(a) * 34, Math.sin(a) * 8, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
                ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 4; ctx.strokeStyle = '#09050f';
                ctx.strokeText('💥 BREAK!! ダメージ1.5倍!', 0, -16);
                ctx.fillStyle = '#fde047'; ctx.fillText('💥 BREAK!! ダメージ1.5倍!', 0, -16);
            } else if (b.exhaustTimer > 0) {
                ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 4; ctx.strokeStyle = '#09050f';
                ctx.strokeText('💦 息切れ中!! 反撃チャンス(1.25倍)!', 0, -14);
                ctx.fillStyle = '#86efac'; ctx.fillText('💦 息切れ中!! 反撃チャンス(1.25倍)!', 0, -14);
            } else if (b.ultPhase === 'charge') {
                const ratio = Math.max(0, b.ultTimer / 115);
                ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-62, -26, 124, 18, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(-58, -22, 116 * (1 - ratio), 10);
                ctx.font = '900 12px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 4; ctx.strokeStyle = '#09050f';
                ctx.strokeText('🚨 大技チャージ中! ため技で阻止 or 予告線を見切れ!', 0, -34);
                ctx.fillStyle = '#fef08a'; ctx.fillText('🚨 大技チャージ中! ため技で阻止 or 予告線を見切れ!', 0, -34);
            }
            ctx.restore();
        }

        // Boss Name & HP Bar
        if (b.state === 'active') {
            const barW = 280, barX = (V_W - barW) * 0.5, barY = 74;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = 'rgba(12, 5, 22, 0.86)';
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(barX - 8, barY - 22, barW + 16, 40, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = b.rageMode ? '#fca5a5' : '#fef08a'; ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            const rageTag = b.rageMode ? ' 🔥激怒' : '';
            ctx.fillText(`👹 ${b.name}${rageTag}  HP ${Math.max(0, Math.ceil(b.hp))}/${b.maxHp}`, V_W * 0.5, barY - 7);
            ctx.fillStyle = '#27272a';
            ctx.fillRect(barX, barY, barW, 11);
            ctx.fillStyle = b.rageMode ? '#ef4444' : (b.form === 3 ? '#dc2626' : '#ec4899');
            ctx.fillRect(barX, barY, barW * Math.max(0, b.hp / b.maxHp), 11);
            ctx.restore();
        }
    }

    function drawPrincess() {
        if (!stage.hasPrincess) return;
        const prImgs = (window.MAKAI_SPRITE_IMGS && window.MAKAI_SPRITE_IMGS.princess) || {};
        const isEnding = (gamePhase === 'ending' && endingState);
        const isKissing = (isEnding && endingState.timer > 110);
        const px = isEnding ? endingState.princessXCur : stage.princessX;
        const py = GROUND_Y;
        ctx.save();
        ctx.translate(px, py);

        const g = ctx.createRadialGradient(0, -64, 10, 0, -64, isKissing ? 96 : 72);
        g.addColorStop(0, isKissing ? 'rgba(244, 114, 182, 0.58)' : (princessFreed ? 'rgba(254, 240, 138, 0.52)' : 'rgba(125, 211, 252, 0.36)'));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, -64, isKissing ? 96 : 72, 0, Math.PI * 2); ctx.fill();

        const bob = Math.sin(frameCount * 0.1) * (isKissing ? 1 : 2);
        const img = isKissing ? (prImgs.idle || prImgs.happy) : (princessFreed ? (prImgs.happy || prImgs.idle) : (prImgs.pray || prImgs.idle));
        ctx.save();
        if (isKissing) {
            // AIKI（左側）へ優しく傾いてキス!!
            ctx.translate(-8, 0);
            ctx.rotate(-0.14);
        }
        if (img && img.complete && img.naturalWidth > 0) {
            const dh = 120;
            const dw = dh * (img.naturalWidth / img.naturalHeight);
            ctx.drawImage(img, -dw * 0.5, -dh + 4 - bob, dw, dh);
        }
        if (isKissing) {
            ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
            ctx.beginPath(); ctx.ellipse(-10, -90, 5.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Magic Cage bars while Dark UNKO is still standing!
        if (!princessFreed) {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)'; ctx.lineWidth = 3.2;
            ctx.strokeRect(-42, -138, 84, 138);
            for (let bx = -22; bx <= 22; bx += 22) {
                ctx.beginPath(); ctx.moveTo(bx, -138); ctx.lineTo(bx, 0); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 3;
            ctx.font = '900 11px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.strokeText('助けてAIKI様…!', 0, -148);
            ctx.fillText('助けてAIKI様…!', 0, -148);
        }
        ctx.restore();
    }




    function drawWeaponProjectile(pr) {
        ctx.save();
        ctx.translate(pr.x + pr.w * 0.5, pr.y + pr.h * 0.5);
        if (pr.kind === 'fire') {
            ctx.fillStyle = 'rgba(234, 88, 12, 0.82)';
            ctx.beginPath(); ctx.ellipse(0, 4, pr.w * 0.48, 15 + Math.sin(frameCount * 0.55) * 4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.ellipse(0, 6, pr.w * 0.30, 9, 0, 0, Math.PI * 2); ctx.fill();
        } else if (pr.kind === 'sauce_drop') {
            ctx.fillStyle = '#9a3412'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(-2, -2, 4, 0, Math.PI * 2); ctx.fill();
        } else if (pr.kind === 'phone' || pr.kind === 'homing_phone') {
            ctx.rotate(frameCount * 0.32 * pr.dir);
            const isH = pr.kind === 'homing_phone';
            ctx.fillStyle = '#09090b'; ctx.strokeStyle = isH ? '#4ade80' : (pr.powered ? '#fde047' : '#38bdf8'); ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-8, -13, 16, 26, 3.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isH ? '#86efac' : (pr.powered ? '#fef08a' : '#7dd3fc'); ctx.fillRect(-6, -10, 12, 19);
            if (isH) {
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, 0, 16 + (frameCount % 6), 0, Math.PI * 2); ctx.stroke();
            }
        } else if (pr.kind === 'hamburg' || pr.kind === 'jumbo_hamburg') {
            const scH = pr.kind === 'jumbo_hamburg' ? 1.55 : 1.05;
            ctx.rotate(frameCount * 0.26 * pr.dir);
            ctx.scale(scH, scH);
            ctx.fillStyle = '#451a03'; ctx.strokeStyle = pr.kind === 'jumbo_hamburg' ? '#fde047' : '#1c1917'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.ellipse(0, -2, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(-4, -3, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(3, -3, 2.2, 0, Math.PI * 2); ctx.fill();
        } else if (pr.kind === 'knife') {
            ctx.rotate(Math.atan2(pr.vy, pr.vx));
            ctx.fillStyle = pr.isCharged ? '#4ade80' : (pr.powered ? '#7dd3fc' : '#e2e8f0');
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(16, 0); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#b45309'; ctx.fillRect(-14, -3, 8, 6);
            ctx.fillStyle = '#fde047'; ctx.fillRect(-7, -6, 3, 12);
        } else if (pr.kind === 'drill_spear') {
            ctx.scale(pr.dir, 1);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.beginPath(); ctx.ellipse(4, 0, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(-30, -12); ctx.lineTo(38, 0); ctx.lineTo(-30, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
            for (let k = -20; k <= 20; k += 12) {
                const off = (frameCount * 3) % 12;
                ctx.beginPath(); ctx.moveTo(k + off, -8); ctx.lineTo(k + off - 6, 8); ctx.stroke();
            }
        } else if (pr.kind === 'spear') {
            ctx.scale(pr.dir, 1);
            ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.8;
            ctx.fillRect(-24, -2.5, 36, 5); ctx.strokeRect(-24, -2.5, 36, 5);
            ctx.fillStyle = pr.powered ? '#fde047' : '#f8fafc';
            ctx.beginPath(); ctx.moveTo(10, -7); ctx.lineTo(28, 0); ctx.lineTo(10, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
            if (pr.powered) {
                ctx.fillStyle = 'rgba(249, 115, 22, 0.55)'; ctx.beginPath(); ctx.ellipse(16, 0, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            ctx.rotate(frameCount * 0.36);
            ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-13, -11, 26, 22, 4); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = pr.powered ? '#fef08a' : '#94a3b8'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(13, -4); ctx.moveTo(-13, 5); ctx.lineTo(13, 5); ctx.stroke();
        }
        ctx.restore();
    }

    function drawOrbitBuckets() {
        for (let i = 0; i < orbitBuckets.length; i++) {
            const ob = orbitBuckets[i];
            const ox = player.x + 22 + Math.cos(ob.ang) * 58;
            const oy = player.y + (player.crouching ? 56 : 42) + Math.sin(ob.ang) * 46;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(frameCount * 0.35);
            ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-13, -11, 26, 22, 4); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(-13, -3); ctx.lineTo(13, -3); ctx.moveTo(-13, 5); ctx.lineTo(13, 5); ctx.stroke();
            ctx.restore();
        }
    }

    function drawStormLasers() {
        for (let i = 0; i < stormLasers.length; i++) {
            const sl = stormLasers[i];
            const ratio = sl.timer / sl.maxTimer;
            ctx.save();
            ctx.fillStyle = `rgba(239, 68, 68, ${(0.14 + (1 - ratio) * 0.22).toFixed(2)})`;
            ctx.fillRect(sl.x - 16, 0, 32, GROUND_Y);
            ctx.strokeStyle = (frameCount % 6 < 3) ? '#fef08a' : '#ef4444';
            ctx.lineWidth = 2.6;
            ctx.setLineDash([10, 6]);
            ctx.beginPath(); ctx.moveTo(sl.x, 0); ctx.lineTo(sl.x, GROUND_Y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.fillText('⚠️', sl.x, 96);
            ctx.restore();
        }
    }

    function drawMagicEffects() {
        for (let i = 0; i < magicEffects.length; i++) {
            const mf = magicEffects[i];
            const alpha = Math.min(1, mf.life / 12);
            ctx.save();
            ctx.globalAlpha = alpha;
            if (mf.kind === 'thunder') {
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 8;
                ctx.beginPath(); ctx.moveTo(mf.x, 0);
                for (let y = 40; y <= V_H; y += 52) ctx.lineTo(mf.x + ((y / 52) % 2 === 0 ? -18 : 18), y);
                ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
            } else if (mf.kind === 'meteor') {
                const mg = ctx.createRadialGradient(mf.x + 32, mf.y + 32, 6, mf.x + 32, mf.y + 32, 38);
                mg.addColorStop(0, '#fef08a'); mg.addColorStop(0.5, '#f97316'); mg.addColorStop(1, 'rgba(220, 38, 38, 0)');
                ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mf.x + 32, mf.y + 32, 38, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#451a03'; ctx.beginPath(); ctx.ellipse(mf.x + 32, mf.y + 32, 20, 14, 0.3, 0, Math.PI * 2); ctx.fill();
            } else if (mf.kind === 'tornado') {
                for (let s = 0; s < 6; s++) {
                    const rw = 16 + s * 10, ry = mf.y + mf.h - s * 30;
                    ctx.strokeStyle = s % 2 === 0 ? '#7dd3fc' : '#ffffff'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.ellipse(mf.x + mf.w * 0.5 + Math.sin(frameCount * 0.4 + s) * 8, ry, rw, 10, 0, 0, Math.PI * 2); ctx.stroke();
                }
            } else if (mf.kind === 'dragon_wave') {
                const dg = ctx.createRadialGradient(mf.x + 55, mf.y + 43, 8, mf.x + 55, mf.y + 43, 56);
                dg.addColorStop(0, '#fef08a'); dg.addColorStop(0.5, '#f59e0b'); dg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(mf.x + 55, mf.y + 43, 56, 0, Math.PI * 2); ctx.fill();
                ctx.font = '46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🐉', mf.x + 55, mf.y + 43);
            } else if (mf.kind === 'sunflare') {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(mf.x, mf.y, mf.r, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(mf.x, mf.y, Math.max(4, mf.r - 18), 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
        }
    }

    function drawTrapsAndGimmicks() {
        for (let i = 0; i < stage.crumble.length; i++) {
            const cr = stage.crumble[i];
            if (cr.state === 'gone' || cr.x + cr.w < cameraX - 60 || cr.x > cameraX + V_W + 60) continue;
            const jx = cr.state === 'shaking' ? ((frameCount % 4 < 2) ? -3 : 3) : 0;
            ctx.save();
            ctx.fillStyle = cr.state === 'shaking' ? '#78716c' : '#57534e';
            ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(cr.x + jx, cr.y, cr.w, cr.h, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#a8a29e'; ctx.fillRect(cr.x + jx + 2, cr.y + 2, cr.w - 4, 5);
            ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cr.x + jx + cr.w * 0.28, cr.y + 2); ctx.lineTo(cr.x + jx + cr.w * 0.34, cr.y + 13); ctx.lineTo(cr.x + jx + cr.w * 0.25, cr.y + 22);
            ctx.moveTo(cr.x + jx + cr.w * 0.68, cr.y + 2); ctx.lineTo(cr.x + jx + cr.w * 0.62, cr.y + 14); ctx.lineTo(cr.x + jx + cr.w * 0.72, cr.y + 22);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = 0; i < stage.spikes.length; i++) {
            const sp = stage.spikes[i];
            if (sp.x + sp.w < cameraX - 60 || sp.x > cameraX + V_W + 60) continue;
            const baseY = sp.y + sp.h;
            const spikeH = sp.state === 'up' ? 23 : (sp.state === 'warn' ? (7 + (frameCount % 4 < 2 ? 2 : 0)) : 3);
            const count = Math.max(3, Math.floor(sp.w / 18));
            const stepW = sp.w / count;
            ctx.save();
            ctx.fillStyle = '#1e293b'; ctx.fillRect(sp.x, baseY - 4, sp.w, 6);
            for (let k = 0; k < count; k++) {
                const sx = sp.x + k * stepW;
                ctx.fillStyle = sp.state === 'up' ? '#e2e8f0' : (sp.state === 'warn' ? '#fbbf24' : '#64748b');
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(sx + 1, baseY - 2); ctx.lineTo(sx + stepW * 0.5, baseY - 2 - spikeH); ctx.lineTo(sx + stepW - 1, baseY - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        }

        for (let i = 0; i < stage.geysers.length; i++) {
            const gy = stage.geysers[i];
            if (gy.x + gy.w < cameraX - 60 || gy.x > cameraX + V_W + 60) continue;
            ctx.save();
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(gy.x - 4, gy.y - 8, gy.w + 8, 12, 3); ctx.fill(); ctx.stroke();
            if (gy.state === 'warn') {
                const pulse = 8 + Math.sin(frameCount * 0.5) * 4;
                ctx.fillStyle = 'rgba(251, 146, 60, 0.78)';
                ctx.beginPath(); ctx.ellipse(gy.x + gy.w * 0.5, gy.y - 10, 18, pulse, 0, 0, Math.PI * 2); ctx.fill();
            } else if (gy.state === 'erupt' && gy.curH > 4) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
                ctx.beginPath(); ctx.roundRect(gy.x + 4, gy.y - gy.curH, gy.w - 8, gy.curH, [18, 18, 0, 0]); ctx.fill();
                ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
                ctx.beginPath(); ctx.roundRect(gy.x + 13, gy.y - gy.curH + 6, gy.w - 26, Math.max(4, gy.curH - 6), [10, 10, 0, 0]); ctx.fill();
            }
            ctx.restore();
        }

        for (let i = 0; i < stage.turrets.length; i++) {
            const tu = stage.turrets[i];
            if (tu.x + tu.w < cameraX - 60 || tu.x > cameraX + V_W + 60) continue;
            const charge = ((frameCount + tu.phase) % tu.period) > tu.period - 24;
            ctx.save();
            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            ctx.fillRect(tu.x + 4, tu.y + 34, tu.w - 8, tu.h - 34); ctx.strokeRect(tu.x + 4, tu.y + 34, tu.w - 8, tu.h - 34);
            ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(tu.x, tu.y, tu.w, 38, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = charge ? '#ef4444' : '#fde047';
            ctx.beginPath(); ctx.arc(tu.x + (tu.dir < 0 ? 13 : tu.w - 13), tu.y + 11, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.ellipse(tu.x + (tu.dir < 0 ? 6 : tu.w - 6), tu.y + 14, 5, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        for (let i = 0; i < stage.pendulums.length; i++) {
            const pn = stage.pendulums[i];
            if (pn.pivotX < cameraX - 240 || pn.pivotX > cameraX + V_W + 240) continue;
            ctx.save();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(pn.pivotX, pn.pivotY); ctx.lineTo(pn.bx, pn.by); ctx.stroke();
            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(pn.pivotX, pn.pivotY, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.translate(pn.bx, pn.by); ctx.rotate(frameCount * 0.14);
            ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
            for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI) / 4;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a - 0.25) * 13, Math.sin(a - 0.25) * 13);
                ctx.lineTo(Math.cos(a) * (pn.bobR + 4), Math.sin(a) * (pn.bobR + 4));
                ctx.lineTo(Math.cos(a + 0.25) * 13, Math.sin(a + 0.25) * 13);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // ★STAGE 1固有：浮遊人魂（Will-o'-Wisps）
        for (let i = 0; i < stage.wisps.length; i++) {
            const ws = stage.wisps[i];
            if (!ws.alive || ws.x < cameraX - 60 || ws.x > cameraX + V_W + 60) continue;
            const fl = Math.sin(frameCount * 0.35 + i) * 3;
            ctx.save();
            ctx.translate(ws.x, ws.y);
            ctx.fillStyle = 'rgba(94, 234, 212, 0.28)';
            ctx.beginPath(); ctx.arc(0, 0, 22 + fl, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-8, -14, 0, -22 - fl); ctx.quadraticCurveTo(8, -14, 11, 2); ctx.arc(0, 2, 11, 0, Math.PI); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ecfeff';
            ctx.beginPath(); ctx.arc(0, 2, 6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // ★STAGE 2固有：暴走無人ストレッチャー
        for (let i = 0; i < stage.stretchers.length; i++) {
            const st = stage.stretchers[i];
            if (st.x + st.w < cameraX - 80 || st.x > cameraX + V_W + 80) continue;
            ctx.save();
            // 錆びた鉄フレーム脚＆回転キャスター
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(st.x + 14, st.y + 16); ctx.lineTo(st.x + 22, st.y + 34); ctx.moveTo(st.x + st.w - 14, st.y + 16); ctx.lineTo(st.x + st.w - 22, st.y + 34); ctx.stroke();
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(st.x + 20, st.y + 34, 6, 0, Math.PI * 2); ctx.arc(st.x + st.w - 20, st.y + 34, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // 病院マットレス＆赤いシーツ・警告灯
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(st.x, st.y + 6, st.w, 13, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(st.x + 14, st.y + 8, st.w - 28, 6);
            ctx.fillStyle = (frameCount % 8 < 4) ? '#ef4444' : '#fde047';
            ctx.beginPath(); ctx.arc(st.vx > 0 ? st.x + st.w - 6 : st.x + 6, st.y + 4, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // ★STAGE 2固有：漏電・高圧電気ショック床
        for (let i = 0; i < stage.shockFloors.length; i++) {
            const sf = stage.shockFloors[i];
            if (sf.x + sf.w < cameraX - 60 || sf.x > cameraX + V_W + 60) continue;
            ctx.save();
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
            ctx.fillRect(sf.x, sf.y + 10, sf.w, 10); ctx.strokeRect(sf.x, sf.y + 10, sf.w, 10);
            ctx.fillStyle = '#facc15';
            for (let x = sf.x + 6; x < sf.x + sf.w - 8; x += 22) ctx.fillRect(x, sf.y + 12, 10, 5);
            if (sf.state === 'warn') {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(sf.x + 8, sf.y + 8); ctx.lineTo(sf.x + sf.w * 0.5, sf.y + (frameCount % 4 < 2 ? 2 : 10)); ctx.lineTo(sf.x + sf.w - 8, sf.y + 8); ctx.stroke();
            } else if (sf.state === 'zap') {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
                ctx.fillRect(sf.x, sf.y - 12, sf.w, 26);
                ctx.strokeStyle = (frameCount % 4 < 2) ? '#ffffff' : '#38bdf8'; ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(sf.x + 4, sf.y + 6);
                for (let x = sf.x + 18; x < sf.x + sf.w - 4; x += 16) ctx.lineTo(x, sf.y - 10 + ((x + frameCount * 7) % 18));
                ctx.lineTo(sf.x + sf.w - 4, sf.y + 6); ctx.stroke();
            }
            ctx.restore();
        }

        // ★STAGE 3固有：万引き防犯赤外線レーザーゲート
        for (let i = 0; i < stage.laserGates.length; i++) {
            const lg = stage.laserGates[i];
            if (lg.x + lg.w < cameraX - 60 || lg.x > cameraX + V_W + 60) continue;
            ctx.save();
            // 防犯ゲート左右の銀色ゲート柱
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(lg.x, lg.y, 12, lg.h, 3); ctx.roundRect(lg.x + lg.w - 12, lg.y, 12, lg.h, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = (lg.active && frameCount % 8 < 4) ? '#ef4444' : '#7f1d1d';
            ctx.fillRect(lg.x + 2, lg.y + 4, 8, 12); ctx.fillRect(lg.x + lg.w - 10, lg.y + 4, 8, 12);
            if (lg.mode === 'crouch') {
                // 高レーザー（しゃがみでくぐれる赤色赤外線ビーム！）
                ctx.fillStyle = 'rgba(239, 68, 68, 0.38)'; ctx.fillRect(lg.x + 12, GROUND_Y - 84, lg.w - 24, 14);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(lg.x + 12, GROUND_Y - 79, lg.w - 24, 4);
            } else if (lg.warn) {
                ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
                ctx.beginPath(); ctx.moveTo(lg.x + 48, lg.y + 10); ctx.lineTo(lg.x + 48, GROUND_Y); ctx.stroke(); ctx.setLineDash([]);
            } else if (lg.active) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.45)'; ctx.fillRect(lg.x + 38, lg.y + 10, 20, lg.h - 10);
                ctx.fillStyle = '#ffffff'; ctx.fillRect(lg.x + 45, lg.y + 10, 6, lg.h - 10);
            }
            ctx.restore();
        }
    }

    function drawEndingCinemaOverlay() {
        if (gamePhase !== 'ending' || !endingState) return;
        const es = endingState;
        const barH = Math.min(46, es.timer * 1.1);
        ctx.save();
        // 映画風レターボックス上下黒帯
        ctx.fillStyle = 'rgba(8, 4, 14, 0.92)';
        ctx.fillRect(0, 0, V_W, barH);
        ctx.fillRect(0, V_H - barH - 22, V_W, barH + 22);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(0, barH - 2, V_W, 2);
        ctx.fillRect(0, V_H - barH - 22, V_W, 2);

        // 上部ハッピーエンディングタイトル
        if (es.timer > 125) {
            const alpha = Math.min(1, (es.timer - 125) / 25);
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '900 22px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.lineWidth = 5; ctx.strokeStyle = '#180512';
            ctx.strokeText('👑 HAPPY ENDING — 姫救出＆魔界サウナ制覇!! 👑', V_W * 0.5, 22);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('👑 HAPPY ENDING — 姫救出＆魔界サウナ制覇!! 👑', V_W * 0.5, 22);

            const endTag = es.armorAtClear >= 3 ? '✨ TRUE KNIGHT END【👑黄金のサウナ鎧クリア】'
                : (es.armorAtClear === 2 ? '✨ HERO KNIGHT END【💚緑の熱波鎧クリア】'
                : (es.armorAtClear === 1 ? '✨ KNIGHT END【🛡銀の騎士鎧クリア】'
                : '✨ LEGENDARY PANTS END【🍓イチゴ柄パンツ一丁クリア!!】'));
            ctx.font = '900 15px "Noto Sans JP", sans-serif';
            ctx.strokeText(endTag, V_W * 0.5, 68);
            ctx.fillStyle = es.armorAtClear === 0 ? '#fda4af' : '#86efac';
            ctx.fillText(endTag, V_W * 0.5, 68);
            ctx.globalAlpha = 1;
        }

        // 下部セリフ字幕（鎧クリアとパンツ一丁クリアで専用セリフ分岐！）
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '900 17px "Noto Sans JP", sans-serif';
        let line = '';
        if (es.timer <= 118) {
            line = es.armorAtClear === 0
                ? '姫「ありがとう、AIKI様…！イチゴ柄パンツ一丁でも、あなたは私だけの勇者様ですわ♥」'
                : `姫「ありがとう、AIKI様…！${ARMOR_NAMES[es.armorAtClear]}姿がとても凛々しいですわ♥」`;
        } else {
            line = es.armorAtClear === 0
                ? 'AIKI「ふぅ…パンツ一丁だけど、これでサウナも平和だぜ…♥（照）」'
                : `AIKI「お待たせしました、姫！（${ARMOR_NAMES[es.armorAtClear]}で完全勝利だぜ…♥）」`;
        }
        ctx.fillStyle = '#fff1f2';
        ctx.fillText(line, V_W * 0.5, V_H - 36);
        if (es.timer >= 240) {
            ctx.font = '700 11px "Noto Sans JP", sans-serif';
            ctx.fillStyle = '#fde68a';
            ctx.fillText('▶ ジャンプ／攻撃ボタンでリザルトへ', V_W * 0.5, V_H - 13);
        }
        ctx.restore();
    }

    function drawHUD() {
        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '900 19px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.lineWidth = 5; ctx.strokeStyle = '#12081c';
        const tStr = `${stage.code}  ${stage.name}`;
        ctx.strokeText(tStr, 18, 12); ctx.fillStyle = '#f3e8ff'; ctx.fillText(tStr, 18, 12);

        const armorTxt = ARMOR_NAMES[player.armor] + (player.armor >= 3 && player.hasShield ? '+盾' : '');
        const wSpec = WEAPONS[player.weapon] || WEAPONS.phone;
        ctx.font = '900 15px "Noto Sans JP", sans-serif';
        ctx.strokeText(armorTxt, 18, 38);
        ctx.fillStyle = player.armor === 0 ? '#fb7185' : (player.armor >= 3 ? '#fde047' : (player.armor === 2 ? '#4ade80' : '#bae6fd'));
        ctx.fillText(armorTxt, 18, 38);

        const wepTxt = `${wSpec.icon}${wSpec.name}`;
        ctx.strokeText(wepTxt, 176, 38); ctx.fillStyle = '#e9d5ff'; ctx.fillText(wepTxt, 176, 38);
        const skillHint = player.armor >= 3 ? `✨ 溜め魔法：[短]${wSpec.lv1Name} ／ [長]${wSpec.lv2Name}` : (player.armor === 2 ? `✨ 長押し魔法：${wSpec.lv1Name}` : '');
        if (skillHint) {
            ctx.save();
            ctx.font = '900 11.5px "Noto Sans JP", sans-serif';
            ctx.lineWidth = 3.5;
            ctx.strokeText(skillHint, 18, 77);
            ctx.fillStyle = player.armor >= 3 ? '#fef08a' : '#86efac';
            ctx.fillText(skillHint, 18, 77);
            ctx.restore();
        }

        const barW = 260, barX = 18, barY = 64;
        ctx.fillStyle = 'rgba(15, 7, 26, 0.72)'; ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(barX, barY, barW, 8, 4); ctx.fill(); ctx.stroke();
        const prog = Math.max(0, Math.min(1, player.x / Math.max(1, stage.bossArenaX)));
        ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.roundRect(barX, barY, barW * prog, 8, 4); ctx.fill();
        stage.checkpoints.forEach((cp) => {
            const cx = barX + barW * Math.min(1, cp.x / Math.max(1, stage.bossArenaX));
            ctx.fillStyle = cp.reached ? '#4ade80' : '#fde047';
            ctx.fillRect(cx - 2, barY - 2, 4, 12);
        });

        ctx.textAlign = 'right'; ctx.font = '900 17px "Noto Sans JP", sans-serif';
        const coinTxt = `🪙${coinsCollected} (+${coinsCollected * COIN_TO_BP_RATE}BP)`;
        ctx.strokeText(coinTxt, V_W - 18, 14); ctx.fillStyle = '#fde047'; ctx.fillText(coinTxt, V_W - 18, 14);
        const scoreTxt = `SCORE ${String(score).padStart(6, '0')}`;
        ctx.strokeText(scoreTxt, V_W - 18, 38); ctx.fillStyle = '#ffffff'; ctx.fillText(scoreTxt, V_W - 18, 38);
        ctx.restore();
    }

    function render() {
        ctx.save();
        drawGothicBackdrop();
        if (!stage || !player) { ctx.restore(); return; }

        let sx = 0, sy = 0;
        if (shakeTime > 0) { sx = (Math.random() * 2 - 1) * shakeMag; sy = (Math.random() * 2 - 1) * shakeMag; }

        ctx.save();
        if (gamePhase === 'ending' && endingState && endingState.zoom > 1.005) {
            const z = endingState.zoom;
            const fx = (player.x + player.w * 0.5 + endingState.princessXCur) * 0.5;
            const fy = GROUND_Y - 76;
            ctx.translate(V_W * 0.5, V_H * 0.54);
            ctx.scale(z, z);
            ctx.translate(-fx, -fy);
        } else {
            ctx.translate(-Math.round(cameraX) + sx, sy);
        }

        // ★ステージ別・個性あふれる背景プロップ！
        const th = stage.theme;
        for (let i = 0; i < stage.graves.length; i++) {
            const gp = stage.graves[i];
            if (gp.x < cameraX - 80 || gp.x > cameraX + V_W + 80) continue;
            if (th === 'graveyard') {
                if (gp.kind === 'grave') {
                    ctx.fillStyle = '#475569'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.roundRect(gp.x, GROUND_Y - 56, 36, 56, [16, 16, 0, 0]); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#22c55e'; ctx.fillRect(gp.x + 4, GROUND_Y - 52, 14, 5); // 苔
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(gp.x + 15, GROUND_Y - 40, 6, 22); ctx.fillRect(gp.x + 10, GROUND_Y - 34, 16, 6);
                } else {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(gp.x + 2, GROUND_Y - 78, 7, 78);
                    const fl = 11 + Math.sin(frameCount * 0.3 + i) * 2.5;
                    ctx.fillStyle = 'rgba(45, 212, 191, 0.28)'; ctx.beginPath(); ctx.arc(gp.x + 5, GROUND_Y - 82, fl * 2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(gp.x + 5, GROUND_Y - 82, fl * 0.7, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ecfeff'; ctx.beginPath(); ctx.arc(gp.x + 5, GROUND_Y - 82, fl * 0.35, 0, Math.PI * 2); ctx.fill();
                }
            } else if (th === 'hospital') {
                if (gp.kind === 'pillar') {
                    // 点滴スタンド＆医療モニター（心電図パルス付き！）
                    ctx.fillStyle = '#64748b'; ctx.fillRect(gp.x + 8, GROUND_Y - 86, 5, 86);
                    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                    ctx.fillRect(gp.x - 4, GROUND_Y - 64, 30, 22); ctx.strokeRect(gp.x - 4, GROUND_Y - 64, 30, 22);
                    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 1.8;
                    const pulseY = (frameCount % 32 < 6) ? -8 : 0;
                    ctx.beginPath(); ctx.moveTo(gp.x - 1, GROUND_Y - 52); ctx.lineTo(gp.x + 8, GROUND_Y - 52); ctx.lineTo(gp.x + 11, GROUND_Y - 52 + pulseY); ctx.lineTo(gp.x + 23, GROUND_Y - 52); ctx.stroke();
                } else {
                    // 病院の非常灯ポール
                    ctx.fillStyle = '#334155'; ctx.fillRect(gp.x + 2, GROUND_Y - 76, 8, 76);
                    ctx.fillStyle = (frameCount % 20 < 10) ? '#ef4444' : '#7f1d1d';
                    ctx.beginPath(); ctx.arc(gp.x + 6, GROUND_Y - 80, 7, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                // STAGE 3: 魔界城の灼熱篝火＆万引き防犯警報ランプ
                ctx.fillStyle = '#271722'; ctx.fillRect(gp.x, GROUND_Y - 74, 12, 74);
                const fl = 13 + Math.sin(frameCount * 0.4 + i) * 3;
                ctx.fillStyle = 'rgba(239, 68, 68, 0.36)'; ctx.beginPath(); ctx.arc(gp.x + 6, GROUND_Y - 80, fl * 2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(gp.x + 6, GROUND_Y - 80, fl * 0.78, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(gp.x + 6, GROUND_Y - 80, fl * 0.38, 0, Math.PI * 2); ctx.fill();
            }
        }

        for (let i = 0; i < stage.checkpoints.length; i++) {
            const cp = stage.checkpoints[i];
            if (cp.x < cameraX - 80 || cp.x > cameraX + V_W + 80) continue;
            ctx.fillStyle = '#e2e8f0'; ctx.fillRect(cp.x - 3, GROUND_Y - 88, 6, 88);
            ctx.fillStyle = cp.reached ? '#22c55e' : '#ef4444';
            ctx.beginPath(); ctx.moveTo(cp.x + 3, GROUND_Y - 86); ctx.lineTo(cp.x + 42, GROUND_Y - 74); ctx.lineTo(cp.x + 3, GROUND_Y - 62); ctx.closePath(); ctx.fill();
        }

        // ★ステージ別・床＆足場テーマ完全差別化！
        const groundCol = th === 'graveyard' ? '#334155' : (th === 'hospital' ? '#94a3b8' : '#261321');
        const groundTop = th === 'graveyard' ? '#4d7c0f' : (th === 'hospital' ? '#e2e8f0' : '#dc2626');
        const ledgeCol  = th === 'graveyard' ? '#5c3a21' : (th === 'hospital' ? '#334155' : '#450a0a');
        const ledgeTop  = th === 'graveyard' ? '#84cc16' : (th === 'hospital' ? '#38bdf8' : '#facc15');
        for (let i = 0; i < stage.solids.length; i++) {
            const b = stage.solids[i];
            if (b.x + b.w < cameraX - 60 || b.x > cameraX + V_W + 60) continue;
            ctx.fillStyle = b.kind === 'ledge' ? ledgeCol : groundCol;
            ctx.strokeStyle = '#0f0718'; ctx.lineWidth = 3;
            ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = b.kind === 'ledge' ? ledgeTop : groundTop;
            ctx.fillRect(b.x, b.y, b.w, 8);
            // 病院床のタイル目地 / 魔界城の溶岩ひび模様
            if (b.kind === 'ground') {
                ctx.fillStyle = th === 'hospital' ? 'rgba(15, 23, 42, 0.25)' : (th === 'castle' ? 'rgba(249, 115, 22, 0.26)' : 'rgba(15, 23, 42, 0.30)');
                for (let tx = b.x + 24; tx < b.x + b.w - 10; tx += 48) ctx.fillRect(tx, b.y + 10, 3, 28);
            }
        }

        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            ctx.fillStyle = th === 'hospital' ? '#0284c7' : (th === 'castle' ? '#b91c1c' : '#6d28d9');
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 6); ctx.fill(); ctx.stroke();
        }

        drawTrapsAndGimmicks();
        drawStormLasers();

        const chestImgs = window.MAKAI_SPRITE_IMGS && window.MAKAI_SPRITE_IMGS.chest;
        for (let i = 0; i < stage.chests.length; i++) {
            const ch = stage.chests[i];
            if (!ch.revealed || ch.x < cameraX - 80 || ch.x > cameraX + V_W + 80) continue;
            const riseOff = (1 - (ch.riseAnim || 1)) * 42;
            const imgKey = ch.opened ? 'open' : ((ch.hidden || ch.isSupply) ? 'hidden' : 'closed');
            const cImg = chestImgs && chestImgs[imgKey];
            ctx.save();
            if (cImg && cImg.complete && cImg.naturalWidth > 0) {
                const dw = 68, dh = 57;
                ctx.drawImage(cImg, ch.x + (ch.w - dw) * 0.5, ch.y + ch.h - dh + 3 + riseOff, dw, dh);
            } else {
                ctx.fillStyle = ch.opened ? '#44403c' : '#854d0e';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(ch.x, ch.y + riseOff, ch.w, ch.h, 6); ctx.fill(); ctx.stroke();
            }
            if ((ch.hidden || ch.isSupply) && !ch.opened && (frameCount % 36 < 20)) {
                const sx2 = ch.x + ch.w * 0.5, sy2 = ch.y + riseOff - 8;
                const sr = 6 + Math.sin(frameCount * 0.25) * 2.5;
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.moveTo(sx2, sy2 - sr); ctx.lineTo(sx2 + 2.5, sy2 - 2.5); ctx.lineTo(sx2 + sr, sy2);
                ctx.lineTo(sx2 + 2.5, sy2 + 2.5); ctx.lineTo(sx2, sy2 + sr); ctx.lineTo(sx2 - 2.5, sy2 + 2.5);
                ctx.lineTo(sx2 - sr, sy2); ctx.lineTo(sx2 - 2.5, sy2 - 2.5); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
        }

        for (let i = 0; i < pickups.length; i++) {
            const pk = pickups[i];
            ctx.save();
            ctx.translate(pk.x + pk.w * 0.5, pk.y + pk.h * 0.5);
            ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (pk.kind === 'armor') ctx.fillText(pk.armorLv >= 3 ? '👑' : (pk.armorLv === 2 ? '💚' : '🛡'), 0, 0);
            else if (pk.kind === 'weapon') ctx.fillText(WEAPONS[pk.weaponId].icon, 0, 0);
            else ctx.fillText('🪙', 0, 0);
            ctx.restore();
        }

        drawPrincess();

        for (let i = 0; i < stage.enemies.length; i++) {
            const e = stage.enemies[i];
            if (e.x < cameraX - 100 || e.x > cameraX + V_W + 100) continue;
            const cx = e.x + e.w * 0.5, by = e.y + e.h;
            ctx.save();
            if (e.hurtFlash > 0 && Math.floor(e.hurtFlash / 2) % 2 === 0) ctx.globalAlpha = 0.45;
            MainCharVisuals.draw(ctx, e.charId, cx, by, e.h * 1.18, {
                facing: e.facing, state: e.hurtFlash > 0 ? 'hit' : 'walk',
                animTime: frameCount, isGrounded: e.kind !== 'dragon', isFlying: e.kind === 'dragon', clipBottom: e.kind === 'dragon'
            });
            ctx.restore();
        }

        drawDarkUnkoBoss(stage.boss);
        drawAikiWithArmor();
        drawOrbitBuckets();

        for (let i = 0; i < projectiles.length; i++) drawWeaponProjectile(projectiles[i]);
        drawMagicEffects();

        for (let i = 0; i < enemyBullets.length; i++) {
            const eb = enemyBullets[i];
            ctx.save();
            ctx.translate(eb.x + eb.w * 0.5, eb.y + eb.h * 0.5);
            if (eb.kind === 'alarm_tag') {
                ctx.rotate(frameCount * 0.3);
                ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.roundRect(-11, -14, 22, 28, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = (frameCount % 6 < 3) ? '#ef4444' : '#fde047';
                ctx.beginPath(); ctx.arc(0, -7, 4.5, 0, Math.PI * 2); ctx.fill();
            } else if (eb.kind === 'dart') {
                ctx.scale(eb.dir || -1, 1);
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(6, -2); ctx.lineTo(6, -6); ctx.lineTo(15, 0); ctx.lineTo(6, 6); ctx.lineTo(6, 2); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444'; ctx.fillRect(-15, -4, 5, 8);
            } else if (eb.kind === 'cuff_ball') {
                // 回転する鉄手錠チェーン球（対空バウンド弾）
                ctx.rotate(frameCount * 0.28);
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4.2;
                ctx.beginPath(); ctx.arc(-6, 0, 9, 0, Math.PI * 2); ctx.arc(7, 0, 9, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(-6, 0, 11, 0, Math.PI * 2); ctx.arc(7, 0, 11, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
            } else if (eb.kind === 'homing_tag') {
                // 撃墜可能な赤色追尾警報センサー弾（ターゲットマーク付き！）
                ctx.rotate(frameCount * 0.22);
                ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = (frameCount % 6 < 3) ? '#ef4444' : '#ffffff';
                ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-9, 0); ctx.moveTo(9, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, -9); ctx.moveTo(0, 9); ctx.lineTo(0, 16); ctx.stroke();
            } else if (eb.kind === 'shockwave') {
                // 地を這う紫紅の地震衝撃波
                const d = eb.vx >= 0 ? 1 : -1;
                ctx.scale(d, 1);
                ctx.fillStyle = 'rgba(192, 132, 252, 0.85)'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(-20, 18); ctx.quadraticCurveTo(0, -24, 22, 18); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath(); ctx.moveTo(-10, 18); ctx.quadraticCurveTo(2, -10, 12, 18); ctx.closePath(); ctx.fill();
            } else if (eb.kind === 'steam') {
                const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
                sg.addColorStop(0, 'rgba(220, 38, 38, 0.88)'); sg.addColorStop(1, 'rgba(88, 28, 135, 0)');
                ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = eb.kind === 'fireball' ? '#f97316' : '#e2e8f0';
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        }

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        for (let i = 0; i < popups.length; i++) {
            const pop = popups[i];
            ctx.save(); ctx.globalAlpha = Math.min(1, pop.life / 14);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.lineWidth = 5; ctx.strokeStyle = '#09050f';
            ctx.strokeText(pop.text, pop.x, pop.y); ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
            if (pop.sub) {
                ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.lineWidth = 4;
                ctx.strokeText(pop.sub, pop.x, pop.y + 18); ctx.fillStyle = '#fef08a'; ctx.fillText(pop.sub, pop.x, pop.y + 18);
            }
            ctx.restore();
        }

        // エンディング：愛のキス＆飛び交うハートシャワー！
        if (gamePhase === 'ending' && endingState) {
            const es = endingState;
            if (es.kissTriggered) {
                const kx = (player.x + player.w * 0.5 + es.princessXCur) * 0.5;
                const pulse = 1 + Math.sin(es.timer * 0.22) * 0.14;
                ctx.save();
                ctx.translate(kx, GROUND_Y - 128);
                ctx.scale(pulse, pulse);
                ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('💋', 0, 0);
                ctx.restore();
            }
            for (let i = 0; i < es.hearts.length; i++) {
                const ht = es.hearts[i];
                ctx.save();
                ctx.globalAlpha = Math.min(1, ht.life / 24);
                ctx.fillStyle = ht.col;
                ctx.font = `${Math.round(ht.size)}px sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('♥', ht.x, ht.y);
                ctx.restore();
            }
        }

        ctx.restore();

        if (magicFlashTimer > 0) {
            ctx.save(); ctx.globalAlpha = (magicFlashTimer / 26) * 0.36;
            ctx.fillStyle = magicFlashColor; ctx.fillRect(0, 0, V_W, V_H); ctx.restore();
        }

        if (gamePhase === 'ending') drawEndingCinemaOverlay();
        else drawHUD();
        ctx.restore();
    }

    // =========================================================================
    // 10. UI & LIFECYCLE
    // =========================================================================
    function showLockOverlay() {
        gamePhase = 'locked'; audio.stopBgm();
        document.getElementById('title-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');
        document.getElementById('lock-overlay').classList.remove('hidden');
    }

    function refreshMakaiTitleUI() {
        const data = window.MAKAI_SPRITE_DATA || {};
        const prFace = document.getElementById('title-princess-face');
        if (prFace && data.princess && data.princess.face) prFace.src = data.princess.face;
        [0, 1, 2].forEach((si) => {
            const th = document.getElementById(`boss-thumb-${si}`);
            const fk = 'f' + (si + 1);
            if (th && data[fk] && data[fk].face) th.src = data[fk].face;
            const stEl = document.getElementById(`stage-status-${si}`);
            if (stEl && makaiSave.cleared[si]) {
                stEl.textContent = `⭐ CLEAR! BEST ${makaiSave.bestScores[si].toLocaleString()}`;
                stEl.style.color = '#86efac';
            }
        });
        document.querySelectorAll('#stage-choice-grid .choice-btn').forEach((btn) => {
            btn.classList.toggle('selected', Number(btn.dataset.stage) === currentStageIdx);
        });
        const ban = document.getElementById('darkunko-unlock-banner');
        if (ban) {
            if (makaiSave.princessRescued) {
                ban.textContent = '🎉 姫救出済！本編に No.76『闇落ちUNKO』解放中！（1🪙＝10BP）';
                ban.style.color = '#86efac';
            } else {
                const cnt = makaiSave.cleared.filter(Boolean).length;
                ban.textContent = `👹 全3ステージ制覇＆姫救出で『闇落ちUNKO』本編解放！（進捗 ${cnt}/3 ／ 1🪙＝10BP）`;
                ban.style.color = '#fde68a';
            }
        }
    }

    window.selectMakaiStage = function (idx) { currentStageIdx = Math.max(0, Math.min(2, idx)); refreshMakaiTitleUI(); };
    window.startSelectedMakaiStage = function () { initMakaiStage(currentStageIdx, false); };
    window.retryCurrentMakaiStage = function () { initMakaiStage(currentStageIdx, false); };
    window.handleMakaiResultPrimary = function () {
        const act = document.getElementById('res-primary-btn').dataset.action;
        if (act === 'main') { goBackToMainGame(); return; }
        if (act === 'next') {
            const carry = player ? {
                armor: Math.max(0, Math.min(3, Number(player.armor) || 0)),
                hasShield: !!(player.armor >= 3 && player.hasShield),
                weapon: (player.weapon && WEAPONS[player.weapon]) ? player.weapon : 'phone'
            } : null;
            initMakaiStage(Math.min(2, currentStageIdx + 1), false, carry);
        }
        else if (act === 'checkpoint') initMakaiStage(currentStageIdx, true);
        else initMakaiStage(currentStageIdx, false);
    };
    window.openMakaiTitle = function () {
        if (!isAikiUnlockedInMainGame()) { showLockOverlay(); return; }
        gamePhase = 'title'; audio.stopBgm(); refreshMakaiTitleUI();
        document.getElementById('result-overlay').classList.add('hidden');
        document.getElementById('title-overlay').classList.remove('hidden');
    };
    window.toggleMakaiBgm = function () {
        const on = audio.toggleBgm();
        const btn = document.getElementById('btn-toggle-bgm');
        if (btn) btn.textContent = on ? '🎵 BGM ON' : '🔇 BGM OFF';
    };
    window.toggleTouchPad = function () {
        const pad = document.getElementById('touch-controls');
        if (!pad) return;
        const cur = pad.classList.contains('hidden-pad') ? 'off' : (pad.classList.contains('pad-bold') ? 'bold' : 'thin');
        const next = cur === 'thin' ? 'bold' : (cur === 'bold' ? 'off' : 'thin');
        if (typeof window.__mgApplyPadMode === 'function') window.__mgApplyPadMode(next);
    };
    window.goBackToHub = function () { audio.stopBgm(); window.location.href = '../hub.html'; };
    window.goBackToMainGame = function () { audio.stopBgm(); window.location.href = '../../index.html'; };

    stage = buildMakaiStage(0);
    player = createAikiPlayer(130, GROUND_Y - 94);
    refreshMakaiTitleUI();
    if (!isAikiUnlockedInMainGame()) showLockOverlay();

    let lastT = performance.now();
    let acc = 0;
    const STEP_MS = 1000 / 60;
    function loop(now) {
        requestAnimationFrame(loop);
        const dt = Math.min(50, Math.max(0, now - lastT));
        lastT = now; acc += dt;
        while (acc >= STEP_MS) { stepGame(); acc -= STEP_MS; }
        render();
    }
    requestAnimationFrame(loop);
})();
