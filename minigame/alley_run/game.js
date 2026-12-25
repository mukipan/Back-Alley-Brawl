// BACK ALLEY RUN!! — Mario-Style Side-Scrolling Action Minigame
// Completely isolated under minigame/alley_run/ — does NOT alter any fighting-game JS files.
(function() {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const V_W = 960;
    const V_H = 540;
    const TILE = 48;
    const GRAVITY = 0.62;
    const MAX_FALL = 14.5;
    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const MG_SAVE_KEY = 'back_alley_run_minigame_v1';
    const KINOKO_UNLOCK_KEY = 'back_alley_run_kinokobaa_unlocked_v1';
    const COIN_TO_BP_RATE = 10; // 1コイン = 10 BP（本編強化ポイントへ加算！）
    const STAGE_CHALLENGES = [
        { targetCoins: 20, targetTime: 100 },
        { targetCoins: 20, targetTime: 120 },
        { targetCoins: 15, targetTime: 140 }
    ];

    // =========================================================================
    // 1. PERSISTENT MINI-GAME SAVE & SAFE MAIN-GAME BP / UNLOCK SYNC
    // =========================================================================
    function loadMgSave() {
        try {
            const raw = localStorage.getItem(MG_SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    cleared: Array.isArray(parsed.cleared) ? parsed.cleared : [false, false, false],
                    crownCleared: Array.isArray(parsed.crownCleared) ? parsed.crownCleared : [false, false, false],
                    bestScores: Array.isArray(parsed.bestScores) ? parsed.bestScores : [0, 0, 0],
                    selectedRunner: parsed.selectedRunner || 'ryuji'
                };
            }
        } catch (e) {}
        return {
            cleared: [false, false, false],
            crownCleared: [false, false, false],
            bestScores: [0, 0, 0],
            selectedRunner: 'ryuji'
        };
    }

    function saveMgSave(data) {
        try { localStorage.setItem(MG_SAVE_KEY, JSON.stringify(data)); } catch (e) {}
    }

    function isKinokoUnlockedInMg() {
        try {
            if (localStorage.getItem(KINOKO_UNLOCK_KEY) === '1') return true;
        } catch (e) {}
        return !!(mgSave && mgSave.crownCleared && mgSave.crownCleared[0] && mgSave.crownCleared[1] && mgSave.crownCleared[2]);
    }

    function syncMainGameSave(bpGain, unlockKinoko) {
        const gain = Math.max(0, Math.round(bpGain || 0));
        if (unlockKinoko) {
            try { localStorage.setItem(KINOKO_UNLOCK_KEY, '1'); } catch (e) {}
        }
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return { synced: false, totalBp: null, unlockedNow: !!unlockKinoko };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return { synced: false, totalBp: null, unlockedNow: !!unlockKinoko };
            if (gain > 0) {
                parsed.brawlPoints = (Number(parsed.brawlPoints) || 0) + gain;
            }
            if (unlockKinoko) {
                parsed.vsUnlocked = Object.assign({}, parsed.vsUnlocked || {}, { kinokobaa: true });
                parsed.challengeUnlocked = Object.assign({}, parsed.challengeUnlocked || {}, { kinokobaa: true });
            }
            localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(parsed));
            return { synced: true, totalBp: parsed.brawlPoints, unlockedNow: !!unlockKinoko };
        } catch (e) {
            return { synced: false, totalBp: null, unlockedNow: !!unlockKinoko };
        }
    }

    let mgSave = loadMgSave();
    let selectedRunnerId = 'ryuji'; // 龍（RYUJI）専用ミニゲーム！
    let currentStageIdx = 0;

    // =========================================================================
    // 2. PROCEDURAL RETRO-MODERN WEBAUDIO SFX & BGM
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
            if (actx && actx.state === 'suspended') {
                actx.resume().catch(() => {});
            }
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
            osc.connect(g);
            g.connect(c.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        }

        function noise(dur = 0.12, vol = 0.09) {
            const c = ensureCtx();
            if (!c) return;
            const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
            const buf = c.createBuffer(1, bufSize, c.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
            const src = c.createBufferSource();
            src.buffer = buf;
            const g = c.createGain();
            g.gain.setValueAtTime(vol, c.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
            src.connect(g); g.connect(c.destination);
            src.start();
        }

        const MELODY = [
            330, 0, 392, 440, 0, 523, 494, 440,
            392, 0, 330, 294, 330, 0, 392, 0,
            440, 0, 523, 587, 0, 659, 587, 523,
            494, 440, 392, 330, 294, 0, 392, 0
        ];
        const BASS = [
            131, 131, 165, 165, 196, 196, 165, 165,
            147, 147, 175, 175, 196, 196, 147, 196
        ];

        function startBgm() {
            stopBgm();
            if (!bgmOn) return;
            ensureCtx();
            bgmTimer = setInterval(() => {
                if (!bgmOn || gamePhase !== 'playing') return;
                const m = MELODY[stepIdx % MELODY.length];
                const b = BASS[stepIdx % BASS.length];
                const mult = (currentStageIdx === 2) ? 0.94 : (currentStageIdx === 1 ? 1.06 : 1.0);
                if (m > 0) tone(m * mult, 0.11, 'square', 0.026);
                if (stepIdx % 2 === 0 && b > 0) tone(b * mult, 0.14, 'triangle', 0.042);
                stepIdx++;
            }, 145);
        }

        function stopBgm() {
            if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        }

        return {
            init: ensureCtx,
            isBgmOn: () => bgmOn,
            toggleBgm() {
                bgmOn = !bgmOn;
                if (bgmOn && gamePhase === 'playing') startBgm();
                else stopBgm();
                return bgmOn;
            },
            startBgm,
            stopBgm,
            jump(isDouble) { tone(isDouble ? 420 : 280, 0.14, 'square', 0.075, isDouble ? 880 : 620); },
            coin() { tone(988, 0.07, 'square', 0.07); tone(1319, 0.16, 'square', 0.075, null, 0.06); },
            bump() { tone(160, 0.09, 'triangle', 0.10, 95); },
            brickBreak() { noise(0.16, 0.13); tone(180, 0.12, 'sawtooth', 0.08, 70); },
            stomp(chain = 1) {
                const pitch = Math.min(1.8, 1 + (chain - 1) * 0.16);
                tone(260 * pitch, 0.07, 'square', 0.09, 120);
                tone(460 * pitch, 0.13, 'triangle', 0.09, 720 * pitch, 0.05);
            },
            punch() { noise(0.08, 0.11); tone(220, 0.09, 'sawtooth', 0.09, 85); },
            smash() { noise(0.14, 0.14); tone(340, 0.11, 'square', 0.09, 140); tone(580, 0.12, 'triangle', 0.08, 860, 0.04); },
            grannyAngry() { tone(310, 0.09, 'sawtooth', 0.065, 420); tone(260, 0.10, 'sawtooth', 0.06, 210, 0.07); },
            shellKick() { tone(320, 0.12, 'square', 0.085, 680); },
            powerup() {
                [523, 659, 784, 1046].forEach((f, idx) => tone(f, 0.10, 'square', 0.075, null, idx * 0.065));
            },
            hurt() { noise(0.18, 0.12); tone(280, 0.22, 'sawtooth', 0.09, 90); },
            checkpoint() {
                [587, 740, 880, 1175].forEach((f, idx) => tone(f, 0.12, 'triangle', 0.09, null, idx * 0.07));
            },
            goalFanfare() {
                const notes = [523, 659, 784, 1046, 784, 1046];
                const durs  = [0.10, 0.10, 0.10, 0.22, 0.10, 0.36];
                let t = 0;
                notes.forEach((f, i) => { tone(f, durs[i], 'square', 0.085, null, t); t += durs[i] * 0.92; });
            },
            gameOver() {
                [392, 349, 330, 262].forEach((f, idx) => tone(f, 0.22, 'sawtooth', 0.075, f * 0.92, idx * 0.17));
            }
        };
    })();

    // =========================================================================
    // 3. PLAYABLE RUNNERS CONFIG
    // =========================================================================
    const RUNNERS = {
        ryuji: {
            id: 'ryuji', name: '龍（RYUJI）',
            maxSpeed: 5.5, accel: 0.56, jumpVy: -12.9, doubleJumpVy: -11.6,
            punchRange: 78, punchColor: '#fb923c', targetHeight: 118, scaleX: 1.16
        },
        aiki: {
            id: 'aiki', name: 'AIKI',
            maxSpeed: 5.2, accel: 0.52, jumpVy: -13.8, doubleJumpVy: -12.4,
            punchRange: 86, punchColor: '#38bdf8', targetHeight: 118, scaleX: 1.16
        },
        bitbraver: {
            id: 'bitbraver', name: 'ドット・ブレイバー',
            maxSpeed: 6.2, accel: 0.65, jumpVy: -13.1, doubleJumpVy: -11.8,
            punchRange: 82, punchColor: '#facc15', targetHeight: 112, scaleX: 1.14
        }
    };

    // =========================================================================
    // 3B. MAIN-GAME CHARACTER VISUAL BRIDGE (100% Authentic Fighting-Game Visuals)
    //     Keeps Mushroom Granny on her exact PNG sprites, while drawing all
    //     main-game characters via renderFighter() + codex-style auto-fit metrics.
    // =========================================================================
    const MainCharVisuals = (() => {
        const fitCache = Object.create(null);
        const dummyCache = Object.create(null);
        let measureCanvas = null;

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
                    id: charId,
                    name: (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[charId]) || charId,
                    isP1: true,
                    x: 0,
                    y: gY,
                    vx: 0,
                    vy: 0,
                    facing: 1,
                    hp: 1000,
                    maxHp: 1000,
                    displayHp: 1000,
                    meter: 0,
                    state: 'idle',
                    _trueState: 'idle',
                    stateTimer: 0,
                    animTime: 0,
                    attackType: null,
                    attackVariant: null,
                    attackFrame: 0,
                    isGrounded: true,
                    auraId: 'none',
                    afterimages: [],
                    customState: {},
                    eyeSwellLevel: 0,
                    invincibleTimer: 0,
                    guardStunTimer: 0,
                    buriedTimer: 0,
                    freezeTimer: 0,
                    burnTimer: 0,
                    timeStopTimer: 0,
                    zeroGravityTimer: 0,
                    dizzyTimer: 0,
                    isDashing: false,
                    dashDir: 0,
                    isInvisible: false,
                    isFlying: false,
                    knockdownLanded: false,
                    wakeupType: null,
                    wakeupTimer: 0,
                    justLinkFlashTimer: 0,
                    commandFlashTimer: 0,
                    _hairSpringAngle: 0
                };
            }
            return dummyCache[charId];
        }

        function getMetrics(charId) {
            if (fitCache[charId]) return fitCache[charId];
            const fallback = { height: 190, footOffset: 0 };
            if (!hasRendererFor(charId)) {
                fitCache[charId] = fallback;
                return fallback;
            }
            try {
                if (!measureCanvas) {
                    measureCanvas = document.createElement('canvas');
                    measureCanvas.width = 640;
                    measureCanvas.height = 640;
                }
                const mw = measureCanvas.width;
                const mh = measureCanvas.height;
                const mctx = measureCanvas.getContext('2d', { willReadFrequently: true });
                const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
                const originX = mw * 0.5;
                const originY = 560;
                const d = getDummy(charId);
                d.x = 0;
                d.y = gY;
                d.facing = 1;
                d.state = 'idle';
                d._trueState = 'idle';
                d.attackType = null;
                d.attackVariant = null;
                d.attackFrame = 0;
                d.hp = 1000;
                d.maxHp = 1000;
                d.animTime = 10;

                mctx.clearRect(0, 0, mw, mh);
                mctx.save();
                mctx.translate(originX, originY - gY);
                renderFighter(d, mctx);
                mctx.restore();

                const data = mctx.getImageData(0, 0, mw, mh).data;
                let minY = mh, maxY = -1;
                for (let y = 0; y < mh; y += 2) {
                    const rowOff = y * mw * 4;
                    for (let x = 0; x < mw; x += 2) {
                        if (data[rowOff + x * 4 + 3] > 140) {
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxY > minY) {
                    // Exclude the faint elliptical ground shadow below originY by capping maxY near originY + 4
                    const visibleBottom = Math.min(maxY, originY + 4);
                    const measuredH = Math.max(95, visibleBottom - minY);
                    fitCache[charId] = { height: measuredH, footOffset: 0 };
                    return fitCache[charId];
                }
            } catch (e) {}
            fitCache[charId] = fallback;
            return fallback;
        }

        function draw(targetCtx, charId, footX, footY, targetHeight, opts = {}) {
            if (!hasRendererFor(charId)) return false;
            const d = getDummy(charId);
            const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
            const m = getMetrics(charId);
            const scale = (targetHeight / m.height) * (opts.extraScale || 1.0);
            const sx = (opts.scaleX || 1.0) * scale;
            const sy = (opts.scaleY || 1.0) * scale;

            d.x = 0;
            d.y = gY;
            d.vx = opts.vx || 0;
            d.vy = opts.vy || 0;
            d.facing = (opts.facing === -1) ? -1 : 1;
            d.state = opts.state || 'idle';
            d._trueState = d.state;
            d.attackType = opts.attackType || null;
            d.attackVariant = opts.attackVariant || null;
            d.attackFrame = opts.attackFrame || 0;
            d.animTime = (opts.animTime !== undefined) ? opts.animTime : frameCount;
            d.isGrounded = (opts.isGrounded !== undefined) ? !!opts.isGrounded : true;
            d.hp = (opts.hp !== undefined) ? opts.hp : 1000;
            d.maxHp = (opts.maxHp !== undefined) ? opts.maxHp : 1000;
            d.eyeSwellLevel = opts.eyeSwellLevel || 0;
            d.invincibleTimer = 0;
            d.guardStunTimer = 0;
            d.afterimages = [];
            d.isDashing = !!opts.isDashing;
            d.dashDir = opts.dashDir || 0;
            d.customState = opts.customState || d.customState || {};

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
                // Clip off the main-game shadow oval when airborne or emerging from a pipe
                targetCtx.beginPath();
                targetCtx.rect(-targetHeight * 1.8, -targetHeight * 2.0, targetHeight * 3.6, targetHeight * 2.0 + (opts.clipBottomPad || 1));
                targetCtx.clip();
            }
            targetCtx.scale(sx, sy);
            targetCtx.translate(0, -gY);
            // Dark alley background contrast rim so dark-outfit fighters (like Ryuji) pop clearly!
            if (opts.rimGlow !== false) {
                targetCtx.shadowColor = opts.rimColor || 'rgba(255, 244, 214, 0.52)';
                targetCtx.shadowBlur = 6;
            }
            try {
                renderFighter(d, targetCtx);
            } catch (e) {
                targetCtx.restore();
                return false;
            }
            targetCtx.restore();
            return true;
        }

        function drawMenuPortrait(canvasId, charId) {
            const el = document.getElementById(canvasId);
            if (!el || !el.getContext) return;
            const c = el.getContext('2d');
            const w = el.width || 64;
            const h = el.height || 64;
            c.clearRect(0, 0, w, h);
            if (!hasRendererFor(charId)) return;
            const d = getDummy(charId);
            d.hp = 1000; d.maxHp = 1000; d.state = 'idle'; d._trueState = 'idle'; d.eyeSwellLevel = 0;
            window.frameCounter = frameCount;
            try {
                if (typeof drawHudFighterPortrait === 'function') {
                    drawHudFighterPortrait(c, d, 2, 2, Math.min(w, h) - 4, true);
                } else {
                    draw(c, charId, w * 0.5, h - 4, h - 8, { facing: 1, state: 'idle' });
                }
            } catch (e) {}
        }

        return { hasRendererFor, draw, drawMenuPortrait };
    })();

    // =========================================================================
    // 4. STAGE DEFINITIONS (3 HAND-CRAFTED ROJIURA MARIO-STYLE STAGES)
    // =========================================================================
    const GROUND_Y = 456;

    function buildStageData(idx) {
        const solids = [];
        const moving = [];
        const coins = [];
        const enemies = [];
        const decor = [];

        const addGround = (tx, tw, topY = GROUND_Y) => {
            solids.push({ x: tx * TILE, y: topY, w: tw * TILE, h: V_H - topY + 60, kind: 'ground' });
        };
        const addLedge = (tx, ty, tw, th = 2) => {
            solids.push({ x: tx * TILE, y: GROUND_Y - ty * TILE, w: tw * TILE, h: th * TILE, kind: 'ledge' });
        };
        const addPipe = (tx, tilesH, hasGator = false) => {
            const ph = tilesH * TILE;
            const px = tx * TILE;
            const py = GROUND_Y - ph;
            solids.push({ x: px, y: py, w: 68, h: ph + 40, kind: 'pipe' });
            if (hasGator) {
                enemies.push({
                    kind: 'pipegator', x: px + 8, y: py + 6, baseY: py + 6, w: 52, h: 78,
                    vx: 0, vy: 0, facing: -1, phase: Math.random() * 6, hp: 1, state: 'alive'
                });
            }
        };
        const addBlock = (tx, tilesUp, kind = 'brick', content = 'coin') => {
            solids.push({
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE, w: TILE, h: TILE,
                kind, content, bumpY: 0, used: false, broken: false
            });
        };
        const addCrate = (tx, tilesUp = 1) => {
            solids.push({
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE, w: TILE, h: TILE,
                kind: 'crate', content: 'coin', bumpY: 0, broken: false
            });
        };
        const addCoinArc = (txStart, tilesUp, count, step = 1.0, arcH = 0) => {
            for (let i = 0; i < count; i++) {
                const t = count > 1 ? (i / (count - 1)) : 0.5;
                const lift = Math.sin(t * Math.PI) * arcH * TILE;
                coins.push({ x: (txStart + i * step) * TILE + 24, y: GROUND_Y - tilesUp * TILE - lift + 18, taken: false });
            }
        };
        const addGranny = (tx, tilesUp = 0, jumper = false) => {
            enemies.push({
                kind: jumper ? 'granny_jumper' : 'granny',
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 64,
                w: 44, h: 64, vx: -1.45, vy: 0, facing: -1,
                angry: false, angryTimer: 0, jumpCd: 60 + Math.floor(Math.random() * 60),
                hp: 1, state: 'alive', squishTimer: 0, spinAngle: 0
            });
        };
        const addKouramaru = (tx, tilesUp = 0) => {
            enemies.push({
                kind: 'kouramaru',
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 82,
                w: 54, h: 82, vx: -1.65, vy: 0, facing: -1,
                shellState: 'walk',
                hp: 1, state: 'alive', spinAngle: 0
            });
        };
        const addDrone = (tx, tilesUp, amp = 46, spd = 1.8) => {
            const bx = tx * TILE;
            const by = GROUND_Y - tilesUp * TILE - 20;
            enemies.push({
                kind: 'drone', x: bx, y: by, baseX: bx, baseY: by,
                w: 54, h: 66, vx: -spd, vy: 0, facing: -1,
                amp, phase: Math.random() * 6.28, hp: 1, state: 'alive', spinAngle: 0
            });
        };
        const addCart = (tx, tilesUp = 0) => {
            enemies.push({
                kind: 'cart',
                x: tx * TILE, y: GROUND_Y - tilesUp * TILE - 98,
                w: 72, h: 98, vx: -2.2, vy: 0, facing: -1,
                hp: 2, hurtFlash: 0, state: 'alive', spinAngle: 0
            });
        };

        if (idx === 0) {
            const worldW = 104 * TILE;
            addGround(0, 26);
            addGround(29, 22);
            addGround(54, 20);
            addGround(77, 27);

            addCrate(3, 1); addCrate(4, 1); addCrate(3.5, 2);
            decor.push({ kind: 'trash', x: 10.2 * TILE, y: GROUND_Y });
            decor.push({ kind: 'trash', x: 35 * TILE, y: GROUND_Y });
            decor.push({ kind: 'trash', x: 66 * TILE, y: GROUND_Y });

            addBlock(11, 3.2, 'brick'); addBlock(12, 3.2, 'qblock', 'coin'); addBlock(13, 3.2, 'brick');
            addBlock(14, 3.2, 'qblock', 'heart');
            addBlock(12, 6.2, 'brick'); addBlock(13, 6.2, 'qblock', 'coin'); addBlock(14, 6.2, 'brick');
            addCoinArc(11.5, 7.6, 4, 0.9, 0.5);

            addPipe(17.5, 1.8, false);
            addGranny(9.5);
            addGranny(14.5);
            addGranny(21.5);
            addGranny(23.2);

            addLedge(20, 2.2, 5, 2.2);
            addGranny(22.2, 2.2);
            addCoinArc(20.5, 3.6, 4, 1.0, 0.4);

            addCoinArc(26.0, 2.6, 4, 0.85, 1.1);
            addPipe(31.5, 2.2, true);

            addBlock(35, 3.2, 'qblock', 'coin'); addBlock(36, 3.2, 'brick'); addBlock(37, 3.2, 'qblock', 'star');
            addKouramaru(39);
            addGranny(42);
            addGranny(44);
            addGranny(46);
            addGranny(48);
            addCoinArc(41, 1.8, 6, 1.1, 0);

            addBlock(51.2, 2.4, 'brick'); addBlock(52.2, 2.4, 'qblock', 'coin');
            addCoinArc(51.0, 4.0, 4, 0.9, 0.8);

            addPipe(58, 2.0, true);
            addLedge(61, 2.0, 6, 2.0);
            addGranny(63, 2.0);
            addGranny(65, 2.0);
            addBlock(62.5, 5.2, 'brick'); addBlock(63.5, 5.2, 'qblock', 'heart'); addBlock(64.5, 5.2, 'brick');
            addCrate(69, 1); addCrate(70, 1); addCrate(70, 2);
            addGranny(71.5);
            addDrone(74.8, 3.6, 36, 1.5);

            addBlock(79, 3.2, 'qblock', 'coin'); addBlock(80, 3.2, 'qblock', 'coin'); addBlock(81, 3.2, 'qblock', 'coin');
            addGranny(80);
            addGranny(82.5);
            addKouramaru(85);
            addGranny(87.5);
            for (let s = 0; s < 5; s++) {
                for (let h = 1; h <= s + 1; h++) {
                    solids.push({ x: (89 + s) * TILE, y: GROUND_Y - h * TILE, w: TILE, h: TILE, kind: 'crate', content: 'coin', bumpY: 0, broken: false });
                }
            }
            addCoinArc(89, 6.4, 5, 1.0, 0.7);

            return {
                id: 0, code: 'STAGE 1-1', name: 'ROJIURA', jpName: '夕暮れの路地裏',
                theme: 'sunset', timeLimit: 260, targetCoins: STAGE_CHALLENGES[0].targetCoins, targetTime: STAGE_CHALLENGES[0].targetTime, worldW,
                checkpointX: 55.5 * TILE, goalX: 98 * TILE,
                solids, moving, coins, enemies, decor, hasBoss: false
            };
        }

        if (idx === 1) {
            const worldW = 114 * TILE;
            addGround(0, 18);
            addGround(22, 16);
            addGround(44, 18);
            addGround(69, 17);
            addGround(91, 23);

            decor.push({ kind: 'trash', x: 7 * TILE, y: GROUND_Y });
            decor.push({ kind: 'trash', x: 48 * TILE, y: GROUND_Y });
            decor.push({ kind: 'trash', x: 94 * TILE, y: GROUND_Y });

            addCrate(4, 1); addCrate(5, 1);
            addGranny(9); addGranny(12, 0, true);
            addBlock(10, 3.2, 'qblock', 'coin'); addBlock(11, 3.2, 'brick'); addBlock(12, 3.2, 'qblock', 'heart');
            addPipe(15.2, 2.0, true);

            moving.push({
                x: 19 * TILE, y: GROUND_Y - 1.5 * TILE, w: 120, h: 24,
                x0: 18.6 * TILE, y0: GROUND_Y - 1.5 * TILE,
                x1: 20.6 * TILE, y1: GROUND_Y - 3.0 * TILE,
                speed: 0.025, phase: 0, prevX: 19 * TILE, prevY: GROUND_Y - 1.5 * TILE
            });
            addCoinArc(18.5, 3.8, 4, 0.9, 0.8);

            addLedge(25, 2.2, 7, 2.2);
            addGranny(27, 2.2); addGranny(29.5, 2.2, true);
            addCart(33);
            addBlock(27, 5.4, 'qblock', 'coin'); addBlock(28, 5.4, 'qblock', 'star'); addBlock(29, 5.4, 'brick');
            addPipe(35.5, 2.4, true);

            moving.push({
                x: 39 * TILE, y: GROUND_Y - 2.2 * TILE, w: 112, h: 24,
                x0: 38.6 * TILE, y0: GROUND_Y - 1.4 * TILE,
                x1: 38.6 * TILE, y1: GROUND_Y - 4.2 * TILE,
                speed: 0.03, phase: 0, prevX: 39 * TILE, prevY: GROUND_Y - 2.2 * TILE
            });
            moving.push({
                x: 41.6 * TILE, y: GROUND_Y - 3.2 * TILE, w: 112, h: 24,
                x0: 41.4 * TILE, y0: GROUND_Y - 4.2 * TILE,
                x1: 41.4 * TILE, y1: GROUND_Y - 1.4 * TILE,
                speed: 0.03, phase: 1.5, prevX: 41.6 * TILE, prevY: GROUND_Y - 3.2 * TILE
            });
            addDrone(40.5, 5.2, 34, 1.7);
            addCoinArc(38.8, 5.2, 5, 0.95, 0.5);

            addKouramaru(49);
            addGranny(52); addGranny(53.8); addGranny(55.6); addGranny(57.4); addGranny(59.2);
            addBlock(53, 3.4, 'brick'); addBlock(54, 3.4, 'qblock', 'coin'); addBlock(55, 3.4, 'qblock', 'heart'); addBlock(56, 3.4, 'brick');
            addCoinArc(52, 4.8, 5, 1.0, 0.4);

            addBlock(63.4, 2.0, 'brick'); addBlock(64.4, 2.0, 'brick');
            addBlock(66.5, 3.4, 'qblock', 'coin');
            addDrone(65.8, 5.0, 38, 1.9);

            addPipe(71, 1.8, true);
            addCart(75);
            addLedge(76, 2.4, 6, 2.4);
            addGranny(77.5, 2.4, true); addGranny(80, 2.4);
            addPipe(83.5, 2.5, true);

            moving.push({
                x: 87 * TILE, y: GROUND_Y - 2.0 * TILE, w: 124, h: 24,
                x0: 86.2 * TILE, y0: GROUND_Y - 2.0 * TILE,
                x1: 89.2 * TILE, y1: GROUND_Y - 2.0 * TILE,
                speed: 0.028, phase: 0, prevX: 87 * TILE, prevY: GROUND_Y - 2.0 * TILE
            });
            addCoinArc(86.8, 3.6, 5, 0.9, 0.7);

            addGranny(93); addGranny(95, 0, true); addCart(98);
            for (let s = 0; s < 5; s++) {
                for (let h = 1; h <= s + 1; h++) {
                    solids.push({ x: (100 + s) * TILE, y: GROUND_Y - h * TILE, w: TILE, h: TILE, kind: 'crate', content: 'coin', bumpY: 0, broken: false });
                }
            }
            addCoinArc(100, 6.4, 5, 1.0, 0.7);

            return {
                id: 1, code: 'STAGE 1-2', name: 'SHOTENGAI', jpName: 'ネオン商店街',
                theme: 'neon', timeLimit: 280, targetCoins: STAGE_CHALLENGES[1].targetCoins, targetTime: STAGE_CHALLENGES[1].targetTime, worldW,
                checkpointX: 45.8 * TILE, goalX: 109 * TILE,
                solids, moving, coins, enemies, decor, hasBoss: false
            };
        }

        const worldW = 122 * TILE;
        addGround(0, 16);
        addGround(20, 14);
        addGround(39, 15);
        addGround(60, 15);
        addGround(81, 14);
        addGround(98, 24);

        decor.push({ kind: 'trash', x: 5 * TILE, y: GROUND_Y });
        decor.push({ kind: 'trash', x: 63 * TILE, y: GROUND_Y });
        decor.push({ kind: 'trash', x: 99.5 * TILE, y: GROUND_Y });

        addGranny(7, 0, true); addGranny(10); addGranny(12.5, 0, true);
        addBlock(8, 3.2, 'qblock', 'coin'); addBlock(9, 3.2, 'qblock', 'heart'); addBlock(10, 3.2, 'brick');
        addPipe(13.8, 2.2, true);

        addDrone(17.5, 2.6, 30, 1.5);
        addCoinArc(16.5, 4.4, 4, 0.9, 0.9);

        addKouramaru(23);
        addCoinArc(22.5, 2.0, 5, 1.0, 0.4);
        addGranny(26); addGranny(28, 0, true); addCart(31);
        addBlock(26, 3.4, 'brick'); addBlock(27, 3.4, 'qblock', 'star'); addBlock(28, 3.4, 'brick');

        moving.push({
            x: 35.5 * TILE, y: GROUND_Y - 2.2 * TILE, w: 112, h: 24,
            x0: 34.8 * TILE, y0: GROUND_Y - 1.5 * TILE,
            x1: 37.6 * TILE, y1: GROUND_Y - 3.6 * TILE,
            speed: 0.032, phase: 0, prevX: 35.5 * TILE, prevY: GROUND_Y - 2.2 * TILE
        });
        addDrone(37.2, 5.2, 34, 2.0);
        addCoinArc(35.0, 4.4, 4, 1.0, 0.7);

        addLedge(42, 2.2, 5, 2.2);
        addGranny(43.5, 2.2, true); addGranny(45.5, 2.2);
        addPipe(49, 2.4, true);
        addGranny(52, 0, true);

        moving.push({
            x: 55.2 * TILE, y: GROUND_Y - 2.0 * TILE, w: 108, h: 24,
            x0: 55.0 * TILE, y0: GROUND_Y - 1.2 * TILE,
            x1: 55.0 * TILE, y1: GROUND_Y - 4.4 * TILE,
            speed: 0.034, phase: 0, prevX: 55.2 * TILE, prevY: GROUND_Y - 2.0 * TILE
        });
        moving.push({
            x: 57.6 * TILE, y: GROUND_Y - 3.2 * TILE, w: 108, h: 24,
            x0: 57.6 * TILE, y0: GROUND_Y - 4.4 * TILE,
            x1: 57.6 * TILE, y1: GROUND_Y - 1.2 * TILE,
            speed: 0.034, phase: 1.8, prevX: 57.6 * TILE, prevY: GROUND_Y - 3.2 * TILE
        });

        addBlock(62.5, 3.2, 'qblock', 'heart'); addBlock(63.5, 3.2, 'qblock', 'coin');
        addCart(67);
        addLedge(68, 2.5, 5, 2.5);
        addGranny(69.5, 2.5); addGranny(71.5, 2.5, true);
        addCoinArc(68.2, 4.2, 5, 1.0, 0.5);

        addBlock(76.2, 2.2, 'brick'); addBlock(77.2, 2.2, 'qblock', 'coin');
        addDrone(79.0, 3.6, 38, 1.8);

        addKouramaru(83);
        addCoinArc(83.5, 2.2, 6, 1.0, 0.5);
        addGranny(86, 0, true); addGranny(88); addGranny(90, 0, true);
        addBlock(87, 3.4, 'qblock', 'heart'); addBlock(88, 3.4, 'qblock', 'coin');
        addPipe(92.5, 2.2, true);
        addBlock(95.5, 2.2, 'brick');

        addBlock(102, 3.4, 'qblock', 'heart');
        addBlock(106, 3.4, 'qblock', 'coin');
        enemies.push({
            kind: 'boss_maou',
            x: 108 * TILE, y: GROUND_Y - 134,
            w: 92, h: 134, vx: -1.8, vy: 0, facing: -1,
            hp: 4, maxHp: 4, hurtTimer: 0, jumpCd: 85,
            minX: 99 * TILE, maxX: 113 * TILE,
            state: 'alive', spinAngle: 0
        });

        return {
            id: 2, code: 'STAGE 1-3', name: 'MIDNIGHT', jpName: '深夜の決戦路地',
            theme: 'midnight', timeLimit: 300, targetCoins: STAGE_CHALLENGES[2].targetCoins, targetTime: STAGE_CHALLENGES[2].targetTime, worldW,
            checkpointX: 61.5 * TILE, goalX: 117 * TILE,
            solids, moving, coins, enemies, decor, hasBoss: true
        };
    }

    // =========================================================================
    // 5. GAME STATE & INPUT SYSTEM
    // =========================================================================
    let gamePhase = 'title';
    let stage = null;
    let player = null;
    let cameraX = 0;
    let frameCount = 0;
    let hitStop = 0;
    let shakeTime = 0;
    let shakeMag = 0;
    let score = 0;
    let coinsCollected = 0;
    let enemiesDefeated = 0;
    let earnedBp = 0;
    let stageTimeLeft = 260;
    let elapsedSeconds = 0;
    let timeTick = 0;
    let checkpointReached = false;
    let respawnX = 120;
    let respawnY = GROUND_Y - 94;

    let items = [];
    let shockwaves = [];
    let particles = [];
    let popups = [];
    let goalAnim = null;

    const input = { left: false, right: false, down: false, jumpHeld: false, jumpPressed: false, punchPressed: false };
    const keys = {};

    window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
            e.preventDefault();
        }
        const wasDown = !!keys[e.code];
        keys[e.code] = true;
        if (!wasDown) {
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
                input.jumpPressed = true;
            }
            if (e.code === 'KeyZ' || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
                input.punchPressed = true;
            }
        }
        syncKeyInputs();
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
        syncKeyInputs();
    });

    function syncKeyInputs() {
        input.left = !!(keys.ArrowLeft || keys.KeyA || touchState.left);
        input.right = !!(keys.ArrowRight || keys.KeyD || touchState.right);
        input.down = !!(keys.ArrowDown || keys.KeyS || touchState.down);
        input.jumpHeld = !!(keys.ArrowUp || keys.KeyW || keys.Space || touchState.jump || touchState.up);
    }

    const touchState = { left: false, right: false, up: false, down: false, jump: false, punch: false };

    // ★フローティング式バーチャルスティック（左右＋しゃがみ特化・追従型）＆広判定斜めボタン！
    (function setupAlleyRunTouchControls() {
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
            syncKeyInputs();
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
                    if (triggerEdge === 'punch') input.punchPressed = true;
                    syncKeyInputs();
                }
            };
            const release = () => {
                touchState[keyName] = false;
                el.classList.remove('active', 'pressed');
                syncKeyInputs();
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
        bindActionButton('pad-punch', 'punch', 'punch');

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
            touchState.punch = false;
            ['pad-jump', 'pad-punch'].forEach((id) => {
                const b = document.getElementById(id);
                if (b) b.classList.remove('active', 'pressed');
            });
            Object.keys(keys).forEach((k) => { keys[k] = false; });
            syncKeyInputs();
        };
        window.addEventListener('blur', resetAllInputs);
        document.addEventListener('visibilitychange', () => { if (document.hidden) resetAllInputs(); });
    })();

    // =========================================================================
    // 6. PLAYER & ENTITY HELPERS
    // =========================================================================
    function createPlayer(x, y) {
        const spec = RUNNERS[selectedRunnerId] || RUNNERS.ryuji;
        return {
            x, y, w: 44, h: 86,
            vx: 0, vy: 0, facing: 1,
            grounded: false, coyoteTimer: 0, jumpBuffer: 0,
            jumpsUsed: 0, maxJumps: 2,
            hp: 3, maxHp: 3, invulnTimer: 0, starTimer: 0,
            punchTimer: 0, punchCooldown: 0, punchHitSet: new Set(),
            stompChain: 0, walkPhase: 0,
            spec
        };
    }

    function rectOverlap(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function spawnParticles(x, y, color, count = 10, spd = 5.5, kind = 'spark') {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const s = (0.35 + Math.random() * 0.85) * spd;
            particles.push({
                x, y,
                vx: Math.cos(ang) * s,
                vy: Math.sin(ang) * s - 2.4,
                size: kind === 'brick' ? (5 + Math.random() * 4) : (3 + Math.random() * 4),
                color,
                life: 20 + Math.floor(Math.random() * 18),
                maxLife: 38,
                kind
            });
        }
    }

    function spawnPopup(text, x, y, color = '#fde047', sub = '', scale = 1.0) {
        popups.push({ text, sub, x, y, vy: -1.65, color, life: 48, maxLife: 48, scale });
    }

    function addScoreAndBp(sc, bp) {
        score += sc;
        earnedBp += bp;
    }

    // =========================================================================
    // 7. START / RESET / STAGE TRANSITIONS
    // =========================================================================
    function initStage(idx, fromCheckpoint = false) {
        currentStageIdx = idx;
        stage = buildStageData(idx);
        if (!fromCheckpoint) {
            checkpointReached = false;
            respawnX = 110;
            respawnY = GROUND_Y - 94;
            score = 0;
            coinsCollected = 0;
            enemiesDefeated = 0;
            earnedBp = 0;
            stageTimeLeft = stage.timeLimit;
            elapsedSeconds = 0;
        } else {
            stageTimeLeft = Math.max(stageTimeLeft, Math.round(stage.timeLimit * 0.55));
        }
        player = createPlayer(respawnX, respawnY);
        cameraX = Math.max(0, player.x - 240);
        items = [];
        shockwaves = [];
        particles = [];
        popups = [];
        goalAnim = null;
        hitStop = 0;
        shakeTime = 0;
        timeTick = 0;
        gamePhase = 'playing';

        document.getElementById('title-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');
        audio.init();
        audio.startBgm();
    }

    function triggerGoalSequence() {
        if (gamePhase !== 'playing') return;
        gamePhase = 'goal_anim';
        audio.stopBgm();
        audio.goalFanfare();

        const poleTop = GROUND_Y - 260;
        const heightRatio = Math.max(0.15, Math.min(1, (GROUND_Y - (player.y + player.h)) / 240));
        const poleBonus = Math.round(50 + heightRatio * 100);
        const coinBp = coinsCollected * COIN_TO_BP_RATE; // 持ち帰りコイン × 10 BP!
        const stageClearBonus = (currentStageIdx === 2) ? 150 : (currentStageIdx === 1 ? 100 : 80);

        const coinOk = coinsCollected >= (stage.targetCoins || 20);
        const timeOk = elapsedSeconds <= (stage.targetTime || 100);
        const crownEarned = coinOk && timeOk;
        const crownBonusBp = crownEarned ? 120 : 0;
        const totalGainBp = coinBp + stageClearBonus + crownBonusBp;

        score += poleBonus * 10 + coinsCollected * 100 + stageClearBonus * 10 + (crownEarned ? 5000 : 0);
        earnedBp = totalGainBp;

        spawnPopup(crownEarned ? '👑 CROWN GOAL!!' : 'GOAL!!', stage.goalX, player.y - 24, '#fde047', `🪙×10 = +${totalGainBp} BP`, 1.35);
        spawnParticles(stage.goalX, player.y, '#fde047', 26, 7.5, 'star');
        spawnParticles(stage.goalX, player.y - 40, '#f43f5e', 20, 7.0, 'spark');

        goalAnim = {
            timer: 95,
            flagY: poleTop + 18,
            poleBonus,
            coinBp,
            stageClearBonus,
            crownBonusBp,
            coinOk,
            timeOk,
            crownEarned,
            totalGainBp
        };
    }

    function finishStageClear() {
        gamePhase = 'clear';
        const wasAllCrownBefore = isKinokoUnlockedInMg();
        mgSave.cleared[currentStageIdx] = true;
        if (goalAnim && goalAnim.crownEarned) {
            mgSave.crownCleared[currentStageIdx] = true;
        }
        if (score > (mgSave.bestScores[currentStageIdx] || 0)) {
            mgSave.bestScores[currentStageIdx] = score;
        }
        saveMgSave(mgSave);

        const nowAllCrown = !!(mgSave.crownCleared[0] && mgSave.crownCleared[1] && mgSave.crownCleared[2]);
        const justUnlockedKinoko = nowAllCrown && !wasAllCrownBefore;
        const syncRes = syncMainGameSave(earnedBp, nowAllCrown);
        refreshTitleCards();
        setTimeout(refreshRunnerPortraits, 120);

        const overlay = document.getElementById('result-overlay');
        const cIcon = goalAnim.coinOk ? '✅' : '❌';
        const tIcon = goalAnim.timeOk ? '✅' : '❌';
        const crownCnt = mgSave.crownCleared.filter(Boolean).length;

        document.getElementById('res-kicker').textContent = goalAnim.crownEarned
            ? `👑 ${stage.code} 条件完全達成!! (${crownCnt}/3)`
            : `${stage.code} ${stage.name} CLEAR!!`;
        document.getElementById('res-title').textContent = justUnlockedKinoko
            ? '🍄 キノコばぁ本編解放!!'
            : (goalAnim.crownEarned ? '👑 チャレンジ達成!!' : 'ゴール到達!!');
        document.getElementById('res-sub').textContent =
            `${cIcon}コイン ${coinsCollected}/${stage.targetCoins}枚  ｜  ${tIcon}タイム ${elapsedSeconds}/${stage.targetTime}秒`;
        document.getElementById('res-score').textContent = score.toLocaleString();
        document.getElementById('res-coins').textContent = `🪙${coinsCollected}枚 (×10BP)`;
        document.getElementById('res-time-bonus').textContent = `${elapsedSeconds}秒 (目標${stage.targetTime}秒)`;
        document.getElementById('res-bp-gain').textContent = `+${earnedBp} BP`;

        const syncEl = document.getElementById('res-bp-sync');
        if (justUnlockedKinoko) {
            syncEl.textContent = `🎉 全3ステージ条件制覇!! 本編格闘モードに No.75『キノコばぁ』が解放されました！（+${earnedBp} BP 加算済）`;
        } else if (syncRes.synced) {
            syncEl.textContent = `✨ 持ち帰りコイン×10BP含む +${earnedBp} BP を本編へ加算完了！（所持 ${syncRes.totalBp.toLocaleString()} BP ／ 👑 ${crownCnt}/3）`;
        } else {
            syncEl.textContent = `✨ 獲得 +${earnedBp} BP（👑達成 ${crownCnt}/3 ／ 本編を一度起動するとBP＆解放が自動同期されます）`;
        }

        const pBtn = document.getElementById('res-primary-btn');
        if (currentStageIdx < 2) {
            pBtn.textContent = `▶ 次のステージ（1-${currentStageIdx + 2}）へ進む`;
            pBtn.dataset.action = 'next';
        } else {
            pBtn.textContent = nowAllCrown ? '🏠 本編へ戻って『キノコばぁ』を使う！' : '🏆 ステージ1-1から条件達成を狙う';
            pBtn.dataset.action = nowAllCrown ? 'main' : 'first';
        }
        overlay.classList.remove('hidden');
    }

    function triggerGameOver(reason = 'キノコばぁ軍団にやられた…！') {
        gamePhase = 'gameover';
        audio.stopBgm();
        audio.gameOver();

        const consolationBp = Math.round(coinsCollected * COIN_TO_BP_RATE * 0.5);
        const syncRes = syncMainGameSave(consolationBp, false);

        const overlay = document.getElementById('result-overlay');
        document.getElementById('res-kicker').textContent = 'GAME OVER...';
        document.getElementById('res-title').textContent = '路地裏でダウン!!';
        document.getElementById('res-sub').textContent = reason;
        document.getElementById('res-score').textContent = score.toLocaleString();
        document.getElementById('res-coins').textContent = `🪙${coinsCollected} / 💥${enemiesDefeated}`;
        document.getElementById('res-time-bonus').textContent = '---';
        document.getElementById('res-bp-gain').textContent = `+${consolationBp} BP`;

        const syncEl = document.getElementById('res-bp-sync');
        if (syncRes.synced && consolationBp > 0) {
            syncEl.textContent = `💪 健闘ボーナス +${consolationBp} BP を本編へ加算しました！（現在 ${syncRes.totalBp.toLocaleString()} BP）`;
        } else {
            syncEl.textContent = checkpointReached
                ? '🚩 中間チェックポイントから即リトライできます！'
                : '💡 踏みつけ＆パンチ（Z / 👊）でキノコばぁを吹き飛ばそう！';
        }

        const pBtn = document.getElementById('res-primary-btn');
        pBtn.textContent = checkpointReached ? '🚩 チェックポイントから再開' : '🔁 もう1回リトライ';
        pBtn.dataset.action = checkpointReached ? 'checkpoint' : 'retry';
        overlay.classList.remove('hidden');
    }

    // =========================================================================
    // 8. CORE PHYSICS & COMBAT SIMULATION (60 FPS FIXED)
    // =========================================================================
    function damagePlayer(sourceX, reason) {
        if (player.invulnTimer > 0 || player.starTimer > 0 || gamePhase !== 'playing') return;
        player.hp--;
        player.invulnTimer = 85;
        player.vy = -8.5;
        player.vx = (player.x + player.w * 0.5 < sourceX) ? -5.5 : 5.5;
        hitStop = 5;
        shakeTime = 12;
        shakeMag = 8;
        audio.hurt();
        // 敵に当たると手持ちコインを最大5枚ばら撒く（数秒間は拾い直し可能！）
        const dropCnt = Math.min(5, coinsCollected);
        if (dropCnt > 0) {
            coinsCollected -= dropCnt;
            for (let dc = 0; dc < dropCnt; dc++) {
                const spread = (dc - (dropCnt - 1) * 0.5);
                items.push({
                    kind: 'dropped_coin',
                    x: player.x + player.w * 0.5 - 12,
                    y: player.y + 12,
                    vx: spread * 2.4 + (Math.random() - 0.5) * 1.4,
                    vy: -6.8 - Math.random() * 3.0,
                    w: 24,
                    h: 24,
                    pickupDelay: 22,
                    life: 270
                });
            }
            spawnPopup(`OUCH!! 🪙-${dropCnt}`, player.x + player.w * 0.5, player.y - 14, '#f87171', 'コイン落下!', 1.12);
        } else {
            spawnPopup('OUCH!!', player.x + player.w * 0.5, player.y - 10, '#f87171', '', 1.05);
        }
        spawnParticles(player.x + player.w * 0.5, player.y + player.h * 0.5, '#ef4444', 14, 5.5);
        if (player.hp <= 0) {
            triggerGameOver(reason || '体力がつきてしまった…！');
        }
    }

    function hitBlockFromBelow(b) {
        if (b.broken) return;
        b.bumpY = -12;
        if (b.kind === 'qblock' && !b.used) {
            b.used = true;
            if (b.content === 'coin') {
                audio.coin();
                coinsCollected++;
                score += 200;
                items.push({ kind: 'coin_pop', x: b.x + 12, y: b.y - 18, vx: 0, vy: -7.5, life: 24 });
                spawnPopup('🪙 +10 BP', b.x + 24, b.y - 26, '#fde047');
            } else if (b.content === 'heart') {
                audio.powerup();
                items.push({ kind: 'heart', x: b.x + 10, y: b.y - 34, vx: 1.8, vy: -4.2, w: 28, h: 28, life: 600 });
                spawnPopup('🍖 回復出現!', b.x + 24, b.y - 24, '#fca5a5');
            } else if (b.content === 'star') {
                audio.powerup();
                items.push({ kind: 'star', x: b.x + 10, y: b.y - 36, vx: 2.6, vy: -6.0, w: 30, h: 30, life: 600 });
                spawnPopup('⭐ 無敵スター!', b.x + 24, b.y - 24, '#fef08a');
            }
        } else if (b.kind === 'brick' || b.kind === 'crate') {
            b.broken = true;
            audio.brickBreak();
            shakeTime = 6; shakeMag = 4;
            addScoreAndBp(150, 15);
            spawnParticles(b.x + 24, b.y + 24, b.kind === 'crate' ? '#b45309' : '#b94a2c', 12, 6.2, 'brick');
            if (b.kind === 'crate') {
                coinsCollected++;
                spawnPopup('BREAK! 🪙+1', b.x + 24, b.y - 14, '#fcd34d');
            }
        } else {
            audio.bump();
        }
        const topZone = { x: b.x - 4, y: b.y - 28, w: b.w + 8, h: 30 };
        stage.enemies.forEach((e) => {
            if (e.state === 'alive' && e.kind !== 'pipegator' && e.kind !== 'boss_maou' && rectOverlap(topZone, e)) {
                knockEnemyFlying(e, e.x > b.x ? 1 : -1, 'BUMP!', 80);
            }
        });
    }

    function knockEnemyFlying(e, dir, label = 'SMASH!', bpVal = 120) {
        e.state = 'flying';
        e.vx = dir * 6.5;
        e.vy = -10.2;
        e.spinAngle = 0;
        enemiesDefeated++;
        addScoreAndBp(bpVal * 10, bpVal);
        hitStop = 4;
        shakeTime = 8; shakeMag = 6;
        audio.smash();
        spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#fde047', 16, 6.5, 'star');
        spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#fb923c', 12, 5.5, 'spark');
        spawnPopup(label, e.x + e.w * 0.5, e.y - 10, '#fb923c', `+${bpVal} BP`, 1.15);
    }

    function stompEnemy(e) {
        player.stompChain++;
        const chainMult = Math.min(4, player.stompChain);
        const bpTable = [100, 150, 250, 400];
        const bpVal = bpTable[chainMult - 1];

        if (e.kind === 'granny' || e.kind === 'granny_jumper') {
            e.state = 'squished';
            e.squishTimer = 42;
            e.vx = 0; e.vy = 0;
            enemiesDefeated++;
            addScoreAndBp(bpVal * 10, bpVal);
            player.vy = input.jumpHeld ? -13.0 : -9.8;
            player.jumpsUsed = 1;
            hitStop = 4;
            shakeTime = 7; shakeMag = 5;
            audio.stomp(chainMult);
            spawnParticles(e.x + e.w * 0.5, e.y + e.h - 14, '#fde047', 16, 6.2, 'star');
            spawnParticles(e.x + e.w * 0.5, e.y + e.h - 14, '#ffffff', 8, 4.2, 'dust');
            const label = chainMult >= 2 ? `POW! ×${chainMult}!!` : 'POW!';
            spawnPopup(label, e.x + e.w * 0.5, e.y - 10, '#ef4444', `+${bpVal} BP`, chainMult >= 2 ? 1.25 : 1.12);
        } else if (e.kind === 'kouramaru') {
            player.vy = input.jumpHeld ? -12.6 : -9.6;
            player.jumpsUsed = 1;
            if (e.shellState === 'walk') {
                e.shellState = 'shell_idle';
                e.vx = 0;
                e.h = 50;
                e.y += 32;
                audio.stomp(chainMult);
                addScoreAndBp(600, 60);
                spawnPopup('甲羅化!', e.x + e.w * 0.5, e.y - 10, '#4ade80', '+60 BP');
            } else if (e.shellState === 'shell_idle') {
                e.shellState = 'shell_slide';
                e.vx = (player.x + player.w * 0.5 < e.x + e.w * 0.5) ? 9.5 : -9.5;
                audio.shellKick();
                spawnPopup('甲羅キック!!', e.x + e.w * 0.5, e.y - 10, '#86efac');
            } else {
                e.shellState = 'shell_idle';
                e.vx = 0;
                audio.stomp(1);
            }
        } else if (e.kind === 'drone') {
            player.vy = input.jumpHeld ? -13.2 : -10.5;
            player.jumpsUsed = 1;
            knockEnemyFlying(e, player.facing, 'ゼータ00撃墜!!', bpVal);
        } else if (e.kind === 'cart') {
            e.hp--;
            e.hurtFlash = 14;
            player.vy = input.jumpHeld ? -12.8 : -10.0;
            player.jumpsUsed = 1;
            if (e.hp <= 0) {
                knockEnemyFlying(e, player.facing, 'メガマート撃破!!', 180);
            } else {
                audio.stomp(1);
                shakeTime = 6; shakeMag = 5;
                spawnParticles(e.x + e.w * 0.5, e.y + 10, '#fde047', 10, 5.0);
                spawnPopup('あと1発!', e.x + e.w * 0.5, e.y - 12, '#fde047');
            }
        } else if (e.kind === 'boss_maou') {
            if (e.hurtTimer > 0) { player.vy = -10; return; }
            e.hp--;
            e.hurtTimer = 36;
            player.vy = -12.5;
            player.vx = (player.x < e.x ? -5.5 : 5.5);
            player.jumpsUsed = 1;
            hitStop = 6; shakeTime = 12; shakeMag = 9;
            if (e.hp <= 0) {
                knockEnemyFlying(e, player.facing, '魔王撃破!!', 500);
                spawnPopup('ゴール開放!!', e.x + e.w * 0.5, e.y - 44, '#fde047', 'ゴールへ走れ!', 1.25);
            } else {
                audio.smash();
                spawnParticles(e.x + e.w * 0.5, e.y + 12, '#f43f5e', 18, 6.5, 'star');
                spawnPopup(`BOSS HIT! 残りHP ${e.hp}`, e.x + e.w * 0.5, e.y - 18, '#fde047', '+100 BP', 1.12);
                addScoreAndBp(1000, 100);
            }
        }
    }

    function stepGame() {
        frameCount++;

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy;
            p.vy += (p.kind === 'dust' ? 0.08 : 0.32);
            p.life--;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y += pop.vy;
            pop.vy *= 0.94;
            pop.life--;
            if (pop.life <= 0) popups.splice(i, 1);
        }
        if (shakeTime > 0) shakeTime--;

        if (gamePhase === 'goal_anim' && goalAnim) {
            goalAnim.timer--;
            const targetY = GROUND_Y - player.h;
            if (player.y < targetY) player.y = Math.min(targetY, player.y + 4.5);
            else {
                player.x = Math.min(stage.goalX + 86, player.x + 2.4);
                player.walkPhase += 0.22;
            }
            goalAnim.flagY = Math.min(GROUND_Y - 58, goalAnim.flagY + 3.2);
            if (goalAnim.timer % 16 === 0) {
                const fx = stage.goalX - 80 + Math.random() * 190;
                const fy = 110 + Math.random() * 130;
                const cols = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80'];
                spawnParticles(fx, fy, cols[Math.floor(Math.random() * cols.length)], 16, 6.0, 'star');
            }
            if (goalAnim.timer <= 0) finishStageClear();
            return;
        }

        if (gamePhase !== 'playing') return;
        if (hitStop > 0) { hitStop--; return; }

        timeTick++;
        if (timeTick >= 60) {
            timeTick = 0;
            elapsedSeconds++;
            if (stageTimeLeft > 0) stageTimeLeft--;
            if (stageTimeLeft === 0) {
                triggerGameOver('タイムアップ！ゴールに間に合わなかった…！');
                return;
            }
        }

        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            m.prevX = m.x; m.prevY = m.y;
            m.phase += m.speed;
            const s = (Math.sin(m.phase) + 1) * 0.5;
            m.x = m.x0 + (m.x1 - m.x0) * s;
            m.y = m.y0 + (m.y1 - m.y0) * s;
        }

        for (let i = 0; i < stage.solids.length; i++) {
            const b = stage.solids[i];
            if (b.bumpY && b.bumpY < 0) b.bumpY = Math.min(0, b.bumpY + 1.8);
        }

        const sp = player.spec;
        const speedMult = player.starTimer > 0 ? 1.18 : 1.0;
        const maxSpd = sp.maxSpeed * speedMult;

        if (input.left && !input.right) {
            player.vx = Math.max(-maxSpd, player.vx - sp.accel);
            player.facing = -1;
            if (player.grounded && player.vx > 1.8 && frameCount % 4 === 0) {
                spawnParticles(player.x + player.w * 0.5, player.y + player.h, '#e5e7eb', 2, 1.8, 'dust');
            }
        } else if (input.right && !input.left) {
            player.vx = Math.min(maxSpd, player.vx + sp.accel);
            player.facing = 1;
            if (player.grounded && player.vx < -1.8 && frameCount % 4 === 0) {
                spawnParticles(player.x + player.w * 0.5, player.y + player.h, '#e5e7eb', 2, 1.8, 'dust');
            }
        } else {
            player.vx *= player.grounded ? 0.78 : 0.92;
            if (Math.abs(player.vx) < 0.12) player.vx = 0;
        }

        if (input.jumpPressed) {
            player.jumpBuffer = 8;
            input.jumpPressed = false;
        } else if (player.jumpBuffer > 0) {
            player.jumpBuffer--;
        }

        if (player.grounded) {
            player.coyoteTimer = 7;
            player.jumpsUsed = 0;
            player.stompChain = 0;
        } else if (player.coyoteTimer > 0) {
            player.coyoteTimer--;
        }

        if (player.jumpBuffer > 0) {
            if (player.coyoteTimer > 0) {
                player.vy = sp.jumpVy;
                player.grounded = false;
                player.coyoteTimer = 0;
                player.jumpBuffer = 0;
                player.jumpsUsed = 1;
                audio.jump(false);
                spawnParticles(player.x + player.w * 0.5, player.y + player.h, '#fef3c7', 5, 2.8, 'dust');
            } else if (player.jumpsUsed < player.maxJumps) {
                player.vy = sp.doubleJumpVy;
                player.jumpBuffer = 0;
                player.jumpsUsed = 2;
                audio.jump(true);
                spawnParticles(player.x + player.w * 0.5, player.y + player.h, '#38bdf8', 8, 3.8, 'spark');
            }
        }

        if (!input.jumpHeld && player.vy < -5.2) {
            player.vy *= 0.82;
        }

        if (player.punchCooldown > 0) player.punchCooldown--;
        if (player.punchTimer > 0) player.punchTimer--;
        if (input.punchPressed) {
            input.punchPressed = false;
            if (player.punchCooldown <= 0) {
                player.punchTimer = 11;
                player.punchCooldown = 17;
                player.punchHitSet = new Set();
                audio.punch();
                if (player.grounded) player.vx += player.facing * 2.2;
            }
        }

        if (player.invulnTimer > 0) player.invulnTimer--;
        if (player.starTimer > 0) {
            player.starTimer--;
            if (frameCount % 3 === 0) {
                spawnParticles(player.x + player.w * 0.5, player.y + player.h * 0.5, '#fde047', 1, 2.2, 'star');
            }
        }

        player.vy = Math.min(MAX_FALL, player.vy + GRAVITY);
        const activeSolids = stage.solids.filter(b => !b.broken);

        player.x += player.vx;
        if (player.x < 8) { player.x = 8; player.vx = 0; }
        if (player.x > stage.worldW - player.w - 8) { player.x = stage.worldW - player.w - 8; player.vx = 0; }

        for (let i = 0; i < activeSolids.length; i++) {
            const b = activeSolids[i];
            if (rectOverlap(player, b)) {
                if (player.vx > 0) player.x = b.x - player.w;
                else if (player.vx < 0) player.x = b.x + b.w;
                player.vx = 0;
            }
        }

        const prevBottom = player.y + player.h;
        player.y += player.vy;
        player.grounded = false;

        for (let i = 0; i < activeSolids.length; i++) {
            const b = activeSolids[i];
            if (rectOverlap(player, b)) {
                if (player.vy >= 0) {
                    player.y = b.y - player.h;
                    player.vy = 0;
                    player.grounded = true;
                } else if (player.vy < 0) {
                    player.y = b.y + b.h;
                    player.vy = 1.2;
                    if (b.kind === 'qblock' || b.kind === 'brick' || b.kind === 'crate') {
                        hitBlockFromBelow(b);
                    } else {
                        audio.bump();
                    }
                }
            }
        }

        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            if (player.vy >= 0 && prevBottom <= m.prevY + 10 && player.y + player.h >= m.y &&
                player.x + player.w > m.x + 4 && player.x < m.x + m.w - 4) {
                player.y = m.y - player.h;
                player.vy = 0;
                player.grounded = true;
                player.x += (m.x - m.prevX);
            }
        }

        if (player.grounded && Math.abs(player.vx) > 0.35) {
            player.walkPhase += Math.abs(player.vx) * 0.062;
        } else if (player.grounded) {
            player.walkPhase = 0;
        }

        if (player.y > V_H + 80) {
            player.hp = 0;
            triggerGameOver('路地裏の穴に落ちてしまった…！');
            return;
        }

        if (player.punchTimer > 3) {
            const pBox = {
                x: player.facing > 0 ? player.x + player.w - 4 : player.x - sp.punchRange + 4,
                y: player.y + 8,
                w: sp.punchRange,
                h: player.h - 14
            };
            for (let i = 0; i < activeSolids.length; i++) {
                const b = activeSolids[i];
                if ((b.kind === 'crate' || b.kind === 'brick' || (b.kind === 'qblock' && !b.used)) && rectOverlap(pBox, b)) {
                    if (!player.punchHitSet.has(b)) {
                        player.punchHitSet.add(b);
                        hitBlockFromBelow(b);
                    }
                }
            }
            for (let i = 0; i < stage.enemies.length; i++) {
                const e = stage.enemies[i];
                if (e.state !== 'alive') continue;
                if (rectOverlap(pBox, e) && !player.punchHitSet.has(e)) {
                    player.punchHitSet.add(e);
                    if (e.kind === 'kouramaru' && e.shellState === 'shell_idle') {
                        e.shellState = 'shell_slide';
                        e.vx = player.facing * 10.2;
                        audio.shellKick();
                        spawnPopup('甲羅スマッシュ!!', e.x + e.w * 0.5, e.y - 12, '#86efac');
                    } else if (e.kind === 'cart') {
                        e.hp--;
                        e.hurtFlash = 14;
                        if (e.hp <= 0) knockEnemyFlying(e, player.facing, 'SMASH!!', 160);
                        else { audio.smash(); e.vx = player.facing * 4.5; spawnPopup('CRACK!', e.x + 28, e.y - 10, '#fde047'); }
                    } else if (e.kind === 'boss_maou') {
                        if (e.hurtTimer <= 0) {
                            e.hp--;
                            e.hurtTimer = 38;
                            hitStop = 6; shakeTime = 10; shakeMag = 8;
                            if (e.hp <= 0) {
                                knockEnemyFlying(e, player.facing, '魔王粉砕!!', 500);
                                spawnPopup('ゴール開放!!', e.x + 34, e.y - 44, '#fde047', 'ゴールへ走れ!', 1.25);
                            } else {
                                audio.smash();
                                spawnParticles(e.x + 34, e.y + 40, '#f43f5e', 16, 6.2, 'star');
                                spawnPopup(`PUNCH HIT! 残りHP ${e.hp}`, e.x + 34, e.y - 16, '#fde047', '+100 BP');
                                addScoreAndBp(1000, 100);
                            }
                        }
                    } else {
                        knockEnemyFlying(e, player.facing, 'SMASH!', 120);
                    }
                }
            }
        }

        for (let i = 0; i < stage.coins.length; i++) {
            const c = stage.coins[i];
            if (c.taken) continue;
            const cBox = { x: c.x - 14, y: c.y - 14, w: 28, h: 28 };
            if (rectOverlap(player, cBox)) {
                c.taken = true;
                coinsCollected++;
                score += 100;
                audio.coin();
                spawnParticles(c.x, c.y, '#fde047', 6, 3.2, 'star');
            }
        }

        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.life--;
            if (it.kind === 'coin_pop') {
                it.y += it.vy; it.vy += 0.45;
                if (it.life <= 0) items.splice(i, 1);
                continue;
            }
            if (it.pickupDelay && it.pickupDelay > 0) it.pickupDelay--;
            it.vy = Math.min(10, it.vy + 0.42);
            it.x += it.vx;
            if (it.kind === 'dropped_coin') it.vx *= 0.985;
            for (let j = 0; j < activeSolids.length; j++) {
                if (rectOverlap(it, activeSolids[j])) { it.vx = -it.vx * 0.7; it.x += it.vx * 2; break; }
            }
            it.y += it.vy;
            for (let j = 0; j < activeSolids.length; j++) {
                const b = activeSolids[j];
                if (rectOverlap(it, b) && it.vy >= 0) {
                    it.y = b.y - it.h;
                    if (it.kind === 'star') it.vy = -8.5;
                    else if (it.kind === 'dropped_coin') {
                        it.vy = Math.abs(it.vy) > 2.2 ? -Math.abs(it.vy) * 0.58 : 0;
                        it.vx *= 0.85;
                    } else it.vy = 0;
                    break;
                }
            }
            if ((!it.pickupDelay || it.pickupDelay <= 0) && rectOverlap(player, it)) {
                if (it.kind === 'dropped_coin') {
                    coinsCollected++;
                    audio.coin();
                    spawnParticles(it.x + 12, it.y + 12, '#fde047', 5, 3.0, 'star');
                } else if (it.kind === 'heart') {
                    player.hp = Math.min(player.maxHp, player.hp + 1);
                    addScoreAndBp(300, 40);
                    audio.powerup();
                    spawnPopup('❤ HP回復!!', player.x + 20, player.y - 16, '#fb7185', '+40 BP');
                } else if (it.kind === 'star') {
                    player.starTimer = 360;
                    addScoreAndBp(500, 60);
                    audio.powerup();
                    spawnPopup('⭐ 無敵オーラ!!', player.x + 20, player.y - 20, '#fde047', '体当たりで吹き飛ばせ!');
                }
                items.splice(i, 1);
                continue;
            }
            if (it.life <= 0 || it.y > V_H + 100) items.splice(i, 1);
        }

        if (!checkpointReached && player.x >= stage.checkpointX) {
            checkpointReached = true;
            respawnX = stage.checkpointX;
            respawnY = GROUND_Y - 98;
            audio.checkpoint();
            addScoreAndBp(500, 50);
            spawnParticles(stage.checkpointX, GROUND_Y - 70, '#fde047', 18, 5.5, 'star');
            spawnPopup('🚩 CHECKPOINT!!', stage.checkpointX, GROUND_Y - 120, '#fde047', '+50 BP', 1.2);
        }

        let bossAlive = false;
        for (let i = stage.enemies.length - 1; i >= 0; i--) {
            const e = stage.enemies[i];
            if (e.state === 'squished') {
                e.squishTimer--;
                if (e.squishTimer <= 0) {
                    spawnParticles(e.x + e.w * 0.5, e.y + e.h - 10, '#fef08a', 8, 3.5, 'dust');
                    stage.enemies.splice(i, 1);
                }
                continue;
            }
            if (e.state === 'flying') {
                e.x += e.vx; e.y += e.vy; e.vy += 0.52;
                e.spinAngle += 0.28 * (e.vx >= 0 ? 1 : -1);
                if (e.y > V_H + 140) stage.enemies.splice(i, 1);
                continue;
            }

            if (Math.abs(e.x - player.x) > V_W * 1.15 && e.kind !== 'boss_maou') continue;
            if (e.kind === 'boss_maou') bossAlive = true;

            if (e.kind === 'pipegator') {
                const playerOnPipe = Math.abs((player.x + player.w * 0.5) - (e.x + e.w * 0.5)) < 54 && player.y + player.h <= e.baseY + 8;
                e.phase += 0.036;
                const cycle = Math.sin(e.phase);
                if (playerOnPipe && cycle < 0.1) {
                    e.y = e.baseY + 2;
                } else {
                    const ext = Math.max(0, cycle) * 76;
                    e.y = e.baseY - ext + 4;
                }
            } else if (e.kind === 'drone') {
                e.phase += 0.055;
                e.x += e.vx;
                e.y = e.baseY + Math.sin(e.phase) * e.amp;
                if (Math.abs(e.x - e.baseX) > 150) {
                    e.vx = -e.vx;
                    e.facing = e.vx >= 0 ? 1 : -1;
                }
            } else if (e.kind === 'boss_maou') {
                if (e.hurtTimer > 0) e.hurtTimer--;
                const dx = player.x - e.x;
                e.facing = dx >= 0 ? 1 : -1;
                e.vx = e.facing * (e.hp <= 2 ? 2.5 : 1.75);
                e.jumpCd--;
                if (e.jumpCd <= 0 && e.y + e.h >= GROUND_Y - 2) {
                    e.vy = -12.2;
                    e.jumpCd = e.hp <= 2 ? 68 : 95;
                    audio.bump();
                }
                e.vy = Math.min(MAX_FALL, e.vy + GRAVITY);
                e.x = Math.max(e.minX, Math.min(e.maxX, e.x + e.vx));
                e.y += e.vy;
                if (e.y + e.h >= GROUND_Y) {
                    const wasAir = e.vy > 4;
                    e.y = GROUND_Y - e.h; e.vy = 0;
                    if (wasAir) {
                        shakeTime = 8; shakeMag = 6;
                        shockwaves.push({ x: e.x + 10, y: GROUND_Y - 18, vx: -5.4, life: 56, color: '#ef4444' });
                        shockwaves.push({ x: e.x + e.w - 10, y: GROUND_Y - 18, vx: 5.4, life: 56, color: '#ef4444' });
                    }
                }
            } else {
                if (e.hurtFlash > 0) e.hurtFlash--;
                if (e.kind === 'granny' || e.kind === 'granny_jumper') {
                    const distX = (player.x + player.w * 0.5) - (e.x + e.w * 0.5);
                    const distY = Math.abs(player.y - e.y);
                    const seesPlayer = Math.abs(distX) < 250 && distY < 96;
                    if (seesPlayer && !e.angry) {
                        e.angry = true;
                        e.angryTimer = 95;
                        e.facing = distX >= 0 ? 1 : -1;
                        e.vx = e.facing * (e.kind === 'granny_jumper' ? 2.75 : 2.55);
                        audio.grannyAngry();
                        spawnPopup('💢', e.x + e.w * 0.5, e.y - 6, '#f43f5e', '', 0.9);
                    } else if (e.angry) {
                        e.angryTimer--;
                        e.vx = e.facing * (e.kind === 'granny_jumper' ? 2.75 : 2.55);
                        if (e.angryTimer <= 0 && !seesPlayer) {
                            e.angry = false;
                            e.vx = e.facing * 1.45;
                        }
                    }
                    if (e.kind === 'granny_jumper') {
                        e.jumpCd--;
                        if (e.jumpCd <= 0 && e.vy === 0) {
                            e.vy = -9.6;
                            e.jumpCd = 78 + Math.floor(Math.random() * 40);
                        }
                    }
                }

                e.vy = Math.min(MAX_FALL, e.vy + GRAVITY);
                e.x += e.vx;
                let hitWall = false;
                for (let j = 0; j < activeSolids.length; j++) {
                    const b = activeSolids[j];
                    if (rectOverlap(e, b)) {
                        if (e.vx > 0) e.x = b.x - e.w;
                        else if (e.vx < 0) e.x = b.x + b.w;
                        e.vx = -e.vx;
                        e.facing = e.vx >= 0 ? 1 : -1;
                        hitWall = true;
                        if (e.kind === 'kouramaru' && e.shellState === 'shell_slide') {
                            audio.bump();
                            if (b.kind === 'crate' || b.kind === 'brick' || (b.kind === 'qblock' && !b.used)) {
                                hitBlockFromBelow(b);
                            }
                        }
                        break;
                    }
                }

                e.y += e.vy;
                let eGrounded = false;
                for (let j = 0; j < activeSolids.length; j++) {
                    const b = activeSolids[j];
                    if (rectOverlap(e, b)) {
                        if (e.vy >= 0) {
                            e.y = b.y - e.h; e.vy = 0; eGrounded = true;
                        } else if (e.vy < 0) {
                            e.y = b.y + b.h; e.vy = 0;
                        }
                    }
                }

                if (eGrounded && !hitWall && !(e.kind === 'kouramaru' && e.shellState === 'shell_slide') && Math.abs(e.vx) > 0.1) {
                    const probeX = e.vx > 0 ? (e.x + e.w + 4) : (e.x - 4);
                    const probeY = e.y + e.h + 6;
                    let hasFloor = false;
                    for (let j = 0; j < activeSolids.length; j++) {
                        const b = activeSolids[j];
                        if (probeX >= b.x && probeX <= b.x + b.w && probeY >= b.y && probeY <= b.y + b.h) {
                            hasFloor = true; break;
                        }
                    }
                    if (!hasFloor) {
                        e.vx = -e.vx;
                        e.facing = e.vx >= 0 ? 1 : -1;
                    }
                }

                if (e.kind === 'kouramaru' && e.shellState === 'shell_slide') {
                    for (let k = 0; k < stage.enemies.length; k++) {
                        const other = stage.enemies[k];
                        if (other === e || other.state !== 'alive') continue;
                        if (rectOverlap(e, other)) {
                            knockEnemyFlying(other, e.vx >= 0 ? 1 : -1, 'STRIKE!!', 150);
                        }
                    }
                }

                if (e.y > V_H + 120) { stage.enemies.splice(i, 1); continue; }
            }

            const eHit = { x: e.x + 5, y: e.y + 4, w: Math.max(8, e.w - 10), h: Math.max(8, e.h - 6) };
            const pHit = { x: player.x + 4, y: player.y + 4, w: player.w - 8, h: player.h - 6 };
            if (rectOverlap(pHit, eHit)) {
                if (player.starTimer > 0 && e.kind !== 'boss_maou') {
                    knockEnemyFlying(e, player.facing, 'STAR POW!!', 150);
                    continue;
                }
                if (e.kind === 'kouramaru' && e.shellState === 'shell_idle') {
                    e.shellState = 'shell_slide';
                    e.vx = (player.x + player.w * 0.5 < e.x + e.w * 0.5) ? 9.5 : -9.5;
                    audio.shellKick();
                    spawnPopup('甲羅キック!!', e.x + e.w * 0.5, e.y - 10, '#86efac');
                    continue;
                }
                const isStomp = (e.kind !== 'pipegator') && player.vy > 0 && (player.y + player.h - player.vy <= e.y + e.h * 0.58);
                if (isStomp) {
                    stompEnemy(e);
                } else {
                    const msg = (e.kind === 'granny' || e.kind === 'granny_jumper')
                        ? 'キノコばぁの怒りタックルにやられた…！'
                        : (e.kind === 'boss_maou' ? 'ゴール番人・魔王ラセツに弾き返された…！'
                        : (e.kind === 'kouramaru' ? '甲羅丸の甲羅タックルにやられた…！'
                        : (e.kind === 'cart' ? 'メガマートの定価3倍アタックにやられた…！'
                        : (e.kind === 'pipegator' ? 'マンホールジャックの奇襲にやられた…！'
                        : (e.kind === 'drone' ? '観測者・ゼータ00に捕獲された…！' : '敵の妨害にやられてしまった…！')))));
                    damagePlayer(e.x + e.w * 0.5, msg);
                }
            }
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.x += sw.vx;
            sw.life--;
            const swBox = { x: sw.x - 16, y: sw.y - 18, w: 32, h: 24 };
            if (rectOverlap(player, swBox)) {
                damagePlayer(sw.x, '魔王の衝撃波に当たってしまった…！');
                shockwaves.splice(i, 1);
                continue;
            }
            if (sw.life <= 0) shockwaves.splice(i, 1);
        }

        if (player.x + player.w >= stage.goalX - 10) {
            if (stage.hasBoss && bossAlive) {
                player.x = stage.goalX - player.w - 14;
                player.vx = -4.5;
                if (frameCount % 25 === 0) {
                    spawnPopup('先に魔王を倒せ!!', stage.goalX - 60, player.y - 30, '#f43f5e');
                }
            } else {
                triggerGoalSequence();
            }
        }

        const targetCam = Math.max(0, Math.min(stage.worldW - V_W, player.x - V_W * 0.34));
        cameraX += (targetCam - cameraX) * 0.14;
    }

    // =========================================================================
    // 9. HIGH-DETAIL ILLUSTRATED COMIC-CEL RENDERING
    // =========================================================================
    const PALETTES = {
        sunset: {
            skyTop: '#33203d', skyMid: '#8a465c', skyLow: '#eb8c51', skyHoriz: '#ffe091',
            farBldg: '#452b3f', midBldg: '#6c424b', bldgEdge: '#2b1824',
            winLit: '#ffdf88', lanternGlow: 'rgba(255, 110, 45, 0.36)',
            brickBase: '#a34a2e', brickDark: '#7a311d', brickHi: '#c46342', mortar: '#2b1a14'
        },
        neon: {
            skyTop: '#161130', skyMid: '#3a1d5c', skyLow: '#88346a', skyHoriz: '#f59e6c',
            farBldg: '#21173b', midBldg: '#34234e', bldgEdge: '#150d26',
            winLit: '#7dd3fc', lanternGlow: 'rgba(236, 72, 153, 0.34)',
            brickBase: '#8f3f4a', brickDark: '#632632', brickHi: '#b45460', mortar: '#1e101c'
        },
        midnight: {
            skyTop: '#080b1c', skyMid: '#151c3a', skyLow: '#2b2852', skyHoriz: '#5e3c6b',
            farBldg: '#101429', midBldg: '#1c223c', bldgEdge: '#080a16',
            winLit: '#fde047', lanternGlow: 'rgba(239, 68, 68, 0.38)',
            brickBase: '#5b3948', brickDark: '#3c2330', brickHi: '#7b5063', mortar: '#120b14'
        }
    };

    function drawBackdrop(pal) {
        const skyG = ctx.createLinearGradient(0, 0, 0, V_H);
        skyG.addColorStop(0, pal.skyTop);
        skyG.addColorStop(0.38, pal.skyMid);
        skyG.addColorStop(0.72, pal.skyLow);
        skyG.addColorStop(1, pal.skyHoriz);
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, V_W, V_H);

        const sunX = 520 - (cameraX * 0.04) % 240;
        const sunY = (stage.theme === 'midnight') ? 102 : 250;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 210);
        sunGlow.addColorStop(0, stage.theme === 'midnight' ? 'rgba(254,249,195,0.85)' : 'rgba(255,244,185,0.75)');
        sunGlow.addColorStop(0.35, stage.theme === 'midnight' ? 'rgba(147,197,253,0.18)' : 'rgba(255,175,90,0.28)');
        sunGlow.addColorStop(1, 'rgba(255,150,80,0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, V_W, V_H);

        if (stage.theme === 'midnight') {
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath(); ctx.arc(sunX, sunY, 28, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            for (let s = 0; s < 36; s++) {
                const sx = (s * 173) % V_W;
                const sy = 18 + ((s * 67) % 170);
                ctx.fillRect(sx, sy, (s % 3 === 0) ? 2.5 : 1.5, (s % 3 === 0) ? 2.5 : 1.5);
            }
        }

        const farScroll = -(cameraX * 0.16) % 480;
        ctx.fillStyle = pal.farBldg;
        for (let rep = -1; rep < 3; rep++) {
            const ox = farScroll + rep * 480;
            const heights = [220, 175, 260, 195, 240, 165];
            for (let i = 0; i < heights.length; i++) {
                const bx = ox + i * 80;
                const bh = heights[i];
                ctx.fillRect(bx, V_H - bh - 50, 76, bh + 60);
            }
        }

        const midScroll = -(cameraX * 0.38) % 640;
        const signTexts = ['路地裏光', 'ラーメン', 'サウナ', '商店街'];
        const signCols  = ['#fef08a', '#fda4af', '#7dd3fc', '#fde68a'];
        for (let rep = -1; rep < 3; rep++) {
            const ox = midScroll + rep * 640;
            const bldgs = [
                { x: 0,   w: 155, h: 350, roof: true, sign: 0 },
                { x: 168, w: 120, h: 270, roof: false, sign: 1 },
                { x: 345, w: 130, h: 295, roof: true, sign: 2 },
                { x: 488, w: 145, h: 365, roof: true, sign: 3 }
            ];
            for (let b = 0; b < bldgs.length; b++) {
                const bd = bldgs[b];
                const bx = ox + bd.x;
                const by = V_H - bd.h - 40;
                ctx.fillStyle = pal.midBldg;
                ctx.strokeStyle = pal.bldgEdge;
                ctx.lineWidth = 2.5;
                ctx.fillRect(bx, by, bd.w, bd.h + 50);
                ctx.strokeRect(bx, by, bd.w, bd.h + 50);

                if (bd.roof) {
                    ctx.fillStyle = '#5c2824';
                    ctx.beginPath();
                    ctx.moveTo(bx - 6, by + 64);
                    ctx.lineTo(bx + bd.w + 6, by + 64);
                    ctx.lineTo(bx + bd.w, by + 48);
                    ctx.lineTo(bx, by + 48);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }

                for (let wy = by + 78; wy < V_H - 130; wy += 52) {
                    for (let wx = bx + 16; wx < bx + bd.w - 30; wx += 44) {
                        const lit = ((wx + wy + b * 17) % 3) !== 0;
                        ctx.fillStyle = lit ? pal.winLit : '#261a28';
                        ctx.fillRect(wx, wy, 24, 30);
                        ctx.strokeStyle = pal.bldgEdge; ctx.lineWidth = 1.6;
                        ctx.strokeRect(wx, wy, 24, 30);
                    }
                }

                ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#1e1612'; ctx.lineWidth = 2;
                ctx.fillRect(bx + bd.w - 34, by + 116, 28, 20);
                ctx.strokeRect(bx + bd.w - 34, by + 116, 28, 20);
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.arc(bx + bd.w - 23, by + 126, 6.5, 0, Math.PI * 2); ctx.fill();

                const sx = bx + bd.w - 14;
                const sy = by + 26;
                ctx.fillStyle = '#1f1522';
                ctx.strokeStyle = signCols[bd.sign];
                ctx.lineWidth = 2.2;
                ctx.fillRect(sx, sy, 24, 78);
                ctx.strokeRect(sx, sy, 24, 78);
                ctx.fillStyle = signCols[bd.sign];
                ctx.font = '900 11px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const chars = signTexts[bd.sign];
                for (let ci = 0; ci < chars.length; ci++) {
                    ctx.fillText(chars[ci], sx + 12, sy + 18 + ci * 16);
                }
            }

            const poleX = ox + 308;
            ctx.fillStyle = '#292026'; ctx.strokeStyle = '#120d12'; ctx.lineWidth = 2;
            ctx.fillRect(poleX - 5, 42, 10, V_H - 42);
            ctx.strokeRect(poleX - 5, 42, 10, V_H - 42);
            ctx.fillRect(poleX - 28, 84, 56, 6);
            ctx.fillRect(poleX - 22, 106, 44, 5);

            ctx.strokeStyle = 'rgba(24, 16, 22, 0.72)'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(poleX - 320, 86); ctx.quadraticCurveTo(poleX - 160, 128, poleX, 86);
            ctx.quadraticCurveTo(poleX + 160, 134, poleX + 320, 86);
            ctx.stroke();

            const lx0 = ox + 150, lx1 = ox + 350, ly = 162;
            ctx.strokeStyle = '#1e1416'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(lx0, ly); ctx.quadraticCurveTo((lx0 + lx1) * 0.5, ly + 36, lx1, ly); ctx.stroke();
            for (let li = 0; li < 5; li++) {
                const t = (li + 0.5) / 5;
                const px = lx0 + (lx1 - lx0) * t;
                const py = ly + Math.sin(t * Math.PI) * 20;
                const sway = Math.sin(frameCount * 0.04 + li) * 2.2;
                ctx.fillStyle = pal.lanternGlow;
                ctx.beginPath(); ctx.arc(px + sway, py + 12, 20, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#1c1210'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.ellipse(px + sway, py + 12, 7.5, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.ellipse(px + sway, py + 12, 3.2, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    function drawBrickGround(b, pal) {
        const x = b.x, y = b.y, w = b.w, h = b.h;
        ctx.fillStyle = pal.brickBase;
        ctx.fillRect(x, y + 12, w, h - 12);

        const bh = 20, bw = 40;
        ctx.strokeStyle = pal.mortar;
        ctx.lineWidth = 2;
        for (let row = 0; row * bh < h - 12; row++) {
            const ry = y + 14 + row * bh;
            const offset = (row % 2 === 0) ? 0 : 20;
            for (let rx = x - offset; rx < x + w; rx += bw) {
                const bx = Math.max(x, rx);
                const brw = Math.min(x + w, rx + bw) - bx;
                if (brw <= 2) continue;
                ctx.fillStyle = ((row + Math.floor(rx / bw)) % 3 === 0) ? pal.brickDark : (((row + Math.floor(rx / bw)) % 4 === 0) ? pal.brickHi : pal.brickBase);
                ctx.fillRect(bx, ry, brw, Math.min(bh, y + h - ry));
                ctx.strokeRect(bx, ry, brw, Math.min(bh, y + h - ry));
            }
        }

        const curbG = ctx.createLinearGradient(0, y, 0, y + 18);
        curbG.addColorStop(0, '#e7dfd3');
        curbG.addColorStop(0.55, '#c5bbb0');
        curbG.addColorStop(1, '#8c8279');
        ctx.fillStyle = curbG;
        ctx.strokeStyle = '#1c1411';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x - 2, y, w + 4, 18, 4);
        ctx.fill(); ctx.stroke();

        ctx.strokeStyle = 'rgba(30, 22, 18, 0.42)';
        ctx.lineWidth = 2;
        for (let sx = x + 48; sx < x + w - 10; sx += 48) {
            ctx.beginPath(); ctx.moveTo(sx, y + 1); ctx.lineTo(sx, y + 17); ctx.stroke();
        }
    }

    function drawPipe(b) {
        const x = b.x, y = b.y, w = b.w, h = b.h;
        const pGrad = ctx.createLinearGradient(x, 0, x + w, 0);
        pGrad.addColorStop(0, '#14532d');
        pGrad.addColorStop(0.24, '#22c55e');
        pGrad.addColorStop(0.42, '#86efac');
        pGrad.addColorStop(0.72, '#16a34a');
        pGrad.addColorStop(1, '#0f3d21');

        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#181210';
        ctx.lineWidth = 3;
        ctx.fillRect(x + 6, y + 24, w - 12, h - 24);
        ctx.strokeRect(x + 6, y + 24, w - 12, h - 24);

        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.roundRect(x - 2, y, w + 4, 26, 5);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(x + 14, y + 4, 8, 18);
        ctx.fillRect(x + 16, y + 28, 7, Math.max(0, h - 34));
    }

    function drawFloatingBlock(b, pal) {
        const x = b.x;
        const y = b.y + (b.bumpY || 0);
        const w = b.w, h = b.h;
        ctx.save();
        ctx.strokeStyle = '#1c1411';
        ctx.lineWidth = 3;

        if (b.kind === 'qblock' && !b.used) {
            const qGrad = ctx.createLinearGradient(x, y, x, y + h);
            qGrad.addColorStop(0, '#fef08a');
            qGrad.addColorStop(0.5, '#f59e0b');
            qGrad.addColorStop(1, '#b45309');
            ctx.fillStyle = qGrad;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#451a03';
            [[x+7, y+7], [x+w-7, y+7], [x+7, y+h-7], [x+w-7, y+h-7]].forEach(([rx, ry]) => {
                ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, Math.PI * 2); ctx.fill();
            });

            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 4;
            ctx.font = '900 30px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const qy = y + h * 0.52 + Math.sin(frameCount * 0.12) * 2;
            ctx.strokeText('?', x + w * 0.5, qy);
            ctx.fillText('?', x + w * 0.5, qy);
        } else if (b.kind === 'qblock' && b.used) {
            ctx.fillStyle = '#786152';
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#2e231c';
            [[x+7, y+7], [x+w-7, y+7], [x+7, y+h-7], [x+w-7, y+h-7]].forEach(([rx, ry]) => {
                ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
            });
        } else if (b.kind === 'crate') {
            ctx.fillStyle = '#b4743e';
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#925729';
            ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
            ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
            ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(x + 7, y + 7); ctx.lineTo(x + w - 7, y + h - 7);
            ctx.moveTo(x + w - 7, y + 7); ctx.lineTo(x + 7, y + h - 7);
            ctx.stroke();
        } else {
            ctx.fillStyle = pal.brickBase;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5);
            ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h * 0.5);
            ctx.moveTo(x + w * 0.25, y + h * 0.5); ctx.lineTo(x + w * 0.25, y + h);
            ctx.moveTo(x + w * 0.75, y + h * 0.5); ctx.lineTo(x + w * 0.75, y + h);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(x + 3, y + 3, w - 6, 5);
        }
        ctx.restore();
    }

    function drawDecorProp(d) {
        if (d.kind === 'trash') {
            const x = d.x, y = d.y;
            ctx.save();
            ctx.fillStyle = '#7c8591'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(x, y - 46, 36, 46, 4); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
            for (let rx = x + 8; rx <= x + 28; rx += 10) {
                ctx.beginPath(); ctx.moveTo(rx, y - 40); ctx.lineTo(rx, y - 5); ctx.stroke();
            }
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(x - 3, y - 52, 42, 9, 4); ctx.fill(); ctx.stroke();
            ctx.fillRect(x + 12, y - 57, 12, 5); ctx.strokeRect(x + 12, y - 57, 12, 5);
            ctx.restore();
        }
    }

    function drawCheckpointAndGoal() {
        const cx = stage.checkpointX;
        ctx.save();
        ctx.fillStyle = '#27272a'; ctx.strokeStyle = '#120d12'; ctx.lineWidth = 2.5;
        ctx.fillRect(cx - 4, GROUND_Y - 110, 8, 110); ctx.strokeRect(cx - 4, GROUND_Y - 110, 8, 110);
        const lit = checkpointReached;
        if (lit) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.beginPath(); ctx.arc(cx, GROUND_Y - 100, 34, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = lit ? '#facc15' : '#7f1d1d';
        ctx.beginPath(); ctx.ellipse(cx, GROUND_Y - 100, 14, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 10px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(lit ? '済' : '中', cx, GROUND_Y - 96);
        ctx.restore();

        const gx = stage.goalX;
        const poleTop = GROUND_Y - 268;
        ctx.save();
        ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(gx - 22, GROUND_Y - 24, 44, 24, 4); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(gx - 5, poleTop, 10, 244); ctx.strokeRect(gx - 5, poleTop, 10, 244);

        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(gx, poleTop, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const fy = goalAnim ? goalAnim.flagY : (poleTop + 18);
        const wave = Math.sin(frameCount * 0.14) * 5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(gx + 5, fy);
        ctx.lineTo(gx + 82, fy + 16 + wave);
        ctx.lineTo(gx + 5, fy + 40);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('GOAL', gx + 12, fy + 25 + wave * 0.4);

        const tx = gx + 96;
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3;
        ctx.fillRect(tx - 48, GROUND_Y - 148, 16, 148); ctx.strokeRect(tx - 48, GROUND_Y - 148, 16, 148);
        ctx.fillRect(tx + 32, GROUND_Y - 148, 16, 148); ctx.strokeRect(tx + 32, GROUND_Y - 148, 16, 148);
        ctx.fillRect(tx - 64, GROUND_Y - 160, 128, 18); ctx.strokeRect(tx - 64, GROUND_Y - 160, 128, 18);
        ctx.fillRect(tx - 54, GROUND_Y - 126, 108, 12); ctx.strokeRect(tx - 54, GROUND_Y - 126, 108, 12);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(tx - 16, GROUND_Y - 156, 32, 34); ctx.strokeRect(tx - 16, GROUND_Y - 156, 32, 34);
        ctx.fillStyle = '#fde047'; ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('終', tx, GROUND_Y - 134);
        ctx.restore();
    }

    function drawPlayer() {
        const p = player;
        if (p.invulnTimer > 0 && Math.floor(p.invulnTimer / 3) % 2 === 0) return;

        const sp = p.spec;
        const cx = p.x + p.w * 0.5;
        const bottomY = p.y + p.h;
        const inAir = !p.grounded;
        const running = p.grounded && Math.abs(p.vx) > 0.35;
        const punching = p.punchTimer > 0;
        const hurtPose = p.invulnTimer > 62;
        const crouching = p.grounded && input.down && !running && !punching;

        ctx.save();

        // Star Power Rainbow-Gold Aura
        if (p.starTimer > 0) {
            const auraCol = `hsl(${(frameCount * 16) % 360}, 95%, 60%)`;
            ctx.save();
            ctx.globalAlpha = 0.44;
            ctx.fillStyle = auraCol;
            ctx.beginPath(); ctx.ellipse(cx, bottomY - 54, 44, 60, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Map minigame action state to authentic fighting-game fighter pose!
        let fState = 'idle';
        let atkType = null;
        let atkVar = null;
        let atkFrame = 0;
        if (hurtPose) {
            fState = 'hit';
        } else if (punching) {
            fState = 'attack';
            atkType = 'light';
            atkVar = 'light';
            atkFrame = Math.max(3, 12 - p.punchTimer);
        } else if (inAir) {
            fState = 'jump';
        } else if (running) {
            fState = 'walk';
        }

        // AIKI's signature eye-swell gag scales up when he takes damage!
        const aikiSwell = (sp.id === 'aiki') ? Math.min(4, (p.maxHp - p.hp) * 2) : 0;

        const rendered = MainCharVisuals.draw(ctx, sp.id, cx, bottomY, sp.targetHeight || 118, {
            facing: p.facing,
            state: fState,
            attackType: atkType,
            attackVariant: atkVar,
            attackFrame: atkFrame,
            animTime: running ? (p.walkPhase * 12) : frameCount,
            isGrounded: p.grounded,
            vx: p.vx,
            vy: p.vy,
            hp: Math.round((p.hp / p.maxHp) * 1000),
            maxHp: 1000,
            eyeSwellLevel: aikiSwell,
            isDashing: running && Math.abs(p.vx) > sp.maxSpeed * 0.88,
            dashDir: p.facing,
            scaleX: sp.scaleX || 1.16,
            scaleY: crouching ? 0.78 : 1.0,
            clipBottom: inAir,
            rimColor: 'rgba(255, 245, 215, 0.62)'
        });

        // Fallback if a char script wasn't present
        if (!rendered) {
            ctx.fillStyle = sp.punchColor || '#ef4444';
            ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 8); ctx.fill(); ctx.stroke();
        }

        // Crisp Punch Impact Slash overlay matching character's theme color
        if (punching && p.punchTimer > 3) {
            const fx = cx + p.facing * 38;
            const fy = bottomY - 58;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.scale(p.facing, 1);
            ctx.strokeStyle = sp.punchColor; ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.arc(6, 0, 18 + (11 - p.punchTimer) * 2.5, -0.95, 0.95);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(4, -10); ctx.lineTo(28, -14);
            ctx.moveTo(6, 0);   ctx.lineTo(34, 0);
            ctx.moveTo(4, 10);  ctx.lineTo(28, 14);
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }
    function drawEnemy(e) {
        const imgs = window.GRANNY_SPRITE_IMGS || {};
        ctx.save();

        // =====================================================================
        // 1. MUSHROOM GRANNY (キノコばぁ) — 100% PRESERVED EXACT ILLUSTRATION SPRITES!
        // =====================================================================
        if (e.kind === 'granny' || e.kind === 'granny_jumper') {
            const cx = e.x + e.w * 0.5;
            const by = e.y + e.h;
            ctx.translate(cx, by);

            if (e.state === 'squished') {
                ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.2;
                ctx.beginPath();
                for (let k = 0; k < 12; k++) {
                    const a = (k / 12) * Math.PI * 2;
                    const rr = (k % 2 === 0) ? 46 : 26;
                    if (k === 0) ctx.moveTo(Math.cos(a) * rr, -18 + Math.sin(a) * rr * 0.45);
                    else ctx.lineTo(Math.cos(a) * rr, -18 + Math.sin(a) * rr * 0.45);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();

                const sqImg = imgs.squished;
                if (sqImg && sqImg.complete && sqImg.naturalWidth > 0) {
                    const dw = 82;
                    const dh = dw * (sqImg.naturalHeight / sqImg.naturalWidth);
                    ctx.drawImage(sqImg, -dw * 0.5, -dh + 4, dw, dh);
                }
                for (let s = 0; s < 3; s++) {
                    const a = frameCount * 0.22 + s * (Math.PI * 2 / 3);
                    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.arc(Math.cos(a) * 26, -54 + Math.sin(a) * 7, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
                return;
            }

            if (e.state === 'flying') {
                ctx.translate(0, -e.h * 0.5);
                ctx.rotate(e.spinAngle);
                const flyImg = imgs.angry || imgs.walk;
                if (flyImg && flyImg.complete && flyImg.naturalWidth > 0) {
                    const dh = 70;
                    const dw = dh * (flyImg.naturalWidth / flyImg.naturalHeight);
                    ctx.drawImage(flyImg, -dw * 0.5, -dh * 0.5, dw, dh);
                }
                ctx.restore();
                return;
            }

            ctx.fillStyle = 'rgba(0,0,0,0.32)';
            ctx.beginPath(); ctx.ellipse(0, 1, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

            const waddle = Math.sin(frameCount * (e.angry ? 0.34 : 0.20) + e.x * 0.05);
            const bobY = Math.abs(waddle) * (e.angry ? 4.5 : 2.6);
            ctx.translate(0, -bobY);
            ctx.rotate(waddle * (e.angry ? 0.08 : 0.05));
            ctx.scale(e.facing > 0 ? -1 : 1, 1);

            const spImg = e.angry ? (imgs.angry || imgs.walk) : (imgs.walk || imgs.angry);
            if (spImg && spImg.complete && spImg.naturalWidth > 0) {
                const dh = e.angry ? 72 : 70;
                const dw = dh * (spImg.naturalWidth / spImg.naturalHeight);
                ctx.drawImage(spImg, -dw * 0.5, -dh + 3, dw, dh);
            } else {
                ctx.fillStyle = '#a855f7';
                ctx.fillRect(-20, -60, 40, 60);
            }

            if (e.angry && frameCount % 16 < 10) {
                ctx.scale(e.facing > 0 ? -1 : 1, 1);
                ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(e.facing * -22, -62, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
            return;
        }

        // =====================================================================
        // 2. MAIN-GAME CHARACTER ENEMIES (100% Authentic Fighting-Game Visuals!)
        // =====================================================================
        const cx = e.x + e.w * 0.5;
        const by = e.y + e.h;
        const flyingRot = (e.state === 'flying') ? e.spinAngle : 0;

        if (e.kind === 'kouramaru') {
            // 鉄壁の甲羅丸（本編ビジュアルそのまま・見やすく大幅サイズアップ！）
            const isSlide = (e.shellState === 'shell_slide');
            const isIdleShell = (e.shellState === 'shell_idle');
            const rendered = MainCharVisuals.draw(ctx, 'kouramaru', cx, by, isSlide || isIdleShell ? 82 : 108, {
                facing: e.facing,
                state: e.state === 'flying' ? 'hit' : (isSlide ? 'attack' : (isIdleShell ? 'hit' : 'walk')),
                attackType: isSlide ? 'heavy' : null,
                attackVariant: isSlide ? 'chainFwd' : null,
                attackFrame: isSlide ? ((frameCount % 14) + 4) : 0,
                animTime: frameCount,
                scaleX: isSlide || isIdleShell ? 1.24 : 1.18,
                scaleY: isIdleShell ? 0.72 : 1.0,
                rotation: flyingRot,
                clipBottom: e.state === 'flying' || isSlide
            });
            if (isIdleShell) {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3.5;
                ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.strokeText('蹴れ!', cx, e.y - 10);
                ctx.fillText('蹴れ!', cx, e.y - 10);
            }
            if (rendered) { ctx.restore(); return; }
        } else if (e.kind === 'pipegator') {
            // 土管から飛び出すマンホールジャック（本編ビジュアルそのまま・大迫力サイズ！）
            const rendered = MainCharVisuals.draw(ctx, 'manhole', cx, by + 20, 118, {
                facing: (player && player.x < e.x) ? -1 : 1,
                state: e.state === 'flying' ? 'hit' : 'attack',
                attackType: 'light',
                attackFrame: (frameCount % 12) + 3,
                animTime: frameCount,
                scaleX: 1.16,
                rotation: flyingRot,
                clipBottom: true,
                clipBottomPad: -4
            });
            if (rendered) { ctx.restore(); return; }
        } else if (e.kind === 'drone') {
            // 空中妨害：観測者・ゼータ00（本編ビジュアルそのまま・くっきりサイズ！）
            const rendered = MainCharVisuals.draw(ctx, 'zeta00', cx, by + 16, 108, {
                facing: e.facing,
                state: e.state === 'flying' ? 'hit' : 'idle',
                animTime: frameCount,
                isGrounded: false,
                scaleX: 1.14,
                rotation: flyingRot || Math.sin(frameCount * 0.1) * 0.08,
                clipBottom: true,
                clipBottomPad: -2
            });
            if (rendered) { ctx.restore(); return; }
        } else if (e.kind === 'cart') {
            // HP2耐久巡回敵：超巨大レジロボ・メガマート（本編ビジュアルそのまま・巨大サイズ！）
            const hurt = e.hurtFlash > 0;
            const rendered = MainCharVisuals.draw(ctx, 'megamart', cx, by, 134, {
                facing: e.facing,
                state: (e.state === 'flying' || hurt) ? 'hit' : 'walk',
                animTime: frameCount,
                hp: e.hp <= 1 ? 350 : 1000,
                maxHp: 1000,
                scaleX: 1.14,
                rotation: flyingRot,
                clipBottom: e.state === 'flying'
            });
            if (e.state === 'alive' && e.hp < 2) {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3.5;
                ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.strokeText('残りHP1!', cx, e.y - 24);
                ctx.fillText('残りHP1!', cx, e.y - 24);
            }
            if (rendered) { ctx.restore(); return; }
        } else if (e.kind === 'boss_maou') {
            // STAGE 1-3 ゴール番人ボス：魔王ラセツ（本編 drawMaou_body そのまま・大ボス迫力サイズ！）
            const flash = e.hurtTimer > 0 && Math.floor(e.hurtTimer / 3) % 2 === 0;
            const swinging = (e.vy < -2 || e.vy > 2);
            if (!flash) {
                const rendered = MainCharVisuals.draw(ctx, 'maou', cx, by, 170, {
                    facing: e.facing,
                    state: e.state === 'flying' ? 'ko' : (e.hurtTimer > 20 ? 'hit' : (swinging ? 'attack' : 'walk')),
                    attackType: swinging ? 'heavy' : null,
                    attackVariant: swinging ? 'heavy2' : null,
                    attackFrame: swinging ? 10 : 0,
                    animTime: frameCount,
                    vx: e.vx,
                    hp: Math.round((e.hp / e.maxHp) * 1000),
                    maxHp: 1000,
                    scaleX: 1.12,
                    rotation: flyingRot,
                    clipBottom: e.state === 'flying' || swinging
                });
                if (rendered) {
                    if (e.state === 'alive') {
                        ctx.fillStyle = 'rgba(0,0,0,0.78)';
                        ctx.fillRect(cx - 46, by - 184, 92, 11);
                        ctx.fillStyle = '#ef4444';
                        ctx.fillRect(cx - 44, by - 182, 88 * (e.hp / e.maxHp), 7);
                        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3.5;
                        ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                        ctx.strokeText('👹 ゴール番人・魔王ラセツ', cx, by - 192);
                        ctx.fillText('👹 ゴール番人・魔王ラセツ', cx, by - 192);
                    }
                    ctx.restore();
                    return;
                }
            } else {
                ctx.restore();
                return;
            }
        }

        // Generic safe fallback if an optional addon script was missing
        ctx.translate(cx, by);
        if (flyingRot) { ctx.translate(0, -e.h * 0.5); ctx.rotate(flyingRot); ctx.translate(0, e.h * 0.5); }
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-e.w * 0.5, -e.h, e.w, e.h, 8); ctx.fill(); ctx.stroke();
        ctx.restore();
    }
    function drawHUD() {
        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '900 22px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.lineWidth = 5; ctx.strokeStyle = '#140c10';
        const titleTxt = `${stage.code}   ${stage.name}`;
        ctx.strokeText(titleTxt, 20, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(titleTxt, 20, 14);

        const tCoins = stage.targetCoins || 20;
        const tTime = stage.targetTime || 100;
        const coinDone = coinsCollected >= tCoins;
        const timeOk = elapsedSeconds <= tTime;

        ctx.font = '900 19px "Noto Sans JP", sans-serif';
        const heartTxt = `❤️×${player.hp}`;
        ctx.strokeText(heartTxt, 20, 44);
        ctx.fillStyle = '#fb7185';
        ctx.fillText(heartTxt, 20, 44);

        const coinTxt = `🪙${coinsCollected}/${tCoins}`;
        ctx.strokeText(coinTxt, 102, 44);
        ctx.fillStyle = coinDone ? '#4ade80' : '#fde047';
        ctx.fillText(coinTxt, 102, 44);

        const liveCoinBp = coinsCollected * COIN_TO_BP_RATE;
        const bpTxt = `(+${liveCoinBp}BP)`;
        ctx.strokeText(bpTxt, 206, 44);
        ctx.fillStyle = '#fcd34d';
        ctx.fillText(bpTxt, 206, 44);

        ctx.textAlign = 'right';
        ctx.font = '900 15px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.strokeText(`目標 ${tTime}秒以内`, V_W - 146, 14);
        ctx.fillStyle = timeOk ? '#86efac' : '#fca5a5';
        ctx.fillText(`目標 ${tTime}秒以内`, V_W - 146, 14);

        ctx.strokeText('SCORE', V_W - 20, 14);
        ctx.fillStyle = '#e4e4e7';
        ctx.fillText('SCORE', V_W - 20, 14);

        ctx.font = '900 24px "Black Ops One", sans-serif';
        const timeStr = `${String(elapsedSeconds).padStart(3, '0')}s`;
        ctx.strokeText(timeStr, V_W - 146, 36);
        ctx.fillStyle = timeOk ? '#ffffff' : '#f87171';
        ctx.fillText(timeStr, V_W - 146, 36);

        const scoreStr = String(score).padStart(6, '0');
        ctx.strokeText(scoreStr, V_W - 20, 36);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(scoreStr, V_W - 20, 36);

        const barW = 240, barH = 8, barX = (V_W - barW) * 0.5, barY = V_H - 18;
        const pct = Math.max(0, Math.min(1, player.x / stage.goalX));
        ctx.fillStyle = 'rgba(15, 10, 20, 0.72)';
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.roundRect(barX + 1, barY + 1, Math.max(4, (barW - 2) * pct), barH - 2, 3); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(barX + barW * pct, barY + barH * 0.5, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function render() {
        const pal = PALETTES[(stage && stage.theme) || 'sunset'];
        ctx.save();
        drawBackdrop(pal);

        if (!stage || !player) {
            ctx.restore();
            return;
        }

        let sx = 0, sy = 0;
        if (shakeTime > 0) {
            sx = (Math.random() * 2 - 1) * shakeMag;
            sy = (Math.random() * 2 - 1) * shakeMag;
        }

        ctx.save();
        ctx.translate(-Math.round(cameraX) + sx, sy);

        for (let i = 0; i < stage.decor.length; i++) {
            const d = stage.decor[i];
            if (d.x < cameraX - 80 || d.x > cameraX + V_W + 80) continue;
            drawDecorProp(d);
        }

        for (let i = 0; i < stage.enemies.length; i++) {
            const e = stage.enemies[i];
            if (e.kind === 'pipegator' && e.state === 'alive') drawEnemy(e);
        }

        for (let i = 0; i < stage.solids.length; i++) {
            const b = stage.solids[i];
            if (b.broken) continue;
            if (b.x + b.w < cameraX - 60 || b.x > cameraX + V_W + 60) continue;
            if (b.kind === 'ground' || b.kind === 'ledge') drawBrickGround(b, pal);
            else if (b.kind === 'pipe') drawPipe(b);
            else drawFloatingBlock(b, pal);
        }

        for (let i = 0; i < stage.moving.length; i++) {
            const m = stage.moving[i];
            ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(m.x + 8, m.y + 4, m.w - 16, 5);
        }

        drawCheckpointAndGoal();

        const coinW = Math.max(4, Math.abs(Math.cos(frameCount * 0.1)) * 13);
        for (let i = 0; i < stage.coins.length; i++) {
            const c = stage.coins[i];
            if (c.taken || c.x < cameraX - 30 || c.x > cameraX + V_W + 30) continue;
            ctx.save();
            ctx.translate(c.x, c.y + Math.sin(frameCount * 0.09 + c.x * 0.02) * 3);
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(0, 0, coinW, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (coinW > 6) {
                ctx.fillStyle = '#fef9c3';
                ctx.fillRect(-2, -7, 4, 14);
            }
            ctx.restore();
        }

        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            ctx.save();
            ctx.translate(it.x + 14, it.y + 14);
            if (it.kind === 'coin_pop' || it.kind === 'dropped_coin') {
                if (it.kind === 'dropped_coin' && it.life < 65 && Math.floor(it.life / 4) % 2 === 0) {
                    ctx.restore(); continue;
                }
                const cwD = it.kind === 'dropped_coin' ? Math.max(4, Math.abs(Math.cos(frameCount * 0.25 + i)) * 12) : 12;
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, 0, cwD, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (cwD > 5) { ctx.fillStyle = '#fef9c3'; ctx.fillRect(-2, -6, 4, 12); }
            } else if (it.kind === 'heart') {
                ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🍖', 0, 0);
            } else if (it.kind === 'star') {
                ctx.rotate(frameCount * 0.16);
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 2.5;
                ctx.beginPath();
                for (let k = 0; k < 10; k++) {
                    const a = (k / 10) * Math.PI * 2 - Math.PI * 0.5;
                    const rr = (k % 2 === 0) ? 16 : 7;
                    if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        }

        for (let i = 0; i < stage.enemies.length; i++) {
            const e = stage.enemies[i];
            if (e.kind === 'pipegator' && e.state === 'alive') continue;
            if (e.x < cameraX - 120 || e.x > cameraX + V_W + 120) continue;
            drawEnemy(e);
        }

        for (let i = 0; i < shockwaves.length; i++) {
            const sw = shockwaves[i];
            ctx.save();
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(sw.x, sw.y, 14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        drawPlayer();

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            if (p.kind === 'brick') {
                ctx.strokeStyle = '#1c1411'; ctx.lineWidth = 1.5;
                ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size * 0.75);
                ctx.strokeRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size * 0.75);
            } else {
                ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        for (let i = 0; i < popups.length; i++) {
            const pop = popups[i];
            ctx.save();
            ctx.globalAlpha = Math.min(1, pop.life / 14);
            ctx.translate(pop.x, pop.y);
            ctx.scale(pop.scale, pop.scale);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '900 24px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.lineWidth = 6; ctx.strokeStyle = '#140c10';
            ctx.strokeText(pop.text, 0, 0);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, 0, 0);
            if (pop.sub) {
                ctx.font = '900 15px "Noto Sans JP", sans-serif';
                ctx.lineWidth = 4;
                ctx.strokeText(pop.sub, 0, 20);
                ctx.fillStyle = '#fef08a';
                ctx.fillText(pop.sub, 0, 20);
            }
            ctx.restore();
        }

        ctx.restore();
        drawHUD();
        ctx.restore();
    }

    // =========================================================================
    // 10. UI CONTROLS & MAIN LOOP
    // =========================================================================
    function refreshRunnerPortraits() {
        MainCharVisuals.drawMenuPortrait('portrait-ryuji', 'ryuji');
    }

    function refreshTitleCards() {
        refreshRunnerPortraits();
        document.querySelectorAll('#char-choice-grid .choice-btn').forEach((btn) => {
            btn.classList.toggle('selected', btn.dataset.char === selectedRunnerId);
        });
        const crownCnt = (mgSave.crownCleared || []).filter(Boolean).length;
        const bannerEl = document.getElementById('kinoko-unlock-banner');
        if (bannerEl) {
            if (isKinokoUnlockedInMg()) {
                bannerEl.textContent = '🎉 👑 3/3 完全制覇済！本編に『キノコばぁ(No.75)』解放中！（1🪙＝10BP）';
                bannerEl.style.color = '#86efac';
            } else {
                bannerEl.textContent = `👑 キノコばぁ本編解放チャレンジ：${crownCnt}/3 達成（全3ステージ条件クリアで解放 ／ 1🪙＝10BP）`;
                bannerEl.style.color = '#fde68a';
            }
        }
        document.querySelectorAll('#stage-choice-grid .choice-btn').forEach((btn) => {
            const si = Number(btn.dataset.stage);
            const ch = STAGE_CHALLENGES[si] || { targetCoins: 20, targetTime: 100 };
            btn.classList.toggle('selected', si === currentStageIdx);
            const sub = document.getElementById(`stage-clear-${si}`);
            if (sub) {
                if (mgSave.crownCleared && mgSave.crownCleared[si]) {
                    sub.textContent = `👑条件達成! (🪙${ch.targetCoins}+ / ${ch.targetTime}秒以内)`;
                    sub.style.color = '#86efac';
                } else if (mgSave.cleared[si]) {
                    sub.textContent = `⭐クリア済 目標:🪙${ch.targetCoins}+ & ${ch.targetTime}秒`;
                    sub.style.color = '#fde047';
                } else {
                    sub.textContent = `目標:🪙${ch.targetCoins}枚+ & ${ch.targetTime}秒以内`;
                    sub.style.color = '#d4d4d8';
                }
            }
        });
    }

    window.selectRunner = function() {
        selectedRunnerId = 'ryuji';
        refreshTitleCards();
    };

    window.selectStage = function(idx) {
        currentStageIdx = Math.max(0, Math.min(2, idx));
        refreshTitleCards();
    };

    window.startSelectedStage = function() {
        initStage(currentStageIdx, false);
    };

    window.retryCurrentStage = function() {
        initStage(currentStageIdx, false);
    };

    window.handleResultPrimary = function() {
        const action = document.getElementById('res-primary-btn').dataset.action;
        if (action === 'main') { goBackToMainGame(); return; }
        if (action === 'next') initStage(Math.min(2, currentStageIdx + 1), false);
        else if (action === 'first') initStage(0, false);
        else if (action === 'checkpoint') initStage(currentStageIdx, true);
        else initStage(currentStageIdx, false);
    };

    window.openMinigameTitle = function() {
        gamePhase = 'title';
        audio.stopBgm();
        refreshTitleCards();
        document.getElementById('result-overlay').classList.add('hidden');
        document.getElementById('title-overlay').classList.remove('hidden');
    };

    window.toggleMinigameBgm = function() {
        const on = audio.toggleBgm();
        const btn = document.getElementById('btn-toggle-bgm');
        if (btn) btn.textContent = on ? '🎵 BGM ON' : '🔇 BGM OFF';
    };

    window.toggleTouchPad = function() {
        const pad = document.getElementById('touch-controls');
        if (!pad) return;
        const cur = pad.classList.contains('hidden-pad') ? 'off' : (pad.classList.contains('pad-bold') ? 'bold' : 'thin');
        const next = cur === 'thin' ? 'bold' : (cur === 'bold' ? 'off' : 'thin');
        if (typeof window.__mgApplyPadMode === 'function') window.__mgApplyPadMode(next);
    };

    window.goBackToHub = function() {
        audio.stopBgm();
        window.location.href = '../hub.html';
    };

    window.goBackToMainGame = function() {
        audio.stopBgm();
        window.location.href = '../../index.html';
    };

    const faceEl = document.getElementById('title-granny-face');
    if (faceEl && window.GRANNY_SPRITE_DATA && window.GRANNY_SPRITE_DATA.face) {
        faceEl.src = window.GRANNY_SPRITE_DATA.face;
    }
    stage = buildStageData(0);
    player = createPlayer(140, GROUND_Y - 94);
    refreshTitleCards();

    let lastTime = performance.now();
    let acc = 0;
    const STEP_MS = 1000 / 60;

    function loop(now) {
        const dt = Math.min(50, Math.max(0, now - lastTime));
        lastTime = now;
        acc += dt;
        while (acc >= STEP_MS) {
            stepGame();
            acc -= STEP_MS;
        }
        render();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
