// ============================================================================
// 3分厳守!! ママチャリ爆走デリバリー — 3Dパース3車線ロード＆本編キャラ完全流用レンダラー
// 昼の商店街 / 夕暮れの病院通り / 深夜のネオン路地裏・本編 js/chars/ 描画ブリッジ・
// ウィリー跳躍＆ドリフト＆ジャスト回避残像・配達ゲート・ボス妨害演出
// ============================================================================
(function () {
    'use strict';

    // Cached reusable dummy fighters per charId so main-game renderers run at silky 60fps
    const fighterCache = {};

    function getBodyRenderer(charId) {
        // NOTE: Top-level `const CHARACTER_BODY_RENDERERS` in ../../js/renderer.js lives in
        // global lexical scope (NOT on `window`), so look it up directly by identifier!
        try {
            if (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && CHARACTER_BODY_RENDERERS && typeof CHARACTER_BODY_RENDERERS[charId] === 'function') {
                return CHARACTER_BODY_RENDERERS[charId];
            }
        } catch (_) {}
        try {
            if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry &&
                typeof BABCharRegistry.isRegistered === 'function' &&
                BABCharRegistry.isRegistered(charId)) {
                return BABCharRegistry.getBodyRenderer(charId);
            }
        } catch (_) {}
        if (typeof window !== 'undefined' && window.BABCharRegistry &&
            typeof window.BABCharRegistry.isRegistered === 'function' &&
            window.BABCharRegistry.isRegistered(charId)) {
            return window.BABCharRegistry.getBodyRenderer(charId);
        }
        // Extra safety lookup for core main-game body functions
        const directMap = {
            stretcher: typeof drawStretcher_body === 'function' ? drawStretcher_body : null,
            traffic:   typeof drawTraffic_body   === 'function' ? drawTraffic_body   : null,
            vending:   typeof drawVending_body   === 'function' ? drawVending_body   : null,
            maou:      typeof drawMaou_body      === 'function' ? drawMaou_body      : null,
            incho:     typeof drawIncho_body     === 'function' ? drawIncho_body     : null,
            ryuji:     typeof drawRyujiOrTakeshi_body === 'function' ? drawRyujiOrTakeshi_body : null,
            takeshi:   typeof drawRyujiOrTakeshi_body === 'function' ? drawRyujiOrTakeshi_body : null,
            gensan:    typeof drawGensan_body    === 'function' ? drawGensan_body    : null,
            sayuri:    typeof drawSayuri_body    === 'function' ? drawSayuri_body    : null,
            ume:       typeof drawUme_body       === 'function' ? drawUme_body       : null,
            totonoi:   typeof drawTotonoi_body   === 'function' ? drawTotonoi_body   : null,
            keita:     typeof drawKeita_body     === 'function' ? drawKeita_body     : null,
            slotjack:  typeof drawSlotJack_body  === 'function' ? drawSlotJack_body  : null,
            aiki:      typeof drawAiki_body      === 'function' ? drawAiki_body      : null
        };
        return directMap[charId] || null;
    }

    function isGiantChar(charId) {
        if (charId === 'maou' || charId === 'venus' || charId === 'abyss' || charId === 'helios') return true;
        try {
            if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry &&
                typeof BABCharRegistry.isRegistered === 'function' &&
                BABCharRegistry.isRegistered(charId) &&
                typeof BABCharRegistry.isGiant === 'function') {
                return !!BABCharRegistry.isGiant(charId);
            }
        } catch (_) {}
        return false;
    }

    function getDummyFighter(charId) {
        if (!fighterCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId,
                name: charId,
                x: 0,
                y: gY,
                vx: 0, vy: 0,
                facing: 1,
                hp: 1000, maxHp: 1000, meter: 0,
                isP1: true, isGrounded: true,
                state: 'walk', _trueState: 'walk', faceState: 'normal',
                isLowHpPinch: false,
                attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0,
                trafficColor: 'red',
                eyeSwellLevel: 0,
                slotReels: [7, 7, 7],
                slotFeverTimer: 0,
                hasHit: false, wasEvaded: false,
                customState: {},
                afterimages: []
            };
        }
        return fighterCache[charId];
    }

    // Authentic Main-Game Character Drawing Bridge (preserves 100% authentic visuals across ALL 3 stages!)
    function drawAuthenticChar(ctx, charId, sx, sy, pxScale, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        const facing = o.facing !== undefined ? o.facing : 1;
        const rot = o.rot || 0;
        const giantMul = isGiantChar(charId) ? 0.56 : 1.0;
        const sc = pxScale * giantMul;

        if (fn) {
            const f = getDummyFighter(charId);
            f.facing = facing;
            f.x = typeof o.wheelX === 'number' ? o.wheelX : (window.frameCounter || 0) * 1.4;
            f.state = o.state || 'walk';
            f._trueState = f.state;
            f.faceState = o.faceState || (f.state === 'hit' ? 'hit' : (f.state === 'attack' ? 'attack' : 'normal'));
            f.isGrounded = o.isGrounded !== undefined ? o.isGrounded : true;
            f.animTime = Math.floor(o.animTime || window.frameCounter || 0);
            f.attackType = o.attackType || null;
            f.attackVariant = o.attackVariant || o.attackType || null;
            f.attackFrame = o.attackFrame || 0;
            if (o.trafficColor) f.trafficColor = o.trafficColor;

            ctx.save();
            ctx.translate(sx, sy);
            if (rot) ctx.rotate(rot);
            ctx.scale(facing * sc, sc);
            if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
            try {
                fn.call(f, ctx);
                ctx.restore();
                return true;
            } catch (_) {
                ctx.restore();
            }
        }

        // Crisp fallback character silhouette (only if js/chars/<id>.js wasn't loaded)
        ctx.save();
        ctx.translate(sx, sy);
        if (rot) ctx.rotate(rot);
        ctx.scale(facing * sc, sc);
        if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
        const colMap = {
            karin: '#ef4444', kinokobaa: '#a855f7', manhole: '#475569',
            sachiko: '#f97316', traffic: '#dc2626', stretcher: '#38bdf8',
            vending: '#e11d48', incho: '#facc15', maou: '#7f1d1d'
        };
        const col = colMap[charId] || '#38bdf8';
        ctx.fillStyle = col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(-24, -108, 48, 78, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde4d2';
        ctx.beginPath(); ctx.arc(0, -126, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        return false;
    }

    // =========================================================================
    // 3D Hyperbolic Perspective Road Projection
    // laneVal in [-1, 0, +1] (continuous for smooth lane drift!)
    // z in [-0.15 .. 1.0]: 0 = player baseline, 1.0 = vanishing horizon
    // =========================================================================
    function getRoadMetrics(W, H) {
        const isPortrait = H > W * 1.05;
        const horizonY = H * (isPortrait ? 0.30 : 0.27);
        const baseY = H * (isPortrait ? 0.87 : 0.88);
        const halfWBase = Math.min(W * (isPortrait ? 0.48 : 0.36), H * 0.62);
        const halfWHoriz = halfWBase * 0.14;
        return { isPortrait, horizonY, baseY, halfWBase, halfWHoriz };
    }

    function projectRoad(laneVal, z, heightPx, W, H) {
        const m = getRoadMetrics(W, H);
        // Hyperbolic perspective curve: objects loom faster & larger as z -> 0!
        const K = 4.2;
        const zClamped = Math.max(-0.18, Math.min(1.08, z));
        const depth = (1 / (1 + Math.max(-0.14, zClamped) * K) - 1 / (1 + K)) / (1 - 1 / (1 + K));
        // depth = 1 at z=0 (player), depth = 0 at z=1 (horizon)
        const syGround = m.horizonY + (m.baseY - m.horizonY) * depth;
        const halfW = m.halfWHoriz + (m.halfWBase - m.halfWHoriz) * depth;
        const laneW = (halfW * 2) / 3;
        const sx = W * 0.5 + laneVal * laneW;
        const scale = Math.max(0.10, depth * (m.halfWBase / 215));
        const sy = syGround - (heightPx || 0) * scale;
        return { sx, sy, syGround, halfW, laneW, scale, depth };
    }

    // =========================================================================
    // 1. Stage-Themed Sky, Horizon Skyline & Roadside Scenery
    // =========================================================================
    function drawSkyAndScenery(ctx, W, H, stage, run) {
        const m = getRoadMetrics(W, H);
        const th = stage.theme; // 'day' | 'sunset' | 'night'
        const t = run.time;
        const dist = run.distance;

        // 1. Multi-stop sky gradient
        const sky = ctx.createLinearGradient(0, 0, 0, m.horizonY + 12);
        if (th === 'day') {
            sky.addColorStop(0, '#0284c7');
            sky.addColorStop(0.55, '#38bdf8');
            sky.addColorStop(1, '#e0f2fe');
        } else if (th === 'sunset') {
            sky.addColorStop(0, '#1e1b4b');
            sky.addColorStop(0.40, '#7c2d12');
            sky.addColorStop(0.78, '#ea580c');
            sky.addColorStop(1, '#fde68a');
        } else {
            sky.addColorStop(0, '#020617');
            sky.addColorStop(0.50, '#0f172a');
            sky.addColorStop(0.88, '#1e1b4b');
            sky.addColorStop(1, '#312e81');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, m.horizonY + 10);

        // Sun / Moon & Stars
        if (th === 'night') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            for (let i = 0; i < 28; i++) {
                const sx = ((i * 137 + 23) % 100) / 100 * W;
                const sy = ((i * 71 + 11) % 75) / 100 * m.horizonY;
                const sr = (i % 3 === 0) ? 1.8 : 1.1;
                ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
            }
            const mx = W * 0.78, my = m.horizonY * 0.36;
            const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 42);
            mg.addColorStop(0, '#fef9c3'); mg.addColorStop(0.38, 'rgba(254, 240, 138, 0.42)'); mg.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 42, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.fill();
        } else {
            const sunX = W * 0.74, sunY = th === 'sunset' ? m.horizonY - 12 : m.horizonY * 0.34;
            const sr = th === 'sunset' ? 58 : 48;
            const sg = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, sr);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.35, th === 'sunset' ? 'rgba(253, 186, 116, 0.72)' : 'rgba(254, 249, 195, 0.52)');
            sg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, sr, 0, Math.PI * 2); ctx.fill();
        }

        // Distant City Skyline silhouette right above horizon
        ctx.fillStyle = th === 'day' ? '#64748b' : (th === 'sunset' ? '#2e1065' : '#0b1120');
        const bCount = 14;
        const bw = W / bCount;
        for (let i = 0; i < bCount; i++) {
            const bh = 22 + ((i * 43 + 17) % 44);
            ctx.fillRect(i * bw - 1, m.horizonY - bh + 2, bw + 2, bh);
            if (th === 'night' || th === 'sunset') {
                ctx.fillStyle = th === 'night' ? 'rgba(253, 224, 71, 0.45)' : 'rgba(254, 215, 170, 0.35)';
                for (let wy = m.horizonY - bh + 8; wy < m.horizonY - 6; wy += 9) {
                    if ((i + Math.floor(wy)) % 2 === 0) ctx.fillRect(i * bw + 5, wy, bw * 0.32, 4);
                }
                ctx.fillStyle = th === 'sunset' ? '#2e1065' : '#0b1120';
            }
        }

        // Ground Sidewalk Base Plane below horizon
        const gnd = ctx.createLinearGradient(0, m.horizonY, 0, H);
        if (th === 'day') {
            gnd.addColorStop(0, '#94a3b8'); gnd.addColorStop(1, '#475569');
        } else if (th === 'sunset') {
            gnd.addColorStop(0, '#451a03'); gnd.addColorStop(1, '#1e293b');
        } else {
            gnd.addColorStop(0, '#090d16'); gnd.addColorStop(1, '#020617');
        }
        ctx.fillStyle = gnd;
        ctx.fillRect(0, m.horizonY, W, H - m.horizonY);

        // 2. 3D Scrolling Roadside Buildings, Neon Signs & Streetlamps!
        const scrollPeriod = 85;
        const offset = (dist % scrollPeriod) / scrollPeriod;
        const props = [];
        for (let i = 7; i >= 0; i--) {
            const z = (i - offset) / 7.2;
            if (z < -0.08 || z > 1.0) continue;
            const slotId = Math.floor(dist / scrollPeriod) + i;
            props.push({ z, slotId });
        }
        props.sort((a, b) => b.z - a.z);

        const daySigns = ['ラーメン源', '半額マート', '出前3分', '路地裏軒', 'サウナ極'];
        const hospSigns = ['中央病院', '救急24H', '薬局', '404病棟', 'ICU'];
        const nightSigns = ['酒 BAR', '闘 24H', '🎰 777', '出前3分', '激辛源'];
        const signPool = th === 'day' ? daySigns : (th === 'sunset' ? hospSigns : nightSigns);

        props.forEach(({ z, slotId }) => {
            const pL = projectRoad(-1.92, z, 0, W, H);
            const pR = projectRoad( 1.92, z, 0, W, H);
            const sc = pL.scale;
            if (sc < 0.14) return;

            [-1, 1].forEach((side) => {
                const bx = side < 0 ? pL.sx : pR.sx;
                const by = pL.syGround;
                const bW = 74 * sc;
                const bH = (118 + ((Math.abs(slotId * 13 + side * 7)) % 58)) * sc;
                const x0 = side < 0 ? bx - bW : bx;

                // Building facade
                ctx.fillStyle = th === 'day'
                    ? ((slotId + side) % 2 === 0 ? '#e2e8f0' : '#fed7aa')
                    : (th === 'sunset'
                        ? ((slotId + side) % 2 === 0 ? '#334155' : '#475569')
                        : ((slotId + side) % 2 === 0 ? '#0f172a' : '#1e1b4b'));
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
                ctx.lineWidth = Math.max(1, 1.5 * sc);
                ctx.fillRect(x0, by - bH, bW, bH);
                ctx.strokeRect(x0, by - bH, bW, bH);

                // Illuminated windows / Hospital red cross / Neon signs!
                const signTxt = signPool[Math.abs(slotId + (side > 0 ? 2 : 0)) % signPool.length];
                const signY = by - bH * 0.62;
                const signW = bW * 0.84;
                const signH = Math.max(10, 22 * sc);
                const signX = x0 + (bW - signW) * 0.5;

                ctx.fillStyle = th === 'night' ? '#090d16' : (th === 'sunset' ? '#7f1d1d' : '#dc2626');
                ctx.strokeStyle = th === 'night' ? (side < 0 ? '#f43f5e' : '#38bdf8') : '#fde047';
                ctx.lineWidth = Math.max(1, 1.8 * sc);
                ctx.fillRect(signX, signY, signW, signH);
                ctx.strokeRect(signX, signY, signW, signH);

                if (sc > 0.28) {
                    ctx.fillStyle = th === 'night' ? (side < 0 ? '#fda4af' : '#7dd3fc') : '#fef08a';
                    ctx.font = `900 ${Math.max(7, Math.round(11 * sc))}px "Noto Sans JP", sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(signTxt, signX + signW * 0.5, signY + signH * 0.5, signW - 4);
                }

                // Night streetlight glow orb
                if (th === 'night' || th === 'sunset') {
                    const lx = side < 0 ? pL.sx + 8 * sc : pR.sx - 8 * sc;
                    const ly = by - 94 * sc;
                    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 36 * sc);
                    lg.addColorStop(0, th === 'night' ? 'rgba(125, 211, 252, 0.55)' : 'rgba(253, 224, 71, 0.52)');
                    lg.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = lg;
                    ctx.beginPath(); ctx.arc(lx, ly, 36 * sc, 0, Math.PI * 2); ctx.fill();
                }
            });
        });

        // 3. 3-Lane Perspective Asphalt Road & Curb Strips!
        const pTL = projectRoad(-1.5, 1.0, 0, W, H);
        const pTR = projectRoad( 1.5, 1.0, 0, W, H);
        const pBL = projectRoad(-1.5, -0.14, 0, W, H);
        const pBR = projectRoad( 1.5, -0.14, 0, W, H);

        // Curbs
        const cTL = projectRoad(-1.60, 1.0, 0, W, H);
        const cTR = projectRoad( 1.60, 1.0, 0, W, H);
        const cBL = projectRoad(-1.60, -0.14, 0, W, H);
        const cBR = projectRoad( 1.60, -0.14, 0, W, H);
        ctx.fillStyle = th === 'night' ? '#334155' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(cTL.sx, cTL.syGround); ctx.lineTo(cTR.sx, cTR.syGround);
        ctx.lineTo(cBR.sx, cBR.syGround); ctx.lineTo(cBL.sx, cBL.syGround);
        ctx.closePath(); ctx.fill();

        // Asphalt surface
        const roadG = ctx.createLinearGradient(0, m.horizonY, 0, H);
        if (th === 'day') {
            roadG.addColorStop(0, '#475569'); roadG.addColorStop(1, '#1e293b');
        } else if (th === 'sunset') {
            roadG.addColorStop(0, '#3f2e3e'); roadG.addColorStop(1, '#111827');
        } else {
            roadG.addColorStop(0, '#1e293b'); roadG.addColorStop(0.5, '#0f172a'); roadG.addColorStop(1, '#020617');
        }
        ctx.fillStyle = roadG;
        ctx.beginPath();
        ctx.moveTo(pTL.sx, pTL.syGround); ctx.lineTo(pTR.sx, pTR.syGround);
        ctx.lineTo(pBR.sx, pBR.syGround); ctx.lineTo(pBL.sx, pBL.syGround);
        ctx.closePath(); ctx.fill();

        // Subtle wet neon reflections on midnight road!
        if (th === 'night') {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
            ctx.beginPath(); ctx.ellipse(W * 0.34, H * 0.68, m.halfWBase * 0.45, 22, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.beginPath(); ctx.ellipse(W * 0.66, H * 0.68, m.halfWBase * 0.45, 22, 0, 0, Math.PI * 2); ctx.fill();
        }

        // Scrolling dashed lane dividers (lane -0.5 and +0.5) & side edge lines
        ctx.strokeStyle = th === 'night' ? 'rgba(56, 189, 248, 0.55)' : 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pTL.sx, pTL.syGround); ctx.lineTo(pBL.sx, pBL.syGround);
        ctx.moveTo(pTR.sx, pTR.syGround); ctx.lineTo(pBR.sx, pBR.syGround);
        ctx.stroke();

        const dashPeriod = 42;
        const dashOff = (dist % dashPeriod) / dashPeriod;
        [-0.5, 0.5].forEach((divLane) => {
            for (let i = 0; i < 10; i++) {
                const z0 = (i - dashOff) / 9.5;
                const z1 = z0 + 0.048;
                if (z1 < -0.1 || z0 > 1.0) continue;
                const a = projectRoad(divLane, Math.max(-0.12, z0), 0, W, H);
                const b = projectRoad(divLane, Math.min(1.0, z1), 0, W, H);
                ctx.strokeStyle = 'rgba(248, 250, 252, 0.68)';
                ctx.lineWidth = Math.max(1.2, a.scale * 4.2);
                ctx.beginPath(); ctx.moveTo(a.sx, a.syGround); ctx.lineTo(b.sx, b.syGround); ctx.stroke();
            }
        });

        // 4. Boss Looming Silhouette over Horizon during Boss Phase!
        if (run.bossActive) {
            const pulse = Math.sin(t * 9) * 0.5 + 0.5;
            const bx = W * 0.5 + Math.sin(t * 2.1) * (W * 0.14);
            const by = m.horizonY + 4;
            const rg = ctx.createRadialGradient(bx, by - 36, 4, bx, by - 36, 72);
            rg.addColorStop(0, `rgba(239, 68, 68, ${0.45 + pulse * 0.28})`);
            rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(bx, by - 36, 72, 0, Math.PI * 2); ctx.fill();
            drawAuthenticChar(ctx, stage.bossId, bx, by, 0.42, {
                facing: Math.sin(t * 2.1) >= 0 ? -1 : 1,
                state: 'attack',
                attackType: 'special',
                attackFrame: Math.floor(t * 30) % 24,
                animTime: t * 60
            });
            if (stage.id === 2) {
                const mx = W * 0.5 - Math.sin(t * 1.7) * (W * 0.16);
                drawAuthenticChar(ctx, 'maou', mx, by + 2, 0.46, {
                    facing: Math.sin(t * 1.7) >= 0 ? 1 : -1,
                    state: 'attack',
                    attackType: 'super',
                    attackFrame: Math.floor(t * 28) % 28,
                    animTime: t * 60
                });
            }
        }
    }

    // =========================================================================
    // 2. Lane Danger Floor Telegraphs + Obstacles + Delivery Gates + Coins
    // =========================================================================
    function drawLaneFloorStrip(ctx, lane, z0, z1, fillCol, W, H) {
        const aL = projectRoad(lane - 0.44, z0, 0, W, H);
        const aR = projectRoad(lane + 0.44, z0, 0, W, H);
        const bL = projectRoad(lane - 0.44, z1, 0, W, H);
        const bR = projectRoad(lane + 0.44, z1, 0, W, H);
        ctx.fillStyle = fillCol;
        ctx.beginPath();
        ctx.moveTo(aL.sx, aL.syGround); ctx.lineTo(aR.sx, aR.syGround);
        ctx.lineTo(bR.sx, bR.syGround); ctx.lineTo(bL.sx, bL.syGround);
        ctx.closePath(); ctx.fill();
    }

    function drawEntity(ctx, ent, W, H, run) {
        const z = ent.z;
        if (z < -0.14 || z > 1.02) return;
        const pt = projectRoad(ent.lane, z, ent.height || 0, W, H);
        const sc = pt.scale;
        const t = run.time;

        // 0. 3D Checkered Flag Goal Archway (`goal` — Stages 1-3 finish line!)
        if (ent.kind === 'goal') {
            const pL = projectRoad(-1.55, z, 0, W, H);
            const pR = projectRoad( 1.55, z, 0, W, H);
            const archH = 165 * sc;
            const spanW = pR.sx - pL.sx;
            // Checkered painted line across all 3 lanes!
            const sqCnt = 12;
            const sqW = spanW / sqCnt;
            const sqH = Math.max(4, 14 * sc);
            for (let c = 0; c < sqCnt; c++) {
                ctx.fillStyle = c % 2 === 0 ? '#ffffff' : '#0f172a';
                ctx.fillRect(pL.sx + c * sqW, pL.syGround - sqH * 0.5, sqW + 0.5, sqH);
            }
            // Twin red-and-gold goal pillars
            const pilW = Math.max(4, 14 * sc);
            [pL.sx - pilW * 0.5, pR.sx - pilW * 0.5].forEach((px) => {
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(1.5, 2.5 * sc);
                ctx.fillRect(px, pL.syGround - archH, pilW, archH);
                ctx.strokeRect(px, pL.syGround - archH, pilW, archH);
            });
            // Grand Checkered Top Arch Banner (`🏁 GOAL!! 3分厳守!!`)
            const banH = Math.max(18, 42 * sc);
            const banY = pL.syGround - archH - banH * 0.35;
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(2, 3.5 * sc);
            ctx.beginPath(); ctx.roundRect(pL.sx - 6 * sc, banY, spanW + 12 * sc, banH, 7); ctx.fill(); ctx.stroke();
            // Checkered trim strip along top of banner
            const topSq = Math.max(3, 8 * sc);
            for (let c = 0; c < sqCnt; c++) {
                ctx.fillStyle = c % 2 === 0 ? '#ffffff' : '#18181b';
                ctx.fillRect(pL.sx + c * sqW, banY + 2, sqW + 0.5, topSq);
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = `900 ${Math.max(10, Math.round(20 * sc))}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🏁 GOAL!! 3分厳守達成!! 🏁', W * 0.5, banY + banH * 0.62, spanW);
            return;
        }

        // 0B. Maou Rasetsu Hellfire & Black Lightning Pillar (`hellfire` — Stage 3 Boss Hazard, JUMPABLE!)
        if (ent.kind === 'hellfire') {
            const pulse = (Math.sin(t * 24 + ent.id) + 1) * 0.5;
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.03), Math.min(1.0, z + 0.06),
                `rgba(220, 38, 38, ${0.32 + pulse * 0.22})`, W, H);
            // Glowing magma fissure ring on asphalt
            const r = 44 * sc;
            const mg = ctx.createRadialGradient(pt.sx, pt.syGround, 2, pt.sx, pt.syGround, r);
            mg.addColorStop(0, '#fef08a'); mg.addColorStop(0.55, '#ef4444'); mg.addColorStop(1, 'rgba(127,29,29,0)');
            ctx.fillStyle = mg;
            ctx.beginPath(); ctx.ellipse(pt.sx, pt.syGround, r, r * 0.44, 0, 0, Math.PI * 2); ctx.fill();

            // Swirling crimson-violet hellfire column (low enough to clear with Wheelie Jump!)
            const colH = (76 + pulse * 14) * sc;
            const fg = ctx.createLinearGradient(pt.sx, pt.syGround, pt.sx, pt.syGround - colH);
            fg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
            fg.addColorStop(0.45, 'rgba(239, 68, 68, 0.88)');
            fg.addColorStop(0.82, 'rgba(147, 51, 234, 0.72)');
            fg.addColorStop(1, 'rgba(88, 28, 135, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(pt.sx - r * 0.72, pt.syGround);
            ctx.quadraticCurveTo(pt.sx - r * 1.05, pt.syGround - colH * 0.55, pt.sx + Math.sin(t * 18) * 10 * sc, pt.syGround - colH);
            ctx.quadraticCurveTo(pt.sx + r * 1.05, pt.syGround - colH * 0.55, pt.sx + r * 0.72, pt.syGround);
            ctx.closePath(); ctx.fill();

            // Crackling black-gold lightning bolt inside pillar
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1.5, 2.6 * sc);
            ctx.beginPath();
            ctx.moveTo(pt.sx, pt.syGround - colH * 0.95);
            ctx.lineTo(pt.sx - 10 * sc, pt.syGround - colH * 0.55);
            ctx.lineTo(pt.sx + 9 * sc, pt.syGround - colH * 0.30);
            ctx.lineTo(pt.sx, pt.syGround);
            ctx.stroke();

            if (sc > 0.30) {
                ctx.fillStyle = '#fef08a';
                ctx.font = `900 ${Math.max(8, Math.round(13 * sc))}px "Black Ops One", "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('▲ 獄炎JUMP!', pt.sx, pt.syGround - colH - 12 * sc);
            }
            return;
        }

        // 1. Road Coin
        if (ent.kind === 'coin') {
            const bob = Math.sin(t * 8 + ent.id) * 6;
            const p = projectRoad(ent.lane, z, 18 + bob, W, H);
            const r = Math.max(4, 15 * sc);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.ellipse(pt.sx, pt.syGround, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
            const cg = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, 1, p.sx, p.sy, r);
            cg.addColorStop(0, '#fef9c3'); cg.addColorStop(0.55, '#facc15'); cg.addColorStop(1, '#a16207');
            ctx.fillStyle = cg; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1, 2 * sc);
            ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (r >= 9) {
                ctx.fillStyle = '#78350f';
                ctx.font = `900 ${Math.round(r * 0.95)}px "Black Ops One", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('¥', p.sx, p.sy + 0.5);
            }
            return;
        }

        // 2. Delivery Customer Gate (`deliver` — pass through this lane to deliver hot ramen!)
        if (ent.kind === 'deliver') {
            const isVip = !!ent.isVip;
            const pulse = (Math.sin(t * 10) + 1) * 0.5;
            const gCol = isVip ? `rgba(250, 204, 21, ${0.26 + pulse * 0.16})` : `rgba(52, 211, 153, ${0.24 + pulse * 0.14})`;
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.04), Math.min(1.0, z + 0.07), gCol, W, H);

            // Luminous Delivery Archway spanning the lane
            const archL = projectRoad(ent.lane - 0.44, z, 0, W, H);
            const archR = projectRoad(ent.lane + 0.44, z, 0, W, H);
            const archH = 128 * sc;
            ctx.save();
            ctx.strokeStyle = isVip ? '#fde047' : '#34d399';
            ctx.lineWidth = Math.max(2, 6 * sc);
            ctx.beginPath();
            ctx.moveTo(archL.sx, archL.syGround);
            ctx.lineTo(archL.sx, archL.syGround - archH);
            ctx.lineTo(archR.sx, archR.syGround - archH);
            ctx.lineTo(archR.sx, archR.syGround);
            ctx.stroke();

            // Arch Banner Sign
            const bw = Math.max(64, (archR.sx - archL.sx) * 1.15);
            const bh = Math.max(16, 28 * sc);
            const bx = pt.sx - bw * 0.5;
            const by = archL.syGround - archH - bh * 0.5;
            ctx.fillStyle = isVip ? 'rgba(153, 27, 27, 0.94)' : 'rgba(6, 78, 59, 0.94)';
            ctx.strokeStyle = isVip ? '#fef08a' : '#6ee7b7';
            ctx.lineWidth = Math.max(1.5, 2.2 * sc);
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isVip ? '#fef08a' : '#ffffff';
            ctx.font = `900 ${Math.max(9, Math.round(13 * sc))}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(isVip ? `👑 VIP配達 +${ent.bpReward}BP` : `🍜 配達先 (${ent.customer.name})`, pt.sx, by + bh * 0.5, bw - 8);
            ctx.restore();

            // Authentic Main-Game Customer Character waiting eagerly on the gate side!
            const custOffset = ent.lane <= 0 ? -0.34 : 0.34;
            const cp = projectRoad(ent.lane + custOffset, z, 0, W, H);
            drawAuthenticChar(ctx, ent.customer.id, cp.sx, cp.syGround, 0.68 * sc, {
                facing: ent.lane <= 0 ? 1 : -1,
                state: ent.delivered ? 'idle' : 'walk',
                animTime: t * 60 + ent.id * 13
            });
            return;
        }

        // 3. Jumpable Low Crate / Cardboard Stack (`crate`)
        if (ent.kind === 'crate') {
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.02), Math.min(1.0, z + 0.05), 'rgba(251, 146, 60, 0.25)', W, H);
            const w = 88 * sc, h = 44 * sc;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath(); ctx.ellipse(pt.sx, pt.syGround + 2, w * 0.58, 10 * sc, 0, 0, Math.PI * 2); ctx.fill();
            // Wooden / cardboard delivery barrier + red/white traffic cone
            const g = ctx.createLinearGradient(pt.sx, pt.syGround - h, pt.sx, pt.syGround);
            g.addColorStop(0, '#f59e0b'); g.addColorStop(1, '#78350f');
            ctx.fillStyle = g; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1.2, 2.2 * sc);
            ctx.beginPath(); ctx.roundRect(pt.sx - w * 0.5, pt.syGround - h, w, h, 4); ctx.fill(); ctx.stroke();
            // Hazard stripes
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(pt.sx - w * 0.45, pt.syGround - h * 0.72, w * 0.9, h * 0.24);
            if (sc > 0.32) {
                ctx.fillStyle = '#fef08a';
                ctx.font = `900 ${Math.max(8, Math.round(13 * sc))}px "Black Ops One", "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('▲ JUMP!', pt.sx, pt.syGround - h - 11 * sc);
            }
            return;
        }

        // 4. Manhole Jack High-Pressure Steam (`manhole` — JUMPABLE!)
        if (ent.kind === 'manhole') {
            const erupting = z < 0.62;
            const pulse = (Math.sin(t * 22) + 1) * 0.5;
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.03), Math.min(1.0, z + 0.05),
                erupting ? 'rgba(239, 68, 68, 0.32)' : 'rgba(250, 204, 21, 0.25)', W, H);

            // Iron manhole lid rattling on asphalt
            const r = 40 * sc;
            const rattleY = erupting ? (-12 * sc - pulse * 10 * sc) : (-pulse * 4 * sc);
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(1.5, 2.5 * sc);
            ctx.beginPath(); ctx.ellipse(pt.sx, pt.syGround, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            if (erupting) {
                // Rising white-cyan pressurized steam column!
                const colH = 74 * sc;
                const sg = ctx.createLinearGradient(pt.sx, pt.syGround, pt.sx, pt.syGround - colH);
                sg.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
                sg.addColorStop(0.65, 'rgba(125, 211, 252, 0.75)');
                sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.moveTo(pt.sx - r * 0.65, pt.syGround);
                ctx.lineTo(pt.sx - r * 0.95, pt.syGround - colH);
                ctx.lineTo(pt.sx + r * 0.95, pt.syGround - colH);
                ctx.lineTo(pt.sx + r * 0.65, pt.syGround);
                ctx.closePath(); ctx.fill();
            }

            // Authentic Manhole Jack peeking out from manhole!
            drawAuthenticChar(ctx, 'manhole', pt.sx, pt.syGround + rattleY + 12 * sc, 0.42 * sc, {
                facing: 1, state: 'attack', attackType: 'special', attackFrame: Math.floor(t * 25) % 20, animTime: t * 60
            });

            if (sc > 0.30) {
                ctx.fillStyle = '#7dd3fc';
                ctx.font = `900 ${Math.max(8, Math.round(13 * sc))}px "Black Ops One", "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('▲ 蒸気JUMP!', pt.sx, pt.syGround - 86 * sc);
            }
            return;
        }

        // 5. Traffic Red-Light Laser Barrier (`traffic` — DODGE SIDEWAYS!)
        if (ent.kind === 'traffic') {
            const isRed = z < 0.74;
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.03), Math.min(1.0, z + 0.08),
                isRed ? 'rgba(239, 68, 68, 0.42)' : 'rgba(250, 204, 21, 0.28)', W, H);

            if (isRed) {
                const lL = projectRoad(ent.lane - 0.46, z, 0, W, H);
                const lR = projectRoad(ent.lane + 0.46, z, 0, W, H);
                const beamH = 112 * sc;
                ctx.save();
                ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
                ctx.fillRect(lL.sx, pt.syGround - beamH, lR.sx - lL.sx, beamH);
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(2, 4 * sc);
                ctx.beginPath();
                ctx.moveTo(lL.sx, pt.syGround - beamH * 0.5); ctx.lineTo(lR.sx, pt.syGround - beamH * 0.5);
                ctx.moveTo(lL.sx, pt.syGround - beamH * 0.2); ctx.lineTo(lR.sx, pt.syGround - beamH * 0.2);
                ctx.stroke();
                ctx.restore();
            }

            drawAuthenticChar(ctx, 'traffic', pt.sx, pt.syGround, 0.72 * sc, {
                facing: 1, state: isRed ? 'attack' : 'idle', attackType: 'special',
                attackFrame: Math.floor(t * 24) % 24, trafficColor: isRed ? 'red' : 'yellow', animTime: t * 60
            });
            if (sc > 0.32) {
                ctx.fillStyle = isRed ? '#fca5a5' : '#fde047';
                ctx.font = `900 ${Math.max(8, Math.round(13 * sc))}px "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(isRed ? '🚦 赤信号・回避!!' : '🚦 まもなく赤!', pt.sx, pt.syGround - 124 * sc);
            }
            return;
        }

        // 6. Oncoming Runaway Stretcher (`stretcher` — FAST oncoming lane obstacle!)
        if (ent.kind === 'stretcher') {
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.08), Math.min(1.0, z + 0.10), 'rgba(239, 68, 68, 0.36)', W, H);
            // Flashing red siren aura
            if (Math.floor(t * 14) % 2 === 0) {
                const sg = ctx.createRadialGradient(pt.sx, pt.syGround - 48 * sc, 2, pt.sx, pt.syGround - 48 * sc, 56 * sc);
                sg.addColorStop(0, 'rgba(239, 68, 68, 0.65)'); sg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(pt.sx, pt.syGround - 48 * sc, 56 * sc, 0, Math.PI * 2); ctx.fill();
            }
            drawAuthenticChar(ctx, 'stretcher', pt.sx, pt.syGround, 0.80 * sc, { wheelX: run.distance * 2.6,
                facing: -1, state: 'attack', attackType: 'special', attackFrame: Math.floor(t * 28) % 24, animTime: t * 60
            });
            if (sc > 0.30) {
                ctx.fillStyle = '#fecaca';
                ctx.font = `900 ${Math.max(8, Math.round(12 * sc))}px "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🚨 緊急逆走!!', pt.sx, pt.syGround - 94 * sc);
            }
            return;
        }

        // 7. Vending Machine (`vending` — solid obstacle!)
        if (ent.kind === 'vending') {
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.03), Math.min(1.0, z + 0.05), 'rgba(244, 63, 94, 0.30)', W, H);
            drawAuthenticChar(ctx, 'vending', pt.sx, pt.syGround, 0.78 * sc, {
                facing: -1, state: 'attack', attackType: 'heavy', attackFrame: Math.floor(t * 20) % 20, animTime: t * 60
            });
            return;
        }

        // 8. Strafing Kinoko-baa (`kinoko`) & Shopping Cart Sachiko (`cart`)
        if (ent.kind === 'kinoko' || ent.kind === 'cart') {
            const isKb = ent.kind === 'kinoko';
            drawLaneFloorStrip(ctx, ent.lane, Math.max(-0.08, z - 0.03), Math.min(1.0, z + 0.05),
                isKb ? 'rgba(192, 132, 252, 0.34)' : 'rgba(251, 146, 60, 0.32)', W, H);
            drawAuthenticChar(ctx, isKb ? 'kinokobaa' : 'sachiko', pt.sx, pt.syGround, 0.72 * sc, {
                facing: (ent.strafeDir || 1), state: 'walk', animTime: t * 60 + ent.id * 9
            });
            if (sc > 0.34) {
                const arrow = (ent.strafeDir || 1) > 0 ? '▶▶' : '◀◀';
                const txt = isKb ? `そんなん知らんし! ${arrow}` : `半額よ!! ${arrow}`;
                const by = pt.syGround - 114 * sc;
                ctx.save();
                ctx.font = `900 ${Math.max(8, Math.round(11 * sc))}px "Noto Sans JP", sans-serif`;
                const tw = ctx.measureText(txt).width + 12;
                ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.strokeStyle = isKb ? '#9333ea' : '#ea580c'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(pt.sx - tw * 0.5, by - 10, tw, 19, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(txt, pt.sx, by);
                ctx.restore();
            }
        }
    }

    // =========================================================================
    // 3. Player: Rear-View 『カリン』 Riding & Pedaling Mama-Chari (`自転車を漕ぐ後方視点`)
    // =========================================================================
    function drawPlayerKarin(ctx, W, H, run) {
        const p = run.player;
        const ptGround = projectRoad(p.lanePos, 0, 0, W, H);
        const ptAir    = projectRoad(p.lanePos, 0, p.jumpY, W, H);
        const sc = ptGround.scale * 1.06;
        const t = run.time;

        // Invulnerability blink after crash
        if (p.invuln > 0 && Math.floor(t * 22) % 2 === 0) return;

        // Pedal phase driven smoothly by Karin's actual road distance (speeds up during Boost!)
        const pedalPhase = run.distance * 0.28;
        const sinP = Math.sin(pedalPhase);
        const cosP = Math.cos(pedalPhase);
        const isAir = p.jumpY > 3;
        const driftDelta = p.targetLane - p.lanePos;

        // 1. Ground contact shadow (shrinks & softens during Wheelie Jump!)
        const shScale = Math.max(0.42, 1 - p.jumpY / 250);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.50)';
        ctx.beginPath();
        ctx.ellipse(ptGround.sx, ptGround.syGround + 4, 38 * sc * shScale, 12 * sc * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wheelie jump cyan-gold lift ring under bike!
        if (isAir) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = Math.max(2, 3.5 * sc);
            ctx.beginPath();
            ctx.ellipse(ptAir.sx, ptAir.sy + 6 * sc, 26 * sc, 7 * sc, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Boost / Just-Dodge Speed Aura behind bike
        if (p.boosting || p.justDodgeFlash > 0) {
            const auraR = (p.justDodgeFlash > 0 ? 82 : 62) * sc;
            const ag = ctx.createRadialGradient(ptAir.sx, ptAir.sy - 56 * sc, 6, ptAir.sx, ptAir.sy - 56 * sc, auraR);
            ag.addColorStop(0, p.justDodgeFlash > 0 ? 'rgba(254, 240, 138, 0.72)' : 'rgba(251, 146, 60, 0.50)');
            ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.arc(ptAir.sx, ptAir.sy - 56 * sc, auraR, 0, Math.PI * 2); ctx.fill();
        }

        // Dynamic banking lean on lane change + slight pedal bounce
        const bankTilt = Math.max(-0.34, Math.min(0.34, driftDelta * 0.30));
        const pedalBob = isAir ? 0 : Math.abs(sinP) * 2.2;
        const rockX = isAir ? 0 : sinP * 2.6;
        const boostTuck = p.boosting ? 7 : 0;

        ctx.save();
        ctx.translate(ptAir.sx, ptAir.sy - pedalBob * sc);
        ctx.scale(sc, sc);
        ctx.rotate(bankTilt);

        // Tire drift sparks shooting off rear wheel during sharp lane changes!
        if (!isAir && Math.abs(driftDelta) > 0.10) {
            const spDir = driftDelta > 0 ? -1 : 1;
            for (let k = 0; k < 4; k++) {
                const spX = spDir * (8 + ((t * 90 + k * 11) % 24));
                const spY = -2 - ((t * 60 + k * 7) % 14);
                ctx.fillStyle = k % 2 === 0 ? '#fef08a' : '#fb923c';
                ctx.beginPath(); ctx.arc(spX, spY, 2.6, 0, Math.PI * 2); ctx.fill();
            }
        }

        // ---------------------------------------------------------------------
        // LAYER A: Front Wire Basket & Wide Swept Mama-Chari Handlebars (Ahead)
        // ---------------------------------------------------------------------
        const barY = -95 + (isAir ? -12 : 0) + boostTuck * 0.5;
        // Front wire shopping basket peeking ahead of handlebars
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-20, barY - 22, 40, 19, 3); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)'; ctx.lineWidth = 1.0;
        for (let bx = -12; bx <= 12; bx += 8) {
            ctx.beginPath(); ctx.moveTo(bx, barY - 22); ctx.lineTo(bx, barY - 3); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-20, barY - 12); ctx.lineTo(20, barY - 12); ctx.stroke();

        // Chrome Mama-chari Stem & Swept-Back Handlebars
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, barY + 12); ctx.lineTo(0, barY - 4);
        ctx.moveTo(-36, barY + 4); ctx.quadraticCurveTo(-18, barY - 6, 0, barY - 3);
        ctx.quadraticCurveTo(18, barY - 6, 36, barY + 4);
        ctx.stroke();
        // Dark rubber handlebar grips
        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 5.6;
        ctx.beginPath();
        ctx.moveTo(-40, barY + 6); ctx.lineTo(-28, barY + 1);
        ctx.moveTo( 40, barY + 6); ctx.lineTo( 28, barY + 1);
        ctx.stroke();
        // Gleaming brass bicycle bell on right bar!
        ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(21, barY - 5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // ---------------------------------------------------------------------
        // LAYER B: Crank Pedals & Karin's Actively Pedaling Legs (Rear View!)
        // ---------------------------------------------------------------------
        const leftPedalY  = -25 + sinP * 13;
        const rightPedalY = -25 - sinP * 13;
        const leftKneeX   = -17 - Math.max(0, -sinP) * 4;
        const leftKneeY   = -52 + sinP * 7;
        const rightKneeX  =  17 + Math.max(0,  sinP) * 4;
        const rightKneeY  = -52 - sinP * 7;
        const hipY        = -64 + boostTuck * 0.4;

        // Steel crank arms connecting bottom bracket (0, -25) to left/right pedals
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, -25); ctx.lineTo(-22, leftPedalY);
        ctx.moveTo( 6, -25); ctx.lineTo( 22, rightPedalY);
        ctx.stroke();
        // Black pedal blocks
        ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
        ctx.fillRect(-29, leftPedalY - 2.5, 13, 5); ctx.strokeRect(-29, leftPedalY - 2.5, 13, 5);
        ctx.fillRect( 16, rightPedalY - 2.5, 13, 5); ctx.strokeRect( 16, rightPedalY - 2.5, 13, 5);

        // Draw Karin's Left & Right Pedaling Legs (thigh -> knee -> calf -> white sock -> red sneaker!)
        const drawPedalLeg = (side, kx, ky, py) => {
            const hipX = side * 10 + rockX * 0.4;
            const footX = side * 21;
            // Thigh (warm skin below dark culottes)
            ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 8.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(hipX, hipY + 3); ctx.lineTo(kx, ky); ctx.stroke();
            // Calf
            ctx.lineWidth = 6.8;
            ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(footX, py - 4); ctx.stroke();
            // White athletic ankle sock
            const sockY = ky + (py - 4 - ky) * 0.62;
            const sockX = kx + (footX - kx) * 0.62;
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 7.2;
            ctx.beginPath(); ctx.moveTo(sockX, sockY); ctx.lineTo(footX, py - 3); ctx.stroke();
            // Sporty red & white sneaker sole seen from behind!
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(footX - 6, py - 7, 12, 8.5, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(footX - 5.5, py - 1.5, 11, 2.8);
        };
        drawPedalLeg(-1, leftKneeX, leftKneeY, leftPedalY);
        drawPedalLeg( 1, rightKneeX, rightKneeY, rightPedalY);

        // ---------------------------------------------------------------------
        // LAYER C: Rear Triangle Frame, Spinning Rear Tire, Fender & Taillight!
        // ---------------------------------------------------------------------
        // Rear fork stays (classic cream/red mama-chari steel frame)
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, -21); ctx.lineTo(-4, -56);
        ctx.moveTo( 10, -21); ctx.lineTo( 4, -56);
        ctx.stroke();

        // Spinning Rear Rubber Tire (centered at x=0, y=-39..0)
        const tireH = 40, tireW = 11.5;
        ctx.fillStyle = '#141418'; ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(-tireW * 0.5, -tireH, tireW, tireH, 5); ctx.fill(); ctx.stroke();
        // Scrolling tire tread blocks (makes wheel spin immediately obvious!)
        const treadScroll = ((run.distance * 1.1) % 8);
        ctx.fillStyle = '#27272a';
        for (let ty = -tireH + 2 + treadScroll; ty < -2; ty += 8) {
            ctx.fillRect(-tireW * 0.42, ty, tireW * 0.84, 3.2);
        }
        // Metallic wheel hub & axle bolts
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-8.5, -23, 17, 4.5);

        // Boost Exhaust Flame Burst off rear tire!
        if (p.boosting) {
            const fl = 14 + Math.abs(Math.sin(t * 36)) * 12;
            const fg = ctx.createRadialGradient(0, -6, 2, 0, -4, fl);
            fg.addColorStop(0, '#fef9c3'); fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.85)'); fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.ellipse(0, -4, 14, fl * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        }

        // Curved Silver-Red Rear Mudguard / Fender arcing over top of rear wheel!
        const fendG = ctx.createLinearGradient(-8, -46, 8, -22);
        fendG.addColorStop(0, '#f8fafc'); fendG.addColorStop(0.5, '#dc2626'); fendG.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = fendG; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.roundRect(-7.2, -45, 14.4, 21, 5); ctx.fill(); ctx.stroke();

        // Glowing Red Rear Taillight / Reflector on Fender!
        const tlGlow = p.boosting || Math.abs(driftDelta) > 0.1;
        ctx.save();
        if (tlGlow) { ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 12; }
        ctx.fillStyle = tlGlow ? '#ff4d4d' : '#dc2626';
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(-4.5, -33, 9, 6.5, 2); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Silver Steel Rear Cargo Carrier Rack above mudguard
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-14, -47); ctx.lineTo(34, -47); // extends slightly right to hold the Okamoji!
        ctx.moveTo(-12, -47); ctx.lineTo(-8, -24);
        ctx.moveTo( 12, -47); ctx.lineTo( 8, -24);
        ctx.stroke();

        // ---------------------------------------------------------------------
        // LAYER D: Saddle & Karin's Back View (Shorts, Crimson Delivery Tunic,
        //          Crossed Apron Bow, Gripping Arms, Head, Twin Buns & Headband!)
        // ---------------------------------------------------------------------
        // Classic brown spring saddle
        ctx.fillStyle = '#451a03'; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(0, -58, 15, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Karin's dark athletic shorts / culottes seated on saddle
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(-16 + rockX * 0.4, hipY - 6, 32, 16, 6); ctx.fill(); ctx.stroke();

        // Arms reaching forward to grip left & right handlebars!
        const shY = -102 + boostTuck;
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16 + rockX, shY + 5); ctx.lineTo(-29, barY + 12);
        ctx.moveTo( 16 + rockX, shY + 5); ctx.lineTo( 29, barY + 12);
        ctx.stroke();
        ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(-29, barY + 12); ctx.lineTo(-34, barY + 4);
        ctx.moveTo( 29, barY + 12); ctx.lineTo( 34, barY + 4);
        ctx.stroke();

        // Karin's Crimson Ramen-Delivery Tunic (Back View!)
        const tunG = ctx.createLinearGradient(-19, shY, 19, hipY);
        tunG.addColorStop(0, '#ef4444'); tunG.addColorStop(0.55, '#dc2626'); tunG.addColorStop(1, '#991b1b');
        ctx.fillStyle = tunG; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-18 + rockX, shY);
        ctx.lineTo( 18 + rockX, shY);
        ctx.lineTo( 16 + rockX * 0.5, hipY + 1);
        ctx.lineTo(-16 + rockX * 0.5, hipY + 1);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Gold collar trim + Bold Back Delivery Emblem (`速`)!
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-11 + rockX, shY + 1); ctx.lineTo(11 + rockX, shY + 1); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(rockX * 0.8, shY + 18, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#991b1b';
        ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('速', rockX * 0.8, shY + 18.5);

        // Crisp White Crossed Apron Straps & Fluttering Back Waist Bow (`エプロン結び`)!
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-13 + rockX, shY + 1); ctx.lineTo(12 + rockX * 0.5, hipY - 3);
        ctx.moveTo( 13 + rockX, shY + 1); ctx.lineTo(-12 + rockX * 0.5, hipY - 3);
        ctx.stroke();
        const bowWave = Math.sin(t * 16) * 4;
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(-6 + rockX * 0.5, hipY - 3, 6.5, 3.8, -0.25, 0, Math.PI * 2);
        ctx.ellipse( 6 + rockX * 0.5, hipY - 3, 6.5, 3.8,  0.25, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Fluttering apron sash tails
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2 + rockX * 0.5, hipY - 1); ctx.quadraticCurveTo(-8 + bowWave, hipY + 9, -11 + bowWave * 1.4, hipY + 16);
        ctx.moveTo( 2 + rockX * 0.5, hipY - 1); ctx.quadraticCurveTo( 8 + bowWave, hipY + 9,  11 + bowWave * 1.4, hipY + 16);
        ctx.stroke();

        // Back of Karin's Head, Glossy Dark-Chestnut Hair, Chinese Twin Buns & Fluttering Headband!
        const headX = rockX * 1.1;
        const headY = shY - 17;
        // Neck
        ctx.fillStyle = '#f5cba7'; ctx.fillRect(headX - 4.5, shY - 6, 9, 8);

        // Twin Odango Buns (`お団子カバー`) on left & right of head!
        [-16, 16].forEach((side) => {
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(headX + side, headY - 6, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Cute gold-trimmed hair ribbon flutter
            const flt = Math.sin(t * 18 + side) * 3.5;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(headX + side, headY + 1);
            ctx.quadraticCurveTo(headX + side * 1.25, headY + 8, headX + side * 1.3 + flt, headY + 14);
            ctx.stroke();
        });

        // Glossy Hair Dome (seen from behind!)
        const hairG = ctx.createRadialGradient(headX - 4, headY - 8, 2, headX, headY - 2, 18);
        hairG.addColorStop(0, '#5c3422'); hairG.addColorStop(0.55, '#2b160e'); hairG.addColorStop(1, '#120805');
        ctx.fillStyle = hairG; ctx.strokeStyle = '#090403'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(headX, headY - 2, 15.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Subtle anime hair specular shine arc across back of head
        ctx.strokeStyle = 'rgba(254, 215, 170, 0.36)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(headX, headY - 4, 10.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();

        // Twisted Red-and-White Delivery Headband (`ねじり鉢巻`) wrapped across back of head + whipping tails!
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(headX - 15.5, headY - 7, 31, 5.2, 2.5); ctx.fill(); ctx.stroke();
        for (let hx = headX - 10; hx <= headX + 10; hx += 6) {
            ctx.beginPath(); ctx.moveTo(hx, headY - 7); ctx.lineTo(hx + 3, headY - 1.8); ctx.stroke();
        }
        // Whipping headband knot & tails in the slipstream!
        const hbWave = Math.sin(t * 20) * 5;
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(headX, headY - 4.5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX - 1, headY - 4); ctx.quadraticCurveTo(headX - 8 + hbWave, headY + 4, headX - 14 + hbWave * 1.5, headY + 9);
        ctx.moveTo(headX + 1, headY - 4); ctx.quadraticCurveTo(headX + 8 + hbWave, headY + 3, headX + 15 + hbWave * 1.4, headY + 7);
        ctx.stroke();

        // ---------------------------------------------------------------------
        // LAYER E: Signature Silver Steel Okamoji (`おかもち`) Mounted on Rear Rack!
        // ---------------------------------------------------------------------
        const okWobble = Math.sin(t * 14) * 0.05 + driftDelta * 0.16 + (run.crashFlash > 0 ? Math.sin(t * 45) * 0.28 : 0);
        ctx.save();
        ctx.translate(27, -48);
        ctx.rotate(okWobble);

        // Top carrying handle arch
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-11, -26); ctx.lineTo(-11, -35); ctx.lineTo(11, -35); ctx.lineTo(11, -26);
        ctx.stroke();
        ctx.fillStyle = '#78350f'; ctx.fillRect(-6, -37, 12, 4.2);

        // Brushed Aluminum Steel Okamoji Box
        const okG = ctx.createLinearGradient(-15, -26, 15, 2);
        okG.addColorStop(0, '#f8fafc'); okG.addColorStop(0.45, '#cbd5e1'); okG.addColorStop(1, '#64748b');
        ctx.fillStyle = okG; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-14, -26, 28, 27, 3); ctx.fill(); ctx.stroke();
        // Horizontal shelf seam + latch
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(13, -12); ctx.stroke();
        // Iconic Red "3分" Sticker on back of Okamoji!
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.roundRect(-10, -23, 20, 9.5, 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 7.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('3分厳守', 0, -18);

        // Hot Ramen Steam Wisps rising right out of the Okamoji when soup >= 40%!
        if (run.soup >= 40) {
            ctx.strokeStyle = run.soup >= 75 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(226, 232, 240, 0.50)';
            ctx.lineWidth = 2.0;
            for (let i = 0; i < 3; i++) {
                const ph = (t * 2.4 + i * 0.65) % 1;
                const sx = (i - 1) * 7 + Math.sin(t * 7 + i) * 3;
                const sy = -36 - ph * 26;
                ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.85;
                ctx.beginPath();
                ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 4, sy - 6, sx - 2, sy - 13);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
        ctx.restore();

        ctx.restore();
    }

    // =========================================================================
    // 4. High-Speed Motion Lines, Particles, Floating Popups & Boss Alert
    // =========================================================================
    function drawEffectsAndPopups(ctx, W, H, run) {
        const p = run.player;
        const t = run.time;

        // Anime speed lines on screen edges during Boost or Just-Dodge!
        if (p.boosting || p.justDodgeFlash > 0) {
            ctx.save();
            ctx.strokeStyle = p.justDodgeFlash > 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(125, 211, 252, 0.34)';
            ctx.lineWidth = 2.4;
            for (let i = 0; i < 12; i++) {
                const ang = (i / 12) * Math.PI * 2 + (t * 0.9);
                const r0 = Math.min(W, H) * 0.34;
                const r1 = Math.max(W, H) * 0.78;
                ctx.beginPath();
                ctx.moveTo(W * 0.5 + Math.cos(ang) * r0, H * 0.5 + Math.sin(ang) * r0);
                ctx.lineTo(W * 0.5 + Math.cos(ang) * r1, H * 0.5 + Math.sin(ang) * r1);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Particles
        run.particles.forEach((pt3) => {
            const pt = projectRoad(pt3.lane, pt3.z, pt3.y, W, H);
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt3.life / pt3.maxLife);
            ctx.fillStyle = pt3.color;
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, Math.max(2, pt3.size * pt.scale), 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        // Floating Callout Popups (clamped cleanly inside viewport!)
        run.popups.forEach((pp) => {
            const pt = projectRoad(pp.lane, Math.max(0, pp.z), pp.y, W, H);
            const px = Math.max(76, Math.min(W - 76, pt.sx));
            const py = Math.max(64, Math.min(H - 60, pt.sy));
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, (pp.life / pp.maxLife) * 1.4));
            ctx.font = pp.big ? '900 22px "Black Ops One", "Noto Sans JP", sans-serif' : '900 15px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = pp.big ? 5.5 : 4;
            ctx.strokeText(pp.text, px, py, W - 40);
            ctx.fillStyle = pp.color;
            ctx.fillText(pp.text, px, py, W - 40);
            ctx.restore();
        });

        // Crash Red Vignette Flash
        if (run.crashFlash > 0) {
            ctx.fillStyle = `rgba(220, 38, 38, ${run.crashFlash * 0.42})`;
            ctx.fillRect(0, 0, W, H);
        }

        // Endless Zone-Up Celebration Banner
        if (run.zoneBannerTimer > 0 && run.zoneBannerTitle) {
            ctx.save();
            const a = Math.min(1, run.zoneBannerTimer * 2);
            ctx.globalAlpha = a;
            const bw = Math.min(W - 28, 480), bh = 58;
            const bx = (W - bw) * 0.5, by = H * 0.19;
            const zg = ctx.createLinearGradient(bx, by, bx + bw, by);
            zg.addColorStop(0, 'rgba(88, 28, 135, 0.94)');
            zg.addColorStop(0.5, 'rgba(180, 83, 9, 0.96)');
            zg.addColorStop(1, 'rgba(14, 116, 144, 0.94)');
            ctx.fillStyle = zg;
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(run.zoneBannerTitle, W * 0.5, by + 20, bw - 20);
            ctx.fillStyle = '#a7f3d0';
            ctx.font = '800 12px "Noto Sans JP", sans-serif';
            ctx.fillText(run.zoneBannerSub || '', W * 0.5, by + 42, bw - 20);
            ctx.restore();
        }

        // Boss Phase Warning Banner
        if (run.bossBannerTimer > 0) {
            ctx.save();
            const a = Math.min(1, run.bossBannerTimer * 2);
            ctx.globalAlpha = a;
            const bw = Math.min(W - 28, 480), bh = 58;
            const bx = (W - bw) * 0.5, by = H * 0.23;
            ctx.fillStyle = 'rgba(127, 29, 29, 0.94)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(`⚠️ BOSS妨害：${run.stage.bossName}`, W * 0.5, by + 20, bw - 20);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 12px "Noto Sans JP", sans-serif';
            ctx.fillText(run.stage.bossQuote, W * 0.5, by + 42, bw - 20);
            ctx.restore();
        }
    }

    function render(ctx, W, H, run) {
        window.frameCounter = Math.floor((run.time || 0) * 60);
        ctx.save();
        if (run.shake > 0) {
            const sx = (Math.random() - 0.5) * run.shake;
            const sy = (Math.random() - 0.5) * run.shake;
            ctx.translate(sx, sy);
        }

        drawSkyAndScenery(ctx, W, H, run.stage, run);

        // Depth-sort all entities back-to-front (z descending -> horizon first, foreground last)
        const sorted = run.entities.slice().sort((a, b) => b.z - a.z);
        for (let i = 0; i < sorted.length; i++) {
            if (sorted[i].z >= 0) drawEntity(ctx, sorted[i], W, H, run);
        }

        drawPlayerKarin(ctx, W, H, run);

        // Entities that just passed behind/past Karin's baseline
        for (let i = 0; i < sorted.length; i++) {
            if (sorted[i].z < 0) drawEntity(ctx, sorted[i], W, H, run);
        }

        drawEffectsAndPopups(ctx, W, H, run);
        ctx.restore();
    }

    window.KD_RENDER = {
        drawAuthenticChar,
        render
    };
})();
