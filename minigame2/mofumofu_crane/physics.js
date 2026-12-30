// ============================================================================
// 路地裏UFOキャッチャー!! — 本格2D物理クレーン＆橋渡し剛体回転エンジン
// ============================================================================
(function () {
    'use strict';

    const D = window.MC_DATA;

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function pickWeightedPrize(machine, luckMult) {
        const wMap = Object.assign({}, machine.poolRarities);
        if (luckMult && luckMult > 1) {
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
        if (machine.barMode) {
            const boxes = pool.filter((p) => p.shape === 'box');
            if (boxes.length) pool = boxes;
        }
        if (!pool.length) pool = D.PRIZES;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function makePrizeBody(def, x, y, forceBox) {
        const isBox = forceBox || (def.shape === 'box');
        const hw = isBox ? ((def.w || 72) * 0.5) : (def.r || 28);
        const hh = isBox ? ((def.h || 46) * 0.5) : (def.r || 28);
        return {
            uid: Math.floor(Math.random() * 1e9),
            def,
            isBox,
            x, y,
            vx: 0, vy: 0,
            angle: isBox ? (Math.random() - 0.5) * 0.08 : (Math.random() - 0.5) * 0.35,
            va: 0,
            r: def.r || 28,
            hw, hh,
            mass: def.mass || 1.0,
            captured: false,
            grabbed: false,
            slipTimer: 0,
            seed: Math.random() * 10
        };
    }

    function getBridgeBars(machine) {
        if (!machine || !machine.barMode) return [];
        // Two authentic Hashiwatashi (橋渡し) support bar pairs!
        // Bar centers 68px apart, radius 7px -> inner clear gap = 54px!
        // Box width ~72px (>54px) rests cleanly across; tilted/rotated box height 46px (<54px) slips right through!
        return [
            { x: 94,  y: 368, r: 7 }, { x: 176, y: 368, r: 7 }, // Left Bridge Slot (gap 82px, clear 68px vs 84x40 box!)
            { x: 248, y: 368, r: 7 }, { x: 330, y: 368, r: 7 }, // Center Bridge Slot (gap 82px)
            { x: 410, y: 356, r: 7 }, { x: 492, y: 356, r: 7 }  // Right Elevated VIP Bridge Slot (gap 82px)
        ];
    }

    function populateMachine(world) {
        const m = world.machine;
        const luck = world.mods ? world.mods.luckMult : 1.0;
        world.prizes = [];
        world.bars = getBridgeBars(m);

        if (m.barMode) {
            // Place 3 Boxed Prizes cleanly resting across the 3 bridge bar pairs!
            const slotCenters = [
                { x: 135, y: 338 },
                { x: 289, y: 338 },
                { x: 451, y: 326 }
            ];
            slotCenters.forEach((sc, idx) => {
                const def = pickWeightedPrize(m, luck * (idx === 2 ? 1.45 : 1.0));
                const body = makePrizeBody(def, sc.x + (Math.random() - 0.5) * 6, sc.y, true);
                body.angle = (Math.random() - 0.5) * 0.06;
                world.prizes.push(body);
            });
        } else {
            // Pile / VIP Machine: Natural stacked mound of 11..13 plushies & golden figures!
            const count = m.id === 'vip' ? 9 : 12;
            for (let i = 0; i < count; i++) {
                const def = pickWeightedPrize(m, luck);
                const col = i % 5;
                const row = Math.floor(i / 5);
                const px = D.CHUTE_RIGHT + 46 + col * 74 + (row % 2) * 28 + (Math.random() - 0.5) * 18;
                const py = D.FLOOR_Y - 34 - row * 56 - Math.random() * 14;
                const clampedX = clamp(px, D.CHUTE_RIGHT + 40, D.WALL_RIGHT - 40);
                const body = makePrizeBody(def, clampedX, py, false);
                world.prizes.push(body);
            }
        }

        // Pre-settle physics gently for 45 ticks so prizes sit naturally at startup!
        for (let s = 0; s < 45; s++) stepPrizesPhysics(world, 1 / 60, true);
    }

    function createWorld(machine, mods, callbacks) {
        const world = {
            machine,
            mods: mods || D.getCraneMods(),
            callbacks: callbacks || {},
            time: 0,
            prizes: [],
            bars: [],
            particles: [],
            popups: [],

            // Crane Arm State Machine:
            // 'ready' (waiting to pay/move) | 'moving' (player aiming X) | 'descending' | 'closing' | 'lifting' | 'returning' | 'opening' | 'settle'
            crane: {
                state: 'ready',
                x: 84,          // Home over left drop chute
                y: D.RAIL_Y + 34,
                minX: 74,
                maxX: D.WALL_RIGHT - 44,
                minY: D.RAIL_Y + 34,
                maxY: D.FLOOR_Y - 54,
                openRatio: 0.15, // 0 = closed, 1 = wide open
                swingAngle: 0,
                swingVel: 0,
                stateTimer: 0,
                grabbedPrize: null,
                grabOffsetX: 0,
                grabOffsetY: 0,
                grabStrength: 0,
                stopRequested: false,
                assistActive: false,
                moveDir: 0
            },

            playActive: false,
            wonThisTurn: [],
            missesInRow: 0,
            winStreak: 0,
            mofuMood: 'cute', // 'cute' | 'sweat' | 'zipper' | 'shed'
            mofuSpeech: 'いらっしゃいませ〜🎀 どんどん遊んでネ♪',
            mofuSpeechTimer: 3.5,
            confetti: []
        };

        populateMachine(world);
        return world;
    }

    // Compute exact world positions of left & right mechanical claw tips!
    function getClawTips(crane, mods) {
        const cMult = mods ? mods.clawMult : 1.0;
        const spread = (16 + crane.openRatio * 34) * cMult;
        const armDrop = 46 - crane.openRatio * 8;
        const sinS = Math.sin(crane.swingAngle), cosS = Math.cos(crane.swingAngle);
        const pivotX = crane.x, pivotY = crane.y;
        const toWorld = (lx, ly) => ({
            x: pivotX + lx * cosS - ly * sinS,
            y: pivotY + lx * sinS + ly * cosS
        });
        return {
            left:  toWorld(-spread, armDrop),
            right: toWorld(spread, armDrop),
            center: toWorld(0, armDrop - 6),
            spread
        };
    }

    // Get 4 world-space corners of a rotated box prize
    function getBoxCorners(b) {
        const c = Math.cos(b.angle), s = Math.sin(b.angle);
        const hw = b.hw, hh = b.hh;
        return [
            { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
            { x: b.x + ( hw * c - -hh * s), y: b.y + ( hw * s + -hh * c) },
            { x: b.x + ( hw * c -  hh * s), y: b.y + ( hw * s +  hh * c) },
            { x: b.x + (-hw * c -  hh * s), y: b.y + (-hw * s +  hh * c) }
        ];
    }

    function collideBoxWithCircle(box, cx, cy, cr, restitution, friction, isStaticCircle) {
        // Transform circle center into box's local unrotated frame!
        const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
        const relX = cx - box.x, relY = cy - box.y;
        const lx = relX * c - relY * s;
        const ly = relX * s + relY * c;

        const clx = clamp(lx, -box.hw, box.hw);
        const cly = clamp(ly, -box.hh, box.hh);
        const dx = lx - clx, dy = ly - cly;
        const d2 = dx * dx + dy * dy;
        if (d2 >= cr * cr) return null;

        let nxL, nyL, pen;
        if (d2 > 0.0001) {
            const d = Math.sqrt(d2);
            nxL = dx / d; nyL = dy / d;
            pen = cr - d;
        } else {
            const ox = box.hw - Math.abs(lx), oy = box.hh - Math.abs(ly);
            if (ox < oy) { nxL = lx >= 0 ? 1 : -1; nyL = 0; pen = ox + cr; }
            else { nxL = 0; nyL = ly >= 0 ? 1 : -1; pen = oy + cr; }
        }

        // Rotate normal back to world space (pointing FROM box TO circle)
        const cw = Math.cos(box.angle), sw = Math.sin(box.angle);
        const nx = nxL * cw - nyL * sw;
        const ny = nxL * sw + nyL * cw;

        // Contact point on box surface in world space
        const contactX = box.x + (clx * cw - cly * sw);
        const contactY = box.y + (clx * sw + cly * cw);

        if (isStaticCircle) {
            // Push box away from static bar/claw tip
            box.x -= nx * pen;
            box.y -= ny * pen;

            const rx = contactX - box.x, ry = contactY - box.y;
            const vcx = box.vx - box.va * ry;
            const vcy = box.vy + box.va * rx;
            const vn = vcx * nx + vcy * ny; // Positive means moving into circle
            if (vn > 0) {
                const invM = 1 / box.mass;
                const invI = 1 / (box.mass * (box.hw * box.hw + box.hh * box.hh) * 0.34);
                const rCrossN = rx * ny - ry * nx;
                const denom = invM + rCrossN * rCrossN * invI;
                const j = (1 + restitution) * vn / denom;
                box.vx -= nx * j * invM;
                box.vy -= ny * j * invM;
                box.va -= rCrossN * j * invI;

                // Tangential friction along bar!
                const tx = -ny, ty = nx;
                const vt = vcx * tx + vcy * ty;
                const jt = clamp(vt / denom, -j * friction, j * friction);
                box.vx -= tx * jt * invM;
                box.vy -= ty * jt * invM;
                box.va -= (rx * ty - ry * tx) * jt * invI;
            }
        }
        return { nx, ny, pen, contactX, contactY };
    }

    function stepPrizesPhysics(world, dt, silent) {
        const m = world.machine;
        const prizes = world.prizes;
        const bars = world.bars || [];
        const G = 860;
        const guardTop = D.FLOOR_Y - (m.guardH || 74);

        // 1. Gravity & Integration
        for (let i = 0; i < prizes.length; i++) {
            const p = prizes[i];
            if (p.captured || p.grabbed) continue;
            p.vy += G * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle += p.va * dt;
            // Air / plush damping
            p.vx *= Math.pow(0.86, dt * 60 / 60);
            p.va *= Math.pow(0.92, dt * 60 / 60);
        }

        // 2. Constraints & Collisions (3 sub-iterations for rock-solid stacking & bar resting!)
        for (let iter = 0; iter < 3; iter++) {
            for (let i = 0; i < prizes.length; i++) {
                const p = prizes[i];
                if (p.captured || p.grabbed) continue;

                // Left & Right Glass Cabinet Walls
                const boundR = p.isBox ? Math.max(p.hw, p.hh) * 0.78 : p.r;
                if (p.isBox) {
                    const corners = getBoxCorners(p);
                    let minX = 9999, maxX = -9999, maxY = -9999;
                    let lowCorner = corners[0];
                    corners.forEach((cn) => {
                        if (cn.x < minX) minX = cn.x;
                        if (cn.x > maxX) maxX = cn.x;
                        if (cn.y > maxY) { maxY = cn.y; lowCorner = cn; }
                    });
                    if (minX < D.WALL_LEFT) { p.x += (D.WALL_LEFT - minX); p.vx = Math.abs(p.vx) * 0.25; }
                    if (maxX > D.WALL_RIGHT) { p.x -= (maxX - D.WALL_RIGHT); p.vx = -Math.abs(p.vx) * 0.25; }

                    // Floor collision (only in non-bridge machines for x >= CHUTE_RIGHT)
                    if (!m.barMode && p.x >= D.CHUTE_RIGHT - 6 && maxY > D.FLOOR_Y) {
                        const pen = maxY - D.FLOOR_Y;
                        p.y -= pen;
                        if (p.vy > 0) p.vy = -p.vy * 0.14;
                        p.vx *= 0.84;
                        // Self-leveling torque on flat floor
                        const rx = lowCorner.x - p.x;
                        p.va += (rx > 0 ? -1 : 1) * Math.min(0.4, pen * 0.04);
                        p.va *= 0.82;
                    }
                } else {
                    if (p.x - p.r < D.WALL_LEFT) { p.x = D.WALL_LEFT + p.r; p.vx = Math.abs(p.vx) * 0.28; }
                    if (p.x + p.r > D.WALL_RIGHT) { p.x = D.WALL_RIGHT - p.r; p.vx = -Math.abs(p.vx) * 0.28; }

                    // Floor collision (playfield side only — left chute is open!)
                    if (!m.barMode && p.x >= D.CHUTE_RIGHT + 2 && p.y + p.r > D.FLOOR_Y) {
                        p.y = D.FLOOR_Y - p.r;
                        if (p.vy > 45 && !silent && window.MC_AUDIO) window.MC_AUDIO.playBump(false);
                        if (p.vy > 0) p.vy = -p.vy * 0.18;
                        p.vx *= 0.86;
                        p.va = p.vx / Math.max(10, p.r) * 0.5;
                    }
                }

                // Transparent Acrylic Guard Wall at `x = CHUTE_RIGHT` (non-bridge machines)
                if (!m.barMode) {
                    const gX = D.CHUTE_RIGHT;
                    const gThick = 6;
                    if (p.y + boundR > guardTop && p.y - boundR < D.FLOOR_Y + 12) {
                        const distX = p.x - gX;
                        const minSep = (p.isBox ? p.hw * 0.85 : p.r) + gThick;
                        if (Math.abs(distX) < minSep) {
                            // If center is ABOVE top lip of guard, let it roll over the top smoothly!
                            if (p.y < guardTop + 6) {
                                const dy = p.y - guardTop;
                                const d = Math.hypot(distX, dy) || 1;
                                if (d < (p.isBox ? p.hh : p.r) + gThick) {
                                    const push = (p.isBox ? p.hh : p.r) + gThick - d;
                                    p.x += (distX / d) * push;
                                    p.y += (dy / d) * push;
                                    p.vx += (distX / d) * 28;
                                }
                            } else {
                                if (distX >= 0) {
                                    p.x = gX + minSep;
                                    if (p.vx < 0) p.vx = -p.vx * 0.25;
                                } else {
                                    p.x = gX - minSep;
                                    if (p.vx > 0) p.vx = -p.vx * 0.25;
                                }
                            }
                        }
                    }
                }

                // Bridge Bars (`barMode` red non-slip bars!)
                for (let b = 0; b < bars.length; b++) {
                    const bar = bars[b];
                    if (p.isBox) {
                        collideBoxWithCircle(p, bar.x, bar.y, bar.r, 0.08, 0.34, true);
                    } else {
                        const dx = p.x - bar.x, dy = p.y - bar.y;
                        const minD = p.r + bar.r;
                        const d2 = dx * dx + dy * dy;
                        if (d2 > 0.001 && d2 < minD * minD) {
                            const d = Math.sqrt(d2);
                            const nx = dx / d, ny = dy / d;
                            p.x += nx * (minD - d);
                            p.y += ny * (minD - d);
                            const vn = p.vx * nx + p.vy * ny;
                            if (vn < 0) { p.vx -= nx * vn * 1.1; p.vy -= ny * vn * 1.1; }
                            p.vx *= 0.90;
                        }
                    }
                }
            }

            // Prize-vs-Prize Collisions (soft plush stacking!)
            for (let i = 0; i < prizes.length; i++) {
                const a = prizes[i];
                if (a.captured || a.grabbed) continue;
                const ra = a.isBox ? (a.hw * 0.78) : a.r;
                for (let j = i + 1; j < prizes.length; j++) {
                    const b = prizes[j];
                    if (b.captured || b.grabbed) continue;
                    const rb = b.isBox ? (b.hw * 0.78) : b.r;
                    const dx = b.x - a.x, dy = b.y - a.y;
                    const minD = ra + rb;
                    const d2 = dx * dx + dy * dy;
                    if (d2 > 0.001 && d2 < minD * minD) {
                        const d = Math.sqrt(d2);
                        const nx = dx / d, ny = dy / d;
                        const pen = (minD - d) * 0.52;
                        const totM = a.mass + b.mass;
                        a.x -= nx * pen * (b.mass / totM);
                        a.y -= ny * pen * (b.mass / totM);
                        b.x += nx * pen * (a.mass / totM);
                        b.y += ny * pen * (a.mass / totM);

                        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
                        const vn = rvx * nx + rvy * ny;
                        if (vn < 0) {
                            const jImp = -1.14 * vn / (1 / a.mass + 1 / b.mass);
                            a.vx -= (jImp / a.mass) * nx; a.vy -= (jImp / a.mass) * ny;
                            b.vx += (jImp / b.mass) * nx; b.vy += (jImp / b.mass) * ny;
                            // Mild rolling friction
                            const tx = -ny, ty = nx;
                            const vt = rvx * tx + rvy * ty;
                            a.vx += tx * vt * 0.12; b.vx -= tx * vt * 0.12;
                            a.va -= vt * 0.004; b.va += vt * 0.004;
                        }
                    }
                }
            }
        }

        // 3. Check Prize Drop into GET Chute!
        if (!silent) {
            for (let i = prizes.length - 1; i >= 0; i--) {
                const p = prizes[i];
                if (p.captured || p.grabbed) continue;
                const wonBridge = m.barMode && p.y > D.FLOOR_Y - 12;
                const wonChute = !m.barMode && p.x < D.CHUTE_RIGHT - 4 && p.y > D.FLOOR_Y - 8;
                if (wonBridge || wonChute) {
                    p.captured = true;
                    world.wonThisTurn.push(p.def);
                    prizes.splice(i, 1);
                    spawnConfetti(world, p.x, D.FLOOR_Y - 18, 22);
                    if (world.callbacks.onPrizeCaptured) {
                        world.callbacks.onPrizeCaptured(p.def);
                    }
                }
            }
        }
    }

    function spawnConfetti(world, x, y, count) {
        const cols = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
        for (let i = 0; i < (count || 16); i++) {
            const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
            const s = 90 + Math.random() * 210;
            world.confetti.push({
                x, y,
                vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
                col: cols[i % cols.length],
                w: 5 + Math.random() * 4, h: 4 + Math.random() * 3,
                ang: Math.random() * 6.28, va: (Math.random() - 0.5) * 14,
                life: 1.4 + Math.random() * 0.6, maxLife: 2.0
            });
        }
    }

    // Claw-Tip Tactile Push & Bridge-Box Corner Hook Physics!
    function applyClawTipContacts(world, tips, mode, dt) {
        // mode: 'descend' (push down!) | 'close' (pinch inward & hook corners!)
        const clawPts = [
            { pt: tips.left,  side: -1 },
            { pt: tips.right, side: 1 }
        ];
        const tipR = 8;
        let touchedAny = false;
        const cMult = world.mods ? world.mods.clawMult : 1.0;

        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            if (p.captured || p.grabbed) continue;
            for (let k = 0; k < 2; k++) {
                const { pt, side } = clawPts[k];
                if (p.isBox) {
                    const hit = collideBoxWithCircle(p, pt.x, pt.y, tipR, 0.12, 0.45, true);
                    if (hit) {
                        touchedAny = true;
                        const rx = hit.contactX - p.x, ry = hit.contactY - p.y;
                        if (mode === 'descend') {
                            // Downward push-in technique (押し込み)! Applies strong torque if pushing off-center!
                            p.vy += 95 * dt * 12;
                            p.va += (rx / Math.max(12, p.hw)) * 5.4 * dt * 10;
                        } else if (mode === 'close') {
                            // Inward hook / corner-flip technique (角掛け / くるりんぱ)!
                            const pullDir = -side; // Left claw pulls right (+1), Right claw pulls left (-1)
                            const power = (world.crane.assistActive ? 1.55 : 1.0) * cMult;
                            p.vx += pullDir * 145 * power * dt * 8;
                            p.vy -= 55 * power * dt * 8;
                            // Strong rotational flip torque when catching an off-center corner!
                            const cornerFactor = clamp(rx / Math.max(12, p.hw), -1, 1);
                            p.va += (pullDir * (ry > 0 ? -1 : 1) * 4.5 + cornerFactor * -3.5) * power * dt * 12;
                        }
                    }
                } else {
                    const dx = p.x - pt.x, dy = p.y - pt.y;
                    const minD = p.r + tipR;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < minD * minD) {
                        touchedAny = true;
                        const d = Math.sqrt(d2) || 1;
                        const nx = dx / d, ny = dy / d;
                        const pen = minD - d;
                        p.x += nx * pen * 0.65;
                        p.y += ny * pen * 0.65;
                        if (mode === 'descend') {
                            p.vx += nx * 42;
                            p.vy += Math.max(25, ny * 65);
                        } else if (mode === 'close') {
                            const pullDir = -side;
                            p.vx += pullDir * 68 * cMult;
                            p.vy -= 26;
                        }
                    }
                }
            }
        }
        return touchedAny;
    }

    function attemptGrabPrize(world, tips) {
        const cr = world.crane;
        const gMult = (world.mods ? world.mods.gripMult : 1.0) * (cr.assistActive ? 1.85 : 1.0);
        const cMult = world.mods ? world.mods.clawMult : 1.0;

        // Find best prize centered between the two claws!
        let best = null, bestScore = 9999;
        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            if (p.captured) continue;
            const dx = Math.abs(p.x - tips.center.x);
            const dy = Math.abs(p.y - tips.center.y);
            const maxX = (p.isBox ? p.hw * 0.86 : p.r * 0.96) * cMult;
            const maxY = (p.isBox ? p.hh + 22 : p.r + 22);
            if (dx <= maxX && dy <= maxY) {
                const sc = dx * 1.4 + dy;
                if (sc < bestScore) { bestScore = sc; best = p; }
            }
        }
        if (!best) return false;

        // On bridge machines, heavy boxes resist pure straight-up lift unless assisted or upgraded,
        // instead giving a satisfying partial lift + dramatic corner-tilt drop through the bars!
        const dxNorm = Math.abs(best.x - tips.center.x) / Math.max(10, best.isBox ? best.hw : best.r);
        const centering = clamp(1.0 - dxNorm * 0.92, 0.08, 1.0);
        const strength = (centering * gMult) / Math.max(0.85, best.mass);

        // If centered reasonably well -> attach to claw!
        if (strength >= 0.42 || cr.assistActive) {
            best.grabbed = true;
            best.vx = 0; best.vy = 0;
            cr.grabbedPrize = best;
            cr.grabOffsetX = clamp(best.x - tips.center.x, -16, 16);
            cr.grabOffsetY = clamp(best.y - tips.center.y, -12, 14);
            cr.grabStrength = strength;

            // Compute realistic slip timer:
            // Strong centered grip (>= 0.82) or Assist -> holds all the way to the chute!
            // Medium grip -> carries partway then slips dramatically (often toward chute or tilting on bars!)
            if (cr.assistActive || strength >= 0.80) {
                best.slipTimer = 99.0; // Solid iron grip!
            } else if (world.machine.barMode) {
                // Bridge box lifts & tilts off the bars cleanly!
                best.slipTimer = 0.25 + strength * 0.65;
            } else {
                best.slipTimer = 0.55 + Math.pow(strength, 1.6) * 2.4 + Math.random() * 0.55;
            }
            return true;
        }
        return false;
    }

    function stepCrane(world, dt) {
        const cr = world.crane;
        const m = world.machine;
        const motor = world.mods ? world.mods.motorMult : 1.0;

        // Gentle pendulum sway physics for crane head!
        const targetSwing = cr.moveDir * -0.10;
        cr.swingVel += (targetSwing - cr.swingAngle) * 26 * dt;
        cr.swingVel *= Math.pow(0.88, dt * 60 / 60);
        cr.swingAngle = clamp(cr.swingAngle + cr.swingVel * dt, -0.22, 0.22);

        if (cr.state === 'moving') {
            if (cr.moveDir !== 0) {
                cr.x = clamp(cr.x + cr.moveDir * 175 * motor * dt, cr.minX, cr.maxX);
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 155);
            } else {
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(false);
            }
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 3.5);
        } else if (cr.state === 'descending') {
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 5.0);
            const dropSpd = 205 * motor;
            cr.y += dropSpd * dt;
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 118);

            const tips = getClawTips(cr, world.mods);
            const touched = applyClawTipContacts(world, tips, 'descend', dt);

            // Stop if player tapped "途中止め!!", hit bottom floor/bar depth, OR pressed firmly into prizes!
            const maxDepth = m.barMode ? 344 : (D.FLOOR_Y - 52);
            const stopDepthReached = cr.y >= maxDepth;
            const touchedDeep = touched && cr.y >= (m.barMode ? 286 : 250) && cr.stateTimer > 0.14;
            cr.stateTimer += dt;

            if (cr.stopRequested || stopDepthReached || touchedDeep) {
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
            cr.openRatio = Math.max(0.10, cr.openRatio - dt * 2.6);
            const tips = getClawTips(cr, world.mods);
            applyClawTipContacts(world, tips, 'close', dt);

            if (cr.stateTimer >= 0.36) {
                attemptGrabPrize(world, tips);
                cr.state = 'lifting';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'lifting') {
            const liftSpd = 165 * motor;
            cr.y = Math.max(cr.minY, cr.y - liftSpd * dt);
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 132);

            const gp = cr.grabbedPrize;
            if (gp) {
                const tips = getClawTips(cr, world.mods);
                gp.x = tips.center.x + cr.grabOffsetX;
                gp.y = tips.center.y + cr.grabOffsetY;
                gp.angle += (cr.grabOffsetX * 0.035 - gp.angle * 0.15) * dt * 6;
                gp.slipTimer -= dt;
                if (gp.slipTimer <= 0) {
                    // Dramatic slip! Imparts natural rotational tilt & slight roll!
                    gp.grabbed = false;
                    gp.vx = (cr.grabOffsetX > 0 ? -1 : 1) * 42 + (Math.random() - 0.5) * 30;
                    gp.vy = 20;
                    gp.va = (cr.grabOffsetX >= 0 ? 1 : -1) * (2.6 + Math.random() * 1.8);
                    cr.grabbedPrize = null;
                }
            }

            if (cr.y <= cr.minY + 1) {
                cr.y = cr.minY;
                cr.state = 'returning';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'returning') {
            const retX = 84; // Drop Chute center
            const dx = retX - cr.x;
            const step = 185 * motor * dt;
            if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(true, 165);
            if (Math.abs(dx) <= step) {
                cr.x = retX;
                cr.moveDir = 0;
                cr.state = 'opening';
                cr.stateTimer = 0;
                if (window.MC_AUDIO) window.MC_AUDIO.setMotorHum(false);
            } else {
                cr.moveDir = dx > 0 ? 1 : -1;
                cr.x += cr.moveDir * step;
            }

            const gp = cr.grabbedPrize;
            if (gp) {
                const tips = getClawTips(cr, world.mods);
                gp.x = tips.center.x + cr.grabOffsetX;
                gp.y = tips.center.y + cr.grabOffsetY;
                gp.slipTimer -= dt;
                if (gp.slipTimer <= 0) {
                    gp.grabbed = false;
                    gp.vx = cr.moveDir * 85;
                    gp.vy = 15;
                    gp.va = (Math.random() - 0.5) * 3.0;
                    cr.grabbedPrize = null;
                }
            }
        } else if (cr.state === 'opening') {
            cr.stateTimer += dt;
            cr.openRatio = Math.min(1.0, cr.openRatio + dt * 3.8);
            if (cr.grabbedPrize && cr.stateTimer >= 0.14) {
                const gp = cr.grabbedPrize;
                gp.grabbed = false;
                gp.vx = (Math.random() - 0.5) * 18;
                gp.vy = 35;
                cr.grabbedPrize = null;
            }
            if (cr.stateTimer >= 0.45) {
                cr.state = 'settle';
                cr.stateTimer = 0;
            }
        } else if (cr.state === 'settle') {
            cr.stateTimer += dt;
            cr.openRatio = Math.max(0.15, cr.openRatio - dt * 2.2);
            // Wait until falling/rolling prizes settle (or max 1.35s)
            const stillMoving = world.prizes.some((p) => !p.captured && (Math.hypot(p.vx, p.vy) > 26 || (p.y > D.FLOOR_Y - 60 && p.x < D.CHUTE_RIGHT)));
            if ((cr.stateTimer >= 0.85 && !stillMoving) || cr.stateTimer >= 1.55) {
                cr.state = 'ready';
                cr.assistActive = false;
                world.playActive = false;
                if (world.callbacks.onTurnFinished) {
                    world.callbacks.onTurnFinished(world.wonThisTurn.slice());
                }
                world.wonThisTurn = [];
                // Auto-replenish if machine got nearly emptied!
                const minLeft = m.barMode ? 1 : 4;
                if (world.prizes.length <= minLeft) {
                    populateMachine(world);
                }
            }
        }
    }

    function step(world, dt) {
        if (!world) return;
        world.time += dt;
        if (world.mofuSpeechTimer > 0) world.mofuSpeechTimer = Math.max(0, world.mofuSpeechTimer - dt);

        stepCrane(world, dt);
        stepPrizesPhysics(world, dt, false);

        // Confetti update
        for (let i = world.confetti.length - 1; i >= 0; i--) {
            const c = world.confetti[i];
            c.life -= dt;
            c.vy += 320 * dt;
            c.x += c.vx * dt; c.y += c.vy * dt;
            c.ang += c.va * dt;
            if (c.life <= 0) world.confetti.splice(i, 1);
        }
    }

    window.MC_PHYSICS = {
        createWorld,
        populateMachine,
        getClawTips,
        step
    };
})();
