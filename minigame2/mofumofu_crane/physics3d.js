// ============================================================================
// 路地裏UFOキャッチャー!! 3D — 6機種対応3D物理エンジン (v5)
// ・Three.jsアーム描画と完全一致する爪先座標計算（すり抜けゼロ！）
// ・橋渡し：箱へのめり込み防止＋3〜5手かける本格角掛け＆押し込み物理
// ・Dリング：全景品リング付きBOX統一＋リング穴貫通→物理ロック牽引（すり抜けゼロ！）
// ・キノコ婆逃走キャッチ：12体うじゃうじゃ大群AI！
// ============================================================================
(function () {
    'use strict';

    const D = window.MC_DATA;
    const C = D.CAB;

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function pickWeightedPrize(machine, luckMult, forcedRarities) {
        const wMap = Object.assign({}, forcedRarities || machine.poolRarities);
        if (!forcedRarities && luckMult && luckMult > 1) {
            wMap.SR = (wMap.SR || 0) * Math.pow(luckMult, 0.75);
            wMap.SSR = (wMap.SSR || 0) * luckMult;
        }
        const keys = Object.keys(wMap);
        const total = keys.reduce((a, k) => a + (wMap[k] || 0), 0) || 1;
        let r = Math.random() * total;
        let rar = keys[0];
        for (let i = 0; i < keys.length; i++) {
            r -= (wMap[keys[i]] || 0);
            if (r <= 0) { rar = keys[i]; break; }
        }
        let pool = D.PRIZES.filter((p) => p.rarity === rar);
        if (!forcedRarities && (machine.mode === 'bridge' || machine.mode === 'ring')) {
            const boxes = pool.filter((p) => p.shape === 'box');
            if (boxes.length) pool = boxes;
        }
        if (!pool.length) pool = D.PRIZES;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    let nextPrizeUid = 1;

    function makePrizeBody(def, x, y, z, opts) {
        const o = opts || {};
        const isBox = !!o.forceBox || (def.shape === 'box');
        const bw = o.boxW || (def.w || 1.22);
        const bh = o.boxH || (def.h || 0.72);
        const bd = o.boxD || (def.d || 1.56);
        const hw = isBox ? (bw * 0.5) : (def.r || 0.56);
        const hh = isBox ? (bh * 0.5) : (def.r || 0.56);
        const hd = isBox ? (bd * 0.5) : (def.r || 0.56);
        const level = !!o.levelStart;
        return {
            uid: nextPrizeUid++,
            def,
            isBox,
            forceBox: !!o.forceBox,
            hasRing: !!o.hasRing,
            x, y, z,
            vx: 0, vy: 0, vz: 0,
            rx: level ? 0 : (isBox ? (Math.random() - 0.5) * 0.03 : (Math.random() - 0.5) * 0.28),
            ry: level ? 0 : (isBox ? (Math.random() - 0.5) * 0.05 : (Math.random() - 0.5) * 0.70),
            rz: level ? 0 : (isBox ? (Math.random() - 0.5) * 0.03 : (Math.random() - 0.5) * 0.25),
            vrx: 0, vry: 0, vrz: 0,
            r: def.r || 0.56,
            hw, hh, hd,
            mass: def.mass || 1.25,
            captured: false,
            grabbed: false,
            slipTimer: 0,
            sleeping: level,
            sleepT: 0,
            rattleTimer: 0,
            ringFalling: false
        };
    }

    function getRingWorldPos(p) {
        // Exact 3D rotated ring center (local offset: y=+0.02, z=p.hd+0.36 rotated by p.rx around X!)
        const ly = 0.02;
        const lz = p.hd + 0.36;
        const c = Math.cos(p.rx || 0), s = Math.sin(p.rx || 0);
        return {
            x: p.x,
            y: p.y + (ly * c - lz * s),
            z: p.z + (ly * s + lz * c),
            innerR: 0.32,
            outerR: 0.40
        };
    }

    // =========================================================================
    // 12-Kinokobaa Swarm Builder (`mode === 'kinoko'` — うじゃうじゃ大群!!)
    // =========================================================================
    function spawnSingleKinoko(world, spec) {
        const safeX = C.chuteMaxX + 0.85;
        const safeZ = C.chuteMinZ - 0.85;
        let sx = spec.x, sz = spec.z;
        if (sx === undefined || sz === undefined) {
            for (let t = 0; t < 16; t++) {
                sx = -2.85 + Math.random() * 5.8;
                sz = -1.95 + Math.random() * 3.8;
                if (!(sx < safeX && sz > safeZ)) break;
            }
            if (sx < safeX && sz > safeZ) { sx = 0.4 + Math.random() * 2.5; sz = -1.6 + Math.random() * 3.0; }
        }
        return {
            uid: nextPrizeUid++,
            variant: spec.variant,
            label: spec.label,
            isGold: !!spec.isGold,
            scale: spec.scale,
            def: spec.prizeDef,
            r: 0.44 * spec.scale,
            x: sx, y: 0.56 * spec.scale, z: sz,
            vx: 0, vy: 0, vz: 0,
            dirX: Math.cos(Math.random() * 6.28),
            dirZ: Math.sin(Math.random() * 6.28),
            spd: spec.spd,
            facing: Math.random() < 0.5 ? 1 : -1,
            state: 'run', // 'run' | 'pause' | 'grabbed' | 'falling' | 'captured'
            aiTimer: 0.35 + Math.random() * 0.9,
            panicTimer: 0,
            speech: '',
            speechTimer: 0,
            hopPhase: Math.random() * 6.28,
            slipTimer: 0,
            wrigglePhase: 0
        };
    }

    function buildRunningKinokos(world) {
        const m = world.machine;
        const luck = world.mods ? world.mods.luckMult : 1.0;
        const kDef = D.PRIZES.find((p) => p.id === 'p_kinokobaa') || pickWeightedPrize(m, luck, { R: 1 });
        world.kinokos = [];

        // 12 Kinokobaa swarming everywhere!
        // 6 normal + 3 fast angry + 2 zippy mini + 1 gleaming Golden Kinokobaa!
        for (let i = 0; i < 6; i++) {
            world.kinokos.push(spawnSingleKinoko(world, {
                variant: 'normal', label: 'キノコばぁ', isGold: false, scale: 0.88, spd: 1.45 + Math.random() * 0.35,
                prizeDef: (i < 3) ? kDef : pickWeightedPrize(m, luck, { R: 0.7, N: 0.3 })
            }));
        }
        for (let i = 0; i < 3; i++) {
            world.kinokos.push(spawnSingleKinoko(world, {
                variant: 'turbo', label: '激おこキノコばぁ', isGold: false, scale: 0.92, spd: 2.05 + Math.random() * 0.35,
                prizeDef: pickWeightedPrize(m, luck, { SR: 0.72, R: 0.28 })
            }));
        }
        for (let i = 0; i < 2; i++) {
            world.kinokos.push(spawnSingleKinoko(world, {
                variant: 'mini', label: 'ミニキノコばぁ', isGold: false, scale: 0.72, spd: 2.25 + Math.random() * 0.35,
                prizeDef: pickWeightedPrize(m, luck, { R: 0.55, SR: 0.45 })
            }));
        }
        world.kinokos.push(spawnSingleKinoko(world, {
            variant: 'gold', label: '✨黄金キノコばぁ', isGold: true, scale: 1.04, spd: 1.95,
            prizeDef: pickWeightedPrize(m, luck, { SSR: 0.62, SR: 0.38 })
        }));
    }

    function buildTakoyakiState(world) {
        const m = world.machine;
        const luck = world.mods ? world.mods.luckMult : 1.0;
        const holes = [];
        const step = 0.72;
        const startX = C.takoGrillX - step * 1.5;
        const startZ = C.takoGrillZ - step * 1.5;
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                holes.push({
                    idx: row * 4 + col,
                    x: startX + col * step,
                    y: C.takoGrillY,
                    z: startZ + row * step,
                    isAtari: false,
                    filled: false
                });
            }
        }
        const innerIndices = [5, 6, 9, 10];
        const outerIndices = [0, 1, 2, 3, 4, 7, 8, 11, 12, 13, 14, 15];
        holes[innerIndices[Math.floor(Math.random() * innerIndices.length)]].isAtari = true;
        holes[outerIndices[Math.floor(Math.random() * outerIndices.length)]].isAtari = true;

        const balls = [];
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
            const rad = Math.random() * (C.takoBowlR - 0.32);
            balls.push({
                uid: nextPrizeUid++,
                x: C.takoBowlX + Math.cos(ang) * rad,
                y: 0.45 + Math.floor(i / 6) * 0.42,
                z: C.takoBowlZ + Math.sin(ang) * rad,
                vx: 0, vy: 0, vz: 0,
                r: 0.22,
                isOrange: (i % 4 === 0),
                state: 'bowl',
                lodgedHoleIdx: -1
            });
        }

        const displayDef = pickWeightedPrize(m, luck * 1.35);
        world.takoyaki = { holes, balls, displayDef, wonTrigger: false };
        world._forceRebuildMesh = true;
    }

    function populateMachine(world) {
        const m = world.machine;
        const luck = world.mods ? world.mods.luckMult : 1.0;
        world.prizes = [];
        world.bars = [];
        world.takoyaki = null;
        world.kinokos = [];

        if (m.mode === 'takoyaki') {
            buildTakoyakiState(world);
            for (let s = 0; s < 40; s++) stepTakoyakiBalls(world, 1 / 60, true);
            return;
        }

        if (m.mode === 'kinoko') {
            buildRunningKinokos(world);
            return;
        }

        if (m.mode === 'bridge') {
            world.bars = [
                { z: -C.barZ, y: C.barY, r: C.barR },
                { z:  C.barZ, y: C.barY, r: C.barR }
            ];
            // ALL 3 Bridge prizes are 100% Collector's Boxes resting PERFECTLY LEVEL (`rx=0, z=0`)!
            [-2.05, 0.0, 2.05].forEach((bx, idx) => {
                const def = pickWeightedPrize(m, luck * (idx === 1 ? 1.35 : 1.0));
                const hh = 0.36;
                const restY = C.barY + C.barR + hh;
                world.prizes.push(makePrizeBody(def, bx, restY, 0.0, { forceBox: true, levelStart: true }));
            });
            return;
        }

        if (m.mode === 'ring') {
            // ALL 3 Ring prizes are 100% Collector's Boxes WITH protruding D-Rings (ZERO ringless statues!)
            [-2.05, 0.0, 2.05].forEach((bx, idx) => {
                const def = pickWeightedPrize(m, luck * (idx === 1 ? 1.4 : 1.0));
                const bh = 0.68;
                const restY = C.ringShelfY + bh * 0.5;
                world.prizes.push(makePrizeBody(def, bx, restY, C.ringStartZ, { forceBox: true, hasRing: true, levelStart: true, boxW: 1.24, boxH: bh, boxD: 1.40 }));
            });
            return;
        }

        // Pile / VIP
        const count = m.id === 'vip' ? 11 : 15;
        for (let i = 0; i < count; i++) {
            const def = pickWeightedPrize(m, luck);
            let px, pz;
            for (let tries = 0; tries < 10; tries++) {
                px = -2.8 + Math.random() * 5.7;
                pz = -1.85 + Math.random() * 3.7;
                if (!(px < C.chuteMaxX + 0.55 && pz > C.chuteMinZ - 0.55)) break;
            }
            if (px < C.chuteMaxX + 0.55 && pz > C.chuteMinZ - 0.55) px = 0.2 + Math.random() * 2.6;
            const py = 0.62 + Math.floor(i / 5) * 0.96 + Math.random() * 0.25;
            world.prizes.push(makePrizeBody(def, px, py, pz, {}));
        }

        for (let s = 0; s < 55; s++) stepPrizesPhysics(world, 1 / 60, true);
    }

    function createWorld(machine, mods, callbacks) {
        const homeX = machine.mode === 'takoyaki' ? C.takoGrillX : -2.40;
        const homeZ = machine.mode === 'takoyaki' ? C.takoGrillZ : 1.40;
        const world = {
            machine,
            mods: mods || D.getCraneMods(),
            callbacks: callbacks || {},
            time: 0,
            frameIdx: 0,
            prizes: [],
            bars: [],
            takoyaki: null,
            kinokos: [],
            confetti: [],

            crane: {
                state: 'ready',
                x: homeX,
                y: C.railY - 0.72,
                z: homeZ,
                homeX, homeZ,
                minX: C.minX + 0.34,
                maxX: C.maxX - 0.34,
                minZ: C.minZ + 0.34,
                maxZ: C.maxZ - 0.34,
                minY: C.railY - 0.72,
                openRatio: 0.15,
                minCloseOpenRatio: 0.10, // Dynamic clamp so prongs NEVER clip inside solid boxes/rings!
                swingX: 0, swingZ: 0,
                swingVx: 0, swingVz: 0,
                stateTimer: 0,
                grabbedPrize: null,
                grabbedKinoko: null,
                grabbedBalls: [],
                grabOffX: 0, grabOffY: 0, grabOffZ: 0,
                ringHook: null,       // { prize, prongIdx, pulled, targetPull, hookY, active }
                bridgeTug: null,      // { prize, offZ, isPushIn, applied }
                stopRequested: false,
                assistActive: false,
                moveX: 0, moveZ: 0
            },

            playActive: false,
            wonThisTurn: [],
            missesInRow: 0,
            winStreak: 0,
            mofuMood: 'cute',
            mofuSpeech: 'いらっしゃいませ〜🎀 後ろのボクをタップしても喋るモフよ♪',
            mofuSpeechTimer: 4.5,
            mofuPokeBounce: 0,
            _forceRebuildMesh: false
        };

        populateMachine(world);
        return world;
    }

    // =========================================================================
    // EXACT Three.js Claw Tip Kinematics (v6: Wide Open -> Tight Snap Close!)
    // 2-prong claw opens LEFT & RIGHT (±X) like real Japanese UFO Catchers!
    // =========================================================================
    function getClawTips3D(crane, machine, mods) {
        const openAng = -0.36 + crane.openRatio * 1.10;
        const c = Math.cos(openAng), s = Math.sin(openAng);
        // Matches renderer3d.js: pivot=(0.26, -0.14, 0), tip local=(0.02, -0.98, 0), Rz(openAng)
        const radial = 0.26 + (0.02 * c - (-0.98) * s);
        const yOff   = -0.14 + (0.02 * s + (-0.98) * c);
        const dropH  = -yOff;

        const cx = crane.x + Math.sin(crane.swingX) * dropH;
        const cz = crane.z + Math.sin(crane.swingZ) * dropH;
        const tipY = crane.y + yOff;
        const prongs = (machine && machine.clawProngs === 2) ? 2 : 3;

        const tips = [];
        if (prongs === 2) {
            // LEFT (-X) and RIGHT (+X) prongs! Both share exact Z = cz!
            tips.push({ x: cx - radial, y: tipY, z: cz, dx: -1, dz: 0 });
            tips.push({ x: cx + radial, y: tipY, z: cz, dx:  1, dz: 0 });
        } else {
            for (let k = 0; k < 3; k++) {
                const a = (k / 3) * Math.PI * 2 + Math.PI * 0.16;
                tips.push({
                    x: cx + Math.cos(a) * radial,
                    y: tipY,
                    z: cz + Math.sin(a) * radial,
                    dx: Math.cos(a),
                    dz: Math.sin(a)
                });
            }
        }
        return { center: { x: cx, y: tipY + 0.14, z: cz }, tips, spread: radial, yOff };
    }

    // Only stop descent on top of a box if dome OR a prong tip squarely hits the solid top face (NOT straddling past the sides!)
    function findDescendBoxCollision(world, clawInfo) {
        const prizes = world.prizes;
        const cr = world.crane;
        for (let i = 0; i < prizes.length; i++) {
            const p = prizes[i];
            if (p.captured || p.grabbed) continue;
            const topY = p.y + p.hh;
            const botY = p.y - p.hh;

            // Dome hitting box top (only when crane body itself drops onto box!)
            if (Math.abs(cr.x - p.x) < p.hw + 0.18 && Math.abs(cr.z - p.z) < p.hd + 0.18 && (cr.y - 0.24) <= topY + 0.04) {
                return { prize: p, hitType: 'dome', tip: null };
            }
            // A prong tip squarely landing ON TOP of the box surface (for Push-In `押し込み` or blocking on Ring!)
            for (let k = 0; k < clawInfo.tips.length; k++) {
                const tp = clawInfo.tips[k];
                if (Math.abs(tp.x - p.x) < p.hw - 0.04 && Math.abs(tp.z - p.z) < p.hd - 0.04 && tp.y <= topY + 0.05 && tp.y >= botY) {
                    return { prize: p, hitType: 'tip', tip: tp };
                }
            }
        }
        return null;
    }

    // Compute realistic closing stop along ±X so prongs visibly close INWARD and hug the outside of the box (never stuck wide open!)
    function computeMinOpenRatioAgainstBoxes(world, crane, machine) {
        if (machine.clawProngs !== 2) return 0.08;
        let minOpen = 0.08;
        // Check if claw tips are at box height AND straddling a box along X
        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            if (p.captured || p.grabbed) continue;
            if (Math.abs(crane.z - p.z) > p.hd + 0.14) continue;
            const dxCenter = Math.abs(crane.x - p.x);
            if (dxCenter > p.hw + 0.75) continue;

            // Check tip height at mid-close
            const tipYMid = crane.y - 1.06;
            if (tipYMid > p.y + p.hh + 0.08 || tipYMid < p.y - p.hh - 0.18) continue;

            // If crane center is straddling the box (`dxCenter < p.hw * 0.72`), stop prongs right on the box's outer X walls!
            if (dxCenter < p.hw * 0.72) {
                const neededRadial = Math.max(0.24, p.hw - dxCenter + 0.04);
                // Invert `radial = 0.26 + 0.98*sin(-0.36 + o*1.10)` smoothly
                const sinVal = clamp((neededRadial - 0.26) / 0.98, -0.35, 0.75);
                const estOpen = clamp((Math.asin(sinVal) + 0.36) / 1.10, 0.12, 0.64);
                if (estOpen > minOpen) minOpen = estOpen;
            }
        }
        return clamp(minOpen, 0.08, 0.64);
    }

    function collideBoxWithBarYZ(b, bz, by, br, fric) {
        const c = Math.cos(-b.rx), s = Math.sin(-b.rx);
        const dz0 = bz - b.z, dy0 = by - b.y;
        const lz = dz0 * c - dy0 * s;
        const ly = dz0 * s + dy0 * c;
        const clz = clamp(lz, -b.hd, b.hd);
        const cly = clamp(ly, -b.hh, b.hh);
        const dz = lz - clz, dy = ly - cly;
        const d2 = dz * dz + dy * dy;
        if (d2 >= br * br) return false;

        let nzL, nyL, pen;
        if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            nzL = dz / d; nyL = dy / d; pen = br - d;
        } else {
            const oz = b.hd - Math.abs(lz), oy = b.hh - Math.abs(ly);
            if (oz < oy) { nzL = lz >= 0 ? 1 : -1; nyL = 0; pen = oz + br; }
            else { nzL = 0; nyL = ly >= 0 ? 1 : -1; pen = oy + br; }
        }
        const cw = Math.cos(b.rx), sw = Math.sin(b.rx);
        const nz = nzL * cw - nyL * sw;
        const ny = nzL * sw + nyL * cw;
        const ctZ = b.z + (clz * cw - cly * sw);
        const ctY = b.y + (clz * sw + cly * cw);

        b.z -= nz * pen;
        b.y -= ny * pen;

        const rz = ctZ - b.z, ry = ctY - b.y;
        const vcz = b.vz - b.vrx * ry;
        const vcy = b.vy + b.vrx * rz;
        const vn = vcz * nz + vcy * ny;
        if (vn > 0) {
            const invM = 1 / b.mass;
            const invI = 1 / (b.mass * (b.hd * b.hd + b.hh * b.hh) * 0.42);
            const rcn = rz * ny - ry * nz;
            const den = invM + rcn * rcn * invI;
            const j = 1.02 * vn / den;
            b.vz -= nz * j * invM;
            b.vy -= ny * j * invM;
            b.vrx -= rcn * j * invI;

            const tz = -ny, ty = nz;
            const vt = vcz * tz + vcy * ty;
            if (Math.abs(vt) > 0.04) {
                const jt = clamp(vt / den, -j * fric, j * fric);
                b.vz -= tz * jt * invM;
                b.vy -= ty * jt * invM;
                b.vrx -= (rz * ty - ry * tz) * jt * invI;
            }
        }
        return true;
    }

    // =========================================================================
    // 12-Kinokobaa Swarm AI & Falling Physics (`mode === 'kinoko'`)
    // =========================================================================
    function stepRunningKinokos(world, dt) {
        const list = world.kinokos || [];
        const cr = world.crane;
        const G = 14.0;

        for (let i = list.length - 1; i >= 0; i--) {
            const k = list[i];
            if (k.speechTimer > 0) k.speechTimer = Math.max(0, k.speechTimer - dt);
            if (k.panicTimer > 0) k.panicTimer = Math.max(0, k.panicTimer - dt);

            if (k.state === 'grabbed') {
                k.wrigglePhase += dt * 26;
                continue;
            }

            if (k.state === 'falling') {
                k.vy -= G * dt;
                k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
                k.vx *= Math.pow(0.86, dt * 60 / 60);
                k.vz *= Math.pow(0.86, dt * 60 / 60);

                if (k.x - k.r < C.minX) { k.x = C.minX + k.r; k.vx = Math.abs(k.vx) * 0.3; }
                if (k.x + k.r > C.maxX) { k.x = C.maxX - k.r; k.vx = -Math.abs(k.vx) * 0.3; }
                if (k.z - k.r < C.minZ) { k.z = C.minZ + k.r; k.vz = Math.abs(k.vz) * 0.3; }
                if (k.z + k.r > C.maxZ) { k.z = C.maxZ - k.r; k.vz = -Math.abs(k.vz) * 0.3; }

                const inChute = (k.x < C.chuteMaxX && k.z > C.chuteMinZ);
                if (!inChute && k.y <= 0.56 * k.scale) {
                    k.y = 0.56 * k.scale;
                    k.vx = k.vy = k.vz = 0;
                    k.state = 'run';
                    k.panicTimer = 1.1;
                    k.speech = '捕まるかいっ!!💢';
                    k.speechTimer = 1.5;
                    if (window.MC_AUDIO) window.MC_AUDIO.playBump(false);
                } else if (inChute && k.y < -0.25) {
                    k.state = 'captured';
                    world.wonThisTurn.push(k.def);
                    list.splice(i, 1);
                    spawnConfetti3D(world, k.x, 0.5, k.z, 32);
                    if (world.callbacks.onPrizeCaptured) world.callbacks.onPrizeCaptured(k.def);
                }
                continue;
            }

            const floorY = 0.56 * k.scale;
            k.y = floorY;
            k.aiTimer -= dt;

            const dClaw = Math.hypot(k.x - cr.x, k.z - cr.z);
            const clawDanger = (cr.state === 'descending' || (cr.state === 'moving' && dClaw < 1.05)) && dClaw < 1.55;

            if (clawDanger && k.panicTimer <= 0) {
                const ang = Math.atan2(k.z - cr.z, k.x - cr.x) + (Math.random() - 0.5) * 0.8;
                k.dirX = Math.cos(ang); k.dirZ = Math.sin(ang);
                k.state = 'run';
                k.panicTimer = 0.72;
                k.aiTimer = 0.65;
                if (Math.random() < 0.55 || k.isGold) {
                    k.speech = k.isGold ? '金は渡さん!!✨' : (Math.random() < 0.5 ? 'なんでなん!?💢' : 'うわぁ逃げるで!!');
                    k.speechTimer = 1.1;
                }
            } else if (k.aiTimer <= 0) {
                if (k.state === 'run' && Math.random() < 0.24) {
                    k.state = 'pause';
                    k.aiTimer = 0.38 + Math.random() * 0.32;
                } else {
                    k.state = 'run';
                    const a = Math.random() * Math.PI * 2;
                    k.dirX = Math.cos(a); k.dirZ = Math.sin(a);
                    k.aiTimer = 0.65 + Math.random() * 1.1;
                }
            }

            if (k.state === 'run') {
                const dodgeMult = (k.panicTimer > 0) ? (cr.assistActive ? 0.82 : 1.24) : 1.0;
                const spd = k.spd * dodgeMult;
                k.x += k.dirX * spd * dt;
                k.z += k.dirZ * spd * dt;
                k.hopPhase += dt * (11.5 * dodgeMult);
                if (Math.abs(k.dirX) > 0.08) k.facing = k.dirX >= 0 ? 1 : -1;

                if (k.x < C.minX + k.r + 0.08) { k.x = C.minX + k.r + 0.08; k.dirX = Math.abs(k.dirX); }
                if (k.x > C.maxX - k.r - 0.08) { k.x = C.maxX - k.r - 0.08; k.dirX = -Math.abs(k.dirX); }
                if (k.z < C.minZ + k.r + 0.08) { k.z = C.minZ + k.r + 0.08; k.dirZ = Math.abs(k.dirZ); }
                if (k.z > C.maxZ - k.r - 0.08) { k.z = C.maxZ - k.r - 0.08; k.dirZ = -Math.abs(k.dirZ); }

                const safeX = C.chuteMaxX + k.r + 0.22;
                const safeZ = C.chuteMinZ - k.r - 0.22;
                if (k.x < safeX && k.z > safeZ) {
                    if ((safeX - k.x) < (k.z - safeZ)) { k.x = safeX; k.dirX = Math.abs(k.dirX) || 0.8; }
                    else { k.z = safeZ; k.dirZ = -Math.abs(k.dirZ) || -0.8; }
                }
            }
        }

        // Swarm separation so all 12 Kinokobaa hustle around without stacking on one spot
        for (let i = 0; i < list.length; i++) {
            const a = list[i];
            if (a.state !== 'run' && a.state !== 'pause') continue;
            for (let j = i + 1; j < list.length; j++) {
                const b = list[j];
                if (b.state !== 'run' && b.state !== 'pause') continue;
                const dx = b.x - a.x, dz = b.z - a.z;
                const minD = a.r + b.r + 0.08;
                const d = Math.hypot(dx, dz);
                if (d > 0.001 && d < minD) {
                    const push = (minD - d) * 0.5;
                    a.x -= (dx / d) * push; a.z -= (dz / d) * push;
                    b.x += (dx / d) * push; b.z += (dz / d) * push;
                }
            }
        }
    }

    function stepTakoyakiBalls(world, dt, silent) {
        const tk = world.takoyaki;
        if (!tk) return;
        const balls = tk.balls;
        const holes = tk.holes;
        const G = 15.0;

        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.state === 'held' || b.state === 'lodged') continue;

            b.vy -= G * dt;
            b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
            b.vx *= Math.pow(0.84, dt * 60 / 60);
            b.vz *= Math.pow(0.84, dt * 60 / 60);

            if (b.x - b.r < C.minX) { b.x = C.minX + b.r; b.vx = Math.abs(b.vx) * 0.45; }
            if (b.x + b.r > C.maxX) { b.x = C.maxX - b.r; b.vx = -Math.abs(b.vx) * 0.45; }
            if (b.z - b.r < C.minZ) { b.z = C.minZ + b.r; b.vz = Math.abs(b.vz) * 0.45; }
            if (b.z + b.r > C.maxZ) { b.z = C.maxZ - b.r; b.vz = -Math.abs(b.vz) * 0.45; }

            if (b.state === 'bowl') {
                const dx = b.x - C.takoBowlX, dz = b.z - C.takoBowlZ;
                const d = Math.hypot(dx, dz);
                const maxR = C.takoBowlR - b.r - 0.04;
                if (d > maxR && d > 0.001) {
                    b.x = C.takoBowlX + (dx / d) * maxR;
                    b.z = C.takoBowlZ + (dz / d) * maxR;
                    b.vx *= -0.3; b.vz *= -0.3;
                }
                if (b.y - b.r < 0.16) {
                    b.y = 0.16 + b.r;
                    if (b.vy < 0) b.vy = -b.vy * 0.25;
                }
            } else if (b.state === 'falling') {
                const gxMin = C.takoGrillX - 1.52, gxMax = C.takoGrillX + 1.52;
                const gzMin = C.takoGrillZ - 1.52, gzMax = C.takoGrillZ + 1.52;
                if (b.x > gxMin - 0.4) {
                    if (b.x - b.r < gxMin) { b.x = gxMin + b.r; b.vx = Math.abs(b.vx) * 0.55; }
                    if (b.x + b.r > gxMax) { b.x = gxMax - b.r; b.vx = -Math.abs(b.vx) * 0.55; }
                    if (b.z - b.r < gzMin) { b.z = gzMin + b.r; b.vz = Math.abs(b.vz) * 0.55; }
                    if (b.z + b.r > gzMax) { b.z = gzMax - b.r; b.vz = -Math.abs(b.vz) * 0.55; }
                }

                const plateY = C.takoGrillY;
                if (b.y - b.r <= plateY) {
                    let bestH = null, bestD = 999;
                    for (let h = 0; h < holes.length; h++) {
                        const dh = Math.hypot(b.x - holes[h].x, b.z - holes[h].z);
                        if (dh < bestD) { bestD = dh; bestH = holes[h]; }
                    }
                    if (bestH && !bestH.filled && bestD < 0.30) {
                        b.vx += (bestH.x - b.x) * 14 * dt;
                        b.vz += (bestH.z - b.z) * 14 * dt;
                        if (b.y - b.r <= plateY - 0.08) {
                            b.y = plateY - 0.08 + b.r;
                            if (b.vy < -0.8) {
                                b.vy = -b.vy * 0.44;
                                b.vx += (Math.random() - 0.5) * 1.4; b.vz += (Math.random() - 0.5) * 1.4;
                                if (!silent && window.MC_AUDIO) window.MC_AUDIO.playBump(false);
                            } else {
                                b.vy = 0;
                                if (Math.hypot(b.vx, b.vz) < 0.72 && bestD < 0.22) {
                                    b.x = bestH.x; b.y = plateY - 0.05 + b.r; b.z = bestH.z;
                                    b.vx = b.vy = b.vz = 0;
                                    b.state = 'lodged'; b.lodgedHoleIdx = bestH.idx; bestH.filled = true;
                                    if (bestH.isAtari && !tk.wonTrigger && !silent) {
                                        tk.wonTrigger = true;
                                        world.wonThisTurn.push(tk.displayDef);
                                        spawnConfetti3D(world, bestH.x, plateY + 0.8, bestH.z, 34);
                                        if (world.callbacks.onPrizeCaptured) world.callbacks.onPrizeCaptured(tk.displayDef);
                                    }
                                }
                            }
                        }
                    } else {
                        b.y = plateY + b.r;
                        if (b.vy < -0.5) {
                            b.vy = -b.vy * 0.54;
                            b.vx += (Math.random() - 0.5) * 2.2; b.vz += (Math.random() - 0.5) * 2.2;
                            if (!silent && window.MC_AUDIO) window.MC_AUDIO.playBump(false);
                        } else {
                            b.vy = 0;
                            let emptyH = null, ed = 999;
                            for (let h = 0; h < holes.length; h++) {
                                if (holes[h].filled) continue;
                                const d2 = Math.hypot(b.x - holes[h].x, b.z - holes[h].z);
                                if (d2 < ed) { ed = d2; emptyH = holes[h]; }
                            }
                            if (emptyH) {
                                b.vx += ((emptyH.x - b.x) / Math.max(0.1, ed)) * 3.8 * dt;
                                b.vz += ((emptyH.z - b.z) / Math.max(0.1, ed)) * 3.8 * dt;
                            }
                        }
                    }
                }
            }
        }

        for (let i = 0; i < balls.length; i++) {
            const a = balls[i];
            if (a.state === 'held') continue;
            for (let j = i + 1; j < balls.length; j++) {
                const b = balls[j];
                if (b.state === 'held') continue;
                const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
                const minD = a.r + b.r;
                const d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > 1e-6 && d2 < minD * minD) {
                    const d = Math.sqrt(d2);
                    const nx = dx / d, ny = dy / d, nz = dz / d;
                    const pen = (minD - d);
                    if (a.state === 'lodged' && b.state === 'falling') {
                        b.x += nx * pen; b.y += ny * pen; b.z += nz * pen;
                        const vn = b.vx * nx + b.vy * ny + b.vz * nz;
                        if (vn < 0) { b.vx -= nx * vn * 1.55; b.vy -= ny * vn * 1.55; b.vz -= nz * vn * 1.55; }
                    } else if (b.state === 'lodged' && a.state === 'falling') {
                        a.x -= nx * pen; a.y -= ny * pen; a.z -= nz * pen;
                        const vn = a.vx * nx + a.vy * ny + a.vz * nz;
                        if (vn > 0) { a.vx -= nx * vn * 1.55; a.vy -= ny * vn * 1.55; a.vz -= nz * vn * 1.55; }
                    } else if (a.state !== 'lodged' && b.state !== 'lodged') {
                        a.x -= nx * pen * 0.5; a.y -= ny * pen * 0.5; a.z -= nz * pen * 0.5;
                        b.x += nx * pen * 0.5; b.y += ny * pen * 0.5; b.z += nz * pen * 0.5;
                    }
                }
            }
        }
    }

    function stepPrizesPhysics(world, dt, silent) {
        const m = world.machine;
        if (m.mode === 'takoyaki') { stepTakoyakiBalls(world, dt, silent); return; }
        if (m.mode === 'kinoko')   { stepRunningKinokos(world, dt); return; }

        const prizes = world.prizes;
        const bars = world.bars || [];
        const G = 14.0;
        const guardH = m.guardH || 0;

        for (let i = 0; i < prizes.length; i++) {
            const p = prizes[i];
            if (p.rattleTimer > 0) p.rattleTimer = Math.max(0, p.rattleTimer - dt);
            if (p.captured || p.grabbed || p.sleeping) continue;
            p.vy -= G * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            p.rx += p.vrx * dt; p.ry += p.vry * dt; p.rz += p.vrz * dt;
            const linDamp = m.mode === 'bridge' ? Math.pow(0.78, dt * 60 / 60) : Math.pow(0.86, dt * 60 / 60);
            const angDamp = m.mode === 'bridge' ? Math.pow(0.76, dt * 60 / 60) : Math.pow(0.88, dt * 60 / 60);
            p.vx *= linDamp; p.vz *= linDamp;
            p.vrx *= angDamp; p.vry *= angDamp; p.vrz *= angDamp;
        }

        const barContacts = new Int8Array(prizes.length);

        for (let iter = 0; iter < 4; iter++) {
            for (let i = 0; i < prizes.length; i++) {
                const p = prizes[i];
                if (p.captured || p.grabbed || p.sleeping) continue;

                const rxBound = p.isBox ? p.hw : p.r;
                const rzBound = p.isBox ? p.hd * 0.86 : p.r;
                const ryBound = p.isBox ? p.hh : p.r * 0.90;

                if (p.x - rxBound < C.minX) { p.x = C.minX + rxBound; p.vx = Math.abs(p.vx) * 0.25; }
                if (p.x + rxBound > C.maxX) { p.x = C.maxX - rxBound; p.vx = -Math.abs(p.vx) * 0.25; }
                if (p.z - rzBound < C.minZ) { p.z = C.minZ + rzBound; p.vz = Math.abs(p.vz) * 0.25; }
                if (p.z + rzBound > C.maxZ) { p.z = C.maxZ - rzBound; p.vz = -Math.abs(p.vz) * 0.25; }

                if (m.mode === 'ring') {
                    if (!p.ringFalling && p.z <= C.ringShelfEdgeZ) {
                        // Stay flat & level on the acrylic shelf so the D-Ring stays cleanly reachable until pushed past the lip!
                        if (p.y - ryBound <= C.ringShelfY + 0.02) {
                            p.y = C.ringShelfY + ryBound;
                            if (p.vy < 0) p.vy = 0;
                            p.vx *= 0.68; p.vz *= 0.68;
                            p.rx *= 0.65; p.rz *= 0.65;
                            p.vrx *= 0.50; p.vrz *= 0.50;
                        }
                    } else {
                        p.ringFalling = true;
                        p.vrx += 3.8 * dt * 6;
                        p.vz += 1.2 * dt * 6;
                    }
                } else if (m.mode === 'bridge') {
                    const rev = ((world.frameIdx + iter) & 1) === 1;
                    let cCnt = 0;
                    for (let bi = 0; bi < bars.length; bi++) {
                        const bObj = bars[rev ? (bars.length - 1 - bi) : bi];
                        if (collideBoxWithBarYZ(p, bObj.z, bObj.y, bObj.r, 0.50)) cCnt++;
                    }
                    if (iter === 3) barContacts[i] = cCnt;
                } else {
                    const inChute = (p.x < C.chuteMaxX && p.z > C.chuteMinZ);
                    if (!inChute && p.y - ryBound < C.floorY) {
                        p.y = C.floorY + ryBound;
                        if (p.vy < -1.8 && !silent && window.MC_AUDIO) window.MC_AUDIO.playBump(false);
                        if (p.vy < 0) p.vy = -p.vy * 0.16;
                        p.vx *= 0.82; p.vz *= 0.82;
                        p.vrx *= 0.78; p.vrz *= 0.78;
                    }

                    if (p.y - ryBound < guardH && p.y + ryBound > C.floorY - 0.5) {
                        const wallThick = 0.08;
                        if (p.z + rzBound > C.chuteMinZ) {
                            const dx = p.x - C.chuteMaxX;
                            const minSep = rxBound + wallThick;
                            if (Math.abs(dx) < minSep) {
                                if (p.y > guardH - 0.05) {
                                    const dy = p.y - guardH;
                                    const d = Math.hypot(dx, dy) || 0.01;
                                    if (d < ryBound + wallThick) {
                                        const push = ryBound + wallThick - d;
                                        p.x += (dx / d) * push; p.y += (dy / d) * push;
                                        p.vx += (dx / d) * 0.8;
                                    }
                                } else {
                                    p.x = C.chuteMaxX + (dx >= 0 ? minSep : -minSep);
                                    p.vx = -p.vx * 0.25;
                                }
                            }
                        }
                        if (p.x - rxBound < C.chuteMaxX) {
                            const dz = p.z - C.chuteMinZ;
                            const minSep = rzBound + wallThick;
                            if (Math.abs(dz) < minSep) {
                                if (p.y > guardH - 0.05) {
                                    const dy = p.y - guardH;
                                    const d = Math.hypot(dz, dy) || 0.01;
                                    if (d < ryBound + wallThick) {
                                        const push = ryBound + wallThick - d;
                                        p.z += (dz / d) * push; p.y += (dy / d) * push;
                                        p.vz += (dz / d) * 0.8;
                                    }
                                } else {
                                    p.z = C.chuteMinZ + (dz >= 0 ? minSep : -minSep);
                                    p.vz = -p.vz * 0.25;
                                }
                            }
                        }
                    }
                }
            }

            if (m.mode !== 'bridge' && m.mode !== 'ring') {
                for (let i = 0; i < prizes.length; i++) {
                    const a = prizes[i];
                    if (a.captured || a.grabbed) continue;
                    const ra = a.isBox ? Math.max(a.hw, a.hd) * 0.88 : a.r;
                    for (let j = i + 1; j < prizes.length; j++) {
                        const b = prizes[j];
                        if (b.captured || b.grabbed) continue;
                        const rb = b.isBox ? Math.max(b.hw, b.hd) * 0.88 : b.r;
                        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
                        const minD = ra + rb;
                        const d2 = dx * dx + dy * dy + dz * dz;
                        if (d2 > 1e-6 && d2 < minD * minD) {
                            const d = Math.sqrt(d2);
                            const nx = dx / d, ny = dy / d, nz = dz / d;
                            const pen = (minD - d) * 0.52;
                            const totM = a.mass + b.mass;
                            a.x -= nx * pen * (b.mass / totM); a.y -= ny * pen * (b.mass / totM); a.z -= nz * pen * (b.mass / totM);
                            b.x += nx * pen * (a.mass / totM); b.y += ny * pen * (a.mass / totM); b.z += nz * pen * (a.mass / totM);

                            const rvx = b.vx - a.vx, rvy = b.vy - a.vy, rvz = b.vz - a.vz;
                            const vn = rvx * nx + rvy * ny + rvz * nz;
                            if (vn < 0) {
                                const jImp = -1.12 * vn / (1 / a.mass + 1 / b.mass);
                                a.vx -= (jImp / a.mass) * nx; a.vy -= (jImp / a.mass) * ny; a.vz -= (jImp / a.mass) * nz;
                                b.vx += (jImp / b.mass) * nx; b.vy += (jImp / b.mass) * ny; b.vz += (jImp / b.mass) * nz;
                            }
                        }
                    }
                }
            }
        }

        if (m.mode === 'bridge' || m.mode === 'ring') {
            for (let i = 0; i < prizes.length; i++) {
                const p = prizes[i];
                if (p.captured || p.grabbed || p.sleeping || p.ringFalling) continue;
                const supported = (m.mode === 'bridge') ? (barContacts[i] >= 2) : (p.z <= C.ringShelfEdgeZ && p.y <= C.ringShelfY + p.hh + 0.05);
                if (supported && Math.abs(p.vy) < 0.14 && Math.abs(p.vz) < 0.08 && Math.abs(p.vrx) < 0.08) {
                    p.sleepT += dt;
                    if (p.sleepT > 0.18) {
                        p.vx = p.vy = p.vz = p.vrx = p.vry = p.vrz = 0;
                        p.sleeping = true;
                    }
                } else {
                    p.sleepT = 0;
                }
            }
        }

        if (!silent) {
            for (let i = prizes.length - 1; i >= 0; i--) {
                const p = prizes[i];
                if (p.captured || p.grabbed) continue;
                const wonOpen = (m.mode === 'bridge' || m.mode === 'ring') && p.y < 0.25;
                const wonChute = (m.mode === 'pile' || m.mode === 'vip') && p.x < C.chuteMaxX - 0.05 && p.z > C.chuteMinZ + 0.05 && p.y < -0.25;
                if (wonOpen || wonChute) {
                    p.captured = true;
                    world.wonThisTurn.push(p.def);
                    prizes.splice(i, 1);
                    spawnConfetti3D(world, p.x, Math.max(0.4, p.y + 0.8), p.z, 26);
                    if (world.callbacks.onPrizeCaptured) world.callbacks.onPrizeCaptured(p.def);
                }
            }
        }
    }

    function spawnConfetti3D(world, x, y, z, count) {
        const cols = [0xfde047, 0xf43f5e, 0x38bdf8, 0x4ade80, 0xc084fc, 0xfb923c];
        for (let i = 0; i < (count || 20); i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 1.2 + Math.random() * 2.8;
            world.confetti.push({
                x, y, z,
                vx: Math.cos(a) * s, vy: 2.6 + Math.random() * 3.4, vz: Math.sin(a) * s,
                col: cols[i % cols.length],
                life: 1.5 + Math.random() * 0.6, maxLife: 2.1
            });
        }
    }

    // Standard plushie contact push (ONLY for pile & vip — Bridge & Ring have dedicated exact mechanics!)
    function applyPlushClawContacts3D(world, clawInfo, mode, dt) {
        const tipR = 0.16;
        const cMult = world.mods ? world.mods.clawMult : 1.0;
        let touched = false;
        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            if (p.captured || p.grabbed) continue;
            for (let k = 0; k < clawInfo.tips.length; k++) {
                const tp = clawInfo.tips[k];
                const dx = p.x - tp.x, dy = p.y - tp.y, dz = p.z - tp.z;
                if (Math.abs(dx) < p.r + tipR && Math.abs(dy) < p.r + tipR && Math.abs(dz) < p.r + tipR) {
                    touched = true;
                    const pwr = (world.crane.assistActive ? 1.50 : 1.0) * cMult;
                    if (mode === 'descend') {
                        p.vy -= 3.6 * pwr * dt * 8;
                        p.vx += dx * 1.8 * dt * 8; p.vz += dz * 1.8 * dt * 8;
                    } else if (mode === 'close') {
                        p.vx += -tp.dx * 3.2 * pwr * dt * 8;
                        p.vz += -tp.dz * 3.2 * pwr * dt * 8;
                        p.vy += 1.3 * pwr * dt * 8;
                    }
                }
            }
        }
        return touched;
    }

    function attemptGrab3D(world, clawInfo) {
        const cr = world.crane;
        const m = world.machine;
        const gMult = (world.mods ? world.mods.gripMult : 1.0) * (cr.assistActive ? 1.85 : 1.0);
        const cMult = world.mods ? world.mods.clawMult : 1.0;

        // A. Takoyaki Mode
        if (m.mode === 'takoyaki' && world.takoyaki) {
            const avail = world.takoyaki.balls.filter((b) => b.state === 'bowl');
            const nearby = avail
                .map((b) => ({ b, d: Math.hypot(b.x - clawInfo.center.x, b.z - clawInfo.center.z) }))
                .filter((o) => o.d <= 0.78 * cMult)
                .sort((a, b) => a.d - b.d);

            const maxScoop = cr.assistActive ? 3 : (cMult >= 1.25 ? 2 : 1);
            cr.grabbedBalls = [];
            for (let i = 0; i < Math.min(maxScoop, nearby.length); i++) {
                const bl = nearby[i].b;
                bl.state = 'held'; bl.vx = bl.vy = bl.vz = 0;
                cr.grabbedBalls.push(bl);
            }
            return cr.grabbedBalls.length > 0;
        }

        // B. Running 12-Kinokobaa Swarm Mode!
        if (m.mode === 'kinoko' && world.kinokos) {
            let bestK = null, bestD = 999;
            for (let i = 0; i < world.kinokos.length; i++) {
                const k = world.kinokos[i];
                if (k.state !== 'run' && k.state !== 'pause') continue;
                const dXZ = Math.hypot(k.x - clawInfo.center.x, k.z - clawInfo.center.z);
                const dY = Math.abs(k.y - clawInfo.center.y);
                if (dXZ <= (k.r + 0.34) * cMult && dY <= 0.95) {
                    if (dXZ < bestD) { bestD = dXZ; bestK = k; }
                }
            }
            if (!bestK) return false;

            const centering = clamp(1.0 - (bestD / Math.max(0.3, bestK.r + 0.28)) * 0.85, 0.15, 1.0);
            const strength = centering * gMult * (bestK.isGold ? 0.86 : 1.0);
            bestK.state = 'grabbed';
            bestK.vx = bestK.vy = bestK.vz = 0;
            bestK.speech = '降ろせーっ!! なんでなん!!💢';
            bestK.speechTimer = 2.4;
            cr.grabbedKinoko = bestK;
            cr.grabOffX = clamp(bestK.x - clawInfo.center.x, -0.20, 0.20);
            cr.grabOffY = -0.06;
            cr.grabOffZ = clamp(bestK.z - clawInfo.center.z, -0.20, 0.20);
            bestK.slipTimer = (cr.assistActive || strength >= 0.72) ? 99.0 : (0.80 + strength * 2.2);
            if (window.MC_AUDIO) window.MC_AUDIO.playBump(true);
            return true;
        }

        // C. STRICT D-Ring Mode: Handled physically during descent/closing/lifting via `cr.ringHook`!
        if (m.mode === 'ring') {
            if (!cr.ringHook) {
                world.mofuSpeech = 'おしい！黄色いリングの穴へ爪を通すモフよ🎀';
                world.mofuSpeechTimer = 2.5;
                return false;
            }
            return true;
        }

        // D. Authentic Bridge Mode (Visible Lift-and-Slip OR Push-In -> 3~4 Skilled Moves!)
        if (m.mode === 'bridge') {
            let best = null, bestSc = 9999;
            for (let i = 0; i < world.prizes.length; i++) {
                const p = world.prizes[i];
                if (p.captured) continue;
                const dX = Math.abs(p.x - cr.x);
                const dZ = Math.abs(p.z - cr.z);
                if (dX <= p.hw + 0.34 && dZ <= p.hd + 0.42 && Math.abs(clawInfo.center.y - p.y) <= p.hh + 0.80) {
                    const sc = dX + dZ;
                    if (sc < bestSc) { bestSc = sc; best = p; }
                }
            }
            if (!best) return false;
            best.sleeping = false;
            best.sleepT = 0;

            if (cr.assistActive) {
                cr.bridgeTug = { prize: best, dir: 1, liftTimer: 0.36, shiftSpd: 1.8, tiltSpd: 3.4, releaseVz: 1.5, releaseVrx: 2.8 };
                return true;
            }

            const offZ = clamp((cr.z - best.z) / Math.max(0.25, best.hd), -1, 1);
            const absOff = Math.abs(offZ);
            const gripBoost = 1.0 + (gMult - 1.0) * 0.40;

            if (cr.bridgeTug && cr.bridgeTug.isPushIn && Math.abs(best.rx) > 0.36) {
                // Skilled 途中止め押し込み (Push-In finish!) when already wedged >20°!
                const dir = best.rx >= 0 ? 1 : -1;
                best.vz  += dir * 1.15 * gripBoost;
                best.vrx += dir * 2.35 * gripBoost;
                best.vy  -= 0.90;
                cr.bridgeTug = null;
                world.mofuSpeech = 'おっ!! ナイス押し込みテクニックモフ!!✨';
                world.mofuSpeechTimer = 2.4;
            } else if (absOff < 0.22) {
                // Dead-center pinch: visibly lifts box a bit then drops right back onto bars!
                const dir = best.z >= 0 ? 1 : -1;
                cr.bridgeTug = {
                    prize: best, dir, liftTimer: 0.22,
                    shiftSpd: 0.30 * gripBoost, tiltSpd: 0.32 * gripBoost,
                    releaseVz: 0.25 * gripBoost, releaseVrx: 0.28 * gripBoost
                };
                world.mofuSpeech = 'ど真ん中は重いモフ〜！手前か奥の端を狙うモフよ🎀';
                world.mofuSpeechTimer = 2.4;
            } else {
                // Skilled edge grab (角掛け): visibly lifts & tilts that edge over 0.28s, then slips back onto bars!
                const dir = offZ > 0 ? 1 : -1;
                const edgeF = clamp((absOff - 0.20) / 0.65, 0.25, 1.0);
                const steep = Math.abs(best.rx) > 0.45;
                cr.bridgeTug = {
                    prize: best, dir, liftTimer: 0.28,
                    shiftSpd: (steep ? 0.92 : 0.62) * (0.8 + edgeF * 0.35) * gripBoost,
                    tiltSpd:  (steep ? 1.85 : 1.08) * (0.8 + edgeF * 0.35) * gripBoost,
                    releaseVz:  (steep ? 0.95 : 0.55) * gripBoost,
                    releaseVrx: (steep ? 1.95 : 0.95) * gripBoost
                };
            }
            return true;
        }

        // E. Pile & VIP Standard 3D Grab
        let best = null, bestSc = 9999;
        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            if (p.captured) continue;
            const dHoriz = Math.hypot(p.x - clawInfo.center.x, p.z - clawInfo.center.z);
            const dy = Math.abs(p.y - clawInfo.center.y);
            const maxH = (p.isBox ? Math.max(p.hw, p.hd) * 0.92 : p.r * 1.08) * cMult;
            const maxY = (p.isBox ? p.hh + 0.58 : p.r + 0.58);
            if (dHoriz <= maxH && dy <= maxY) {
                const sc = dHoriz * 1.4 + dy;
                if (sc < bestSc) { bestSc = sc; best = p; }
            }
        }
        if (!best) return false;

        const radRef = best.isBox ? Math.max(best.hw, best.hd) : best.r;
        const dH = Math.hypot(best.x - clawInfo.center.x, best.z - clawInfo.center.z);
        const centering = clamp(1.0 - (dH / Math.max(0.25, radRef)) * 0.88, 0.10, 1.0);
        const strength = (centering * gMult) / Math.max(0.85, best.mass);

        if (strength >= 0.40 || cr.assistActive) {
            best.grabbed = true;
            best.vx = best.vy = best.vz = 0;
            best.vrx = best.vry = best.vrz = 0;
            cr.grabbedPrize = best;
            cr.grabOffX = clamp(best.x - clawInfo.center.x, -0.35, 0.35);
            cr.grabOffY = clamp(best.y - clawInfo.center.y, -0.25, 0.25);
            cr.grabOffZ = clamp(best.z - clawInfo.center.z, -0.35, 0.35);

            if (cr.assistActive || strength >= 0.78) best.slipTimer = 99.0;
            else best.slipTimer = 0.55 + Math.pow(strength, 1.55) * 2.6 + Math.random() * 0.5;
            return true;
        }
        return false;
    }

    function stepCrane3D(world, dt) {
        const cr = world.crane;
        const m = world.machine;
        const motor = world.mods ? world.mods.motorMult : 1.0;

        const tSx = cr.moveX * -0.10, tSz = cr.moveZ * -0.10;
        cr.swingVx += (tSx - cr.swingX) * 26 * dt;
        cr.swingVz += (tSz - cr.swingZ) * 26 * dt;
        cr.swingVx *= Math.pow(0.86, dt * 60 / 60);
        cr.swingVz *= Math.pow(0.86, dt * 60 / 60);
        cr.swingX = clamp(cr.swingX + cr.swingVx * dt, -0.22, 0.22);
        cr.swingZ = clamp(cr.swingZ + cr.swingVz * dt, -0.22, 0.22);

        if (cr.state === 'moving') {
            if (cr.moveX !== 0 || cr.moveZ !== 0) {
                const spd = 3.45 * motor;
                cr.x = clamp(cr.x + cr.moveX * spd * dt, cr.minX, cr.maxX);
                cr.z = clamp(cr.z + cr.moveZ * spd * dt, cr.minZ, cr.maxZ);
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 155);
            } else {
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(false);
            }
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 3.5);
        } else if (cr.state === 'descending') {
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 5.0);
            cr.y -= 3.15 * motor * dt;
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 118);

            const ci = getClawTips3D(cr, m, world.mods);
            cr.stateTimer += dt;

            let stopNow = false;

            if (m.mode === 'ring') {
                // 1) Check if LEFT or RIGHT prong tip passed cleanly into a yellow D-Ring hole!
                const gMult = (world.mods ? world.mods.gripMult : 1.0) * (cr.assistActive ? 1.85 : 1.0);
                for (let i = 0; i < world.prizes.length && !cr.ringHook; i++) {
                    const p = world.prizes[i];
                    if (p.captured || !p.hasRing) continue;
                    const rg = getRingWorldPos(p);
                    for (let k = 0; k < ci.tips.length; k++) {
                        const tp = ci.tips[k];
                        const dXZ = Math.hypot(tp.x - rg.x, tp.z - rg.z);
                        if (dXZ <= rg.innerR + 0.05 && tp.y <= rg.y + 0.06 && tp.y >= rg.y - 0.28) {
                            // Lock neatly inside the ring hole!
                            cr.y = (rg.y - 0.14) - ci.yOff;
                            const pullTarget = (0.42 + (gMult - 1.0) * 0.16) * (cr.assistActive ? 2.4 : 1.0);
                            cr.ringHook = {
                                prize: p,
                                prongIdx: k,
                                pulled: 0,
                                targetPull: Math.min(1.25, pullTarget),
                                active: true
                            };
                            // Allow claw to visibly close tightly onto the yellow ring rim!
                            cr.minCloseOpenRatio = 0.22;
                            p.sleeping = false;
                            p.sleepT = 0;
                            world.mofuSpeech = 'ッ!! Dリングの穴にバッチリ入ったモフ!!😱';
                            world.mofuSpeechTimer = 2.8;
                            if (window.MC_AUDIO) window.MC_AUDIO.playBump(true);
                            stopNow = true;
                            break;
                        }
                    }
                }

                // 2) If not hooked into a ring, check if prong hit solid box top (rattle only, no pull!)
                if (!stopNow) {
                    const boxHit = findDescendBoxCollision(world, ci);
                    if (boxHit) {
                        boxHit.prize.rattleTimer = 0.28;
                        cr.minCloseOpenRatio = computeMinOpenRatioAgainstBoxes(world, cr, m);
                        world.mofuSpeech = '箱に当たっただけモフ！手前の黄色いリングに通すモフ🎀';
                        world.mofuSpeechTimer = 2.6;
                        stopNow = true;
                    }
                }

                // 3) Shelf / drop depth limit
                if (!stopNow && (cr.y + ci.yOff) <= C.ringShelfY + 0.05) {
                    cr.y = (C.ringShelfY + 0.05) - ci.yOff;
                    cr.minCloseOpenRatio = computeMinOpenRatioAgainstBoxes(world, cr, m);
                    stopNow = true;
                }
            } else if (m.mode === 'bridge') {
                // Straddle prongs descend CLEANLY alongside the left & right walls of the box!
                const boxHit = findDescendBoxCollision(world, ci);
                const bottomLimitY = (C.barY + 0.12) - ci.yOff;
                if (boxHit) {
                    // Direct Push-In onto top face of box!
                    cr.bridgeTug = { prize: boxHit.prize, isPushIn: true, liftTimer: 0, dir: (boxHit.prize.rx >= 0 ? 1 : -1) };
                    cr.minCloseOpenRatio = 0.25;
                    stopNow = true;
                } else if (cr.y <= bottomLimitY) {
                    cr.y = bottomLimitY;
                    cr.bridgeTug = null;
                    cr.minCloseOpenRatio = computeMinOpenRatioAgainstBoxes(world, cr, m);
                    stopNow = true;
                }
            } else if (m.mode === 'takoyaki') {
                const floorStopY = 1.25;
                if (cr.y <= floorStopY) { cr.y = floorStopY; stopNow = true; }
                cr.minCloseOpenRatio = 0.08;
            } else if (m.mode === 'kinoko') {
                const floorStopY = 1.22;
                if (cr.y <= floorStopY) { cr.y = floorStopY; stopNow = true; }
                cr.minCloseOpenRatio = 0.08;
            } else {
                const touched = applyPlushClawContacts3D(world, ci, 'descend', dt);
                const floorStopY = 1.04;
                if (cr.y <= floorStopY || (touched && cr.y <= 3.25 && cr.stateTimer > 0.16)) stopNow = true;
                cr.minCloseOpenRatio = 0.08;
            }

            if (cr.stopRequested || stopNow) {
                if (m.mode === 'bridge' && cr.stopRequested && !cr.bridgeTug) {
                    cr.minCloseOpenRatio = computeMinOpenRatioAgainstBoxes(world, cr, m);
                }
                cr.stopRequested = false;
                cr.state = 'closing';
                cr.stateTimer = 0;
                if (window.MC_AUDIO) {
                    window.MC_AUDIO.setMotorHum(false);
                    window.MC_AUDIO.playClawGrab();
                }
            }
        } else if (cr.state === 'closing') {
            cr.stateTimer += dt;
            const targetMinOpen = cr.minCloseOpenRatio !== undefined ? cr.minCloseOpenRatio : 0.08;
            // Crisp, clearly visible 0.50s claw squeeze!
            cr.openRatio = Math.max(targetMinOpen, cr.openRatio - dt * 2.15);
            const ci = getClawTips3D(cr, m, world.mods);

            if (m.mode === 'pile' || m.mode === 'vip') {
                applyPlushClawContacts3D(world, ci, 'close', dt);
            } else if (m.mode === 'ring' && cr.ringHook && cr.ringHook.active) {
                // Begin smooth forward tug on the hooked ring as prongs close!
                const hk = cr.ringHook;
                const stepPull = Math.min(hk.targetPull - hk.pulled, dt * 0.65);
                if (stepPull > 0 && !hk.prize.captured) {
                    hk.prize.z += stepPull;
                    hk.pulled += stepPull;
                }
            }

            if (cr.stateTimer >= 0.50) {
                attemptGrab3D(world, ci);
                cr.state = 'lifting';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'lifting') {
            cr.y = Math.min(cr.minY, cr.y + 2.55 * motor * dt);
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 132);

            const ci = getClawTips3D(cr, m, world.mods);

            // A. Physical D-Ring pull during lift (box stays flat until center clears shelf edge `-0.35`!)
            if (m.mode === 'ring' && cr.ringHook && cr.ringHook.active) {
                const hk = cr.ringHook;
                const p = hk.prize;
                if (!p.captured && hk.pulled < hk.targetPull && !p.ringFalling) {
                    const stepPull = Math.min(hk.targetPull - hk.pulled, dt * 1.15);
                    p.z += stepPull;
                    hk.pulled += stepPull;
                    p.rx = 0.04; // Subtle tension lift only — never leaves box stuck tilted!
                    if (p.z > C.ringShelfEdgeZ) {
                        p.ringFalling = true;
                        p.vz = 1.6;
                        p.vrx = 3.4;
                        hk.active = false;
                    }
                } else {
                    hk.active = false;
                }
            }

            // B. Physical Bridge lift-and-slip (visibly lifts box slightly while prongs hug sides, then slips cleanly!)
            if (m.mode === 'bridge' && cr.bridgeTug && cr.bridgeTug.liftTimer > 0) {
                const bt = cr.bridgeTug;
                bt.liftTimer -= dt;
                const p = bt.prize;
                if (p && !p.captured) {
                    p.sleeping = false;
                    p.y += dt * 0.95;
                    p.z += bt.dir * dt * bt.shiftSpd;
                    p.rx += bt.dir * dt * bt.tiltSpd;
                    p.vy = 0;
                    if (bt.liftTimer <= 0) {
                        // Slip off claw tips back onto the two red bars with natural momentum!
                        p.vz = bt.dir * bt.releaseVz;
                        p.vrx = bt.dir * bt.releaseVrx;
                        p.vy = -0.25;
                        // Slightly open prongs on slip so it feels super tactile!
                        cr.openRatio = Math.min(1.0, cr.openRatio + 0.14);
                    }
                }
            }

            if (cr.grabbedBalls && cr.grabbedBalls.length) {
                cr.grabbedBalls.forEach((bl, idx) => {
                    bl.x = ci.center.x + (idx - (cr.grabbedBalls.length - 1) * 0.5) * 0.24;
                    bl.y = ci.center.y - 0.05;
                    bl.z = ci.center.z + (idx % 2 === 0 ? -0.06 : 0.06);
                });
            }

            if (cr.grabbedKinoko) {
                const gk = cr.grabbedKinoko;
                gk.x = ci.center.x + cr.grabOffX + Math.sin(gk.wrigglePhase) * 0.06;
                gk.y = ci.center.y + cr.grabOffY;
                gk.z = ci.center.z + cr.grabOffZ;
                gk.slipTimer -= dt;
                if (gk.slipTimer <= 0) {
                    gk.state = 'falling';
                    gk.vx = (Math.random() - 0.5) * 1.4;
                    gk.vz = (Math.random() - 0.5) * 1.4;
                    gk.vy = -0.3;
                    cr.grabbedKinoko = null;
                }
            }

            const gp = cr.grabbedPrize;
            if (gp) {
                gp.x = ci.center.x + cr.grabOffX;
                gp.y = ci.center.y + cr.grabOffY;
                gp.z = ci.center.z + cr.grabOffZ;
                gp.rx += (cr.grabOffZ * 0.6 - gp.rx * 0.15) * dt * 5;
                gp.rz += (-cr.grabOffX * 0.6 - gp.rz * 0.15) * dt * 5;
                gp.slipTimer -= dt;
                if (gp.slipTimer <= 0) {
                    gp.grabbed = false;
                    gp.vx = (cr.grabOffX > 0 ? -1 : 1) * 0.9;
                    gp.vz = (cr.grabOffZ >= 0 ? 1 : -1) * 1.4;
                    gp.vy = -0.3;
                    gp.vrx = (cr.grabOffZ >= 0 ? 1 : -1) * (3.8 + Math.random() * 1.8);
                    cr.grabbedPrize = null;
                }
            }

            if (cr.y >= cr.minY - 0.02) {
                cr.y = cr.minY;
                cr.ringHook = null;
                cr.bridgeTug = null;
                if (m.mode === 'takoyaki' && world.takoyaki) {
                    const atariH = world.takoyaki.holes.find((h) => h.isAtari && !h.filled) || world.takoyaki.holes[5];
                    if (cr.assistActive && atariH) {
                        cr.homeX = atariH.x + (Math.random() - 0.5) * 0.20;
                        cr.homeZ = atariH.z + (Math.random() - 0.5) * 0.20;
                    } else {
                        cr.homeX = C.takoGrillX + (Math.random() - 0.5) * 1.35;
                        cr.homeZ = C.takoGrillZ + (Math.random() - 0.5) * 1.35;
                    }
                }
                cr.state = 'returning';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'returning') {
            const dx = cr.homeX - cr.x, dz = cr.homeZ - cr.z;
            const dist = Math.hypot(dx, dz);
            const step = 2.85 * motor * dt;
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 165);
            if (dist <= step) {
                cr.x = cr.homeX; cr.z = cr.homeZ;
                cr.moveX = 0; cr.moveZ = 0;
                cr.state = 'opening';
                cr.stateTimer = 0;
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(false);
            } else {
                cr.moveX = dx / dist; cr.moveZ = dz / dist;
                cr.x += cr.moveX * step; cr.z += cr.moveZ * step;
            }

            const ci = getClawTips3D(cr, m, world.mods);
            if (cr.grabbedBalls && cr.grabbedBalls.length) {
                cr.grabbedBalls.forEach((bl, idx) => {
                    bl.x = ci.center.x + (idx - (cr.grabbedBalls.length - 1) * 0.5) * 0.24;
                    bl.y = ci.center.y - 0.05;
                    bl.z = ci.center.z + (idx % 2 === 0 ? -0.06 : 0.06);
                });
            }
            if (cr.grabbedKinoko) {
                const gk = cr.grabbedKinoko;
                gk.x = ci.center.x + cr.grabOffX + Math.sin(gk.wrigglePhase) * 0.06;
                gk.y = ci.center.y + cr.grabOffY;
                gk.z = ci.center.z + cr.grabOffZ;
                gk.slipTimer -= dt;
                if (gk.slipTimer <= 0) {
                    gk.state = 'falling';
                    gk.vx = cr.moveX * 1.4; gk.vz = cr.moveZ * 1.4; gk.vy = -0.3;
                    cr.grabbedKinoko = null;
                }
            }
            const gp = cr.grabbedPrize;
            if (gp) {
                gp.x = ci.center.x + cr.grabOffX;
                gp.y = ci.center.y + cr.grabOffY;
                gp.z = ci.center.z + cr.grabOffZ;
                gp.slipTimer -= dt;
                if (gp.slipTimer <= 0) {
                    gp.grabbed = false;
                    gp.vx = cr.moveX * 1.5; gp.vz = cr.moveZ * 1.5; gp.vy = -0.3;
                    gp.vrx = (Math.random() - 0.5) * 3.0;
                    cr.grabbedPrize = null;
                }
            }
        } else if (cr.state === 'opening') {
            cr.stateTimer += dt;
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 3.8);
            if (cr.grabbedPrize && cr.stateTimer >= 0.14) {
                const gp = cr.grabbedPrize;
                gp.grabbed = false; gp.vy = -0.6; cr.grabbedPrize = null;
            }
            if (cr.grabbedKinoko && cr.stateTimer >= 0.14) {
                const gk = cr.grabbedKinoko;
                gk.state = 'falling'; gk.vx = 0; gk.vz = 0; gk.vy = -1.2;
                cr.grabbedKinoko = null;
            }
            if (cr.grabbedBalls && cr.grabbedBalls.length && cr.stateTimer >= 0.12) {
                cr.grabbedBalls.forEach((bl) => {
                    bl.state = 'falling';
                    bl.vx = (Math.random() - 0.5) * 0.9; bl.vz = (Math.random() - 0.5) * 0.9; bl.vy = -0.6;
                });
                cr.grabbedBalls = [];
            }
            if (cr.stateTimer >= 0.45) {
                cr.state = 'settle';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'settle') {
            cr.stateTimer += dt;
            cr.openRatio = Math.max(0.15, cr.openRatio - dt * 2.2);

            const ballsFalling = world.takoyaki && world.takoyaki.balls.some((b) => b.state === 'falling');
            const kinokoFalling = world.kinokos && world.kinokos.some((k) => k.state === 'falling');
            const prizesMoving = world.prizes.some((p) => !p.captured && !p.sleeping && Math.hypot(p.vx, p.vy, p.vz) > 0.55);
            const maxWait = m.mode === 'takoyaki' ? 3.2 : 1.65;

            if ((cr.stateTimer >= 0.85 && !prizesMoving && !ballsFalling && !kinokoFalling) || cr.stateTimer >= maxWait) {
                if (world.takoyaki) {
                    world.takoyaki.balls.forEach((b) => {
                        if (b.state !== 'falling') return;
                        const empty = world.takoyaki.holes.filter((h) => !h.filled);
                        if (empty.length) {
                            empty.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
                            const h = empty[0];
                            b.x = h.x; b.y = C.takoGrillY - 0.05 + b.r; b.z = h.z;
                            b.vx = b.vy = b.vz = 0; b.state = 'lodged'; b.lodgedHoleIdx = h.idx; h.filled = true;
                            if (h.isAtari && !world.takoyaki.wonTrigger) {
                                world.takoyaki.wonTrigger = true;
                                world.wonThisTurn.push(world.takoyaki.displayDef);
                                spawnConfetti3D(world, h.x, C.takoGrillY + 0.8, h.z, 34);
                                if (world.callbacks.onPrizeCaptured) world.callbacks.onPrizeCaptured(world.takoyaki.displayDef);
                            }
                        } else {
                            b.state = 'bowl';
                        }
                    });
                }

                cr.state = 'ready';
                cr.assistActive = false;
                cr.ringHook = null;
                cr.bridgeTug = null;
                world.playActive = false;
                const wonCopy = world.wonThisTurn.slice();
                world.wonThisTurn = [];
                if (world.callbacks.onTurnFinished) world.callbacks.onTurnFinished(wonCopy);

                if (m.mode === 'takoyaki') {
                    const bowlLeft = world.takoyaki ? world.takoyaki.balls.filter((b) => b.state === 'bowl').length : 0;
                    if ((world.takoyaki && world.takoyaki.wonTrigger) || bowlLeft <= 2) populateMachine(world);
                } else if (m.mode === 'kinoko') {
                    if (world.kinokos.length <= 6) buildRunningKinokos(world);
                } else {
                    const minLeft = (m.mode === 'bridge' || m.mode === 'ring') ? 1 : 5;
                    if (world.prizes.length <= minLeft) populateMachine(world);
                }
            }
        }
    }

    function step(world, dt) {
        if (!world) return;
        world.time += dt;
        world.frameIdx++;
        if (world.mofuSpeechTimer > 0) world.mofuSpeechTimer = Math.max(0, world.mofuSpeechTimer - dt);
        if (world.mofuPokeBounce > 0) world.mofuPokeBounce = Math.max(0, world.mofuPokeBounce - dt * 3.8);

        stepCrane3D(world, dt);
        stepPrizesPhysics(world, dt, false);

        for (let i = world.confetti.length - 1; i >= 0; i--) {
            const c = world.confetti[i];
            c.life -= dt;
            c.vy -= 6.5 * dt;
            c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
            if (c.life <= 0) world.confetti.splice(i, 1);
        }
    }

    window.MC_PHYSICS = {
        createWorld,
        populateMachine,
        getClawTips3D,
        getRingWorldPos,
        step
    };
})();
