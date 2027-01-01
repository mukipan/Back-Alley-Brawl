// ============================================================================
// コインロッカー404 — サブステップ2D剛体物理＆呪物合体エンジン (v1)
// ============================================================================
(function () {
    'use strict';

    const GRAVITY = 1040;
    const SUBSTEPS = 8;
    const LINEAR_DAMP = 0.995;
    const ANGULAR_DAMP = 0.985;
    const RESTITUTION = 0.16;
    const WALL_RESTITUTION = 0.20;
    const FRICTION = 0.16;
    const MAX_SPEED = 780;

    function clampSpeed(b) {
        const spdSq = b.vx * b.vx + b.vy * b.vy;
        if (spdSq > MAX_SPEED * MAX_SPEED) {
            const s = MAX_SPEED / Math.sqrt(spdSq);
            b.vx *= s;
            b.vy *= s;
        }
    }

    // 3 gentle depenetration passes so newly merged larger bodies never violently pop neighbors!
    function relaxNewBody(nb, bodies, W, H) {
        for (let pass = 0; pass < 3; pass++) {
            for (let i = 0; i < bodies.length; i++) {
                const o = bodies[i];
                if (o === nb || o.merging) continue;
                const dx = o.x - nb.x, dy = o.y - nb.y;
                const minD = o.r + nb.r;
                const dSq = dx * dx + dy * dy;
                if (dSq < minD * minD) {
                    const d = Math.sqrt(dSq) || 0.001;
                    const ov = minD - d;
                    const nx = dx / d, ny = dy / d;
                    const invSum = nb.invMass + o.invMass;
                    const c = (ov * 0.65) / invSum;
                    nb.x -= nx * c * nb.invMass;
                    nb.y -= ny * c * nb.invMass;
                    o.x  += nx * c * o.invMass;
                    o.y  += ny * c * o.invMass;
                }
            }
            nb.x = Math.max(nb.r, Math.min(W - nb.r, nb.x));
            nb.y = Math.min(H - nb.r, nb.y);
        }
    }

    let nextBodyId = 1;

    function createBody(opts) {
        const D = window.L404_DATA;
        const isSpecial = !!opts.special;
        const spec = isSpecial ? D.SPECIALS[opts.special] : D.TIERS[opts.lv - 1];
        return {
            id: nextBodyId++,
            lv: isSpecial ? 0 : spec.lv,
            special: isSpecial ? opts.special : null,
            r: spec.r,
            mass: spec.mass,
            invMass: 1 / spec.mass,
            x: opts.x,
            y: opts.y,
            vx: opts.vx || 0,
            vy: opts.vy || 0,
            angle: (Math.random() - 0.5) * 0.4,
            vAngle: 0,
            age: 0,
            settled: false,
            merging: false,
            spawnPop: opts.spawnPop || 0, // 0..1 scale bounce on merge
            blinkSeed: Math.random() * 100,
            specialTimer: isSpecial ? (opts.special === 'bomb' ? spec.fuseSec : spec.settleSec) : 0,
            specialArmed: false
        };
    }

    function stepWorld(bodies, dt, callbacks) {
        const D = window.L404_DATA;
        const W = D.BOX_W;
        const H = D.BOX_H;
        const subDt = Math.min(0.032, dt) / SUBSTEPS;

        const merges = [];
        const explosions = [];
        const transforms = [];
        let maxImpact = 0;

        for (let b of bodies) {
            b.age += dt;
            if (b.spawnPop > 0) b.spawnPop = Math.max(0, b.spawnPop - dt * 5.2);
        }

        for (let step = 0; step < SUBSTEPS; step++) {
            // 1. Integrate gravity & velocities
            for (let i = 0; i < bodies.length; i++) {
                const b = bodies[i];
                if (b.merging) continue;
                b.vy += GRAVITY * subDt;
                b.x += b.vx * subDt;
                b.y += b.vy * subDt;
                b.angle += b.vAngle * subDt;
                b.vx *= Math.pow(LINEAR_DAMP, subDt * 60);
                b.vy *= Math.pow(LINEAR_DAMP, subDt * 60);
                b.vAngle *= Math.pow(ANGULAR_DAMP, subDt * 60);
            }

            // 2. Circle-Circle Collisions & Same-Tier Merge Detection
            const n = bodies.length;
            for (let i = 0; i < n; i++) {
                const a = bodies[i];
                if (a.merging) continue;
                for (let j = i + 1; j < n; j++) {
                    const b = bodies[j];
                    if (b.merging) continue;

                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const minDist = a.r + b.r;
                    const distSq = dx * dx + dy * dy;
                    if (distSq >= minDist * minDist) continue;

                    // Same regular tier touches -> MERGE!
                    if (!a.special && !b.special && a.lv === b.lv) {
                        a.merging = true;
                        b.merging = true;
                        merges.push({
                            a, b,
                            lv: a.lv,
                            mx: (a.x + b.x) * 0.5,
                            my: (a.y + b.y) * 0.5,
                            mvx: (a.vx + b.vx) * 0.35,
                            mvy: Math.min(0, (a.vy + b.vy) * 0.25) - 55
                        });
                        continue;
                    }

                    // Arm special timers on first contact
                    if (a.special) a.specialArmed = true;
                    if (b.special) b.specialArmed = true;
                    a.settled = true;
                    b.settled = true;

                    const dist = Math.sqrt(distSq) || 0.0001;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const overlap = minDist - dist;

                    const invSum = a.invMass + b.invMass;
                    // Positional separation (capped per substep so high-density stacks never explode!)
                    const corr = (Math.min(overlap, 14) * 0.78) / invSum;
                    a.x -= nx * corr * a.invMass;
                    a.y -= ny * corr * a.invMass;
                    b.x += nx * corr * b.invMass;
                    b.y += ny * corr * b.invMass;

                    // Normal velocity impulse
                    const rvx = b.vx - a.vx;
                    const rvy = b.vy - a.vy;
                    const velAlongNormal = rvx * nx + rvy * ny;
                    if (velAlongNormal < 0) {
                        const imp = -(1 + RESTITUTION) * velAlongNormal / invSum;
                        a.vx -= imp * nx * a.invMass;
                        a.vy -= imp * ny * a.invMass;
                        b.vx += imp * nx * b.invMass;
                        b.vy += imp * ny * b.invMass;

                        const impactSpd = -velAlongNormal;
                        if (impactSpd > maxImpact) maxImpact = impactSpd;

                        // Tangential friction -> creepy rolling rotation!
                        const tx = -ny, ty = nx;
                        const vt = rvx * tx + rvy * ty;
                        const jt = -vt * FRICTION / invSum;
                        a.vx -= jt * tx * a.invMass;
                        a.vy -= jt * ty * a.invMass;
                        b.vx += jt * tx * b.invMass;
                        b.vy += jt * ty * b.invMass;
                        a.vAngle -= (jt * 0.012) / Math.max(10, a.r);
                        b.vAngle += (jt * 0.012) / Math.max(10, b.r);
                        clampSpeed(a);
                        clampSpeed(b);
                    }
                }
            }

            // 3. Locker Wall & Floor Constraints
            for (let i = 0; i < bodies.length; i++) {
                const b = bodies[i];
                if (b.merging) continue;

                // Floor
                if (b.y + b.r > H) {
                    b.y = H - b.r;
                    if (b.vy > 0) {
                        if (b.vy > maxImpact) maxImpact = b.vy;
                        b.vy = -b.vy * WALL_RESTITUTION;
                        if (Math.abs(b.vy) < 18) b.vy = 0;
                    }
                    b.vx *= 0.96;
                    b.vAngle = b.vx / Math.max(12, b.r);
                    b.settled = true;
                    if (b.special) b.specialArmed = true;
                }
                // Left wall
                if (b.x - b.r < 0) {
                    b.x = b.r;
                    if (b.vx < 0) b.vx = -b.vx * WALL_RESTITUTION;
                }
                // Right wall
                if (b.x + b.r > W) {
                    b.x = W - b.r;
                    if (b.vx > 0) b.vx = -b.vx * WALL_RESTITUTION;
                }
                // Soft ceiling safety guard (prevents flying out of world on explosions/kicks)
                if (b.y < -140) {
                    b.y = -140;
                    if (b.vy < 0) b.vy = 0;
                }
                clampSpeed(b);
            }
        }

        // 4. Special Chaos Item Timers (Bomb & Cursed Eyeball Weight)
        for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.merging || !b.special || !b.specialArmed) continue;
            b.specialTimer -= dt;
            if (b.specialTimer <= 0) {
                b.merging = true;
                if (b.special === 'bomb') {
                    explosions.push({ x: b.x, y: b.y, blastR: D.SPECIALS.bomb.blastR });
                } else if (b.special === 'weight') {
                    transforms.push({ x: b.x, y: b.y, toLv: 4 });
                }
            }
        }

        // Remove merged / exploded bodies
        if (merges.length || explosions.length || transforms.length) {
            for (let i = bodies.length - 1; i >= 0; i--) {
                if (bodies[i].merging) bodies.splice(i, 1);
            }
        }

        // Apply merges
        for (const m of merges) {
            if (m.lv >= 11) {
                // Lv.11 + Lv.11 = ABYSSAL COLLAPSE! Clears Lv.1..4 around center + huge shockwave!
                for (let i = bodies.length - 1; i >= 0; i--) {
                    const o = bodies[i];
                    const d = Math.hypot(o.x - m.mx, o.y - m.my);
                    if (!o.special && o.lv <= 4 && d < 210) {
                        bodies.splice(i, 1);
                    } else if (d < 260) {
                        const ang = Math.atan2(o.y - m.my, o.x - m.mx);
                        o.vx += Math.cos(ang) * 260;
                        o.vy += Math.sin(ang) * 260 - 110;
                    }
                }
                if (callbacks && callbacks.onAbyssCollapse) callbacks.onAbyssCollapse(m.mx, m.my);
            } else {
                const newLv = m.lv + 1;
                const clampedX = Math.max(D.TIERS[newLv - 1].r, Math.min(W - D.TIERS[newLv - 1].r, m.mx));
                const clampedY = Math.min(H - D.TIERS[newLv - 1].r, m.my);
                const nb = createBody({
                    lv: newLv, x: clampedX, y: clampedY,
                    vx: m.mvx, vy: m.mvy, spawnPop: 1.0
                });
                nb.settled = true;
                bodies.push(nb);
                relaxNewBody(nb, bodies, W, H);

                // Gentle outward pop pulse to nearby spirits so chains feel lively & organic!
                const pushR = nb.r * 1.9;
                for (const o of bodies) {
                    if (o === nb) continue;
                    const dx = o.x - nb.x, dy = o.y - nb.y;
                    const dist = Math.hypot(dx, dy) || 1;
                    if (dist < pushR) {
                        const f = (1 - dist / pushR) * (95 + newLv * 12);
                        o.vx += (dx / dist) * f;
                        o.vy += (dy / dist) * f - 25;
                    }
                }
                if (callbacks && callbacks.onMerge) callbacks.onMerge(nb);
            }
        }

        // Apply Chaos Bomb blasts (destroys nearby Lv.1..3 cursed objects & flings others!)
        for (const ex of explosions) {
            let cleared = 0;
            for (let i = bodies.length - 1; i >= 0; i--) {
                const o = bodies[i];
                const dx = o.x - ex.x, dy = o.y - ex.y;
                const dist = Math.hypot(dx, dy) || 1;
                if (dist < ex.blastR) {
                    if (!o.special && o.lv <= 3) {
                        bodies.splice(i, 1);
                        cleared++;
                    } else {
                        const force = (1 - dist / ex.blastR) * 420;
                        o.vx += (dx / dist) * force;
                        o.vy += (dy / dist) * force - 160;
                    }
                }
            }
            if (callbacks && callbacks.onBombExplode) callbacks.onBombExplode(ex.x, ex.y, cleared);
        }

        // Apply Cursed Weight transformation into Lv.4 Wisp
        for (const tr of transforms) {
            const nb = createBody({ lv: tr.toLv, x: tr.x, y: tr.y, vy: -45, spawnPop: 1.0 });
            nb.settled = true;
            bodies.push(nb);
            relaxNewBody(nb, bodies, W, H);
            if (callbacks && callbacks.onWeightTransform) callbacks.onWeightTransform(nb);
        }

        if (maxImpact > 140 && callbacks && callbacks.onImpact) {
            callbacks.onImpact(Math.min(1, (maxImpact - 140) / 550));
        }
    }

    function applyLockerKick(bodies, dir) {
        const kickDir = dir || (Math.random() < 0.5 ? -1 : 1);
        for (const b of bodies) {
            const weightScale = 1 / Math.sqrt(Math.max(1, b.mass * 0.55));
            b.vx += kickDir * (185 + Math.random() * 100) * weightScale;
            b.vy -= (215 + Math.random() * 110) * weightScale;
            b.vAngle += kickDir * (3.2 + Math.random() * 2.8);
            clampSpeed(b);
        }
    }

    function computeDangerOverflow(bodies) {
        const D = window.L404_DATA;
        let highestOverlap = 0;
        for (const b of bodies) {
            // Fair 0.75s grace for freshly dropped / freshly merged bodies, & ignore brief upward pops!
            if (b.age < 0.75) continue;
            if (!b.settled && b.age < 1.1) continue;
            if (b.vy < -180) continue;
            const topY = b.y - b.r;
            if (topY < D.DEADLINE_Y) {
                const over = D.DEADLINE_Y - topY;
                if (over > highestOverlap) highestOverlap = over;
            }
        }
        return highestOverlap;
    }

    window.L404_PHYSICS = {
        createBody,
        stepWorld,
        applyLockerKick,
        computeDangerOverflow
    };
})();
