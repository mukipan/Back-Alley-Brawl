// ============================================================================
// 路地裏UFOキャッチャー!! — 筐体・本編キャラ景品・アーム＆モフモフ様店長描画
// ============================================================================
(function () {
    'use strict';

    const D = window.MC_DATA;
    const fighterCache = {};
    const prizeSpriteCache = {};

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

    function ensureStub(charId) {
        if (!fighterCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId, name: charId, x: 0, y: gY, vx: 0, vy: 0,
                facing: 1, hp: 1000, maxHp: 1000, meter: 100,
                isP1: true, isGrounded: true,
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                isLowHpPinch: false, attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0, customState: {}, afterimages: []
            };
        }
        return fighterCache[charId];
    }

    function drawCharLive(ctx, charId, sx, sy, sc, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        if (!fn) return false;
        const f = ensureStub(charId);
        f.facing = o.facing !== undefined ? o.facing : 1;
        f.state = o.state || 'idle';
        f._trueState = f.state;
        f.faceState = o.faceState || 'normal';
        f.hp = o.hp !== undefined ? o.hp : 1000;
        f.maxHp = 1000;
        f.isLowHpPinch = f.hp <= 350;
        f.animTime = Math.floor(o.animTime || window.frameCounter || 0);
        f.customState = o.customState || {};

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(f.facing * sc, sc);
        try {
            fn.call(f, ctx);
            ctx.restore();
            return true;
        } catch (_) {
            ctx.restore();
            return false;
        }
    }

    // Offscreen Cache of Authentic Main-Game Character Art for Crisp 60FPS Plushies, Boxes & Golden Statues!
    function getPrizeArtCanvas(charId, isGold, runTime) {
        const key = `${charId}_${isGold ? 'g' : 'n'}`;
        let entry = prizeSpriteCache[key];
        if (entry && charId === 'kinokobaa' && entry.bakedAt < 0.65 && (runTime || 0) >= 0.65) {
            delete prizeSpriteCache[key];
            entry = null;
        }
        if (entry) return entry.canvas;

        const c = document.createElement('canvas');
        c.width = 112; c.height = 112;
        const g = c.getContext('2d');
        if (g) {
            drawCharLive(g, charId, 56, 102, 0.44, { facing: 1, state: 'idle', animTime: 10 });
            if (isGold) {
                // Convert silhouette into gleaming 24K Pure Gold Statue tint while preserving crisp detail!
                g.globalCompositeOperation = 'source-atop';
                const gg = g.createLinearGradient(0, 0, 112, 112);
                gg.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
                gg.addColorStop(0.45, 'rgba(250, 204, 21, 0.68)');
                gg.addColorStop(1, 'rgba(180, 83, 9, 0.72)');
                g.fillStyle = gg;
                g.fillRect(0, 0, 112, 112);
                g.globalCompositeOperation = 'source-over';
            }
        }
        entry = { canvas: c, bakedAt: runTime || 0 };
        prizeSpriteCache[key] = entry;
        return c;
    }

    // Draw a single Prize (Round Plush Capsule / Acrylic Box / Pure Gold Statue!)
    function drawPrize(ctx, p, t) {
        const def = p.def;
        const rar = D.RARITIES[def.rarity] || D.RARITIES.N;
        const art = getPrizeArtCanvas(def.charId, def.shape === 'gold', t);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.isBox) {
            const hw = p.hw, hh = p.hh;
            // Acrylic Collector's Box with Corner Framing & Window
            ctx.fillStyle = rar.bg;
            ctx.strokeStyle = rar.border;
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-hw, -hh, hw * 2, hh * 2, 7); ctx.fill(); ctx.stroke();

            // Inner display window
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.beginPath(); ctx.roundRect(-hw + 5, -hh + 5, hw * 2 - 10, hh * 2 - 10, 4); ctx.fill();

            // Authentic Main-Game Character inside window!
            ctx.save();
            ctx.beginPath(); ctx.roundRect(-hw + 4, -hh + 4, hw * 2 - 8, hh * 2 - 8, 4); ctx.clip();
            if (art) ctx.drawImage(art, -hh * 0.92, -hh * 0.95, hh * 1.84, hh * 1.84);
            ctx.restore();

            // Rarity ribbon badge at top-left corner
            ctx.fillStyle = rar.color; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-hw + 3, -hh + 3, 24, 13, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b'; ctx.font = '900 8.5px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(rar.label, -hw + 15, -hh + 10);

            // Diagonal glass reflection
            ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.beginPath(); ctx.moveTo(-hw + 10, -hh + 4); ctx.lineTo(-hw + 26, -hh + 4); ctx.lineTo(-hw + 8, hh - 4); ctx.lineTo(-hw + 4, hh - 4); ctx.closePath(); ctx.fill();
        } else {
            const r = p.r;
            const isGold = (def.shape === 'gold');
            // Shimmering aura for SSR Pure Gold Statues!
            if (isGold) {
                const gl = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
                gl.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
                gl.addColorStop(1, 'rgba(250, 204, 21, 0)');
                ctx.fillStyle = gl;
                ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2); ctx.fill();
            }

            // Round Plushie / Gacha Capsule Shell
            const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 3, 0, 0, r);
            if (isGold) {
                bg.addColorStop(0, '#fef9c3'); bg.addColorStop(0.55, '#eab308'); bg.addColorStop(1, '#78350f');
            } else {
                bg.addColorStop(0, '#f8fafc'); bg.addColorStop(0.55, rar.bg); bg.addColorStop(1, '#09090f');
            }
            ctx.fillStyle = bg;
            ctx.strokeStyle = rar.border;
            ctx.lineWidth = isGold ? 3 : 2.2;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // Authentic Main-Game Character clipped inside plushie badge!
            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2); ctx.clip();
            if (art) ctx.drawImage(art, -r * 0.96, -r * 0.98, r * 1.92, r * 1.92);
            ctx.restore();

            // Glossy curved capsule specular highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
            ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.34, r * 0.16, -0.45, 0, Math.PI * 2); ctx.fill();

            // Bottom rarity mini-tag
            ctx.fillStyle = rar.color; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-13, r - 11, 26, 12, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b'; ctx.font = '900 8px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(rar.label, 0, r - 4.5);
        }

        ctx.restore();
    }

    // Draw Live Reacting Shop Manager 『モフモフ様』 watching right behind the glass!
    function drawMofumofuManager(ctx, world, t) {
        const mood = world.mofuMood || 'cute';
        const mx = 486, my = 186;
        const hpVal = mood === 'shed' ? 200 : (mood === 'zipper' ? 420 : 1000);
        const shake = mood === 'shed' ? Math.sin(t * 36) * 3 : (mood === 'zipper' ? Math.sin(t * 18) * 1.5 : 0);

        ctx.save();
        // Cute pastel/horror manager booth window in upper-right backdrop
        ctx.fillStyle = mood === 'shed' ? 'rgba(69, 10, 10, 0.65)' : 'rgba(244, 114, 182, 0.16)';
        ctx.strokeStyle = mood === 'shed' ? '#ef4444' : 'rgba(244, 114, 182, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(432, 92, 104, 112, 12); ctx.fill(); ctx.stroke();

        ctx.save();
        ctx.beginPath(); ctx.roundRect(434, 94, 100, 108, 10); ctx.clip();
        drawCharLive(ctx, 'mofumofu', mx + shake, my + 8, 0.48, {
            facing: -1,
            state: mood === 'shed' ? 'attack' : 'idle',
            faceState: mood === 'cute' ? 'win' : (mood === 'shed' ? 'attack' : 'hit'),
            hp: hpVal,
            animTime: t * 60,
            customState: mood === 'shed' ? { shedActiveFrames: 20 } : {}
        });
        ctx.restore();

        ctx.fillStyle = mood === 'shed' ? '#ef4444' : '#f472b6';
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(mood === 'shed' ? '👁️ 店長(脱皮寸前)' : '🎀 モフモフ店長', 484, 196);

        // Manager Speech Bubble!
        if (world.mofuSpeech && world.mofuSpeechTimer > 0) {
            const bw = 205, bh = 28;
            const bx = 222, by = 96;
            ctx.fillStyle = mood === 'shed' ? 'rgba(127, 29, 29, 0.94)' : 'rgba(255, 255, 255, 0.94)';
            ctx.strokeStyle = mood === 'shed' ? '#fde047' : '#f472b6';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = mood === 'shed' ? '#fef08a' : '#831843';
            ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(world.mofuSpeech, bx + bw * 0.5, by + bh * 0.5 + 0.5, bw - 12);
        }
        ctx.restore();
    }

    // Draw Articulated 2-Prong Mechanical UFO Claw + Guide Laser!
    function drawCraneArm(ctx, world, t) {
        const cr = world.crane;
        const tips = window.MC_PHYSICS.getClawTips(cr, world.mods);
        const assist = !!cr.assistActive;

        // 1. Vertical Aim Drop Guide Laser while player is aiming X!
        if (cr.state === 'moving' || cr.state === 'ready') {
            ctx.save();
            ctx.strokeStyle = assist ? 'rgba(250, 204, 21, 0.58)' : 'rgba(56, 189, 248, 0.38)';
            ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(cr.x, cr.y + 42);
            ctx.lineTo(cr.x, D.FLOOR_Y - 4);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // 2. Top Sliding Carriage & Retractable Steel Cable
        ctx.fillStyle = '#475569'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(cr.x - 24, D.RAIL_Y - 12, 48, 18, 5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cr.x, D.RAIL_Y + 6); ctx.lineTo(cr.x, cr.y - 12); ctx.stroke();

        // 3. Swinging Mechanical UFO Head & Articulated Prongs
        ctx.save();
        ctx.translate(cr.x, cr.y);
        ctx.rotate(cr.swingAngle);

        const cMult = world.mods ? world.mods.clawMult : 1.0;
        const spread = (16 + cr.openRatio * 34) * cMult;
        const armDrop = 46 - cr.openRatio * 8;

        // Left & Right Curved Metal Prongs with Rubber Grip Tips
        [-1, 1].forEach((side) => {
            const sx = side * 12, sy = 4;
            const elbowX = side * (spread + 12), elbowY = armDrop * 0.54;
            const tipX = side * spread, tipY = armDrop;

            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(elbowX, elbowY); ctx.lineTo(tipX, tipY); ctx.stroke();

            ctx.strokeStyle = assist ? '#fde047' : '#e2e8f0'; ctx.lineWidth = 4.6;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(elbowX, elbowY); ctx.lineTo(tipX, tipY); ctx.stroke();

            // Red/Gold High-Friction Rubber Grip Pad at Tip!
            ctx.fillStyle = assist ? '#ef4444' : '#f43f5e';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(tipX, tipY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });

        // UFO Dome Motor Housing
        const domeG = ctx.createLinearGradient(-22, -16, 22, 12);
        if (assist) {
            domeG.addColorStop(0, '#fef08a'); domeG.addColorStop(0.5, '#f59e0b'); domeG.addColorStop(1, '#dc2626');
        } else {
            domeG.addColorStop(0, '#f472b6'); domeG.addColorStop(0.5, '#a855f7'); domeG.addColorStop(1, '#3b0764');
        }
        ctx.fillStyle = domeG; ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-22, -14, 44, 22, 10); ctx.fill(); ctx.stroke();

        // Flashing LED lamp on claw head
        ctx.fillStyle = assist ? (Math.floor(t * 16) % 2 === 0 ? '#ffffff' : '#fde047') : '#38bdf8';
        ctx.beginPath(); ctx.arc(0, -3, 5.5, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }

    function render(ctx, world) {
        const W = D.CAB_W, H = D.CAB_H;
        const m = world.machine;
        const t = world.time || 0;
        window.frameCounter = Math.floor(t * 60);

        ctx.clearRect(0, 0, W, H);

        // 1. Arcade Interior Backdrop (Pastel Pink/Cyan Game-Center Polka Neon!)
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        if (m.id === 'vip') {
            bg.addColorStop(0, '#2a1804'); bg.addColorStop(0.55, '#181026'); bg.addColorStop(1, '#090710');
        } else if (m.id === 'bridge') {
            bg.addColorStop(0, '#1e1038'); bg.addColorStop(0.55, '#13162b'); bg.addColorStop(1, '#090b18');
        } else {
            bg.addColorStop(0, '#162844'); bg.addColorStop(0.55, '#1a1534'); bg.addColorStop(1, '#0c0a1a');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle arcade diagonal light stripes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
        for (let x = -H; x < W; x += 64) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 26 + H * 0.4, H); ctx.lineTo(x + H * 0.4, H); ctx.closePath(); ctx.fill();
        }

        // Top Marquee Light Strip
        ctx.fillStyle = m.accent;
        ctx.fillRect(0, 0, W, 38);
        ctx.fillStyle = 'rgba(9, 9, 15, 0.65)';
        ctx.fillRect(0, 0, W, 35);
        // Blinking marquee bulbs
        for (let i = 0; i < 16; i++) {
            const on = (Math.floor(t * 6) + i) % 2 === 0;
            ctx.fillStyle = on ? '#fef08a' : '#f472b6';
            ctx.beginPath(); ctx.arc(18 + i * 35, 17, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
        ctx.font = '900 15px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeText(`★ ${m.name} ★`, W * 0.5, 18);
        ctx.fillText(`★ ${m.name} ★`, W * 0.5, 18);

        // Crane Gantry Rail
        ctx.fillStyle = '#334155';
        ctx.fillRect(D.WALL_LEFT, D.RAIL_Y - 5, D.WALL_RIGHT - D.WALL_LEFT, 10);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(D.WALL_LEFT, D.RAIL_Y - 5, D.WALL_RIGHT - D.WALL_LEFT, 3);

        // Live Reacting Shop Manager 『モフモフ様』!
        drawMofumofuManager(ctx, world, t);

        // 2. Machine Deck / Bridge Bars / Prize Drop Chute!
        if (m.barMode) {
            // Open GET Drop Pit across the whole bottom!
            ctx.fillStyle = 'rgba(22, 163, 74, 0.16)';
            ctx.fillRect(D.WALL_LEFT, 412, D.WALL_RIGHT - D.WALL_LEFT, D.FLOOR_Y - 412 + 44);
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
            ctx.beginPath(); ctx.moveTo(D.WALL_LEFT, 444); ctx.lineTo(D.WALL_RIGHT, 444); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = '#86efac'; ctx.font = '900 14px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('▼ ここへ落とせば GET!!（角掛け＆押し込み攻略！） ▼', W * 0.5, 476);

            // Red Non-Slip Hashiwatashi Bars!
            (world.bars || []).forEach((bar) => {
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(bar.x, bar.y, bar.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.beginPath(); ctx.arc(bar.x - 2, bar.y - 2, 2.2, 0, Math.PI * 2); ctx.fill();
            });
        } else {
            // Left Prize Drop Chute (x = 18 .. 148)
            const chuteG = ctx.createLinearGradient(D.WALL_LEFT, D.FLOOR_Y - 80, D.WALL_LEFT, H);
            chuteG.addColorStop(0, 'rgba(22, 163, 74, 0.18)');
            chuteG.addColorStop(1, 'rgba(5, 46, 22, 0.85)');
            ctx.fillStyle = chuteG;
            ctx.fillRect(D.WALL_LEFT, D.FLOOR_Y - m.guardH, D.CHUTE_RIGHT - D.WALL_LEFT, H - (D.FLOOR_Y - m.guardH));

            ctx.fillStyle = '#86efac'; ctx.font = '900 13px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('⬇ GET ⬇', (D.WALL_LEFT + D.CHUTE_RIGHT) * 0.5, D.FLOOR_Y - 12);
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.fillText('取り出し口', (D.WALL_LEFT + D.CHUTE_RIGHT) * 0.5, D.FLOOR_Y + 8);

            // Playfield Floor Deck (x = CHUTE_RIGHT .. WALL_RIGHT)
            ctx.fillStyle = m.id === 'vip' ? '#78350f' : '#1e293b';
            ctx.fillRect(D.CHUTE_RIGHT, D.FLOOR_Y, D.WALL_RIGHT - D.CHUTE_RIGHT, H - D.FLOOR_Y);
            ctx.fillStyle = m.accent;
            ctx.fillRect(D.CHUTE_RIGHT, D.FLOOR_Y, D.WALL_RIGHT - D.CHUTE_RIGHT, 5);

            // Clear Acrylic Guard Wall
            ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
            ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(D.CHUTE_RIGHT - 4, D.FLOOR_Y - m.guardH, 8, m.guardH + 4, 3); ctx.fill(); ctx.stroke();
        }

        // 3. Draw All 2D Physics Prizes!
        for (let i = 0; i < world.prizes.length; i++) {
            drawPrize(ctx, world.prizes[i], t);
        }

        // 4. Draw Mechanical UFO Crane Arm
        drawCraneArm(ctx, world, t);

        // 5. Confetti Celebration Particles
        world.confetti.forEach((c) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
            ctx.translate(c.x, c.y); ctx.rotate(c.ang);
            ctx.fillStyle = c.col;
            ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
            ctx.restore();
        });

        // 6. Outer Metallic Cabinet Frame & Assist Banner
        ctx.strokeStyle = m.accent; ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, W - 6, H - 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 38, D.WALL_LEFT, H - 38);
        ctx.fillRect(D.WALL_RIGHT, 38, W - D.WALL_RIGHT, H - 38);

        if (world.crane.assistActive) {
            ctx.save();
            ctx.fillStyle = 'rgba(180, 83, 9, 0.92)'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W * 0.5 - 125, 44, 250, 24, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 11.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🔥 店長アシスト発動中!! 超強力・鉄爪パワー!!', W * 0.5, 56.5);
            ctx.restore();
        }
    }

    window.MC_RENDER = {
        render,
        getPrizeArtCanvas
    };
})();
