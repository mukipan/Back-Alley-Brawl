// ============================================================================
// タイムセール無双!! 爆買いサバイバー — True-DPR 見下ろしスーパー会場描画
// 本編『特売ハンター・サチコ』『メガマート・オメガ』『キノコばぁ』完全流用！
// ============================================================================
(function () {
    'use strict';

    const fighterCache = {};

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

    function drawAuthenticChar(ctx, charId, sx, sy, sc, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        if (!fn) return false;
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
        const f = fighterCache[charId];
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

    // Draw supermarket tile floor + bargain floor decals + shelf boundary walls
    function drawSupermarketWorld(ctx, W, H, camX, camY, run) {
        const ws = window.SS_DATA.WORLD_SIZE;
        const st = run.stage;
        const tile = 96;

        // Deep floor fill
        ctx.fillStyle = st.floorA || '#161326';
        ctx.fillRect(0, 0, W, H);

        // Visible tile bounds
        const sx0 = Math.max(0, Math.floor((camX - W * 0.5) / tile) * tile);
        const sx1 = Math.min(ws, Math.ceil((camX + W * 0.5) / tile) * tile);
        const sy0 = Math.max(0, Math.floor((camY - H * 0.5) / tile) * tile);
        const sy1 = Math.min(ws, Math.ceil((camY + H * 0.5) / tile) * tile);

        const ox = W * 0.5 - camX;
        const oy = H * 0.5 - camY;

        // Checkerboard polished supermarket tiles
        ctx.fillStyle = st.floorB || '#1f1a36';
        for (let wx = sx0; wx < sx1; wx += tile) {
            for (let wy = sy0; wy < sy1; wy += tile) {
                if (((wx / tile + wy / tile) & 1) === 0) {
                    ctx.fillRect(wx + ox, wy + oy, tile, tile);
                }
            }
        }

        // Subtle aisle guide stripes & bargain floor stickers every 4 tiles
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.08)';
        ctx.lineWidth = 2;
        for (let wx = sx0; wx <= sx1; wx += tile * 4) {
            ctx.beginPath();
            ctx.moveTo(wx + ox, Math.max(0, oy));
            ctx.lineTo(wx + ox, Math.min(H, ws + oy));
            ctx.stroke();
        }
        for (let wy = sy0; wy <= sy1; wy += tile * 4) {
            ctx.beginPath();
            ctx.moveTo(Math.max(0, ox), wy + oy);
            ctx.lineTo(Math.min(W, ws + ox), wy + oy);
            ctx.stroke();
        }

        // Printed "TIME SALE 50% OFF" supermarket floor markings
        ctx.save();
        ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.075)';
        const markStep = tile * 5;
        const mx0 = Math.max(markStep, Math.floor((camX - W * 0.5) / markStep) * markStep);
        const my0 = Math.max(markStep, Math.floor((camY - H * 0.5) / markStep) * markStep);
        for (let wx = mx0; wx < Math.min(ws - 120, camX + W * 0.5 + 120); wx += markStep) {
            for (let wy = my0; wy < Math.min(ws - 120, camY + H * 0.5 + 120); wy += markStep) {
                ctx.fillText('★ TIME SALE 50% OFF ★', wx + ox, wy + oy);
            }
        }
        ctx.restore();

        // Supermarket Perimeter Shelves / Neon Caution Walls (0..ws)
        ctx.save();
        ctx.fillStyle = 'rgba(6, 4, 14, 0.88)';
        if (oy > 0) ctx.fillRect(0, 0, W, oy);
        if (ws + oy < H) ctx.fillRect(0, ws + oy, W, H - (ws + oy));
        if (ox > 0) ctx.fillRect(0, 0, ox, H);
        if (ws + ox < W) ctx.fillRect(ws + ox, 0, W - (ws + ox), H);

        ctx.strokeStyle = run.bossActive ? '#ef4444' : '#facc15';
        ctx.lineWidth = 6;
        ctx.strokeRect(ox + 3, oy + 3, ws - 6, ws - 6);
        ctx.restore();
    }

    function drawPickup(ctx, p, sx, sy, t) {
        const bob = Math.sin(t * 6 + p.phase) * 2.5;
        if (p.kind === 'xp') {
            const big = p.val >= 20;
            const r = big ? 7.5 : (p.val >= 8 ? 6 : 4.8);
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = big ? '#f43f5e' : (p.val >= 8 ? '#a855f7' : '#38bdf8');
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.85, 0);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        } else if (p.kind === 'bp') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#451a03'; ctx.font = '900 8px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('¥', 0, 0.5);
            ctx.restore();
        } else if (p.kind === 'bento') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#14532d'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-11, -8, 22, 16, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 10px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🍱', 0, 0.5);
            ctx.restore();
        } else if (p.kind === 'magnet') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#581c87'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 11px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🧲', 0, 0.5);
            ctx.restore();
        }
    }

    function drawEnemy(ctx, e, sx, sy, t) {
        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + e.r * 0.65, e.r * 0.92, e.r * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();

        const facing = e.facing || 1;
        const hurtFlash = e.hitFlash > 0;

        if (e.kind === 'boss_omega') {
            const awak = (e.hp / e.maxHp) <= 0.40;
            // Boss crimson aura
            const ag = ctx.createRadialGradient(sx, sy, 12, sx, sy, e.r * 1.65);
            ag.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.55)' : 'rgba(56, 189, 248, 0.36)');
            ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.arc(sx, sy, e.r * 1.65, 0, Math.PI * 2); ctx.fill();

            const drew = drawAuthenticChar(ctx, 'megamart', sx, sy + e.r * 0.72, 0.52, {
                facing,
                state: e.telegraphTimer > 0 ? 'attack' : 'walk',
                attackType: 'heavy',
                lowHp: awak,
                animTime: t * 60
            });
            if (!drew) {
                ctx.fillStyle = awak ? '#dc2626' : '#0284c7';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(sx - e.r, sy - e.r, e.r * 2, e.r * 2, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 18px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('Ω', sx, sy);
            }
        } else if (e.kind === 'mid_kinoko') {
            const drew = drawAuthenticChar(ctx, 'kinokobaa', sx, sy + e.r * 0.76, 0.44, {
                facing,
                state: 'attack',
                attackType: 'light',
                animTime: t * 60
            });
            if (!drew) {
                ctx.fillStyle = '#9333ea'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(sx, sy, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else {
            // Crisp distinct supermarket mob silhouettes!
            const wob = Math.sin(t * 11 + e.seed) * 2.2;
            ctx.save();
            ctx.translate(sx, sy + wob);
            if (hurtFlash) ctx.filter = 'brightness(2.2)';

            if (e.kind === 'rival') {
                // Fast Rival Bargain Shopper (apron + speed headband)
                ctx.fillStyle = '#db2777'; ctx.strokeStyle = '#500724'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-12, -4, 24, 18, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fed7aa'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(0, -10, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Red bargain headband
                ctx.fillStyle = '#ef4444'; ctx.fillRect(-10, -16, 20, 4);
                // Angry eyes
                ctx.fillStyle = '#09090b';
                ctx.fillRect(facing > 0 ? 1 : -6, -11, 3, 3);
                ctx.fillRect(facing > 0 ? 5 : -2, -11, 3, 3);
            } else if (e.kind === 'cart_mob') {
                // Runaway Shopping Cart Pusher
                ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.roundRect(-17, -12, 34, 22, 5); ctx.fill(); ctx.stroke();
                // Wire basket grille
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(-10, -12); ctx.lineTo(-10, 10);
                ctx.moveTo(0, -12); ctx.lineTo(0, 10);
                ctx.moveTo(10, -12); ctx.lineTo(10, 10);
                ctx.moveTo(-17, -2); ctx.lineTo(17, -2);
                ctx.stroke();
                // Red price sign on cart
                ctx.fillStyle = '#ef4444'; ctx.fillRect(-9, -18, 18, 7);
                ctx.fillStyle = '#fef08a'; ctx.font = '900 6.5px sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('特売', 0, -14.5);
            } else if (e.kind === 'drone') {
                // Barcode Scanner Drone (floating laser orb)
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(0, -2, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Red barcode visor
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-8, -5, 16, 5);
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(-4, -4, 3, 3); ctx.fillRect(2, -4, 2, 3);
            } else {
                // Heavy "Full-Price" Security Bot (`guard`)
                ctx.fillStyle = '#334155'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-11, -9, 22, 6);
                ctx.fillStyle = '#fef08a'; ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('定価', 0, 7);
            }
            ctx.restore();
        }

        // 🏷️ 50% OFF Sticker Debuff Badge above enemy!
        if (e.stickerTimer > 0) {
            const by = sy - e.r - 12;
            ctx.save();
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(sx - 18, by - 7, 36, 14, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#b91c1c'; ctx.font = '900 8.5px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('半額!!', sx, by + 0.5);
            ctx.restore();
        }

        // Small HP bar for damaged non-boss elites/mobs
        if (!e.isBoss && e.hp < e.maxHp) {
            const bw = Math.max(22, e.r * 1.4);
            const bx = sx - bw * 0.5;
            const by = sy + e.r + 4;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
            ctx.fillRect(bx, by, bw, 4);
            ctx.fillStyle = e.stickerTimer > 0 ? '#fde047' : '#ef4444';
            ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
    }

    function drawPlayer(ctx, p, sx, sy, t) {
        // Invincible Cart Rush Golden Aura!
        if (p.rushTimer > 0) {
            const rg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 62);
            rg.addColorStop(0, 'rgba(254, 240, 138, 0.80)');
            rg.addColorStop(0.55, 'rgba(249, 115, 22, 0.45)');
            rg.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(sx, sy, 62, 0, Math.PI * 2); ctx.fill();
        }

        // Subtle magnet pickup ring indicator
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.16)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(sx, sy, Math.min(48, p.magnetR * 0.35), 0, Math.PI * 2); ctx.stroke();

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 16, 18, 7, 0, 0, Math.PI * 2); ctx.fill();

        const blink = (p.invuln > 0 && Math.floor(t * 20) % 2 === 0 && p.rushTimer <= 0);
        const drew = drawAuthenticChar(ctx, 'sachiko', sx, sy + 20, 0.38, {
            facing: p.facing || 1,
            state: p.rushTimer > 0 ? 'attack' : (p.moving ? 'walk' : 'idle'),
            attackType: p.rushTimer > 0 ? 'special' : 'light',
            alpha: blink ? 0.45 : 1.0,
            animTime: t * 60
        });

        if (!drew) {
            ctx.save();
            ctx.globalAlpha = blink ? 0.45 : 1;
            ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🛍️', sx, sy + 1);
            ctx.restore();
        }

        // World-space mini HP bar right under Sachiko
        const bw = 42, bh = 5;
        const bx = sx - bw * 0.5, by = sy + 25;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));
        ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : (hpRatio > 0.25 ? '#facc15' : '#ef4444');
        ctx.fillRect(bx, by, bw * hpRatio, bh);
    }

    function drawProjectilesAndWeapons(ctx, run, ox, oy, t) {
        // 1. Orbiting Shopping Baskets (`basket`)
        (run.orbitals || []).forEach((ob) => {
            const sx = ob.x + ox, sy = ob.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(t * 6 + ob.idx);
            const r = ob.r;
            ctx.fillStyle = ob.lv >= 5 ? '#facc15' : '#38bdf8';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-r * 0.9, -r * 0.72, r * 1.8, r * 1.44, 5); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-r * 0.4, -r * 0.7); ctx.lineTo(-r * 0.4, r * 0.7);
            ctx.moveTo(r * 0.4, -r * 0.7);  ctx.lineTo(r * 0.4, r * 0.7);
            ctx.stroke();
            ctx.restore();
        });

        // 2. Ground AoE Rings (`sticker` 50% OFF waves, `fish` slams, boss telegraphs!)
        (run.effects || []).forEach((fx) => {
            const sx = fx.x + ox, sy = fx.y + oy;
            const prog = 1 - fx.life / fx.maxLife;
            ctx.save();
            if (fx.kind === 'sticker_wave') {
                const rr = fx.maxR * (0.2 + prog * 0.8);
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(sx, sy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 16px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('50% OFF!!', sx, sy - rr * 0.55);
            } else if (fx.kind === 'fish_drop') {
                // Falling giant frozen yellowtail + ice shockwave!
                const fallY = sy - Math.max(0, (0.35 - prog) * 320);
                if (prog >= 0.32) {
                    const ip = (prog - 0.32) / 0.68;
                    ctx.globalAlpha = Math.max(0, 1 - ip);
                    ctx.fillStyle = 'rgba(96, 165, 250, 0.30)';
                    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 3.5;
                    ctx.beginPath(); ctx.arc(sx, sy, fx.maxR * (0.45 + ip * 0.65), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                } else {
                    // Target reticle on ground
                    ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(sx, sy, fx.maxR * 0.7, 0, Math.PI * 2); ctx.stroke();
                }
                // Frozen Yellowtail Fish Sprite
                ctx.globalAlpha = Math.max(0, 1 - Math.max(0, prog - 0.55) * 2.2);
                ctx.translate(sx, fallY);
                ctx.rotate(-0.35);
                ctx.fillStyle = '#93c5fd'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(35, -12); ctx.lineTo(35, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-14, -3, 3, 0, Math.PI * 2); ctx.fill();
            } else if (fx.kind === 'boss_warn') {
                ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 24);
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = fx.width || 24;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + Math.cos(fx.angle) * 650, sy + Math.sin(fx.angle) * 650);
                ctx.stroke();
            } else if (fx.kind === 'boss_laser') {
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = (fx.width || 26) * (1.2 - prog * 0.5);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + Math.cos(fx.angle) * 680, sy + Math.sin(fx.angle) * 680);
                ctx.stroke();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 8;
                ctx.stroke();
            }
            ctx.restore();
        });

        // 3. Player Projectiles (`leek`, `flyer`, `cart`)
        (run.projectiles || []).forEach((pr) => {
            const sx = pr.x + ox, sy = pr.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            if (pr.kind === 'leek') {
                ctx.rotate(t * 16 + pr.id);
                const s = pr.r / 18;
                ctx.scale(s, s);
                ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-4, -20, 8, 20, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-5, -2, 10, 22, 3); ctx.fill(); ctx.stroke();
            } else if (pr.kind === 'flyer') {
                ctx.rotate(Math.atan2(pr.vy, pr.vx));
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e11d48'; ctx.fillRect(-7, -3, 14, 6);
            } else if (pr.kind === 'cart') {
                ctx.rotate(Math.atan2(pr.vy, pr.vx));
                const r = pr.r;
                ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(-r, -r * 0.72, r * 2, r * 1.44, 7); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 12px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('SALE', 0, 1);
            }
            ctx.restore();
        });

        // 4. Enemy Projectiles (Barcode orbs & Canned food)
        (run.enemyBullets || []).forEach((b) => {
            const sx = b.x + ox, sy = b.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.fillStyle = b.color || '#ef4444';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, b.r || 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        });
    }

    function drawParticlesAndPopups(ctx, run, ox, oy) {
        (run.particles || []).forEach((pt) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath(); ctx.arc(pt.x + ox, pt.y + oy, pt.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        (run.popups || []).forEach((pp) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.6);
            ctx.font = `900 ${pp.big ? 16 : 12.5}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
            ctx.strokeText(pp.text, pp.x + ox, pp.y + oy);
            ctx.fillStyle = pp.color || '#fef08a';
            ctx.fillText(pp.text, pp.x + ox, pp.y + oy);
            ctx.restore();
        });
    }

    // Floating translucent 360° touch joystick + Offscreen Boss Arrow
    function drawOverlays(ctx, W, H, run, camX, camY) {
        const ox = W * 0.5 - camX;
        const oy = H * 0.5 - camY;

        // Offscreen boss direction arrow
        const boss = (run.enemies || []).find((e) => e.isBoss);
        if (boss) {
            const bsx = boss.x + ox, bsy = boss.y + oy;
            if (bsx < 16 || bsx > W - 16 || bsy < 16 || bsy > H - 16) {
                const ang = Math.atan2(bsy - H * 0.5, bsx - W * 0.5);
                const ax = Math.max(26, Math.min(W - 26, W * 0.5 + Math.cos(ang) * (W * 0.42)));
                const ay = Math.max(38, Math.min(H - 32, H * 0.5 + Math.sin(ang) * (H * 0.40)));
                ctx.save();
                ctx.translate(ax, ay);
                ctx.rotate(ang);
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // Boss Alert Banner
        if (run.bannerTimer > 0 && run.bannerText) {
            ctx.save();
            const bw = Math.min(W - 24, 420);
            const bx = (W - bw) * 0.5, by = 14;
            ctx.fillStyle = 'rgba(153, 27, 27, 0.90)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, 36, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(run.bannerText, W * 0.5, by + 18.5, bw - 18);
            ctx.restore();
        }

        // Floating 360° Touch Joystick Indicator
        const joy = run.joy;
        if (joy && joy.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(joy.ox, joy.oy, joy.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(joy.kx, joy.ky, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
    }

    function render(ctx, W, H, run, dpr) {
        const scale = dpr || 1;
        window.frameCounter = Math.floor((run.time || 0) * 60);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, W, H);

        const p = run.player;
        const shX = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const shY = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const camX = p.x + shX;
        const camY = p.y + shY;
        const ox = W * 0.5 - camX;
        const oy = H * 0.5 - camY;
        const t = run.time || 0;

        drawSupermarketWorld(ctx, W, H, camX, camY, run);

        // Pickups
        (run.pickups || []).forEach((pk) => {
            const sx = pk.x + ox, sy = pk.y + oy;
            if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) return;
            drawPickup(ctx, pk, sx, sy, t);
        });

        // Depth-sort enemies + player by Y
        const actors = [];
        (run.enemies || []).forEach((e) => {
            const sx = e.x + ox, sy = e.y + oy;
            if (sx < -90 || sx > W + 90 || sy < -90 || sy > H + 90) return;
            actors.push({ y: e.y, kind: 'enemy', obj: e, sx, sy });
        });
        actors.push({ y: p.y, kind: 'player', obj: p, sx: p.x + ox, sy: p.y + oy });
        actors.sort((a, b) => a.y - b.y);

        actors.forEach((a) => {
            if (a.kind === 'player') drawPlayer(ctx, a.obj, a.sx, a.sy, t);
            else drawEnemy(ctx, a.obj, a.sx, a.sy, t);
        });

        drawProjectilesAndWeapons(ctx, run, ox, oy, t);
        drawParticlesAndPopups(ctx, run, ox, oy);

        // Red hurt screen edge flash
        if (run.hurtFlash > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(239, 68, 68, ${run.hurtFlash * 0.34})`;
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
        }

        drawOverlays(ctx, W, H, run, camX, camY);
    }

    window.SS_RENDER = {
        render
    };
})();
