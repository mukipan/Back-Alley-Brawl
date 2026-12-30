// ============================================================================
// 深夜の路地裏かくれんぼ脱出!! — 見下ろし廃病棟・懐中電灯・本編キャラ＆新ボス『這い怨霊・ヨミバイ』描画
// ============================================================================
(function () {
    'use strict';

    const fighterCache = {};
    const spriteCache = {};
    let lightCanvas = null;
    let lightCtx = null;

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

    function ensureFighterStub(charId) {
        if (!fighterCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId, name: charId, x: 0, y: gY, vx: 0, vy: 0,
                facing: 1, hp: 1000, maxHp: 1000, meter: 100,
                isP1: true, isGrounded: true,
                state: 'walk', _trueState: 'walk', faceState: 'normal',
                isLowHpPinch: false, attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0, customState: {}, afterimages: [],
                trafficColor: 'red'
            };
        }
        return fighterCache[charId];
    }

    function drawAuthenticCharLive(ctx, charId, sx, sy, sc, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        if (!fn) return false;
        const f = ensureFighterStub(charId);
        f.facing = o.facing !== undefined ? o.facing : 1;
        f.state = o.state || 'idle';
        f._trueState = f.state;
        f.faceState = o.faceState || (f.state === 'attack' ? 'attack' : 'normal');
        f.hp = o.lowHp ? 200 : 1000;
        f.maxHp = 1000;
        f.isLowHpPinch = !!o.lowHp;
        f.animTime = Math.floor(o.animTime || window.frameCounter || 0);
        f.attackType = o.attackType || null;
        f.attackVariant = o.attackVariant || f.attackType || null;
        f.attackFrame = o.attackFrame || 0;
        f.x = o.walkDist || f.animTime * 3;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(f.facing * sc, sc);
        if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
        try {
            fn.call(f, ctx);
            ctx.restore();
            return true;
        } catch (_) {
            ctx.restore();
            return false;
        }
    }

    // 60FPS Offscreen Sprite-Sheet Cache for Authentic Main-Game Characters (`176x180`, zero edge clipping!)
    const SPR_W = 176, SPR_H = 180, SPR_CX = 88, SPR_FOOT_Y = 160, SPR_BAKE_SC = 0.50;

    function getCharSprite(charId, frameIdx) {
        const fn = getBodyRenderer(charId);
        if (!fn) return null;
        let entry = spriteCache[charId];
        if (!entry) {
            const frames = [];
            [0, 10, 20, 30].forEach((tk) => {
                const c = document.createElement('canvas');
                c.width = SPR_W; c.height = SPR_H;
                const g = c.getContext('2d');
                if (g) {
                    drawAuthenticCharLive(g, charId, SPR_CX, SPR_FOOT_Y, SPR_BAKE_SC, {
                        facing: 1,
                        state: 'walk',
                        faceState: (charId === 'hanako' || charId === 'matron') ? 'attack' : 'normal',
                        animTime: tk,
                        walkDist: tk * 4
                    });
                }
                frames.push(c);
            });
            entry = { frames };
            spriteCache[charId] = entry;
        }
        return entry.frames[frameIdx % entry.frames.length];
    }

    // =========================================================================
    // 1. Brand-New Original Horror Boss: 『深淵の這い怨霊・ヨミバイ（黄泉這い）』
    //    Pure organic ghost / creature — 6 contorting spider-limbs, wet black hair,
    //    violently snapping broken neck, tracking bloodshot eyes & unhinging jaw!
    // =========================================================================
    function drawYomibaiFaceCore(ctx, scale, chasing, stunned, gazeAng, t) {
        ctx.save();
        ctx.scale(scale, scale);

        // Jagged streaming wet black hair crown framing gaunt face
        ctx.fillStyle = '#07060a';
        ctx.beginPath();
        ctx.ellipse(0, -2, 18.5, 21.5, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let h = 0; h < 10; h++) {
            const ang = -Math.PI * 0.95 + (h / 9) * Math.PI * 0.90;
            const sway = Math.sin(t * (chasing ? 14 : 6) + h * 1.4) * 4.5;
            ctx.strokeStyle = '#09070e';
            ctx.lineWidth = 3.2 - (h % 2) * 0.9;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
            ctx.quadraticCurveTo(Math.cos(ang) * 24 + sway, Math.sin(ang) * 12 + 12, Math.cos(ang) * 22 - sway * 0.5, 26 + (h % 3) * 6);
            ctx.stroke();
        }

        // Cadaverous ash-pale gaunt skull face (hollow cheeks, long twisted jaw!)
        const faceG = ctx.createRadialGradient(-2, -6, 2, 0, 2, 22);
        faceG.addColorStop(0, '#e2e8f0');
        faceG.addColorStop(0.58, '#94a3b8');
        faceG.addColorStop(1, '#334155');
        ctx.fillStyle = faceG;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.bezierCurveTo(14, -17, 15, -3, 12, 6);
        ctx.bezierCurveTo(10, chasing ? 22 : 16, -10, chasing ? 22 : 16, -12, 6);
        ctx.bezierCurveTo(-15, -3, -14, -17, 0, -17);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Gaunt dark cheekbone & forehead fracture lines
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-7, 6, -9, 10);
        ctx.moveTo(11, 2);  ctx.quadraticCurveTo(7, 6, 9, 10);
        ctx.moveTo(-3, -14); ctx.lineTo(-1, -8); ctx.lineTo(3, -11);
        ctx.stroke();

        // Deep sunken pitch-black hollow eye sockets!
        const eyeOffsetX = Math.cos(gazeAng || 0) * 1.8;
        const eyeOffsetY = Math.sin(gazeAng || 0) * 1.4;
        [[-5.8, -4.5], [5.8, -4.5]].forEach(([ex, ey], idx) => {
            // Crimson tear / bloodstain leaking down cheeks!
            ctx.fillStyle = chasing ? 'rgba(185, 28, 28, 0.82)' : 'rgba(69, 10, 10, 0.58)';
            ctx.beginPath();
            ctx.moveTo(ex - 2.6, ey + 3);
            ctx.lineTo(ex + 2.6, ey + 3);
            ctx.lineTo(ex + (idx === 0 ? -1.4 : 1.4), ey + (chasing ? 15 : 10));
            ctx.closePath();
            ctx.fill();

            // Hollow socket
            ctx.fillStyle = '#020205';
            ctx.beginPath();
            ctx.ellipse(ex, ey, 4.6, chasing ? 5.8 : 4.8, idx === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
            ctx.fill();

            // Piercing tiny dilated pupils staring straight at SAYURI!
            if (stunned) {
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(ex - 3, ey - 2); ctx.lineTo(ex + 3, ey + 2); ctx.moveTo(ex + 3, ey - 2); ctx.lineTo(ex - 3, ey + 2); ctx.stroke();
            } else {
                const jx = (Math.sin(t * 42 + idx * 3) * 0.6);
                ctx.fillStyle = chasing ? '#ef4444' : '#f8fafc';
                ctx.beginPath(); ctx.arc(ex + eyeOffsetX + jx, ey + eyeOffsetY, chasing ? 2.1 : 1.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(ex + eyeOffsetX + jx, ey + eyeOffsetY, 0.75, 0, Math.PI * 2); ctx.fill();
            }
        });

        // Terrifying Mouth: Sinister Ear-to-Ear Grin -> Unhinged Gaping Abyssal Maw with Jagged Teeth!
        if (chasing && !stunned) {
            const jawOpen = 11.5 + Math.sin(t * 24) * 2.2;
            ctx.fillStyle = '#030106';
            ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-10.5, 3.5);
            ctx.quadraticCurveTo(0, 1.5, 10.5, 3.5);
            ctx.quadraticCurveTo(11, 6 + jawOpen, 0, 7 + jawOpen);
            ctx.quadraticCurveTo(-11, 6 + jawOpen, -10.5, 3.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Needle-sharp crooked upper & lower teeth!
            ctx.fillStyle = '#e2e8f0';
            for (let ti = -3; ti <= 3; ti++) {
                const tx = ti * 2.7;
                // Upper fangs
                ctx.beginPath(); ctx.moveTo(tx - 1.1, 3.4); ctx.lineTo(tx, 7.6 + (ti % 2 ? 1.2 : 0)); ctx.lineTo(tx + 1.1, 3.4); ctx.closePath(); ctx.fill();
                // Lower fangs
                ctx.beginPath(); ctx.moveTo(tx - 1.0, 6.2 + jawOpen); ctx.lineTo(tx, 2.8 + jawOpen); ctx.lineTo(tx + 1.0, 6.2 + jawOpen); ctx.closePath(); ctx.fill();
            }
        } else {
            // Unnatural ear-to-ear crooked stitched grin
            ctx.fillStyle = '#050208';
            ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-10, 4.5);
            ctx.quadraticCurveTo(0, 11.5, 10, 4.5);
            ctx.quadraticCurveTo(0, 7.0, -10, 4.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#cbd5e1';
            for (let ti = -2; ti <= 2; ti++) {
                ctx.fillRect(ti * 3.1 - 0.8, 5.8, 1.6, 2.6);
            }
        }

        // Thin straggling black hair strands falling right across the face
        ctx.strokeStyle = 'rgba(5, 4, 10, 0.88)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-7, -17); ctx.quadraticCurveTo(-9, -2, -5, 13);
        ctx.moveTo(4, -17);  ctx.quadraticCurveTo(7, -4, 3, 10);
        ctx.stroke();

        ctx.restore();
    }

    function drawYomibaiGhostBoss(ctx, sx, sy, e, t, player) {
        const chasing = (e.state === 'chase' || e.awakened || e.phaseLungeTimer > 0);
        const stunned = (e.stunTimer > 0);
        const phasing = (e.phaseLungeTimer > 0);
        const crawlSpd = chasing ? 15.5 : 6.2;
        const gazeAng = player ? Math.atan2(player.y - e.y, player.x - e.x) : (e.lookAngle || 0);

        // 1. Eerie Dark Ghost Afterimages trailing behind its jerky lurches!
        if (e.afterimages && e.afterimages.length) {
            for (let i = 0; i < e.afterimages.length; i++) {
                const ai = e.afterimages[i];
                const ax = sx + (ai.x - e.x);
                const ay = sy + (ai.y - e.y);
                ctx.save();
                ctx.globalAlpha = Math.max(0, (ai.life / ai.maxLife) * (phasing ? 0.55 : 0.34));
                ctx.fillStyle = '#09040f';
                ctx.beginPath(); ctx.ellipse(ax, ay - 8, 18, 26, ai.twist || 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(ax - 4, ay - 16, 1.8, 0, Math.PI * 2); ctx.arc(ax + 4, ay - 16, 1.8, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }

        ctx.save();
        ctx.translate(sx, sy);
        if (phasing) ctx.globalAlpha = 0.62 + 0.20 * Math.sin(t * 36);

        // 2. Subtle Unsettling Gaze Cone (Crimson Mist Aura — NOT a mechanical spotlight!)
        if (!stunned) {
            ctx.save();
            ctx.rotate(e.lookAngle || 0);
            const coneLen = (e.visionRange || 300) * 0.85;
            const halfAng = e.awakened ? 0.42 : 0.34;
            const cg = ctx.createRadialGradient(0, 0, 12, 0, 0, coneLen);
            cg.addColorStop(0, chasing ? 'rgba(153, 27, 27, 0.34)' : 'rgba(88, 28, 135, 0.22)');
            cg.addColorStop(0.65, chasing ? 'rgba(127, 29, 29, 0.14)' : 'rgba(59, 7, 100, 0.08)');
            cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, coneLen, -halfAng, halfAng);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 3. Pooling Black-Crimson Ectoplasm & Writhing Floor Hair Shadow!
        const miasmaR = (chasing ? 54 : 42) + Math.sin(t * 7) * 5;
        const mg = ctx.createRadialGradient(0, 6, 8, 0, 6, miasmaR);
        mg.addColorStop(0, 'rgba(5, 2, 10, 0.88)');
        mg.addColorStop(0.55, chasing ? 'rgba(127, 29, 29, 0.44)' : 'rgba(59, 7, 100, 0.32)');
        mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 6, miasmaR, 0, Math.PI * 2); ctx.fill();

        // 4. SIX Contorting Articulated Pale Spider-Arms Scrabbling Across the Floor!
        const limbAngles = [-2.55, -1.95, -1.25, -0.55, 0.22, 0.92];
        for (let i = 0; i < 6; i++) {
            const side = (i < 3) ? -1 : 1;
            const phase = t * crawlSpd + i * 1.38 + e.seed;
            // Jerky irregular spider-crawl reach!
            const reach = stunned ? 14 : (28 + Math.sin(phase) * (chasing ? 15 : 8) + (i % 2) * 5);
            const swing = stunned ? Math.sin(t * 26 + i) * 0.25 : Math.cos(phase) * (chasing ? 0.48 : 0.28);
            const baseA = limbAngles[i] + (side < 0 ? -0.35 : 0.35) + swing;

            const shX = side * 10;
            const shY = -12 + (i % 3) * 8;
            const elbowX = shX + Math.cos(baseA - side * 0.45) * (reach * 0.56);
            const elbowY = shY + Math.sin(baseA - side * 0.45) * (reach * 0.56) - (stunned ? 12 : 8);
            const handX = shX + Math.cos(baseA) * reach;
            const handY = shY + Math.sin(baseA) * reach + 10;

            // Dark outline + cadaverous pale skeletal arm
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.strokeStyle = '#09070f'; ctx.lineWidth = 6.2;
            ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elbowX, elbowY); ctx.lineTo(handX, handY); ctx.stroke();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.4;
            ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elbowX, elbowY); ctx.lineTo(handX, handY); ctx.stroke();

            // Spindly blood-tipped grasping fingers!
            ctx.strokeStyle = chasing ? '#991b1b' : '#475569';
            ctx.lineWidth = 1.6;
            for (let f = -1; f <= 1; f++) {
                const fa = baseA + f * 0.34;
                ctx.beginPath();
                ctx.moveTo(handX, handY);
                ctx.lineTo(handX + Math.cos(fa) * 7.5, handY + Math.sin(fa) * 7.5);
                ctx.stroke();
            }
        }

        // 5. Twisted Floating Torso in Tattered Blood-Stained White Burial Shroud!
        const hunchBob = Math.sin(t * crawlSpd * 0.6) * 3.5;
        const bodyTwitch = stunned ? Math.sin(t * 36) * 0.22 : (e.neckTwitch || 0) * 0.22;
        ctx.save();
        ctx.translate(0, -10 + hunchBob);
        ctx.rotate(bodyTwitch);

        // Flowing writhing black hair cloak behind torso
        ctx.fillStyle = '#06040a';
        ctx.beginPath();
        ctx.moveTo(-18, -22); ctx.lineTo(18, -22);
        ctx.lineTo(28 + Math.sin(t * 9) * 5, 22);
        ctx.lineTo(6, 16);
        ctx.lineTo(-4, 24);
        ctx.lineTo(-26 + Math.cos(t * 8) * 5, 20);
        ctx.closePath();
        ctx.fill();

        // Tattered dirty-white burial robe with dark crimson stains
        const robeG = ctx.createLinearGradient(0, -18, 0, 22);
        robeG.addColorStop(0, '#cbd5e1');
        robeG.addColorStop(0.55, '#64748b');
        robeG.addColorStop(1, '#1e1b2e');
        ctx.fillStyle = robeG;
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-13, -18); ctx.lineTo(13, -18);
        ctx.lineTo(19, 18); ctx.lineTo(8, 12); ctx.lineTo(0, 21); ctx.lineTo(-9, 13); ctx.lineTo(-18, 18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Spreading dark bloodstain over chest
        ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
        ctx.beginPath(); ctx.ellipse(2, -2, 8, 10, 0.2, 0, Math.PI * 2); ctx.fill();

        // 6. Violently Snapping Broken Neck + Terrifying Unhinged Ghost Head!
        ctx.save();
        ctx.translate(0, -24);
        // Unnatural snapped-neck tilt (jerks violently between crooked angles!)
        const neckTilt = stunned ? Math.sin(t * 32) * 0.45 : (e.neckTwitch || 0);
        ctx.rotate(neckTilt);
        ctx.translate(0, -8);
        drawYomibaiFaceCore(ctx, chasing ? 1.12 : 1.0, chasing, stunned, gazeAng, t);
        ctx.restore();

        ctx.restore(); // torso
        ctx.restore(); // boss root
    }

    // =========================================================================
    // 2. Ward Tilemap, Beds, Authentic 404番 Lockers & Emergency Exit Door!
    // =========================================================================
    function drawWardWorld(ctx, vW, vH, camX, camY, run) {
        const T = window.SH_DATA.TILE;
        const grid = run.grid;
        const cols = run.cols, rows = run.rows;
        const ox = vW * 0.5 - camX;
        const oy = vH * 0.5 - camY;
        const t = run.time || 0;

        ctx.fillStyle = '#05070c';
        ctx.fillRect(0, 0, vW, vH);

        const c0 = Math.max(0, Math.floor((camX - vW * 0.5) / T) - 1);
        const c1 = Math.min(cols - 1, Math.ceil((camX + vW * 0.5) / T) + 1);
        const r0 = Math.max(0, Math.floor((camY - vH * 0.5) / T) - 1);
        const r1 = Math.min(rows - 1, Math.ceil((camY + vH * 0.5) / T) + 1);

        const flA = run.stage.floorTint || '#4b5b70';
        const flB = run.stage.floorAlt  || '#415064';
        const wlTop = run.stage.wallTop || '#0b0f19';
        const wlFace = run.stage.wallFace || '#7a8a9e';
        const wlStripe = run.stage.wallStripe || '#0ea5e9';
        const wlTrim = run.stage.wallTrim || '#cbd5e1';

        const isWallAt = (rr, cc) => (rr < 0 || rr >= rows || cc < 0 || cc >= cols || grid[rr][cc] === '#');

        // Pass 1: Walkable Clinical Linoleum Floor + Wall Drop-Shadows + Fixtures
        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                const ch = grid[r][c];
                const sx = c * T + ox, sy = r * T + oy;

                if (ch === '#') {
                    // Deep dark solid structural wall cap (high contrast against lighter linoleum floor!)
                    ctx.fillStyle = wlTop;
                    ctx.fillRect(sx, sy, T, T);

                    // Subtle diagonal blueprint hatch inside solid wall top so walls read instantly as impassable
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(sx + 4, sy + T - 4); ctx.lineTo(sx + T - 4, sy + 4);
                    ctx.moveTo(sx + 4, sy + T * 0.5); ctx.lineTo(sx + T * 0.5, sy + 4);
                    ctx.moveTo(sx + T * 0.5, sy + T - 4); ctx.lineTo(sx + T - 4, sy + T * 0.5);
                    ctx.stroke();

                    // 2.5D South-Facing Vertical Hospital Wall Facade (when walkable corridor is directly below!)
                    const openS = !isWallAt(r + 1, c);
                    const openN = !isWallAt(r - 1, c);
                    const openW = !isWallAt(r, c - 1);
                    const openE = !isWallAt(r, c + 1);

                    if (openS) {
                        const faceH = 22;
                        const fy = sy + T - faceH;
                        // Plaster upper wall face
                        ctx.fillStyle = wlFace;
                        ctx.fillRect(sx, fy, T, faceH);
                        // Hospital corridor accent wainscot stripe!
                        ctx.fillStyle = wlStripe;
                        ctx.fillRect(sx, fy + 9, T, 4);
                        // Dark rubber baseboard at floor contact
                        ctx.fillStyle = '#1e293b';
                        ctx.fillRect(sx, sy + T - 5, T, 5);
                        // Crisp bright top wall-cap lip above the facade
                        ctx.fillStyle = wlTrim;
                        ctx.fillRect(sx, fy - 2, T, 2.5);
                    }

                    // Crisp bright architectural rim ONLY along borders touching walkable space!
                    ctx.fillStyle = wlTrim;
                    if (openN) ctx.fillRect(sx, sy, T, 2.5);
                    if (openW) ctx.fillRect(sx, sy, 2.5, T);
                    if (openE) ctx.fillRect(sx + T - 2.5, sy, 2.5, T);
                } else {
                    // Bright, clean clinical linoleum ward floor (instant separation from dark walls!)
                    ctx.fillStyle = ((r + c) & 1) === 0 ? flA : flB;
                    ctx.fillRect(sx, sy, T, T);

                    // Subtle 2x2 linoleum tile seam lines
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);

                    // Soft 2.5D drop shadow cast onto corridor floor below a northern wall
                    if (isWallAt(r - 1, c)) {
                        const shG = ctx.createLinearGradient(sx, sy, sx, sy + 16);
                        shG.addColorStop(0, 'rgba(2, 6, 23, 0.52)');
                        shG.addColorStop(1, 'rgba(2, 6, 23, 0)');
                        ctx.fillStyle = shG;
                        ctx.fillRect(sx, sy, T, 16);
                    }

                    if (ch === 'B') {
                        // Hospital Patient Bed / Exam Table obstacle
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                        ctx.beginPath(); ctx.roundRect(sx + 7, sy + 10, T - 12, T - 14, 6); ctx.fill();
                        ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.roundRect(sx + 6, sy + 8, T - 12, T - 16, 6); ctx.fill(); ctx.stroke();
                        // White pillow + pale teal blanket
                        ctx.fillStyle = '#f8fafc';
                        ctx.beginPath(); ctx.roundRect(sx + 10, sy + 12, T - 20, 12, 4); ctx.fill();
                        ctx.fillStyle = '#0f766e';
                        ctx.beginPath(); ctx.roundRect(sx + 9, sy + 26, T - 18, T - 38, 4); ctx.fill();
                    } else if (ch === 'E') {
                        // Emergency Exit Door!
                        const unlocked = run.keysGot >= run.keysNeeded;
                        const pulse = 0.65 + 0.35 * Math.sin(t * 7);
                        ctx.fillStyle = unlocked ? `rgba(34, 197, 94, ${0.26 * pulse})` : 'rgba(239, 68, 68, 0.22)';
                        ctx.fillRect(sx + 2, sy + 2, T - 4, T - 4);
                        ctx.strokeStyle = unlocked ? '#4ade80' : '#ef4444';
                        ctx.lineWidth = 3;
                        ctx.strokeRect(sx + 4, sy + 4, T - 8, T - 8);
                        ctx.fillStyle = unlocked ? '#4ade80' : '#fca5a5';
                        ctx.font = '900 11px "Black Ops One", "Noto Sans JP", sans-serif';
                        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.fillText(unlocked ? 'EXIT!' : '🔒鍵', sx + T * 0.5, sy + T * 0.38);
                        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                        ctx.fillText(unlocked ? '脱出!!' : `${run.keysGot}/${run.keysNeeded}`, sx + T * 0.5, sy + T * 0.68);
                    }
                }
            }
        }

        // Authentic 『404番』 Hiding Lockers!
        (run.lockers || []).forEach((lk) => {
            const sx = lk.x + ox, sy = lk.y + oy;
            if (sx < -60 || sx > vW + 60 || sy < -60 || sy > vH + 60) return;
            const isOccupied = (run.player.hidingLocker === lk);
            const near = (!run.player.hidingLocker && Math.hypot(run.player.x - lk.x, run.player.y - lk.y) < 54);
            const dangerRatio = isOccupied ? Math.min(1, run.player.hideTimer / Math.max(1, run.mods.lockerMaxSec)) : 0;
            const shake = (isOccupied && dangerRatio > 0.65) ? Math.sin(t * 48) * 3.5 : 0;

            ctx.save();
            ctx.translate(sx + shake, sy);

            // Highlight ring when player is in interact range or hiding inside
            if (near || isOccupied) {
                ctx.strokeStyle = isOccupied ? (dangerRatio > 0.7 ? '#ef4444' : '#fde047') : '#4ade80';
                ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.roundRect(-24, -26, 48, 52, 8); ctx.stroke();
            }

            // Steel Coin-Locker 404 Body
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-19, -23, 38, 46, 5); ctx.fill(); ctx.stroke();
            // Door seam & dark slit
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-13, -15, 26, 7);
            ctx.fillRect(-13, -5, 26, 4);
            // Glowing Red Eyes peeking from inside when 404 anomaly rises!
            if (isOccupied && dangerRatio > 0.45) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(-5, -11.5, 2.2, 0, Math.PI * 2); ctx.arc(5, -11.5, 2.2, 0, Math.PI * 2); ctx.fill();
            }
            // "404" Number Plate
            ctx.fillStyle = isOccupied ? '#ef4444' : '#facc15';
            ctx.font = '900 11px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('404', 0, 12);

            if (near) {
                ctx.fillStyle = '#dcfce7'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3;
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.strokeText('🚪 隠れる', 0, -32);
                ctx.fillText('🚪 隠れる', 0, -32);
            }
            ctx.restore();
        });
    }

    function drawItems(ctx, vW, vH, ox, oy, run, t) {
        (run.items || []).forEach((it) => {
            if (it.collected) return;
            const sx = it.x + ox, sy = it.y + oy;
            if (sx < -36 || sx > vW + 36 || sy < -36 || sy > vH + 36) return;
            const bob = Math.sin(t * 5 + it.phase) * 3;
            ctx.save();
            ctx.translate(sx, sy + bob);
            if (it.kind === 'key') {
                const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
                g.addColorStop(0, 'rgba(250, 204, 21, 0.72)'); g.addColorStop(1, 'rgba(250, 204, 21, 0)');
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(-6, 0, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillRect(0, -2.5, 13, 5); ctx.strokeRect(0, -2.5, 13, 5);
                ctx.fillRect(8, 2.5, 3, 4); ctx.fillRect(11, 2.5, 2.5, 4);
            } else if (it.kind === 'chart') {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#854d0e'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(-9, -11, 18, 22, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#b45309'; ctx.font = '900 9px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('BP', 0, 1);
            } else if (it.kind === 'battery') {
                ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(-8, -10, 16, 20, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 11px sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('⚡', 0, 1);
            } else if (it.kind === 'heal') {
                ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-5, -2, 10, 4); ctx.fillRect(-2, -5, 4, 10);
            }
            ctx.restore();
        });
    }

    function drawActors(ctx, vW, vH, ox, oy, run, t) {
        const p = run.player;
        const list = [];
        (run.stalkers || []).forEach((e) => {
            const sx = e.x + ox, sy = e.y + oy;
            if (sx < -140 || sx > vW + 140 || sy < -140 || sy > vH + 140) return;
            list.push({ y: e.y, kind: 'stalker', obj: e, sx, sy });
        });
        if (!p.hidingLocker) {
            list.push({ y: p.y, kind: 'player', obj: p, sx: p.x + ox, sy: p.y + oy });
        }
        list.sort((a, b) => a.y - b.y);

        list.forEach((a) => {
            if (a.kind === 'player') {
                const sx = a.sx, sy = a.sy;
                // Noise ring if sprinting!
                if (p.noiseRadius > 30) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(sx, sy, (t * 140) % p.noiseRadius, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
                // Ground ring (Green=Sneak, Cyan=Walk, Yellow=Sprint)
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath(); ctx.ellipse(sx, sy + 16, 16, 6.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = p.sneaking ? '#4ade80' : (p.sprinting ? '#fde047' : '#38bdf8');
                ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.ellipse(sx, sy + 16, 18, 7.5, 0, 0, Math.PI * 2); ctx.stroke();

                const blink = (p.invuln > 0 && Math.floor(t * 20) % 2 === 0);
                const drew = drawAuthenticCharLive(ctx, 'sayuri', sx, sy + 18, 0.38, {
                    facing: p.facing || 1,
                    state: p.moving ? 'walk' : (p.sneaking ? 'crouch' : 'idle'),
                    alpha: blink ? 0.42 : 1.0,
                    animTime: t * (p.sprinting ? 85 : (p.sneaking ? 36 : 58))
                });
                if (!drew) {
                    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                const e = a.obj;
                const sx = a.sx, sy = a.sy;
                if (e.isBoss) {
                    drawYomibaiGhostBoss(ctx, sx, sy, e, t, p);
                } else {
                    // Authentic main-game Stalker (`hanako`, `stretcher`, `matron`)!
                    if (e.dashWarnTimer > 0) {
                        // Stretcher straight-hallway dash warning telegraph!
                        ctx.save();
                        ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)'; ctx.lineWidth = 26;
                        ctx.beginPath();
                        ctx.moveTo(sx, sy);
                        ctx.lineTo(sx + Math.cos(e.lookAngle) * 280, sy + Math.sin(e.lookAngle) * 280);
                        ctx.stroke();
                        ctx.restore();
                    }
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                    ctx.beginPath(); ctx.ellipse(sx, sy + 18, 20, 7.5, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = e.stunTimer > 0 ? '#fde047' : (e.state === 'chase' ? '#ef4444' : e.color);
                    ctx.lineWidth = e.state === 'chase' ? 2.6 : 1.6;
                    ctx.beginPath(); ctx.ellipse(sx, sy + 18, 22, 8.5, 0, 0, Math.PI * 2); ctx.stroke();

                    const spr = getCharSprite(e.charId, Math.floor(t * (e.state === 'chase' ? 11 : 6) + e.seed) % 4);
                    const ratio = 0.44 / SPR_BAKE_SC;
                    if (spr) {
                        ctx.save();
                        ctx.translate(sx, sy + 20);
                        if (e.facing < 0) ctx.scale(-1, 1);
                        if (e.stunTimer > 0) ctx.rotate(Math.sin(t * 32) * 0.14);
                        ctx.drawImage(spr, -SPR_CX * ratio, -SPR_FOOT_Y * ratio, SPR_W * ratio, SPR_H * ratio);
                        ctx.restore();
                    } else {
                        ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }
        });
    }

    // =========================================================================
    // 3. Atmospheric Darkness + Directional Flashlight Mask (60FPS Offscreen Canvas!)
    // =========================================================================
    function drawDarknessAndFlashlight(ctx, vW, vH, ox, oy, run, t) {
        const mw = Math.max(120, Math.round(vW * 0.5));
        const mh = Math.max(120, Math.round(vH * 0.5));
        if (!lightCanvas) {
            lightCanvas = document.createElement('canvas');
            lightCtx = lightCanvas.getContext('2d');
        }
        if (lightCanvas.width !== mw || lightCanvas.height !== mh) {
            lightCanvas.width = mw; lightCanvas.height = mh;
        }
        const lc = lightCtx;
        const scX = mw / vW, scY = mh / vH;
        const p = run.player;

        lc.save();
        lc.globalCompositeOperation = 'source-over';
        lc.clearRect(0, 0, mw, mh);

        // Midnight shadow base (flashes crimson lightly during Code Red final escape!)
        const darkA = run.codeRedActive
            ? Math.max(0.55, (run.stage.darknessAlpha || 0.80) - 0.10)
            : (run.stage.darknessAlpha || 0.80);
        lc.fillStyle = run.codeRedActive
            ? `rgba(${Math.floor(24 + 28 * Math.abs(Math.sin(t * 5)))}, 4, 12, ${darkA})`
            : `rgba(4, 6, 16, ${darkA})`;
        lc.fillRect(0, 0, mw, mh);

        // Punch bright light holes using destination-out
        lc.globalCompositeOperation = 'destination-out';

        const px = (p.x + ox) * scX, py = (p.y + oy) * scY;
        const lMult = (run.mods ? run.mods.lightMult : 1.0);

        // Paranormal Flashlight Flicker when ghost boss Yomibai approaches!
        let flicker = 1.0;
        const bp = run.bossProximity || 0;
        if (bp > 0.22) {
            const wave = Math.sin(t * 37) * Math.sin(t * 17.3);
            if (wave > (0.68 - bp * 0.35)) {
                flicker = Math.max(0.52, 1.0 - bp * 0.45);
            }
        }
        const auraR = (p.hidingLocker ? 88 : 138 * lMult * (0.85 + 0.15 * flicker)) * scX;

        // Soft personal ambient halo around SAYURI
        const pg = lc.createRadialGradient(px, py, 8 * scX, px, py, auraR);
        pg.addColorStop(0, `rgba(0,0,0,${(0.96 * flicker).toFixed(2)})`);
        pg.addColorStop(0.55, `rgba(0,0,0,${(0.76 * flicker).toFixed(2)})`);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = pg;
        lc.beginPath(); lc.arc(px, py, auraR, 0, Math.PI * 2); lc.fill();

        // Directional Flashlight Beam Cone (flickers eerily when Yomibai is near!)
        if (!p.hidingLocker) {
            const beamLen = 330 * lMult * (0.78 + 0.22 * flicker) * scX;
            const beamHalf = 0.56;
            lc.save();
            lc.translate(px, py);
            lc.rotate(p.aimAngle || 0);
            const bg = lc.createRadialGradient(0, 0, 12 * scX, 0, 0, beamLen);
            bg.addColorStop(0, `rgba(0,0,0,${(1.0 * flicker).toFixed(2)})`);
            bg.addColorStop(0.72, `rgba(0,0,0,${(0.86 * flicker).toFixed(2)})`);
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = bg;
            lc.beginPath();
            lc.moveTo(0, 0);
            lc.arc(0, 0, beamLen, -beamHalf, beamHalf);
            lc.closePath();
            lc.fill();
            lc.restore();
        }

        // Subtle glowing halos around Keys & Emergency Exit so player can spot distant objectives!
        (run.items || []).forEach((it) => {
            if (it.collected || it.kind !== 'key') return;
            const kx = (it.x + ox) * scX, ky = (it.y + oy) * scY;
            const kr = 46 * scX;
            const kg = lc.createRadialGradient(kx, ky, 4 * scX, kx, ky, kr);
            kg.addColorStop(0, 'rgba(0,0,0,0.78)'); kg.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = kg; lc.beginPath(); lc.arc(kx, ky, kr, 0, Math.PI * 2); lc.fill();
        });
        if (run.exitPos) {
            const ex = (run.exitPos.x + ox) * scX, ey = (run.exitPos.y + oy) * scY;
            const er = (run.keysGot >= run.keysNeeded ? 110 : 62) * scX;
            const eg = lc.createRadialGradient(ex, ey, 6 * scX, ex, ey, er);
            eg.addColorStop(0, 'rgba(0,0,0,0.86)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = eg; lc.beginPath(); lc.arc(ex, ey, er, 0, Math.PI * 2); lc.fill();
        }

        // Faint eerie pale-crimson phantom glow around Yomibai so its silhouette chills you in the dark!
        (run.stalkers || []).forEach((e) => {
            if (!e.isBoss) return;
            const bx = (e.x + ox) * scX, by = (e.y + oy) * scY;
            const br = 96 * scX;
            const bgg = lc.createRadialGradient(bx, by, 6 * scX, bx, by, br);
            bgg.addColorStop(0, 'rgba(0,0,0,0.72)'); bgg.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = bgg; lc.beginPath(); lc.arc(bx, by, br, 0, Math.PI * 2); lc.fill();
        });

        lc.restore();

        // Composite lighting mask onto world!
        ctx.drawImage(lightCanvas, 0, 0, vW, vH);
    }

    // Drawn ABOVE darkness so players NEVER get cheap-shotted in the dark!
    function drawWorldStealthIndicators(ctx, ox, oy, run, t) {
        // 1. Acoustic Footstep Ripples (Visible even in pitch black when stalkers approach!)
        (run.ripples || []).forEach((rp) => {
            const sx = rp.x + ox, sy = rp.y + oy;
            const prog = 1 - rp.life / rp.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, (1 - prog) * 0.78);
            ctx.strokeStyle = rp.color || '#ef4444';
            ctx.lineWidth = rp.big ? 3.2 : 2.2;
            ctx.beginPath(); ctx.arc(sx, sy, 8 + prog * (rp.maxR || 46), 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        });

        // 2. Stalker Alert / Stun Badges (`!` / `?` / `⚡スタン`)
        (run.stalkers || []).forEach((e) => {
            const sx = e.x + ox, sy = e.y + oy;
            if (e.stunTimer > 0) {
                ctx.save();
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
                ctx.font = '900 12px "Black Ops One", "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                const txt = `⚡ ${e.stunTimer.toFixed(1)}s`;
                ctx.strokeText(txt, sx, sy - 54); ctx.fillText(txt, sx, sy - 54);
                ctx.restore();
            } else if (e.state === 'chase') {
                ctx.save();
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
                ctx.font = '900 20px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeText('!!', sx, sy - 56); ctx.fillText('!!', sx, sy - 56);
                ctx.restore();
            } else if (e.state === 'investigate') {
                ctx.save();
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
                ctx.font = '900 17px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeText('?', sx, sy - 54); ctx.fillText('?', sx, sy - 54);
                ctx.restore();
            }
        });

        // 3. Flashbang Shockwave & Popups
        (run.effects || []).forEach((fx) => {
            const sx = fx.x + ox, sy = fx.y + oy;
            const prog = 1 - fx.life / fx.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - prog);
            if (fx.kind === 'flash') {
                ctx.fillStyle = 'rgba(254, 249, 195, 0.45)';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(sx, sy, 20 + prog * fx.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (fx.kind === 'ghost_shriek') {
                // Jagged spectral wail distortion rings!
                const rr = 16 + prog * 210;
                ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 5 * (1 - prog) + 1.5;
                ctx.beginPath(); ctx.arc(sx, sy, rr, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.8 * (1 - prog) + 1;
                ctx.beginPath(); ctx.arc(sx, sy, rr * 0.72, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
        });

        (run.popups || []).forEach((pp) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.8);
            ctx.font = '900 13.5px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.strokeText(pp.text, pp.x + ox, pp.y + oy);
            ctx.fillStyle = pp.color || '#fef08a';
            ctx.fillText(pp.text, pp.x + ox, pp.y + oy);
            ctx.restore();
        });
    }

    // =========================================================================
    // 4. Screen-Space Overlays (Ward Mini-Map, 404 Locker Meter, Objective Arrow, Joystick)
    // =========================================================================
    function drawScreenOverlays(ctx, W, H, run, camX, camY, z, t) {
        const p = run.player;

        // 1. Ward Mini-Map (Top-Right Corner)
        const cell = Math.max(3, Math.min(4.8, Math.floor(Math.min(W, H) * 0.011)));
        const mw = run.cols * cell, mh = run.rows * cell;
        const mx = W - mw - 10, my = 10;
        ctx.save();
        ctx.fillStyle = 'rgba(6, 10, 20, 0.80)';
        ctx.strokeStyle = run.codeRedActive ? '#ef4444' : 'rgba(56, 189, 248, 0.60)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(mx - 4, my - 4, mw + 8, mh + 8, 7); ctx.fill(); ctx.stroke();

        const T = window.SH_DATA.TILE;
        for (let r = 0; r < run.rows; r++) {
            for (let c = 0; c < run.cols; c++) {
                const ch = run.grid[r][c];
                if (ch === '#') {
                    ctx.fillStyle = '#64748b';
                    ctx.fillRect(mx + c * cell, my + r * cell, cell, cell);
                } else if (ch === 'E') {
                    ctx.fillStyle = run.keysGot >= run.keysNeeded ? '#4ade80' : '#ef4444';
                    ctx.fillRect(mx + c * cell, my + r * cell, cell, cell);
                }
            }
        }
        // Uncollected Keys on mini-map (blinking gold!)
        if (Math.floor(t * 4) % 2 === 0) {
            ctx.fillStyle = '#fde047';
            (run.items || []).forEach((it) => {
                if (it.collected || it.kind !== 'key') return;
                ctx.fillRect(mx + (it.x / T) * cell - 1.8, my + (it.y / T) * cell - 1.8, 3.6, 3.6);
            });
        }
        // Nearby / Chasing Stalkers pulse faintly on mini-map within 380px
        (run.stalkers || []).forEach((e) => {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < 400 || e.state === 'chase' || e.isBoss) {
                ctx.fillStyle = e.isBoss ? '#ef4444' : '#f43f5e';
                ctx.beginPath(); ctx.arc(mx + (e.x / T) * cell, my + (e.y / T) * cell, e.isBoss ? 3.2 : 2.3, 0, Math.PI * 2); ctx.fill();
            }
        });
        // SAYURI dot
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(mx + (p.x / T) * cell, my + (p.y / T) * cell, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 2. Exit / Nearest Key Direction Arrow when unlocked!
        if (run.keysGot >= run.keysNeeded && run.exitPos) {
            const ex = (run.exitPos.x - camX) * z + W * 0.5;
            const ey = (run.exitPos.y - camY) * z + H * 0.5;
            if (ex < 20 || ex > W - 20 || ey < 20 || ey > H - 20) {
                const ang = Math.atan2(ey - H * 0.5, ex - W * 0.5);
                const ax = Math.max(28, Math.min(W - 28, W * 0.5 + Math.cos(ang) * (W * 0.40)));
                const ay = Math.max(42, Math.min(H - 36, H * 0.5 + Math.sin(ang) * (H * 0.38)));
                ctx.save();
                ctx.translate(ax, ay); ctx.rotate(ang);
                ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // 3. 404番 Locker Hiding Tension Gauge (Center-Top when hiding!)
        if (p.hidingLocker) {
            const ratio = Math.min(1, p.hideTimer / Math.max(1, run.mods.lockerMaxSec));
            const bw = Math.min(240, W - 40), bx = W * 0.5 - bw * 0.5, by = H * 0.24;
            ctx.save();
            ctx.fillStyle = 'rgba(10, 6, 18, 0.88)';
            ctx.strokeStyle = ratio > 0.68 ? '#ef4444' : '#fde047'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx - 8, by - 22, bw + 16, 40, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = ratio > 0.68 ? '#fca5a5' : '#fef08a';
            ctx.font = '900 11px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const remSec = Math.max(0, run.mods.lockerMaxSec - p.hideTimer).toFixed(1);
            ctx.fillText(
                ratio > 0.72
                    ? `👁️ 404番が軋んでいる!! 早く出ろ!! (残 ${remSec}s)`
                    : `🚪 404番ロッカー内で息を潜め中… (残 ${remSec}s)`,
                W * 0.5, by - 10
            );
            ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, by + 2, bw, 9);
            ctx.fillStyle = ratio > 0.68 ? '#ef4444' : '#facc15';
            ctx.fillRect(bx, by + 2, bw * ratio, 9);
            ctx.restore();
        }

        // 4. Proximity Red Vignette Heartbeat Border + Hurt / Flashbang Flashes
        if (run.tension > 0.25) {
            const vigA = Math.min(0.42, (run.tension - 0.25) * 0.52 * (0.65 + 0.35 * Math.sin(t * (5 + run.tension * 9))));
            const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
            vg.addColorStop(0, 'rgba(220, 38, 38, 0)');
            vg.addColorStop(1, `rgba(220, 38, 38, ${vigA.toFixed(3)})`);
            ctx.fillStyle = vg;
            ctx.fillRect(0, 0, W, H);
        }
        if (run.hurtFlash > 0) {
            ctx.fillStyle = `rgba(239, 68, 68, ${(run.hurtFlash * 0.48).toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
        }
        if (run.flashScreen > 0) {
            ctx.fillStyle = `rgba(254, 249, 195, ${(run.flashScreen * 0.55).toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
        }

        // Brief Chilling Apparition Close-Up Cut-In when Yomibai spots or grabs SAYURI!
        if (run.scareTimer > 0) {
            const sp = Math.min(1, run.scareTimer / 0.34);
            const jx = (Math.random() - 0.5) * 18 * sp;
            const jy = (Math.random() - 0.5) * 14 * sp;
            const scScale = Math.min(W, H) * 0.0115 * (1.0 + (1 - sp) * 0.35);
            ctx.save();
            ctx.globalAlpha = Math.min(0.68, sp * 0.78);
            ctx.translate(W * 0.5 + jx, H * 0.44 + jy);
            ctx.rotate((Math.random() - 0.5) * 0.28);
            drawYomibaiFaceCore(ctx, scScale, true, false, Math.PI * 0.5, t);
            ctx.restore();
        }

        // 5. Event Alert Banner
        if (run.bannerTimer > 0 && run.bannerText) {
            ctx.save();
            const bw = Math.min(W - 24, 430);
            const bx = (W - bw) * 0.5, by = 14;
            ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, 34, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 12.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(run.bannerText, W * 0.5, by + 17.5, bw - 16);
            ctx.restore();
        }

        // 6. Floating 360° Touch Joystick
        const joy = run.joy;
        if (joy && joy.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.50)';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(joy.ox, joy.oy, joy.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(joy.kx, joy.ky, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
    }

    function render(ctx, W, H, run, dpr, viewZoom) {
        const scale = dpr || 1;
        const z = (viewZoom && viewZoom > 0.25) ? viewZoom : 1;
        const vW = W / z, vH = H / z;
        window.frameCounter = Math.floor((run.time || 0) * 60);

        const p = run.player;
        const shX = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const shY = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const camX = p.x + shX;
        const camY = p.y + shY;
        const ox = vW * 0.5 - camX;
        const oy = vH * 0.5 - camY;
        const t = run.time || 0;

        // World Pass (zoomed cleanly on mobile!)
        ctx.setTransform(scale * z, 0, 0, scale * z, 0, 0);
        drawWardWorld(ctx, vW, vH, camX, camY, run);
        drawItems(ctx, vW, vH, ox, oy, run, t);
        drawActors(ctx, vW, vH, ox, oy, run, t);
        drawDarknessAndFlashlight(ctx, vW, vH, ox, oy, run, t);
        drawWorldStealthIndicators(ctx, ox, oy, run, t);

        // Screen-Space UI Pass (1:1 CSS px)
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        drawScreenOverlays(ctx, W, H, run, camX, camY, z, t);
    }

    window.SH_RENDER = {
        render
    };
})();
