// ============================================================================
// 路地裏シェル・ビリヤード!! — 本編キャラ全力疾走ビリヤード＆甲羅丸スピン描画エンジン
// ・PC/横画面は横向きテーブル、スマホ縦画面は自動で縦向きテーブルへ90°最適化（キャラは常に正立！）
// ・止まっている時は待機、ぶつかって動く時は進行方向を向いて本編ビジュアルそのままダッシュ！
// ============================================================================
(function () {
    'use strict';

    const D = window.KB_DATA;
    const T = D.TABLE;

    // =========================================================================
    // 1. Authentic Full-Body Main-Game Sprite-Sheet Baker (`idle`, `walk0..2`, `hit`)
    // =========================================================================
    const dummyCache = {};
    const spriteSheets = {}; // charId -> { idle, walk: [c0,c1,c2], hit, bakedAt }
    let scratchCv = null;
    let scratchCtx = null;

    function getBodyRenderer(charId) {
        try {
            if (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && CHARACTER_BODY_RENDERERS && typeof CHARACTER_BODY_RENDERERS[charId] === 'function') {
                return CHARACTER_BODY_RENDERERS[charId];
            }
        } catch (_) {}
        try {
            if (typeof window.BABCharRegistry !== 'undefined' && window.BABCharRegistry &&
                typeof window.BABCharRegistry.isRegistered === 'function' &&
                window.BABCharRegistry.isRegistered(charId)) {
                return window.BABCharRegistry.getBodyRenderer(charId);
            }
        } catch (_) {}
        return null;
    }

    function ensureDummy(charId) {
        if (!dummyCache[charId]) {
            const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
            dummyCache[charId] = {
                id: charId, name: charId, isP1: true,
                x: 0, y: gY, vx: 0, vy: 0, facing: 1,
                hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0,
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                stateTimer: 0, animTime: 0,
                attackType: null, attackVariant: null, attackFrame: 0,
                isGrounded: true, isLowHpPinch: false,
                auraId: 'none', afterimages: [], customState: {}, eyeSwellLevel: 0,
                invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0, freezeTimer: 0, burnTimer: 0,
                timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0, isDashing: false, dashDir: 0,
                isInvisible: false, isFlying: false, knockdownLanded: false,
                wakeupType: null, wakeupTimer: 0, justLinkFlashTimer: 0, commandFlashTimer: 0,
                _hairSpringAngle: 0, trafficColor: 'red'
            };
        }
        return dummyCache[charId];
    }

    function bakeSingleFrame(charId, stateName, faceSt, animTk) {
        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 420; scratchCv.height = 520;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        const d = ensureDummy(charId);
        d.x = animTk * 4;
        d.y = gY;
        d.facing = 1;
        d.state = stateName;
        d._trueState = stateName;
        d.faceState = faceSt || 'normal';
        d.animTime = animTk;
        d.isDashing = (stateName === 'walk');
        d.auraId = 'none';
        window.equippedAuraId = 'none';
        window.frameCounter = animTk;

        scratchCtx.clearRect(0, 0, 420, 520);
        scratchCtx.save();
        scratchCtx.beginPath();
        scratchCtx.rect(0, 0, 420, 466);
        scratchCtx.clip();

        let drew = false;
        if (typeof window.renderFighter === 'function') {
            scratchCtx.save();
            scratchCtx.translate(210, 460);
            scratchCtx.scale(0.86, 0.86);
            scratchCtx.translate(0, -gY);
            try { window.renderFighter(d, scratchCtx); drew = true; } catch (_) {}
            scratchCtx.restore();
        }
        if (!drew) {
            const fn = getBodyRenderer(charId);
            if (fn) {
                scratchCtx.save();
                scratchCtx.translate(210, 460);
                scratchCtx.scale(0.86, 0.86);
                try { fn.call(d, scratchCtx); drew = true; } catch (_) {}
                scratchCtx.restore();
            }
        }
        scratchCtx.restore();

        // Tight alpha bounding box crop (ignores ground shadow <= 112)
        let minX = 420, minY = 468, maxX = -1, maxY = -1;
        try {
            const px = scratchCtx.getImageData(0, 0, 420, 468).data;
            for (let y = 0; y < 468; y += 2) {
                const row = y * 420 * 4;
                for (let x = 0; x < 420; x += 2) {
                    if (px[row + x * 4 + 3] > 112) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
        } catch (_) {}

        const out = document.createElement('canvas');
        out.width = 112; out.height = 112;
        const g = out.getContext('2d');
        if (g && maxX > minX && maxY > minY) {
            const pad = 4;
            const sx = Math.max(0, minX - pad);
            const sy = Math.max(0, minY - pad);
            const sw = Math.min(420 - sx, (maxX - minX) + pad * 2);
            const sh = Math.min(468 - sy, (maxY - minY) + pad * 2);
            const sc = Math.min(100 / sw, 102 / sh);
            const dw = sw * sc, dh = sh * sc;
            // Align character's feet cleanly to y = 108!
            g.drawImage(scratchCv, sx, sy, sw, sh, (112 - dw) * 0.5, 108 - dh, dw, dh);
        }
        return out;
    }

    function getCharSheet(charId, runTime) {
        let sh = spriteSheets[charId];
        if (sh && charId === 'kinokobaa' && sh.bakedAt < 0.7 && (runTime || 0) >= 0.7) {
            delete spriteSheets[charId];
            sh = null;
        }
        if (!sh) {
            sh = {
                idle: bakeSingleFrame(charId, 'idle', 'normal', 8),
                walk: [
                    bakeSingleFrame(charId, 'walk', 'normal', 4),
                    bakeSingleFrame(charId, 'walk', 'normal', 16),
                    bakeSingleFrame(charId, 'walk', 'normal', 28)
                ],
                hit: bakeSingleFrame(charId, 'hit', 'hit', 10),
                bakedAt: runTime || 0
            };
            spriteSheets[charId] = sh;
        }
        return sh;
    }

    // =========================================================================
    // 2. Smart Portrait-Vertical / Landscape-Horizontal Coordinate Transform!
    // =========================================================================
    function getViewportTransform(W, H) {
        const isVertical = (H > W * 1.12);
        const padX = isVertical ? 8 : 14;
        const padY = isVertical ? 10 : 12;
        const availW = Math.max(120, W - padX * 2);
        const availH = Math.max(120, H - padY * 2);

        if (isVertical) {
            // Rotate canonical table (880 x 480) 90° clockwise -> screen (480 x 880)!
            // Head spot (left, x=238) maps to TOP; Foot spot (right, x=642) maps to BOTTOM!
            // Actually, putting Cue Ball at BOTTOM (player side) & Rack at TOP feels 10x more natural on phone!
            // Counter-clockwise 90°: sx = ox + y * sc, sy = oy + (T.W - x) * sc!
            // Check: x=238 -> sy = oy + 642*sc (bottom!), x=642 -> sy = oy + 238*sc (top!).
            const sc = Math.min(availW / T.H, availH / T.W);
            const dw = T.H * sc, dh = T.W * sc;
            const ox = (W - dw) * 0.5;
            const oy = (H - dh) * 0.5;
            return {
                isVertical: true,
                sc, ox, oy, dw, dh,
                toScreen(tx, ty) { return { x: ox + ty * sc, y: oy + (T.W - tx) * sc }; },
                toTable(sx, sy)  { return { x: T.W - (sy - oy) / sc, y: (sx - ox) / sc }; },
                vecToScreen(vx, vy) { return { x: vy, y: -vx }; }
            };
        } else {
            const sc = Math.min(availW / T.W, availH / T.H);
            const dw = T.W * sc, dh = T.H * sc;
            const ox = (W - dw) * 0.5;
            const oy = (H - dh) * 0.5;
            return {
                isVertical: false,
                sc, ox, oy, dw, dh,
                toScreen(tx, ty) { return { x: ox + tx * sc, y: oy + ty * sc }; },
                toTable(sx, sy)  { return { x: (sx - ox) / sc, y: (sy - oy) / sc }; },
                vecToScreen(vx, vy) { return { x: vx, y: vy }; }
            };
        }
    }

    // =========================================================================
    // 3. Draw Luxury Mahogany & Emerald Billiard Table (Both Orientations!)
    // =========================================================================
    function drawTable(ctx, vp, match) {
        const sc = vp.sc;
        const feltA = (match.hustler && match.hustler.feltA) || '#14532d';
        const feltB = (match.hustler && match.hustler.feltB) || '#0f3f22';

        ctx.save();
        if (vp.isVertical) {
            ctx.translate(vp.ox, vp.oy + vp.dh);
            ctx.rotate(-Math.PI * 0.5);
            ctx.scale(sc, sc);
        } else {
            ctx.translate(vp.ox, vp.oy);
            ctx.scale(sc, sc);
        }

        // 1. Outer Mahogany Wood Frame with Soft Drop Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.beginPath(); ctx.roundRect(6, 8, T.W, T.H, 24); ctx.fill();

        const woodG = ctx.createLinearGradient(0, 0, T.W, T.H);
        woodG.addColorStop(0, '#78350f');
        woodG.addColorStop(0.5, '#451a03');
        woodG.addColorStop(1, '#291003');
        ctx.fillStyle = woodG;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(0, 0, T.W, T.H, 22); ctx.fill(); ctx.stroke();

        // Inner Cushion Rail Lip
        ctx.fillStyle = '#064e3b';
        ctx.beginPath(); ctx.roundRect(T.RAIL - 8, T.RAIL - 8, T.W - (T.RAIL - 8) * 2, T.H - (T.RAIL - 8) * 2, 12); ctx.fill();

        // 2. Tournament Felt Playfield with Overhead Spotlight Gradient!
        const feltG = ctx.createRadialGradient(T.W * 0.5, T.H * 0.5, 40, T.W * 0.5, T.H * 0.5, T.W * 0.62);
        feltG.addColorStop(0, feltA);
        feltG.addColorStop(1, feltB);
        ctx.fillStyle = feltG;
        ctx.fillRect(T.MIN_X, T.MIN_Y, T.MAX_X - T.MIN_X, T.MAX_Y - T.MIN_Y);

        // Subtle Center Table Emblem + Head String Line & Foot Spot
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(T.HEAD_SPOT_X, T.MIN_Y); ctx.lineTo(T.HEAD_SPOT_X, T.MAX_Y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.12)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(T.W * 0.5, T.H * 0.5, 58, 0, Math.PI * 2); ctx.stroke();

        // Foot spot dot
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.beginPath(); ctx.arc(T.FOOT_SPOT_X, T.FOOT_SPOT_Y, 4.5, 0, Math.PI * 2); ctx.fill();

        // Brass Diamond Aim Sights along all 4 wood rails!
        ctx.fillStyle = '#fde68a';
        const dxStep = (T.MAX_X - T.MIN_X) / 8;
        for (let i = 1; i <= 7; i++) {
            if (i === 4) continue;
            const x = T.MIN_X + dxStep * i;
            [T.RAIL * 0.46, T.H - T.RAIL * 0.46].forEach((y) => {
                ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
            });
        }
        const dyStep = (T.MAX_Y - T.MIN_Y) / 4;
        for (let i = 1; i <= 3; i++) {
            const y = T.MIN_Y + dyStep * i;
            [T.RAIL * 0.46, T.W - T.RAIL * 0.46].forEach((x) => {
                ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
            });
        }

        // 3. 6 Deep Leather-Rimmed Billiard Pockets!
        D.POCKETS.forEach((pk) => {
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r + 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            const pg = ctx.createRadialGradient(pk.x, pk.y, 4, pk.x, pk.y, pk.r);
            pg.addColorStop(0, '#020205');
            pg.addColorStop(0.75, '#09090f');
            pg.addColorStop(1, '#1e293b');
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r, 0, Math.PI * 2); ctx.fill();
        });

        ctx.restore();
    }

    // =========================================================================
    // 4. Draw Aiming Guidelines, Ghost Ball & Dynamic Pull-Back Cue Stick!
    // =========================================================================
    function drawAimAndCue(ctx, vp, match) {
        if (match.turnState !== 'aim' && match.turnState !== 'cpu_aim') return;
        const cue = window.KB_PHYSICS.getCueBall(match.balls);
        if (!cue || cue.pocketed) return;

        const isCpu = (match.turnState === 'cpu_aim');
        const ang = match.aimAngle || 0;
        const guideMult = isCpu ? 0.65 : (match.mods ? match.mods.guideMult : 1.0);
        const prev = window.KB_PHYSICS.computeAimPreview(match.balls, ang, guideMult);

        const cScr = vp.toScreen(cue.x, cue.y);

        if (prev) {
            const gScr = vp.toScreen(prev.gx, prev.gy);
            const Rscr = T.BALL_R * vp.sc;

            // Primary Cue Aim Ray
            ctx.save();
            ctx.strokeStyle = match.turboArmed ? 'rgba(251, 146, 60, 0.85)' : 'rgba(254, 240, 138, 0.72)';
            ctx.lineWidth = Math.max(1.8, 2.5 * vp.sc);
            ctx.setLineDash([7 * vp.sc, 6 * vp.sc]);
            ctx.beginPath(); ctx.moveTo(cScr.x, cScr.y); ctx.lineTo(gScr.x, gScr.y); ctx.stroke();
            ctx.setLineDash([]);

            // Ghost Ball Impact Circle
            ctx.strokeStyle = match.turboArmed ? '#fb923c' : '#fef08a';
            ctx.lineWidth = Math.max(1.6, 2.2 * vp.sc);
            ctx.beginPath(); ctx.arc(gScr.x, gScr.y, Rscr, 0, Math.PI * 2); ctx.stroke();

            // Object Ball Deflection Guide Line!
            if (prev.objLine) {
                const p0 = vp.toScreen(prev.objLine.x0, prev.objLine.y0);
                const p1 = vp.toScreen(prev.objLine.x1, prev.objLine.y1);
                // Highlight red if aiming at an ILLEGAL ball first in Nine-Ball!
                const low = window.KB_PHYSICS.getLowestBall(match.balls);
                const isIllegal = (match.mode === 'nineball' && low && prev.hitBall && prev.hitBall.num !== low.num);
                ctx.strokeStyle = isIllegal ? 'rgba(248, 113, 113, 0.90)' : 'rgba(74, 222, 128, 0.92)';
                ctx.lineWidth = Math.max(2.2, 3.0 * vp.sc);
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
            }

            // Cue Ball Tangent / Rail Bounce Preview
            if (prev.cueLine) {
                const p0 = vp.toScreen(prev.cueLine.x0, prev.cueLine.y0);
                const p1 = vp.toScreen(prev.cueLine.x1, prev.cueLine.y1);
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
                ctx.lineWidth = Math.max(1.5, 2.0 * vp.sc);
                ctx.setLineDash([4 * vp.sc, 4 * vp.sc]);
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
                ctx.setLineDash([]);
            }
            if (prev.bounceLine) {
                const p0 = vp.toScreen(prev.bounceLine.x0, prev.bounceLine.y0);
                const p1 = vp.toScreen(prev.bounceLine.x1, prev.bounceLine.y1);
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
                ctx.lineWidth = Math.max(1.6, 2.2 * vp.sc);
                ctx.setLineDash([5 * vp.sc, 5 * vp.sc]);
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
        }

        // Draw Cue Stick Pulling Back Behind Kouramaru!
        const dirScr = vp.vecToScreen(Math.cos(ang), Math.sin(ang));
        const scrAng = Math.atan2(dirScr.y, dirScr.x);
        const pull = (26 + (match.shotPower || 0) * 76) * vp.sc;
        const cueLen = 195 * vp.sc;

        ctx.save();
        ctx.translate(cScr.x, cScr.y);
        ctx.rotate(scrAng + Math.PI); // Extend backward behind cue ball!
        const gr = ctx.createLinearGradient(pull, 0, pull + cueLen, 0);
        gr.addColorStop(0, '#38bdf8');       // Blue chalk tip!
        gr.addColorStop(0.05, '#fef9c3');    // Ivory ferrule
        gr.addColorStop(0.45, '#d97706');    // Maple shaft
        gr.addColorStop(1, isCpu ? '#7e22ce' : '#1e1b4b'); // Grip butt
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = Math.max(5, 8.5 * vp.sc);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pull, 0); ctx.lineTo(pull + cueLen, 0); ctx.stroke();
        ctx.strokeStyle = gr;
        ctx.lineWidth = Math.max(3.5, 5.8 * vp.sc);
        ctx.beginPath(); ctx.moveTo(pull, 0); ctx.lineTo(pull + cueLen, 0); ctx.stroke();
        ctx.restore();
    }

    // =========================================================================
    // 5. Draw Balls as Authentic Main-Game Characters RUNNING Along Trajectory!
    // =========================================================================
    function drawSpinningTurtleShell(ctx, r, angle, isTurbo) {
        ctx.save();
        ctx.rotate(angle);
        if (isTurbo) {
            const fg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.65);
            fg.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
            fg.addColorStop(0.55, 'rgba(249, 115, 22, 0.65)');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2); ctx.fill();
        }
        // Iconic Green Armored Turtle Shell Disc!
        const sg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
        sg.addColorStop(0, '#86efac');
        sg.addColorStop(0.55, '#16a34a');
        sg.addColorStop(1, '#14532d');
        ctx.fillStyle = sg;
        ctx.strokeStyle = isTurbo ? '#fef08a' : '#f8fafc';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Hexagonal shell scute pattern so rotation reads unmistakably!
        ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = Math.cos(a) * r * 0.46, py = Math.sin(a) * r * 0.46;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46);
            ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawBallsAsCharacters(ctx, vp, match) {
        const sc = vp.sc;
        const R = T.BALL_R * sc;
        const t = match.time || 0;
        const lowBall = (match.mode === 'nineball') ? window.KB_PHYSICS.getLowestBall(match.balls) : null;

        // Sort by screen Y so lower-on-screen runners naturally overlap upper runners!
        const drawList = [];
        for (let i = 0; i < match.balls.length; i++) {
            const b = match.balls[i];
            if (b.pocketed) continue;
            const pos = vp.toScreen(b.x, b.y);
            drawList.push({ b, sx: pos.x, sy: pos.y });
        }
        drawList.sort((a, b) => a.sy - b.sy);

        for (let i = 0; i < drawList.length; i++) {
            const { b, sx, sy } = drawList[i];
            const st = D.BALL_STYLES[b.num] || D.BALL_STYLES[1];
            const spd = Math.hypot(b.vx, b.vy);
            const fallingScale = b.fallingPocket ? Math.max(0.12, 1 - b.fallingPocket.prog * 0.88) : 1.0;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.scale(fallingScale, fallingScale);
            if (b.fallingPocket) ctx.rotate(b.fallingPocket.prog * 6.5);

            // 1. Target Halo on Lowest-Numbered Ball in Nine-Ball!
            if (lowBall && lowBall.num === b.num && !b.fallingPocket) {
                const pulse = 1.18 + Math.sin(t * 7) * 0.14;
                ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
                ctx.lineWidth = Math.max(2, 2.8 * sc);
                ctx.beginPath(); ctx.arc(0, 0, R * pulse, 0, Math.PI * 2); ctx.stroke();
            }

            // 2. Ground Shadow + Official Numbered Billiard Base Disc under Feet!
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath(); ctx.ellipse(0, R * 0.25, R * 1.08, R * 0.72, 0, 0, Math.PI * 2); ctx.fill();

            if (b.num === 0) {
                // Cue Ball (`kouramaru`) Base Disc
                ctx.fillStyle = '#f8fafc';
                ctx.strokeStyle = match.turboArmed ? '#fb923c' : '#4ade80';
                ctx.lineWidth = Math.max(2, 2.6 * sc);
                ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                // Numbered Ball Disc (`1`..`9`, 9-ball has gleaming gold stripe!)
                ctx.fillStyle = st.stripe ? '#f8fafc' : st.color;
                ctx.strokeStyle = st.ring;
                ctx.lineWidth = Math.max(1.8, 2.4 * sc);
                ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (st.stripe) {
                    ctx.fillStyle = st.color;
                    ctx.fillRect(-R * 0.84, -R * 0.38, R * 1.68, R * 0.76);
                }
            }

            // 3. Draw Authentic Main-Game Character Upright (Standing OR Running Along Trajectory!)
            if (b.num === 0 && spd > 55) {
                // Kouramaru tucked into his iconic high-speed spinning shell when shot!
                drawSpinningTurtleShell(ctx, R * 1.06, b.shellSpinAngle, !!match.turboActiveOnShot);
            } else {
                const sheet = getCharSheet(b.charId, t);
                let frameCv = sheet.idle;
                let lean = 0;
                let hopY = 0;

                if (b.hitFlash > 0) {
                    frameCv = sheet.hit;
                    lean = -0.18;
                } else if (spd > 16) {
                    // FULL SPRINT ANIMATION along billiard trajectory!
                    const wIdx = Math.floor(b.runPhase) % 3;
                    frameCv = sheet.walk[wIdx];
                    hopY = -Math.abs(Math.sin(b.runPhase * 1.5)) * (5.5 * sc);
                    lean = Math.min(0.24, spd * 0.00055);
                } else {
                    hopY = Math.sin(t * 3.2 + b.num) * (1.2 * sc);
                }

                // Determine horizontal screen facing from actual screen velocity!
                const scrV = vp.vecToScreen(b.vx, b.vy);
                const scrFacing = (spd > 14 && Math.abs(scrV.x) > 8) ? (scrV.x >= 0 ? 1 : -1) : b.facing;
                b.facing = scrFacing;

                const sprSize = R * 2.55;
                ctx.save();
                ctx.translate(0, R * 0.45 + hopY);
                ctx.scale(scrFacing, 1);
                ctx.rotate(lean);
                if (frameCv) {
                    ctx.drawImage(frameCv, -sprSize * 0.5, -sprSize * 0.96, sprSize, sprSize);
                }
                ctx.restore();
            }

            // 4. Crisp High-Contrast Number Badge right at bottom-front of disk (1..9 or CUE)!
            if (!b.fallingPocket) {
                const br = Math.max(8, R * 0.48);
                const by = R * 0.62;
                ctx.fillStyle = b.num === 0 ? '#16a34a' : (st.stripe ? '#facc15' : st.color);
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = b.num === 0 ? '#ffffff' : st.text;
                ctx.font = `900 ${Math.max(9, Math.round(br * 1.25))}px "Black Ops One", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(b.num === 0 ? '亀' : String(b.num), 0, by + 0.5);
            }

            ctx.restore();
        }
    }

    // =========================================================================
    // 6. Dust Puffs, Impact Sparks, Shockwaves & Ball-in-Hand Hint Overlay
    // =========================================================================
    function drawEffectsAndBanner(ctx, W, H, vp, match) {
        const sc = vp.sc;

        // Running dust & impact sparks
        (match.particles || []).forEach((pt) => {
            const pos = vp.toScreen(pt.x, pt.y);
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, pt.r * sc * (0.5 + 0.5 * (pt.life / pt.maxLife)), 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        // Turbo shockwaves
        (match.waves || []).forEach((w) => {
            const pos = vp.toScreen(w.x, w.y);
            const prog = 1 - w.life / w.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - prog);
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = Math.max(2, 5 * sc * (1 - prog));
            ctx.beginPath(); ctx.arc(pos.x, pos.y, (16 + prog * 92) * sc, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        });

        // Floating popups (`💥 3番 カリン ポケット!!` / `🔥 ターボ発動!!`)
        (match.popups || []).forEach((pp) => {
            const pos = vp.toScreen(pp.x, pp.y);
            ctx.save();
            ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 2.0);
            ctx.font = `900 ${Math.max(12, Math.round(14 * Math.max(0.85, sc)))}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.strokeText(pp.text, pos.x, pos.y + pp.oy);
            ctx.fillStyle = pp.color || '#fef08a';
            ctx.fillText(pp.text, pos.x, pos.y + pp.oy);
            ctx.restore();
        });

        // Ball-In-Hand placement instruction banner
        if (match.turnState === 'place_cue') {
            ctx.save();
            const bw = Math.min(W - 24, 340), bh = 32;
            ctx.fillStyle = 'rgba(22, 163, 74, 0.92)';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect((W - bw) * 0.5, 10, bw, bh, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.font = '900 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🐢 フリーボール！置きたい場所をタップ／ドラッグ', W * 0.5, 26, bw - 14);
            ctx.restore();
        } else if (match.bannerTimer > 0 && match.bannerText) {
            ctx.save();
            const bw = Math.min(W - 24, 380), bh = 34;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.strokeStyle = match.bannerColor || '#fde047'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect((W - bw) * 0.5, 10, bw, bh, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = match.bannerColor || '#fef08a';
            ctx.font = '900 12.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(match.bannerText, W * 0.5, 27, bw - 14);
            ctx.restore();
        }
    }

    function render(ctx, W, H, match, dpr) {
        const scale = dpr || 1;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.fillStyle = '#070a12';
        ctx.fillRect(0, 0, W, H);

        const vp = getViewportTransform(W, H);
        drawTable(ctx, vp, match);
        drawAimAndCue(ctx, vp, match);
        drawBallsAsCharacters(ctx, vp, match);
        drawEffectsAndBanner(ctx, W, H, vp, match);
        return vp;
    }

    window.KB_RENDER = {
        getViewportTransform,
        render
    };
})();
