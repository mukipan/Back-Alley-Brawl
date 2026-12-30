// ============================================================================
// 路地裏シェル・ビリヤード!! — 本格2D撞球物理・スピン・予測線レイキャスト・CPUハスラーAI
// ============================================================================
(function () {
    'use strict';

    const D = window.KB_DATA;
    const T = D.TABLE;

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function pickRandomRunners(count) {
        return shuffle(D.RUNNER_POOL).slice(0, count);
    }

    function makeBall(num, charObj, x, y) {
        return {
            num, // 0 = cue ball (kouramaru), 1..9 = target balls
            charId: num === 0 ? 'kouramaru' : (charObj ? charObj.id : 'ryuji'),
            charName: num === 0 ? '甲羅丸' : (charObj ? charObj.name : '龍'),
            x, y,
            vx: 0, vy: 0,
            r: T.BALL_R,
            spinX: 0, // Side English (-1..+1)
            spinY: 0, // Follow/Draw (-1..+1)
            shellSpinAngle: 0,
            runPhase: Math.random() * 6.28,
            facing: 1,
            hitFlash: 0,
            pocketed: false,
            fallingPocket: null, // { x, y, prog }
            dustCd: 0
        };
    }

    // Classic Diamond 9-Ball Rack (1 at front apex, 9 dead center!)
    function createNineBallRack() {
        const runners = pickRandomRunners(9);
        const balls = [makeBall(0, null, T.HEAD_SPOT_X, T.HEAD_SPOT_Y)];
        const sp = T.BALL_R * 2 + 1.4;
        const dx = sp * Math.cos(Math.PI / 6); // ~33.6
        const dy = sp * 0.5;                   // ~19.7
        const ox = T.FOOT_SPOT_X;
        const oy = T.FOOT_SPOT_Y;

        // Diamond positions (column 0..4)
        const midNums = shuffle([2, 3, 4, 5, 6, 7, 8]);
        const layout = [
            { num: 1,          x: ox,          y: oy },
            { num: midNums[0], x: ox + dx,     y: oy - dy },
            { num: midNums[1], x: ox + dx,     y: oy + dy },
            { num: midNums[2], x: ox + dx * 2, y: oy - dy * 2 },
            { num: 9,          x: ox + dx * 2, y: oy },
            { num: midNums[3], x: ox + dx * 2, y: oy + dy * 2 },
            { num: midNums[4], x: ox + dx * 3, y: oy - dy },
            { num: midNums[5], x: ox + dx * 3, y: oy + dy },
            { num: midNums[6], x: ox + dx * 4, y: oy }
        ];
        layout.forEach((slot, idx) => {
            balls.push(makeBall(slot.num, runners[idx], slot.x, slot.y));
        });
        return balls;
    }

    function createTrickRack(stageDef) {
        const runners = pickRandomRunners(stageDef.balls.length);
        const balls = [makeBall(0, null, stageDef.cue.x, stageDef.cue.y)];
        stageDef.balls.forEach((slot, idx) => {
            balls.push(makeBall(slot.num, runners[idx], slot.x, slot.y));
        });
        return balls;
    }

    function getCueBall(balls) {
        return balls.find((b) => b.num === 0) || null;
    }

    function getLowestBall(balls) {
        let best = null;
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.num > 0 && !b.pocketed && !b.fallingPocket) {
                if (!best || b.num < best.num) best = b;
            }
        }
        return best;
    }

    function areBallsMoving(balls) {
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.fallingPocket) return true;
            if (!b.pocketed && Math.hypot(b.vx, b.vy) > 6.5) return true;
        }
        return false;
    }

    // Safe non-overlapping spot for Cue Ball placement (Ball-In-Hand) or Respot 9-Ball!
    function findSafeSpot(balls, wantX, wantY, ignoreNum) {
        const margin = T.BALL_R + 4;
        let x = clamp(wantX, T.MIN_X + margin, T.MAX_X - margin);
        let y = clamp(wantY, T.MIN_Y + margin, T.MAX_Y - margin);

        const isClear = (cx, cy) => {
            for (let i = 0; i < D.POCKETS.length; i++) {
                if (Math.hypot(cx - D.POCKETS[i].x, cy - D.POCKETS[i].y) < D.POCKETS[i].r + T.BALL_R + 2) return false;
            }
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.num === ignoreNum || b.pocketed || b.fallingPocket) continue;
                if (Math.hypot(cx - b.x, cy - b.y) < T.BALL_R * 2 + 4) return false;
            }
            return true;
        };

        if (isClear(x, y)) return { x, y };
        for (let rad = 12; rad <= 220; rad += 12) {
            for (let a = 0; a < 16; a++) {
                const ang = (a / 16) * Math.PI * 2;
                const nx = clamp(x + Math.cos(ang) * rad, T.MIN_X + margin, T.MAX_X - margin);
                const ny = clamp(y + Math.sin(ang) * rad, T.MIN_Y + margin, T.MAX_Y - margin);
                if (isClear(nx, ny)) return { x: nx, y: ny };
            }
        }
        return { x: T.HEAD_SPOT_X, y: T.HEAD_SPOT_Y };
    }

    // =========================================================================
    // Exact Circle-Sweep Aim Raycast (Cue Ball -> First Ball / Rail Contact!)
    // =========================================================================
    function computeAimPreview(balls, angle, guideMult) {
        const cue = getCueBall(balls);
        if (!cue || cue.pocketed) return null;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const R = T.BALL_R;
        let bestT = 2000;
        let hitBall = null;
        let hitRail = null; // 'L'|'R'|'T'|'B'

        // 1. Ray vs 4 table cushions (shrunk by ball radius R)
        const minX = T.MIN_X + R, maxX = T.MAX_X - R;
        const minY = T.MIN_Y + R, maxY = T.MAX_Y - R;
        if (dx < -1e-5) { const t = (minX - cue.x) / dx; if (t > 0 && t < bestT) { bestT = t; hitRail = 'L'; } }
        if (dx >  1e-5) { const t = (maxX - cue.x) / dx; if (t > 0 && t < bestT) { bestT = t; hitRail = 'R'; } }
        if (dy < -1e-5) { const t = (minY - cue.y) / dy; if (t > 0 && t < bestT) { bestT = t; hitRail = 'T'; } }
        if (dy >  1e-5) { const t = (maxY - cue.y) / dy; if (t > 0 && t < bestT) { bestT = t; hitRail = 'B'; } }

        // 2. Circle-sweep ray vs every active object ball (combined radius 2R)
        const combR = R * 2;
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.num === 0 || b.pocketed || b.fallingPocket) continue;
            const fx = cue.x - b.x, fy = cue.y - b.y;
            const proj = fx * dx + fy * dy;
            if (proj >= 0) continue; // Ball is behind aim direction
            const c = fx * fx + fy * fy - combR * combR;
            const disc = proj * proj - c;
            if (disc < 0) continue;
            const t = -proj - Math.sqrt(disc);
            if (t > 0 && t < bestT) {
                bestT = t;
                hitBall = b;
                hitRail = null;
            }
        }

        const gx = cue.x + dx * bestT;
        const gy = cue.y + dy * bestT;
        const out = { gx, gy, hitBall, hitRail, objLine: null, cueLine: null, bounceLine: null };

        const gLen = 115 * (guideMult || 1.0);
        if (hitBall) {
            // Exact elastic normal along line of centers!
            const nx = (hitBall.x - gx) / combR;
            const ny = (hitBall.y - gy) / combR;
            out.objLine = { x0: hitBall.x, y0: hitBall.y, x1: hitBall.x + nx * gLen, y1: hitBall.y + ny * gLen };

            // Tangent deflection line for cue ball
            const dot = dx * nx + dy * ny;
            let tx = dx - dot * nx, ty = dy - dot * ny;
            const tl = Math.hypot(tx, ty);
            if (tl > 0.05) {
                tx /= tl; ty /= tl;
                out.cueLine = { x0: gx, y0: gy, x1: gx + tx * (gLen * 0.55), y1: gy + ty * (gLen * 0.55) };
            }
        } else if (hitRail) {
            const rdx = (hitRail === 'L' || hitRail === 'R') ? -dx : dx;
            const rdy = (hitRail === 'T' || hitRail === 'B') ? -dy : dy;
            out.bounceLine = { x0: gx, y0: gy, x1: gx + rdx * (gLen * 0.78), y1: gy + rdy * (gLen * 0.78) };
        }
        return out;
    }

    // =========================================================================
    // Sub-Stepped 60FPS Billiard Simulation Step
    // =========================================================================
    function stepSimulation(match, dt) {
        const balls = match.balls;
        const SUB = 4;
        const h = dt / SUB;
        const R = T.BALL_R;
        const spinMult = match.mods ? match.mods.spinMult : 1.0;

        // Animate pocket-falling balls smoothly into the dark pocket center!
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
            if (b.fallingPocket) {
                b.fallingPocket.prog += dt * 3.8;
                b.x += (b.fallingPocket.x - b.x) * Math.min(1, dt * 16);
                b.y += (b.fallingPocket.y - b.y) * Math.min(1, dt * 16);
                b.shellSpinAngle += dt * 18;
                if (b.fallingPocket.prog >= 1.0) {
                    b.pocketed = true;
                    b.fallingPocket = null;
                    b.vx = 0; b.vy = 0;
                }
            }
        }

        for (let sub = 0; sub < SUB; sub++) {
            // 1. Integrate + Authentic Felt Friction (gentle rolling drag + clean stop threshold)
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.pocketed || b.fallingPocket) continue;
                b.x += b.vx * h;
                b.y += b.vy * h;

                const spd = Math.hypot(b.vx, b.vy);
                if (spd > 0.01) {
                    // Exponential + slight linear rolling friction so balls decelerate naturally & stop crisply!
                    const drag = Math.max(0, spd - (52 * h + spd * 0.62 * h));
                    const ratio = drag / spd;
                    b.vx *= ratio;
                    b.vy *= ratio;
                    if (drag < 4.5) { b.vx = 0; b.vy = 0; b.spinX = 0; b.spinY = 0; }
                }
                b.spinX *= Math.pow(0.55, h);
                b.spinY *= Math.pow(0.68, h);
            }

            // 2. Pocket Capture Check (before rail bounce so balls near pocket jaws drop in smoothly!)
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.pocketed || b.fallingPocket) continue;
                for (let p = 0; p < D.POCKETS.length; p++) {
                    const pk = D.POCKETS[p];
                    const dist = Math.hypot(b.x - pk.x, b.y - pk.y);
                    if (dist < pk.r) {
                        b.fallingPocket = { x: pk.x, y: pk.y, prog: 0 };
                        b.vx *= 0.25; b.vy *= 0.25;
                        match.shotReport.pocketed.push(b);
                        if (window.KB_AUDIO) window.KB_AUDIO.playPocketDrop(b.num === 9, b.num === 0);
                        if (match.onBallPocketed) match.onBallPocketed(b, pk);
                        break;
                    }
                }
            }

            // 3. Cushion / Rail Bounces (skipping near pocket mouths so jaw drops feel realistic!)
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.pocketed || b.fallingPocket) continue;
                const nearPocket = D.POCKETS.some((pk) => Math.hypot(b.x - pk.x, b.y - pk.y) < pk.r + 7);
                if (nearPocket) continue;

                let bounced = false;
                let impactSpd = 0;
                const restRail = 0.84;
                if (b.x - R < T.MIN_X) {
                    b.x = T.MIN_X + R;
                    impactSpd = Math.abs(b.vx);
                    b.vx = Math.abs(b.vx) * restRail;
                    if (b.num === 0 && Math.abs(b.spinX) > 0.05) { b.vy += b.spinX * impactSpd * 0.26 * spinMult; b.spinX *= 0.4; }
                    bounced = true;
                } else if (b.x + R > T.MAX_X) {
                    b.x = T.MAX_X - R;
                    impactSpd = Math.abs(b.vx);
                    b.vx = -Math.abs(b.vx) * restRail;
                    if (b.num === 0 && Math.abs(b.spinX) > 0.05) { b.vy -= b.spinX * impactSpd * 0.26 * spinMult; b.spinX *= 0.4; }
                    bounced = true;
                }
                if (b.y - R < T.MIN_Y) {
                    b.y = T.MIN_Y + R;
                    impactSpd = Math.max(impactSpd, Math.abs(b.vy));
                    b.vy = Math.abs(b.vy) * restRail;
                    if (b.num === 0 && Math.abs(b.spinX) > 0.05) { b.vx -= b.spinX * impactSpd * 0.26 * spinMult; b.spinX *= 0.4; }
                    bounced = true;
                } else if (b.y + R > T.MAX_Y) {
                    b.y = T.MAX_Y - R;
                    impactSpd = Math.max(impactSpd, Math.abs(b.vy));
                    b.vy = -Math.abs(b.vy) * restRail;
                    if (b.num === 0 && Math.abs(b.spinX) > 0.05) { b.vx += b.spinX * impactSpd * 0.26 * spinMult; b.spinX *= 0.4; }
                    bounced = true;
                }
                if (bounced) {
                    match.shotReport.railHit = true;
                    if (impactSpd > 35 && window.KB_AUDIO) window.KB_AUDIO.playRailBounce(impactSpd / 650);
                }
            }

            // 4. Ball-vs-Ball Elastic Collisions + Follow/Draw Spin + Turbo Shockwave!
            const minD = R * 2;
            const minD2 = minD * minD;
            for (let i = 0; i < balls.length; i++) {
                const a = balls[i];
                if (a.pocketed || a.fallingPocket) continue;
                for (let j = i + 1; j < balls.length; j++) {
                    const b = balls[j];
                    if (b.pocketed || b.fallingPocket) continue;
                    const dx = b.x - a.x, dy = b.y - a.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 <= 1e-6 || d2 >= minD2) continue;

                    const d = Math.sqrt(d2);
                    const nx = dx / d, ny = dy / d;
                    const pen = (minD - d) * 0.51;
                    a.x -= nx * pen; a.y -= ny * pen;
                    b.x += nx * pen; b.y += ny * pen;

                    const rvx = a.vx - b.vx, rvy = a.vy - b.vy;
                    const vn = rvx * nx + rvy * ny;
                    if (vn <= 0) continue;

                    // Record first object ball struck by Cue Ball (for Nine-Ball foul rules!)
                    if (a.num === 0 && match.shotReport.firstHitNum === null) match.shotReport.firstHitNum = b.num;
                    if (b.num === 0 && match.shotReport.firstHitNum === null) match.shotReport.firstHitNum = a.num;

                    const rest = 0.94;
                    const imp = vn * (1 + rest) * 0.5;
                    a.vx -= imp * nx; a.vy -= imp * ny;
                    b.vx += imp * nx; b.vy += imp * ny;

                    // Apply Authentic Follow (押し球) & Draw (引き球) Spin on Cue Ball first contact!
                    const cueBall = (a.num === 0) ? a : ((b.num === 0) ? b : null);
                    const other = (cueBall === a) ? b : a;
                    if (cueBall && Math.abs(cueBall.spinY) > 0.05) {
                        // Direction from cue toward struck ball is (+nx, +ny) if cue===a else (-nx, -ny)
                        const sgn = (cueBall === a) ? 1 : -1;
                        const followMag = cueBall.spinY * vn * 0.42 * spinMult;
                        cueBall.vx += sgn * nx * followMag;
                        cueBall.vy += sgn * ny * followMag;
                        cueBall.spinY *= 0.25;
                    }

                    // Shell Turbo Skill Shockwave burst on first impact!
                    if (cueBall && match.turboActiveOnShot && !match.shotReport.turboBurstDone) {
                        match.shotReport.turboBurstDone = true;
                        const sgn = (cueBall === a) ? 1 : -1;
                        other.vx += sgn * nx * 135 * (match.mods ? Math.sqrt(match.mods.skillMult) : 1);
                        other.vy += sgn * ny * 135 * (match.mods ? Math.sqrt(match.mods.skillMult) : 1);
                        if (match.onShockwave) match.onShockwave((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
                    }

                    // Character Hit Reaction + Crisp Clack SFX!
                    if (vn > 55) {
                        if (a.num > 0) a.hitFlash = 0.22;
                        if (b.num > 0) b.hitFlash = 0.22;
                        if (window.KB_AUDIO) window.KB_AUDIO.playBallCollide(vn / 700);
                        if (match.onImpactSpark) match.onImpactSpark((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, vn);
                    }
                }
            }
        }

        // 5. Update Character Running Animation Phases, Facing & Dust Puffs!
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.pocketed || b.fallingPocket) continue;
            const spd = Math.hypot(b.vx, b.vy);
            if (b.num === 0) {
                b.shellSpinAngle += (spd / 22) * dt;
            }
            if (spd > 14) {
                b.runPhase += (6.5 + spd * 0.042) * dt;
                if (Math.abs(b.vx) > 8) b.facing = b.vx >= 0 ? 1 : -1;
                b.dustCd -= dt;
                if (b.dustCd <= 0 && spd > 95 && match.onRunDust) {
                    b.dustCd = Math.max(0.045, 0.16 - spd * 0.00012);
                    match.onRunDust(b.x, b.y, b.num === 0 && match.turboActiveOnShot);
                }
            }
        }
    }

    // =========================================================================
    // Smart CPU Hustler Shot AI (Evaluates All 6 Pockets + Ghost Ball + Obstructions!)
    // =========================================================================
    function computeCpuShot(balls, aiSkill) {
        const cue = getCueBall(balls);
        const target = getLowestBall(balls);
        if (!cue || !target) return { angle: 0, power: 0.6, spinX: 0, spinY: 0 };

        const R = T.BALL_R;
        const isPathClear = (x0, y0, x1, y1, ignoreNums) => {
            const dx = x1 - x0, dy = y1 - y0;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len, uy = dy / len;
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.pocketed || b.fallingPocket || ignoreNums.includes(b.num)) continue;
                const px = b.x - x0, py = b.y - y0;
                const proj = px * ux + py * uy;
                if (proj <= 0 || proj >= len) continue;
                const perp = Math.abs(px * (-uy) + py * ux);
                if (perp < R * 1.92) return false;
            }
            return true;
        };

        let bestShot = null;
        let bestScore = -9999;

        for (let p = 0; p < D.POCKETS.length; p++) {
            const pk = D.POCKETS[p];
            const toPkX = pk.x - target.x, toPkY = pk.y - target.y;
            const dTP = Math.hypot(toPkX, toPkY) || 1;
            const ux = toPkX / dTP, uy = toPkY / dTP;

            // Ghost ball position directly behind target ball along pocket line
            const gx = target.x - ux * (R * 2);
            const gy = target.y - uy * (R * 2);
            if (gx < T.MIN_X + R || gx > T.MAX_X - R || gy < T.MIN_Y + R || gy > T.MAX_Y - R) continue;

            const toGX = gx - cue.x, toGY = gy - cue.y;
            const dCG = Math.hypot(toGX, toGY) || 1;
            const cx = toGX / dCG, cy = toGY / dCG;

            // Cut angle alignment (1.0 = straight in, <= 0.25 = too thin!)
            const cutCos = cx * ux + cy * uy;
            if (cutCos < 0.22) continue;

            const clear1 = isPathClear(cue.x, cue.y, gx, gy, [0, target.num]);
            const clear2 = isPathClear(target.x, target.y, pk.x, pk.y, [0, target.num]);
            let score = cutCos * 120 - (dTP + dCG) * 0.08 + (clear1 ? 85 : -90) + (clear2 ? 75 : -80);
            if (pk.corner) score += 14;
            if (score > bestScore) {
                bestScore = score;
                bestShot = {
                    angle: Math.atan2(toGY, toGX),
                    power: clamp(0.42 + (dCG + dTP) / 1450 + (1 - cutCos) * 0.22, 0.42, 0.92),
                    spinX: 0,
                    spinY: (cutCos > 0.72) ? 0.25 : 0
                };
            }
        }

        if (!bestShot) {
            // Fallback: direct legal hit onto lowest ball (never forfeits aim!)
            bestShot = {
                angle: Math.atan2(target.y - cue.y, target.x - cue.x),
                power: 0.65,
                spinX: 0,
                spinY: 0
            };
        }

        // Apply realistic human aim jitter inversely proportional to Hustler's `aiSkill`!
        const skill = clamp(aiSkill || 0.5, 0.2, 0.95);
        const maxJitter = (1.0 - skill) * 0.145;
        bestShot.angle += (Math.random() - 0.5) * 2 * maxJitter;
        return bestShot;
    }

    function computeCpuBallInHandPos(balls) {
        const target = getLowestBall(balls);
        if (!target) return findSafeSpot(balls, T.HEAD_SPOT_X, T.HEAD_SPOT_Y, 0);
        // Find easiest pocket for target ball and place cue ball right behind it!
        let bestP = D.POCKETS[0], bestD = 9999;
        D.POCKETS.forEach((pk) => {
            const d = Math.hypot(pk.x - target.x, pk.y - target.y);
            if (d < bestD) { bestD = d; bestP = pk; }
        });
        const dx = bestP.x - target.x, dy = bestP.y - target.y;
        const d = Math.hypot(dx, dy) || 1;
        return findSafeSpot(balls, target.x - (dx / d) * 145, target.y - (dy / d) * 145, 0);
    }

    window.KB_PHYSICS = {
        createNineBallRack,
        createTrickRack,
        getCueBall,
        getLowestBall,
        areBallsMoving,
        findSafeSpot,
        computeAimPreview,
        stepSimulation,
        computeCpuShot,
        computeCpuBallInHandPos
    };
})();
