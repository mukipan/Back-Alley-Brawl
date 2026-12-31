// ============================================================================
// タナカの定時退社ディフェンス!! — オフィスマップ・本編キャラ・弾幕・有給スタンプ描画
// ============================================================================
(function () {
    'use strict';

    const D = window.TD_DATA;
    const T = D.TILE;
    const MAP_W = D.COLS * T; // 840
    const MAP_H = D.ROWS * T; // 480

    // =========================================================================
    // 1. Authentic Full-Body Main-Game Sprite-Sheet Baker (Locked 60FPS!)
    // =========================================================================
    const dummyCache = {};
    const spriteCache = {}; // charId -> { idle, atk, walk0, walk1, bakedAt }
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
                stateTimer: 0, animTime: 10,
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

    function bakeFrame(charId, stateName, faceSt, animTk, atkType) {
        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 440; scratchCv.height = 540;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        const d = ensureDummy(charId);
        d.x = animTk * 3; d.y = gY; d.facing = 1;
        d.state = stateName; d._trueState = stateName;
        d.faceState = faceSt || 'normal';
        d.animTime = animTk;
        d.attackType = atkType || null;
        d.attackVariant = atkType || null;
        d.attackFrame = atkType ? 8 : 0;
        d.auraId = 'none';
        window.equippedAuraId = 'none';
        window.frameCounter = animTk;

        scratchCtx.clearRect(0, 0, 440, 540);
        scratchCtx.save();
        scratchCtx.beginPath();
        scratchCtx.rect(0, 0, 440, 486);
        scratchCtx.clip();

        let drew = false;
        if (typeof window.renderFighter === 'function') {
            scratchCtx.save();
            scratchCtx.translate(220, 480);
            scratchCtx.scale(0.86, 0.86);
            scratchCtx.translate(0, -gY);
            try { window.renderFighter(d, scratchCtx); drew = true; } catch (_) {}
            scratchCtx.restore();
        }
        if (!drew) {
            const fn = getBodyRenderer(charId);
            if (fn) {
                scratchCtx.save();
                scratchCtx.translate(220, 480);
                scratchCtx.scale(0.86, 0.86);
                try { fn.call(d, scratchCtx); drew = true; } catch (_) {}
                scratchCtx.restore();
            }
        }
        scratchCtx.restore();

        let minX = 440, minY = 488, maxX = -1, maxY = -1;
        try {
            const px = scratchCtx.getImageData(0, 0, 440, 488).data;
            for (let y = 0; y < 488; y += 2) {
                const row = y * 440 * 4;
                for (let x = 0; x < 440; x += 2) {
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
            const sw = Math.min(440 - sx, (maxX - minX) + pad * 2);
            const sh = Math.min(488 - sy, (maxY - minY) + pad * 2);
            const sc = Math.min(100 / sw, 102 / sh);
            const dw = sw * sc, dh = sh * sc;
            g.drawImage(scratchCv, sx, sy, sw, sh, (112 - dw) * 0.5, 108 - dh, dw, dh);
        }
        return out;
    }

    function getCharSheet(charId) {
        if (!spriteCache[charId]) {
            spriteCache[charId] = {
                idle:  bakeFrame(charId, 'idle', 'normal', 8, null),
                atk:   bakeFrame(charId, 'attack', 'attack', 10, 'light'),
                walk0: bakeFrame(charId, 'walk', 'normal', 4, null),
                walk1: bakeFrame(charId, 'walk', 'normal', 18, null)
            };
        }
        return spriteCache[charId];
    }

    // =========================================================================
    // 2. Viewport Transform (Uniform Fit 840x480 into Canvas)
    // =========================================================================
    function getViewport(W, H) {
        const sc = Math.min((W - 8) / MAP_W, (H - 8) / MAP_H);
        const dw = MAP_W * sc, dh = MAP_H * sc;
        const ox = (W - dw) * 0.5, oy = (H - dh) * 0.5;
        return {
            sc, ox, oy, dw, dh,
            toMap(sx, sy) { return { x: (sx - ox) / sc, y: (sy - oy) / sc }; }
        };
    }

    // =========================================================================
    // 3. Draw Corporate Office Map, Corridor Paths, Build Desks & 18:00 EXIT Gate!
    // =========================================================================
    function drawOfficeMap(ctx, run) {
        const st = run.stage;
        const t = run.time || 0;

        // 1. Checkered Office Carpet Floor
        for (let r = 0; r < D.ROWS; r++) {
            for (let c = 0; c < D.COLS; c++) {
                ctx.fillStyle = ((r + c) & 1) === 0 ? st.floorA : st.floorB;
                ctx.fillRect(c * T, r * T, T, T);
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
                ctx.lineWidth = 1;
                ctx.strokeRect(c * T + 0.5, r * T + 0.5, T - 1, T - 1);
            }
        }

        // 2. Glowing Corridor Path Tiles
        const pathCells = run.pathCellSet;
        pathCells.forEach((key) => {
            const [c, r] = key.split(',').map(Number);
            const x = c * T, y = r * T;
            ctx.fillStyle = st.pathCol;
            ctx.fillRect(x + 2, y + 2, T - 4, T - 4);
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.14)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 3, y + 3, T - 6, T - 6);
        });

        // Animated Flow Chevrons along each path so enemy route is crystal clear!
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.24)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -t * 36;
        st.paths.forEach((pts) => {
            ctx.beginPath();
            pts.forEach(([c, r], idx) => {
                const px = (c + 0.5) * T, py = (r + 0.5) * T;
                if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.restore();

        // 3. Spawn "INBOX" Gates (Left Start Nodes)
        st.paths.forEach((pts) => {
            const [sc0, sr0] = pts[0];
            const sx = sc0 * T, sy = sr0 * T;
            ctx.fillStyle = 'rgba(220, 38, 38, 0.30)';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(sx + 4, sy + 4, T - 8, T - 8, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fecaca'; ctx.font = '900 10px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('📥 残業', sx + T * 0.5, sy + T * 0.36);
            ctx.fillText('INBOX', sx + T * 0.5, sy + T * 0.68);
        });

        // 4. Iconic "18:00 定時退社タイムカード改札" EXIT Gate!
        const endPt = st.paths[0][st.paths[0].length - 1];
        const ex = endPt[0] * T, ey = endPt[1] * T;
        const gatePulse = 0.72 + 0.28 * Math.sin(t * 5);
        ctx.fillStyle = `rgba(22, 163, 74, ${(0.32 * gatePulse).toFixed(2)})`;
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(ex + 3, ey + 3, T - 6, T - 6, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.font = '900 11.5px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('18:00', ex + T * 0.5, ey + T * 0.34);
        ctx.fillStyle = '#dcfce7'; ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.fillText('🚪定時改札', ex + T * 0.5, ey + T * 0.68);

        // 5. Build Pads (Office Desk Slots)
        const selUnitDef = run.selectedUnitId ? D.UNITS.find((u) => u.id === run.selectedUnitId) : null;
        const canAffordSel = selUnitDef && run.gold >= selUnitDef.cost;

        run.pads.forEach((pad) => {
            const x = pad.c * T, y = pad.r * T;
            const isInspected = (run.inspectedTower && run.inspectedTower.pad === pad);
            if (!pad.tower) {
                // Empty desk slot — pulses softly green when player has an affordable unit selected!
                ctx.fillStyle = canAffordSel ? 'rgba(34, 197, 94, 0.20)' : 'rgba(56, 189, 248, 0.10)';
                ctx.strokeStyle = canAffordSel ? '#4ade80' : 'rgba(148, 163, 184, 0.48)';
                ctx.lineWidth = canAffordSel ? 2.2 : 1.5;
                ctx.beginPath(); ctx.roundRect(x + 6, y + 6, T - 12, T - 12, 8); ctx.fill(); ctx.stroke();

                // Cute little office desk silhouette & "+" icon
                ctx.fillStyle = canAffordSel ? '#86efac' : 'rgba(148, 163, 184, 0.55)';
                ctx.font = '900 18px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('+', x + T * 0.5, y + T * 0.52);
            } else {
                // Occupied pad highlight
                ctx.fillStyle = isInspected ? 'rgba(250, 204, 21, 0.26)' : 'rgba(15, 23, 42, 0.52)';
                ctx.strokeStyle = isInspected ? '#fde047' : pad.tower.def.accent;
                ctx.lineWidth = isInspected ? 2.8 : 1.8;
                ctx.beginPath(); ctx.roundRect(x + 5, y + 5, T - 10, T - 10, 8); ctx.fill(); ctx.stroke();
            }
        });
    }

    // =========================================================================
    // 4. Draw Towers (Main-Game Defenders) & Enemies (Overtime Mobs + Main-Game Bosses)
    // =========================================================================
    function drawCustomMob(ctx, e, t) {
        const bob = Math.abs(Math.sin(t * 9 + e.seed)) * 4;
        ctx.save();
        ctx.translate(0, -bob);
        if (e.mobKind === 'memo') {
            // Flying angry "急ぎの企画書" paper monster!
            ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-13, -18, 26, 30, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(-9, -13, 18, 4);
            ctx.fillStyle = '#475569'; ctx.fillRect(-9, -5, 16, 2.5); ctx.fillRect(-9, 1, 12, 2.5);
            // Angry eyebrows & eyes!
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(-4.5, 6, 2, 0, Math.PI * 2); ctx.arc(4.5, 6, 2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-2, 4.5); ctx.moveTo(8, 2); ctx.lineTo(2, 4.5); ctx.stroke();
        } else {
            // Rattling Crimson Complaint Phone Monster!
            const jiggle = Math.sin(t * 32 + e.seed) * 2.5;
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-14, -10, 28, 22, 6); ctx.fill(); ctx.stroke();
            // Rattling handset on top!
            ctx.save(); ctx.translate(0, -14 + jiggle * 0.4); ctx.rotate(jiggle * 0.08);
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-17, -5, 34, 9, 4); ctx.fill(); ctx.stroke();
            ctx.restore();
            // Angry glowing dial face
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(0, 1, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.font = '900 9px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('💢', 0, 1.5);
        }
        ctx.restore();
    }

    // =========================================================================
    // 4B. Brand-New Original Business-Monster TRUE BOSSES (3 Unique Designs!)
    //     1) copier   : 📠 複合機キメラ・ペーパージャム（無限印刷怪獣）
    //     2) hydra    : 📊 暴走KPI魔獣・ノルマ・ヒドラ（右肩上がり三頭魔獣）
    //     3) overtime : 🕒 残業魔神・オーバータイム・ロード（終電喰らいの漆黒魔神）
    // =========================================================================
    function drawCustomBusinessBoss(ctx, e, t) {
        const kind = e.bossKind;
        const step = t * 6 + e.seed;
        const stomp = Math.abs(Math.sin(step)) * 4.5;

        ctx.save();
        // Ominous Dark Crimson Boss Ground Aura
        const auraR = e.awakened ? 52 : 42;
        const ag = ctx.createRadialGradient(0, 8, 8, 0, 8, auraR);
        ag.addColorStop(0, e.awakened ? 'rgba(239, 68, 68, 0.58)' : 'rgba(168, 85, 247, 0.42)');
        ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(0, 8, auraR, 0, Math.PI * 2); ctx.fill();

        // Scale facing cleanly (default drawn facing right)
        ctx.scale(e.facing || 1, 1);
        ctx.translate(0, -stomp);

        if (kind === 'copier') {
            // 1. 📠 複合機キメラ・ペーパージャム
            // 4 Spider-like Metallic Paper-Tray Legs stomping!
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            [-1, 1].forEach((side) => {
                for (let k = 0; k < 2; k++) {
                    const ph = step + k * 2.1 + (side < 0 ? 1.0 : 0);
                    const kneeX = side * (22 + k * 10);
                    const kneeY = -8 + Math.sin(ph) * 6;
                    const footX = side * (28 + k * 10) + Math.cos(ph) * 5;
                    const footY = 16;
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 6.5;
                    ctx.beginPath(); ctx.moveTo(side * 12, -2); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
                    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.4;
                    ctx.beginPath(); ctx.moveTo(side * 12, -2); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
                }
            });

            // Waving Black Toner / Power-Cord Tentacles
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 3.2;
            for (let k = 0; k < 2; k++) {
                const sw = Math.sin(t * 7 + k * 2.5) * 9;
                ctx.beginPath();
                ctx.moveTo(-22, -24 + k * 12);
                ctx.quadraticCurveTo(-38 + sw, -34 + k * 10, -44 - sw * 0.6, -18 + k * 14);
                ctx.stroke();
            }

            // Heavy Copier Chassis Body
            const bodyG = ctx.createLinearGradient(-24, -46, 24, 6);
            bodyG.addColorStop(0, '#475569'); bodyG.addColorStop(0.55, '#1e293b'); bodyG.addColorStop(1, '#0f172a');
            ctx.fillStyle = bodyG; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-24, -44, 48, 48, 6); ctx.fill(); ctx.stroke();

            // Paper Drawers & Spewing Curse Documents!
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
            ctx.fillRect(-18, -14, 36, 12); ctx.strokeRect(-18, -14, 36, 12);
            const papWave = Math.sin(t * 14) * 4;
            ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(22, -28); ctx.lineTo(36, -34 + papWave); ctx.lineTo(38, -22 + papWave); ctx.lineTo(22, -18); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Chomping Hinged Copier Lid Maw + Bright Green Scanner Laser Beam!
            const chomp = Math.abs(Math.sin(t * 5.5)) * 12;
            ctx.fillStyle = '#020617';
            ctx.fillRect(-22, -42 - chomp * 0.3, 44, 14 + chomp * 0.3);
            // Jagged White Paper-Shredder Teeth
            ctx.fillStyle = '#f8fafc';
            for (let tx = -18; tx <= 18; tx += 7) {
                ctx.beginPath(); ctx.moveTo(tx - 3, -42 - chomp * 0.25); ctx.lineTo(tx, -35 - chomp * 0.1); ctx.lineTo(tx + 3, -42 - chomp * 0.25); ctx.closePath(); ctx.fill();
            }
            // Scanning Laser Glow inside Maw
            ctx.fillStyle = 'rgba(74, 222, 128, 0.85)';
            ctx.fillRect(-18 + ((t * 55) % 30), -40, 5, 10);

            // Top Lid & Glowing Crimson "ERR!" LCD Visor Eye
            ctx.save();
            ctx.translate(-22, -44);
            ctx.rotate(-0.12 - chomp * 0.022);
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(0, -14, 48, 14, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#7f1d1d'; ctx.fillRect(10, -11, 28, 8);
            ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? '#fef08a' : '#ef4444';
            ctx.font = '900 8px "Black Ops One", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('JAM!!', 24, -6.5);
            ctx.restore();

            // Glowing Red Monster Eyes on Front Panel
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(-9, -22, 4, 0, Math.PI * 2); ctx.arc(9, -22, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(-8, -22, 1.6, 0, Math.PI * 2); ctx.arc(10, -22, 1.6, 0, Math.PI * 2); ctx.fill();
        } else if (kind === 'hydra') {
            // 2. 📊 暴走KPI魔獣・ノルマ・ヒドラ
            // 3 Swaying Red-Arrow Stock-Chart Serpent Heads!
            const heads = [
                { ox: -18, oy: -46, ph: 0.0, ang: -0.35 },
                { ox:   0, oy: -58, ph: 1.8, ang:  0.00 },
                { ox:  18, oy: -46, ph: 3.6, ang:  0.35 }
            ];
            heads.forEach((hd, idx) => {
                const sway = Math.sin(t * 6.5 + hd.ph) * 6;
                const hx = hd.ox + sway, hy = hd.oy + Math.cos(t * 5 + hd.ph) * 3;
                // Armored Necktie-Wrapped Neck
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 11; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(hd.ox * 0.4, -22); ctx.quadraticCurveTo(hd.ox * 0.8 + sway * 0.4, -36, hx, hy); ctx.stroke();
                ctx.strokeStyle = idx === 1 ? '#dc2626' : '#991b1b'; ctx.lineWidth = 7;
                ctx.beginPath(); ctx.moveTo(hd.ox * 0.4, -22); ctx.quadraticCurveTo(hd.ox * 0.8 + sway * 0.4, -36, hx, hy); ctx.stroke();

                // Jagged Red Rising-Arrow Hydra Head!
                ctx.save();
                ctx.translate(hx, hy);
                ctx.rotate(hd.ang + sway * 0.025);
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(0, -16); ctx.lineTo(13, 2); ctx.lineTo(5, 2); ctx.lineTo(7, 10); ctx.lineTo(-7, 10); ctx.lineTo(-5, 2); ctx.lineTo(-13, 2);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                // Fierce Golden Eyes + Fangs
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(-4, -2, 2.3, 0, Math.PI * 2); ctx.arc(4, -2, 2.3, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            });

            // Towering Neon Bar-Chart Fortress Torso
            const bars = [
                { x: -24, h: 24, col: '#f59e0b' },
                { x: -12, h: 32, col: '#f97316' },
                { x:   0, h: 42, col: '#ef4444' },
                { x:  12, h: 36, col: '#dc2626' }
            ];
            bars.forEach((b) => {
                ctx.fillStyle = b.col; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(b.x, 12 - b.h, 11, b.h, 3); ctx.fill(); ctx.stroke();
            });

            // Glowing Core Briefcase Plate ("KPI 300%")
            ctx.fillStyle = '#1c1917'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-22, -16, 44, 24, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 10px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('KPI 300%', 0, -4);
        } else {
            // 3. 🕒 残業魔神・オーバータイム・ロード（終電喰らいの漆黒魔神）
            const aw = !!e.awakened;
            const hover = Math.sin(t * 4.5) * 4;
            ctx.translate(0, hover);

            // Halo of Flickering Fluorescent Office Tubes Behind Shoulders!
            ctx.save();
            ctx.translate(0, -32);
            ctx.rotate(t * (aw ? 1.8 : 0.7));
            for (let i = 0; i < 6; i++) {
                ctx.save();
                ctx.rotate((i / 6) * Math.PI * 2);
                ctx.fillStyle = aw ? '#ef4444' : '#bae6fd';
                ctx.strokeStyle = aw ? '#fef08a' : '#38bdf8'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(28, -3, 18, 6, 3); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            ctx.restore();

            // 6 Pale Necktie-Bound Arms Wielding Glowing "却下 / 残業" Stamps!
            [-1, 1].forEach((side) => {
                for (let k = 0; k < 3; k++) {
                    const ph = t * (aw ? 10 : 5) + k * 1.9 + (side < 0 ? 1.2 : 0);
                    const shY = -36 + k * 13;
                    const handX = side * (34 + Math.sin(ph) * 8);
                    const handY = shY + Math.cos(ph) * 9;
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(side * 16, shY); ctx.quadraticCurveTo(side * 28, shY - 6, handX, handY); ctx.stroke();
                    ctx.strokeStyle = aw ? '#fca5a5' : '#cbd5e1'; ctx.lineWidth = 3.2;
                    ctx.beginPath(); ctx.moveTo(side * 16, shY); ctx.quadraticCurveTo(side * 28, shY - 6, handX, handY); ctx.stroke();
                    // Crimson Stamp Orb in Each Hand!
                    ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.arc(handX, handY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            });

            // Towering Tattered Obsidian Business-Suit Mantle!
            const suitG = ctx.createLinearGradient(0, -52, 0, 18);
            suitG.addColorStop(0, aw ? '#450a0a' : '#1e1b4b');
            suitG.addColorStop(0.55, '#09090f');
            suitG.addColorStop(1, aw ? '#991b1b' : '#3b0764');
            ctx.fillStyle = suitG; ctx.strokeStyle = aw ? '#ef4444' : '#c084fc'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-24, -48); ctx.lineTo(24, -48);
            ctx.lineTo(30, 16); ctx.lineTo(14, 8); ctx.lineTo(0, 19); ctx.lineTo(-14, 8); ctx.lineTo(-30, 16);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Tattered Crimson Boss Necktie Hanging Down Center
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(-5, -14); ctx.lineTo(5, -14); ctx.lineTo(8, 8); ctx.lineTo(0, 15); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Giant Cracked Glowing "24:00 深夜残業時計" Clock-Head / Core!
            ctx.save();
            ctx.translate(0, -34);
            ctx.fillStyle = aw ? '#450a0a' : '#0f172a';
            ctx.strokeStyle = aw ? '#fef08a' : '#e879f9'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Clock ticks
            ctx.fillStyle = '#fde047';
            for (let m = 0; m < 12; m++) {
                const a = (m / 12) * Math.PI * 2;
                ctx.beginPath(); ctx.arc(Math.cos(a) * 16.5, Math.sin(a) * 16.5, m % 3 === 0 ? 2.2 : 1.1, 0, Math.PI * 2); ctx.fill();
            }
            // Backwards-Spinning Overtime Clock Hands!
            ctx.strokeStyle = aw ? '#fef08a' : '#ef4444'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
            const minA = -t * (aw ? 8.5 : 3.2);
            const hrA  = -t * (aw ? 2.2 : 0.7);
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(Math.cos(minA) * 15, Math.sin(minA) * 15);
            ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hrA) * 10, Math.sin(hrA) * 10);
            ctx.stroke();
            // Glowing Abyssal Center Eye
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // KPI / Awakening Protective Barrier Dome when `shieldTimer > 0`!
        if (e.shieldTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.2;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
            ctx.beginPath(); ctx.arc(0, -18, 42 + Math.sin(t * 14) * 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawEntities(ctx, run) {
        const t = run.time || 0;

        // 1. Selected Tower Range Circle (drawn beneath actors for crisp clarity!)
        if (run.inspectedTower) {
            const tw = run.inspectedTower;
            ctx.save();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
            ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.arc(tw.x, tw.y, tw.effRange, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // Sachiko Support Aura Rings (subtle pink buff rings)
        run.towers.forEach((tw) => {
            if (tw.def.kind !== 'support') return;
            ctx.save();
            ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(tw.x, tw.y, tw.effRange, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        });

        // 2. Depth-sort all Towers & Enemies by Y
        const list = [];
        run.towers.forEach((tw) => list.push({ y: tw.y, kind: 'tower', obj: tw }));
        run.enemies.forEach((en) => list.push({ y: en.y, kind: 'enemy', obj: en }));
        list.sort((a, b) => a.y - b.y);

        list.forEach((item) => {
            if (item.kind === 'tower') {
                const tw = item.obj;
                const sh = getCharSheet(tw.def.charId);
                const frame = (tw.atkAnim > 0) ? sh.atk : sh.idle;
                const sprSz = 56 + (tw.lv - 1) * 5;

                ctx.save();
                ctx.translate(tw.x, tw.y);

                // Buffed sparkle under feet if boosted by Sachiko!
                if (tw.buffed) {
                    ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.ellipse(0, 15, 20, 7, 0, 0, Math.PI * 2); ctx.stroke();
                }

                // Shadow
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath(); ctx.ellipse(0, 16, 17, 6, 0, 0, Math.PI * 2); ctx.fill();

                ctx.save();
                ctx.translate(0, 16);
                ctx.scale(tw.facing || 1, 1);
                if (tw.atkAnim > 0) ctx.scale(1.08, 0.94);
                if (frame) ctx.drawImage(frame, -sprSz * 0.5, -sprSz * 0.96, sprSz, sprSz);
                ctx.restore();

                // Boss Debuff Icons on Tower (Overtime Stun / Paper Jam!)
                if (tw.stunTimer > 0) {
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.6;
                    ctx.beginPath(); ctx.arc(0, -6, 22, 0, Math.PI * 2); ctx.stroke();
                    ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('⏰', 0, -28);
                } else if (tw.jamTimer > 0) {
                    ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('📄', 0, -28);
                }

                // Star Level Badge (★ / ★★ / ★★★)
                const stars = '★'.repeat(tw.lv);
                ctx.fillStyle = tw.lv >= 3 ? '#facc15' : '#fef08a';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3;
                ctx.font = '900 10px sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeText(stars, 0, 22); ctx.fillText(stars, 0, 22);
                ctx.restore();
            } else {
                const e = item.obj;
                ctx.save();
                ctx.translate(e.x, e.y);

                // Slow / Burn / Stun status ground rings
                if (e.stunTimer > 0) {
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
                    ctx.beginPath(); ctx.arc(0, 6, e.r + 5, 0, Math.PI * 2); ctx.stroke();
                } else if (e.slowTimer > 0) {
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
                    ctx.beginPath(); ctx.ellipse(0, 14, e.r + 3, 7, 0, 0, Math.PI * 2); ctx.fill();
                }

                // Shadow
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath(); ctx.ellipse(0, 15, e.r * 0.9, 6, 0, 0, Math.PI * 2); ctx.fill();

                if (e.isCustomBoss) {
                    drawCustomBusinessBoss(ctx, e, t);
                } else if (e.isCustomMob) {
                    drawCustomMob(ctx, e, t);
                } else {
                    const sh = getCharSheet(e.charId);
                    const frame = (Math.floor(t * 7 + e.seed) % 2 === 0) ? sh.walk0 : sh.walk1;
                    const sprSz = e.isElite ? 70 : 54;
                    const hop = Math.abs(Math.sin(t * 9 + e.seed)) * 3.5;
                    if (e.isElite) {
                        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.ellipse(0, 14, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
                    }
                    ctx.save();
                    ctx.translate(0, 16 - hop);
                    ctx.scale(e.facing || 1, 1);
                    if (frame) ctx.drawImage(frame, -sprSz * 0.5, -sprSz * 0.96, sprSz, sprSz);
                    ctx.restore();
                }

                // Burn flame icon
                if (e.burnTimer > 0) {
                    ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('🔥', e.r * 0.7, -14);
                }

                // Crisp HP Bar above Enemy / Elite / True Boss
                const bw = e.isBoss ? 72 : (e.isElite ? 48 : 32);
                const bh = e.isBoss ? 7.5 : (e.isElite ? 5.5 : 4.2);
                const by = e.isBoss ? -72 : (e.isElite ? -52 : -36);
                const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
                ctx.fillStyle = 'rgba(9, 9, 15, 0.88)';
                ctx.fillRect(-bw * 0.5 - 1, by - 1, bw + 2, bh + 2);
                ctx.fillStyle = e.isBoss ? (e.shieldTimer > 0 ? '#38bdf8' : '#ef4444') : (e.isElite ? '#facc15' : (ratio > 0.45 ? '#4ade80' : '#ef4444'));
                ctx.fillRect(-bw * 0.5, by, bw * ratio, bh);

                if (e.isBoss) {
                    ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
                    ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.strokeText(e.name, 0, by - 7);
                    ctx.fillText(e.name, 0, by - 7);
                } else if (e.isElite) {
                    ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3;
                    ctx.font = '900 9px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.strokeText('★幹部', 0, by - 6);
                    ctx.fillText('★幹部', 0, by - 6);
                }
                ctx.restore();
            }
        });
    }

    // =========================================================================
    // 5. Projectiles, Vulcan Piercing Lasers, Explosions & Giant Paid-Leave Stamp!
    // =========================================================================
    function drawEffects(ctx, run) {
        // Projectiles
        (run.projectiles || []).forEach((pr) => {
            ctx.save();
            ctx.translate(pr.x, pr.y);
            ctx.fillStyle = pr.col || '#38bdf8';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
            const r = pr.kind === 'bomb' ? 8 : (pr.kind === 'sniper' ? 5.5 : 5);
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        // Beams (Vulcan Magma Laser & Karin Chain Lightning!)
        (run.beams || []).forEach((bm) => {
            const a = Math.max(0, bm.life / bm.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.strokeStyle = bm.col || '#facc15';
            ctx.lineWidth = (bm.width || 10) * (0.5 + 0.5 * a);
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(bm.x0, bm.y0); ctx.lineTo(bm.x1, bm.y1); ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(2, (bm.width || 10) * 0.35 * a);
            ctx.beginPath(); ctx.moveTo(bm.x0, bm.y0); ctx.lineTo(bm.x1, bm.y1); ctx.stroke();
            ctx.restore();
        });

        // Explosions / Shockwaves
        (run.waves || []).forEach((w) => {
            const prog = 1 - w.life / w.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - prog);
            ctx.fillStyle = w.fill || 'rgba(251, 146, 60, 0.32)';
            ctx.strokeStyle = w.stroke || '#fb923c'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(w.x, w.y, 10 + prog * w.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        // Floating Damage / Gold Popups
        (run.popups || []).forEach((pp) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 2.0);
            ctx.font = '900 12.5px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
            ctx.strokeText(pp.text, pp.x, pp.y);
            ctx.fillStyle = pp.color || '#fef08a';
            ctx.fillText(pp.text, pp.x, pp.y);
            ctx.restore();
        });

        // Giant Crimson "有給休暇" Hanko Stamp Special Overlay!
        if (run.stampAnim > 0) {
            const p = Math.min(1, run.stampAnim / 1.2);
            const sc = 1.0 + Math.max(0, p - 0.72) * 3.5;
            ctx.save();
            ctx.globalAlpha = Math.min(0.92, p * 1.4);
            ctx.translate(MAP_W * 0.5, MAP_H * 0.5);
            ctx.rotate(-0.18);
            ctx.scale(sc, sc);
            ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fecaca'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 6;
            ctx.font = '900 44px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeText('有給休暇', 0, -14); ctx.fillText('有給休暇', 0, -14);
            ctx.font = '900 22px "Noto Sans JP", sans-serif';
            ctx.strokeText('承認済!! 残業却下!!', 0, 36); ctx.fillText('承認済!! 残業却下!!', 0, 36);
            ctx.restore();
        }
    }

    function render(ctx, W, H, run, dpr) {
        const scale = dpr || 1;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, W, H);

        const vp = getViewport(W, H);
        ctx.save();
        ctx.translate(vp.ox, vp.oy);
        ctx.scale(vp.sc, vp.sc);

        drawOfficeMap(ctx, run);
        drawEntities(ctx, run);
        drawEffects(ctx, run);

        ctx.restore();

        // Dramatic Screen-Space TRUE BOSS HP BAR across top center!
        const activeBoss = (run.enemies || []).find((e) => e.isBoss && !e.dead);
        if (activeBoss) {
            const bw = Math.min(W - 24, 440), bh = 36;
            const bx = (W - bw) * 0.5, by = 6;
            const ratio = Math.max(0, Math.min(1, activeBoss.hp / Math.max(1, activeBoss.maxHp)));
            ctx.save();
            ctx.fillStyle = 'rgba(15, 6, 20, 0.90)';
            ctx.strokeStyle = activeBoss.awakened ? '#ef4444' : '#facc15';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 9); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#fef08a';
            ctx.font = '900 11px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            const statusTag = activeBoss.shieldTimer > 0 ? ' 🛡️バリア中' : (activeBoss.awakened ? ' 💀深夜0時覚醒' : '');
            ctx.fillText(`👹 ${activeBoss.name}${statusTag}`, bx + 10, by + 11, bw - 115);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#fecaca';
            ctx.font = '900 10.5px "Black Ops One", sans-serif';
            ctx.fillText(`${Math.max(0, Math.ceil(activeBoss.hp)).toLocaleString()} / ${activeBoss.maxHp.toLocaleString()}`, bx + bw - 10, by + 11);

            ctx.fillStyle = '#1e293b';
            ctx.fillRect(bx + 10, by + 21, bw - 20, 9);
            const hg = ctx.createLinearGradient(bx + 10, 0, bx + bw - 10, 0);
            if (activeBoss.shieldTimer > 0) { hg.addColorStop(0, '#38bdf8'); hg.addColorStop(1, '#facc15'); }
            else { hg.addColorStop(0, '#dc2626'); hg.addColorStop(0.6, '#f97316'); hg.addColorStop(1, '#facc15'); }
            ctx.fillStyle = hg;
            ctx.fillRect(bx + 10, by + 21, (bw - 20) * ratio, 9);
            ctx.restore();
        }

        // Screen-space Event Banner (shifts cleanly below Boss HP Bar if active!)
        if (run.bannerTimer > 0 && run.bannerText) {
            ctx.save();
            const bw = Math.min(W - 24, 410), bh = 32;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.strokeStyle = run.bannerColor || '#fde047'; ctx.lineWidth = 2;
            const banY = activeBoss ? 48 : 8;
            ctx.beginPath(); ctx.roundRect((W - bw) * 0.5, banY, bw, bh, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = run.bannerColor || '#fef08a';
            ctx.font = '900 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(run.bannerText, W * 0.5, banY + 16, bw - 14);
            ctx.restore();
        }

        return vp;
    }

    window.TD_RENDER = {
        getViewport,
        getCharSheet,
        render
    };
})();
