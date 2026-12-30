// ============================================================================
// 路地裏パワフル甲子園!! — パワプロ風2視点（投打ビュー＆球場全体ビュー）描画エンジン
// 本編キャラのビジュアルを100%保持して投手・打者・守備9人・走者をすべて描画！
// ============================================================================
(function () {
    'use strict';

    const fighterCache = {};
    const spriteCache = {};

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
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                isLowHpPinch: false, attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0, customState: {}, afterimages: []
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

    // Offscreen 2-frame sprite cache for 9 fielders & runners in Field-Play View (60fps smooth!)
    const SPR_W = 160, SPR_H = 168, SPR_CX = 80, SPR_FOOT_Y = 152, SPR_BAKE_SC = 0.46;

    function getFieldSprite(charId, frameIdx, runTime) {
        const fn = getBodyRenderer(charId);
        if (!fn) return null;
        let entry = spriteCache[charId];
        if (entry && charId === 'kinokobaa') {
            const rt = runTime || 0;
            if ((entry.bakedAt < 0.5 && rt >= 0.5) || (entry.bakedAt < 1.6 && rt >= 1.6)) {
                delete spriteCache[charId];
                entry = null;
            }
        }
        if (!entry) {
            const frames = [];
            [0, 12].forEach((tk) => {
                const c = document.createElement('canvas');
                c.width = SPR_W; c.height = SPR_H;
                const g = c.getContext('2d');
                if (g) {
                    drawAuthenticCharLive(g, charId, SPR_CX, SPR_FOOT_Y, SPR_BAKE_SC, {
                        facing: 1, state: 'walk', animTime: tk, walkDist: tk * 3
                    });
                }
                frames.push(c);
            });
            entry = { frames, bakedAt: runTime || 0 };
            spriteCache[charId] = entry;
        }
        return entry.frames[frameIdx % entry.frames.length];
    }

    // =========================================================================
    // Shared Pitch-View Geometry (Adapts cleanly to Portrait, Landscape & Desktop!)
    // =========================================================================
    function getPitchViewMetrics(W, H) {
        const isPortrait = H > W * 1.02;
        const isCompactLand = !isPortrait && H < 340;
        const horizonY = Math.round(H * (isPortrait ? 0.28 : 0.24));
        const moundY   = Math.round(H * (isPortrait ? 0.46 : 0.47));
        const plateY   = Math.round(H * (isPortrait ? 0.84 : 0.85));

        // Crisp readable Strike Zone centered over home plate
        const szW = Math.round(Math.min(W * (isPortrait ? 0.42 : 0.25), H * (isCompactLand ? 0.40 : 0.31), 178));
        const szH = Math.round(szW * 1.12);
        const szX = Math.round(W * 0.5 - szW * 0.5);
        const szY = Math.round(plateY - szH - Math.max(24, H * 0.08));

        return {
            isPortrait, isCompactLand,
            horizonY, moundY, plateY,
            szX, szY, szW, szH,
            szCx: szX + szW * 0.5,
            szCy: szY + szH * 0.5,
            releaseX: W * 0.5,
            releaseY: moundY - Math.round(Math.min(W, H) * (isCompactLand ? 0.09 : 0.08))
        };
    }

    // Convert normalized zone coords (nx, ny in [-1..1] inside zone) to screen px
    function zoneToScreen(nx, ny, m) {
        return {
            x: m.szCx + nx * (m.szW * 0.5),
            y: m.szCy + ny * (m.szH * 0.5)
        };
    }

    function screenToZone(sx, sy, m) {
        const nx = (sx - m.szCx) / Math.max(1, m.szW * 0.5);
        const ny = (sy - m.szCy) / Math.max(1, m.szH * 0.5);
        return {
            nx: Math.max(-1.55, Math.min(1.55, nx)),
            ny: Math.max(-1.50, Math.min(1.50, ny))
        };
    }

    // =========================================================================
    // 1. PITCH / BATTER-BOX VIEW (Pawapuro Behind-Catcher Perspective!)
    // =========================================================================
    function drawStadiumBackdrop(ctx, W, H, m, skyTheme, t) {
        const skyG = ctx.createLinearGradient(0, 0, 0, m.horizonY + 24);
        if (skyTheme === 'night') {
            skyG.addColorStop(0, '#020617');
            skyG.addColorStop(0.55, '#0f172a');
            skyG.addColorStop(1, '#1e293b');
        } else if (skyTheme === 'sunset') {
            skyG.addColorStop(0, '#3b0764');
            skyG.addColorStop(0.50, '#be123c');
            skyG.addColorStop(1, '#fb923c');
        } else {
            skyG.addColorStop(0, '#0284c7');
            skyG.addColorStop(0.60, '#38bdf8');
            skyG.addColorStop(1, '#bae6fd');
        }
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, W, m.horizonY + 12);

        // Stadium Floodlight Towers (Left & Right)
        [W * 0.14, W * 0.86].forEach((tx) => {
            ctx.fillStyle = '#334155';
            ctx.fillRect(tx - 4, m.horizonY - 72, 8, 74);
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(tx - 24, m.horizonY - 84, 48, 20, 4); ctx.fill(); ctx.stroke();
            const bulbCol = skyTheme === 'night' ? '#fef9c3' : '#e2e8f0';
            ctx.fillStyle = bulbCol;
            for (let b = 0; b < 4; b++) {
                ctx.beginPath(); ctx.arc(tx - 15 + b * 10, m.horizonY - 74, 3.2, 0, Math.PI * 2); ctx.fill();
            }
            if (skyTheme === 'night') {
                const gl = ctx.createRadialGradient(tx, m.horizonY - 74, 4, tx, m.horizonY - 74, 65);
                gl.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
                gl.addColorStop(1, 'rgba(254, 249, 195, 0)');
                ctx.fillStyle = gl;
                ctx.beginPath(); ctx.arc(tx, m.horizonY - 74, 65, 0, Math.PI * 2); ctx.fill();
            }
        });

        // Outfield Stadium Bleachers & Center Scoreboard
        const standH = Math.max(24, m.horizonY * 0.36);
        ctx.fillStyle = skyTheme === 'night' ? '#1e1b4b' : '#334155';
        ctx.fillRect(0, m.horizonY - standH, W, standH + 4);
        // Cheering crowd dots
        const crowdCols = ['#f43f5e', '#facc15', '#38bdf8', '#f8fafc', '#fb923c'];
        for (let cx = 8; cx < W; cx += 11) {
            for (let ry = 0; ry < 3; ry++) {
                const bob = Math.sin(t * 5 + cx * 0.3 + ry) * 1.2;
                ctx.fillStyle = crowdCols[(cx + ry * 3) % crowdCols.length];
                ctx.fillRect(cx, m.horizonY - standH + 5 + ry * 7 + bob, 5, 4);
            }
        }

        // Center Outfield Green Scoreboard (バックスクリーン)
        const sbW = Math.min(W * 0.36, 170), sbH = Math.max(28, standH * 1.15);
        ctx.fillStyle = '#064e3b'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(W * 0.5 - sbW * 0.5, m.horizonY - sbH - 4, sbW, sbH, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = `900 ${Math.max(9, Math.round(sbH * 0.30))}px "Black Ops One", "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🏟️ 路地裏甲子園', W * 0.5, m.horizonY - sbH * 0.52 - 2, sbW - 10);

        // Outfield Fence Banner Wall
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(0, m.horizonY - 4, W, 14);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(0, m.horizonY - 4, W, 3);

        // Lush Striped Baseball Turf (horizon -> bottom)
        const fieldG = ctx.createLinearGradient(0, m.horizonY + 10, 0, H);
        fieldG.addColorStop(0, '#15803d');
        fieldG.addColorStop(0.45, '#16a34a');
        fieldG.addColorStop(1, '#14532d');
        ctx.fillStyle = fieldG;
        ctx.fillRect(0, m.horizonY + 10, W, H - m.horizonY - 10);

        // Subtle mowed grass perspective stripes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        for (let i = -4; i <= 4; i += 2) {
            ctx.beginPath();
            ctx.moveTo(W * 0.5 + i * W * 0.07, m.horizonY + 10);
            ctx.lineTo(W * 0.5 + (i + 1) * W * 0.07, m.horizonY + 10);
            ctx.lineTo(W * 0.5 + (i + 1) * W * 0.24, H);
            ctx.lineTo(W * 0.5 + i * W * 0.24, H);
            ctx.closePath(); ctx.fill();
        }

        // Infield Dirt Arc & Pitcher's Mound!
        const dirtG = ctx.createRadialGradient(W * 0.5, m.plateY + 10, 20, W * 0.5, m.moundY + 60, W * 0.72);
        dirtG.addColorStop(0, '#b45309');
        dirtG.addColorStop(0.65, '#92400e');
        dirtG.addColorStop(1, '#78350f');
        ctx.fillStyle = dirtG;
        ctx.beginPath();
        ctx.ellipse(W * 0.5, m.plateY + 42, W * 0.72, (H - m.moundY) * 0.92, 0, Math.PI, 0);
        ctx.closePath(); ctx.fill();

        // White Foul Lines radiating from Home Plate
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.80)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W * 0.5, m.plateY + 6); ctx.lineTo(W * 0.02, m.horizonY + 26);
        ctx.moveTo(W * 0.5, m.plateY + 6); ctx.lineTo(W * 0.98, m.horizonY + 26);
        ctx.stroke();

        // Pitcher's Mound Oval & White Rubber
        ctx.fillStyle = '#a16207'; ctx.strokeStyle = 'rgba(254, 240, 138, 0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(W * 0.5, m.moundY + 4, Math.min(72, W * 0.16), 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(W * 0.5 - 16, m.moundY + 1, 32, 5);

        // Home Plate Pentagon & Batter's Boxes
        const hpW = Math.min(48, W * 0.11);
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - hpW * 0.5, m.plateY - 4);
        ctx.lineTo(W * 0.5 + hpW * 0.5, m.plateY - 4);
        ctx.lineTo(W * 0.5 + hpW * 0.5, m.plateY + 5);
        ctx.lineTo(W * 0.5, m.plateY + 14);
        ctx.lineTo(W * 0.5 - hpW * 0.5, m.plateY + 5);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Left & Right White Chalk Batter Boxes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 2;
        const boxW = Math.min(64, W * 0.16), boxH = Math.min(48, H * 0.11);
        ctx.strokeRect(W * 0.5 - hpW * 0.65 - boxW, m.plateY - boxH * 0.55, boxW, boxH);
        ctx.strokeRect(W * 0.5 + hpW * 0.65, m.plateY - boxH * 0.55, boxW, boxH);
    }

    function drawPitchView(ctx, W, H, game) {
        const m = getPitchViewMetrics(W, H);
        const t = game.visualTime || 0;
        drawStadiumBackdrop(ctx, W, H, m, game.skyTheme || 'day', t);

        // 1. Authentic Main-Game PITCHER on the Mound!
        const pitcher = game.activePitcher;
        const pAnim = game.pitchAnim; // { phase: 'idle'|'windup'|'throw'|'done', progress: 0..1 }
        const pSc = Math.max(0.32, Math.min(0.56, Math.min(W, H) / 860));
        const pState = (pAnim && pAnim.phase === 'throw') ? 'attack' : (pAnim && pAnim.phase === 'windup' ? 'crouch' : 'idle');
        const pBounce = (pAnim && pAnim.phase === 'throw') ? -6 * Math.sin(Math.min(1, pAnim.progress * 3) * Math.PI) : 0;

        // Mound shadow under pitcher
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath(); ctx.ellipse(W * 0.5, m.moundY + 6, 26 * (pSc / 0.42), 8, 0, 0, Math.PI * 2); ctx.fill();

        const drewPitcher = drawAuthenticCharLive(ctx, pitcher.id, W * 0.5, m.moundY + 6 + pBounce, pSc, {
            facing: 1,
            state: pState,
            attackType: 'heavy',
            attackFrame: (pAnim && pAnim.phase === 'throw') ? Math.min(16, Math.floor(pAnim.progress * 26)) : 0,
            animTime: t * 60
        });
        if (!drewPitcher) {
            ctx.fillStyle = pitcher.accent || '#ef4444';
            ctx.beginPath(); ctx.arc(W * 0.5, m.moundY - 26, 20, 0, Math.PI * 2); ctx.fill();
        }

        // Pitcher Nameplate Pill right under mound
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.80)'; ctx.strokeStyle = pitcher.accent || '#fde047'; ctx.lineWidth = 1.4;
        const npW = Math.min(156, W * 0.42);
        ctx.beginPath(); ctx.roundRect(W * 0.5 - npW * 0.5, m.moundY + 12, npW, 18, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`投：${pitcher.name}`, W * 0.5, m.moundY + 21.5, npW - 10);
        ctx.restore();

        // 2. Strike Zone Box (Classic 3x3 Faint Grid)
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(m.szX, m.szY, m.szW, m.szH, 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'; ctx.lineWidth = 1;
        for (let g = 1; g <= 2; g++) {
            ctx.beginPath();
            ctx.moveTo(m.szX + (m.szW * g) / 3, m.szY); ctx.lineTo(m.szX + (m.szW * g) / 3, m.szY + m.szH);
            ctx.moveTo(m.szX, m.szY + (m.szH * g) / 3); ctx.lineTo(m.szX + m.szW, m.szY + (m.szH * g) / 3);
            ctx.stroke();
        }
        ctx.restore();

        // 3. Pitching Target Reticle & Break Preview (When player is Pitching!)
        if (game.isPlayerPitching && game.pitchPhase !== 'flight') {
            const pt = window.MBB_DATA.PITCH_TYPES[game.selectedPitchId] || window.MBB_DATA.PITCH_TYPES.straight;
            const tgt = zoneToScreen(game.pitchAimX, game.pitchAimY, m);
            const endPt = zoneToScreen(
                Math.max(-1.6, Math.min(1.6, game.pitchAimX + pt.dx * 0.55)),
                Math.max(-1.5, Math.min(1.5, game.pitchAimY + pt.dy * 0.55)),
                m
            );
            ctx.save();
            // Dashed break curve from initial aim to final break arrival!
            ctx.strokeStyle = pt.color || '#38bdf8';
            ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(tgt.x, tgt.y);
            ctx.quadraticCurveTo((tgt.x + endPt.x) * 0.5, tgt.y, endPt.x, endPt.y);
            ctx.stroke(); ctx.setLineDash([]);

            // Initial aim circle (subtle)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(tgt.x, tgt.y, 10, 0, Math.PI * 2); ctx.stroke();

            // Final break target crosshair!
            ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.strokeStyle = pt.isMagic ? '#fde047' : '#ef4444';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(endPt.x, endPt.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(endPt.x - 16, endPt.y); ctx.lineTo(endPt.x + 16, endPt.y);
            ctx.moveTo(endPt.x, endPt.y - 16); ctx.lineTo(endPt.x, endPt.y + 16);
            ctx.stroke();
            ctx.restore();
        }

        // 4. Pitch Accuracy Timing Meter (When player tapped "投球開始" and is timing release!)
        if (game.isPlayerPitching && game.pitchPhase === 'meter') {
            const mw = Math.min(W - 36, 260), mh = 18;
            const mx = W * 0.5 - mw * 0.5;
            const my = Math.min(H - 28, m.szY + m.szH + 14);
            ctx.save();
            // Bar background (red outer -> yellow mid -> green/gold BEST center!)
            ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 9); ctx.fill(); ctx.stroke();
            const bestW = mw * (0.16 * (game.teamMods ? game.teamMods.pitchMult : 1));
            const okW = mw * 0.44;
            ctx.fillStyle = '#ca8a04';
            ctx.fillRect(W * 0.5 - okW * 0.5, my + 2, okW, mh - 4);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(W * 0.5 - bestW * 0.5, my + 2, bestW, mh - 4);

            // Moving needle
            const nx = mx + game.meterPos * mw;
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(nx - 4, my - 4, 8, mh + 8, 3); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.5;
            ctx.font = '900 11px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.strokeText('🎯 緑のゾーンでタップして投球!!', W * 0.5, my - 5);
            ctx.fillText('🎯 緑のゾーンでタップして投球!!', W * 0.5, my - 5);
            ctx.restore();
        }

        // 5. Pawapuro Dual-Ring Batting Cursor (Outer Cyan Meet Ring + Inner Red/Gold Power Sweet-Spot!)
        if (!game.isPlayerPitching) {
            const cPos = zoneToScreen(game.batCurX, game.batCurY, m);
            const meetScale = (game.teamMods ? game.teamMods.meetMult : 1) * ((game.activeBatter.meet || 75) / 80);
            const clampedSc = Math.min(1.38, Math.max(0.82, meetScale));
            const meetRx = 27 * clampedSc;
            const meetRy = 20 * clampedSc;
            const pwrR   = 11.5 * clampedSc;

            ctx.save();
            // Outer Meet Oval (always visible so player knows exact hit contact area!)
            ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.ellipse(cPos.x, cPos.y, meetRx, meetRy, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Inner Power Sweet-Spot Ring (line up ball here for HR!)
            ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(cPos.x, cPos.y, pwrR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Center Golden Bullseye Pin
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(cPos.x, cPos.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 6. Flying Pitch Ball + Pawapuro Shrinking Arrival Indicator!
        const bp = game.livePitch;
        if (bp && bp.active) {
            const u = Math.max(0, Math.min(1.18, bp.progress));
            const pType = window.MBB_DATA.PITCH_TYPES[bp.pitchId] || window.MBB_DATA.PITCH_TYPES.straight;
            const endPos = zoneToScreen(bp.endX, bp.endY, m);

            // Pawapuro arrival landing ring & timing circle (shown when u >= 0.14 so player can time cleanly!)
            if (u >= 0.12 && u <= 1.06) {
                const ringR = Math.max(9, (1.02 - Math.min(1, u)) * 34 + 9);
                ctx.save();
                ctx.globalAlpha = Math.min(0.92, u * 1.4);
                ctx.strokeStyle = pType.isMagic ? '#fde047' : '#fb7185';
                ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(endPos.x, endPos.y, ringR, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
                ctx.beginPath(); ctx.arc(endPos.x, endPos.y, 5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // Current 3D-projected ball screen position
            const bPos = zoneToScreen(bp.curX, bp.curY, m);
            const sx = m.releaseX + (bPos.x - m.releaseX) * Math.pow(Math.min(1.12, u), 1.08);
            const arcLift = Math.sin(Math.min(1, u) * Math.PI) * (pType.id === 'curve' ? -30 : -14);
            const sy = m.releaseY + (bPos.y - m.releaseY) * Math.pow(Math.min(1.12, u), 1.15) + arcLift;
            const bRad = Math.max(3.8, 3.5 + u * 8.2);

            // Ground shadow
            const shY = m.moundY + (m.plateY - m.moundY) * Math.min(1.1, u);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
            ctx.beginPath(); ctx.ellipse(sx, shY, bRad * 1.1, bRad * 0.42, 0, 0, Math.PI * 2); ctx.fill();

            // Error98 Warp Magic Ball momentarily glitches invisible around mid-flight!
            const warpBlink = (pType.magicFx === 'warp' && u > 0.36 && u < 0.62 && Math.floor(t * 28) % 2 === 0);
            if (!warpBlink) {
                // Magic trail aura
                if (pType.isMagic) {
                    const mg = ctx.createRadialGradient(sx, sy, 2, sx, sy, bRad * 2.4);
                    mg.addColorStop(0, pType.color);
                    mg.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = mg;
                    ctx.beginPath(); ctx.arc(sx, sy, bRad * 2.4, 0, Math.PI * 2); ctx.fill();
                }

                // Crisp stitched baseball!
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pType.isMagic ? pType.color : '#1e293b'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(sx, sy, bRad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Red baseball seams
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = Math.max(1, bRad * 0.16);
                ctx.beginPath();
                ctx.arc(sx - bRad * 0.45, sy, bRad * 0.62, -0.7, 0.7);
                ctx.stroke();
            }
        }

        // 7. Authentic Main-Game BATTER in Foreground Batter's Box!
        const batter = game.activeBatter;
        const isLeftBat = (batter.bat === 'L');
        const batSide = isLeftBat ? 1 : -1; // Right-handed stands on LEFT of plate (-1), facing right (+1)!
        const bx = W * 0.5 + batSide * Math.max(m.szW * 0.76, Math.min(W * 0.25, 118));
        const by = m.plateY + 18;
        const bSc = Math.max(0.56, Math.min(0.88, Math.min(W, H) / 560));

        const sw = game.swingAnim; // { active, progress: 0..1, isPower }
        const isSwinging = !!(sw && sw.active);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.40)';
        ctx.beginPath(); ctx.ellipse(bx, by, 32 * (bSc / 0.7), 10, 0, 0, Math.PI * 2); ctx.fill();

        if (!game.isPlayerPitching && game.mode === 'match' && game.inning >= game.maxInnings) {
            const ag = ctx.createRadialGradient(bx, by - 50 * bSc, 8, bx, by - 50 * bSc, 78 * bSc);
            ag.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
            ag.addColorStop(0.55, 'rgba(239, 68, 68, 0.28)');
            ag.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.arc(bx, by - 50 * bSc, 78 * bSc, 0, Math.PI * 2); ctx.fill();
        }
        const drewBatter = drawAuthenticCharLive(ctx, batter.id, bx, by, bSc, {
            facing: isLeftBat ? -1 : 1,
            state: isSwinging ? 'attack' : 'idle',
            attackType: (sw && sw.isPower) ? 'heavy' : 'light',
            attackFrame: isSwinging ? Math.min(18, Math.floor(sw.progress * 24)) : 0,
            animTime: t * 60
        });
        if (!drewBatter) {
            ctx.fillStyle = batter.accent || '#38bdf8';
            ctx.beginPath(); ctx.arc(bx, by - 44, 24, 0, Math.PI * 2); ctx.fill();
        }

        // Draw crisp Metal Baseball Bat & Swing Arc right in the batter's hands!
        ctx.save();
        const handX = bx - batSide * 14 * bSc;
        const handY = by - 92 * bSc;
        ctx.translate(handX, handY);
        const dirSign = isLeftBat ? -1 : 1;
        let batAngle = isLeftBat ? 0.55 : (Math.PI - 0.55);
        if (isSwinging) {
            const p0 = Math.min(1, sw.progress);
            // Explosive sweep across strike zone!
            batAngle = isLeftBat
                ? (0.55 + p0 * 3.1)
                : (Math.PI - 0.55 - p0 * 3.1);
            // Motion swoosh trail
            if (p0 > 0.08 && p0 < 0.75) {
                ctx.strokeStyle = sw.isPower ? 'rgba(250, 204, 21, 0.72)' : 'rgba(186, 230, 253, 0.65)';
                ctx.lineWidth = sw.isPower ? 12 : 8;
                ctx.beginPath();
                ctx.arc(0, 0, 58 * bSc, batAngle - dirSign * 0.7, batAngle, dirSign < 0);
                ctx.stroke();
            }
        }
        ctx.rotate(batAngle);
        const batL = 68 * bSc;
        const batG = ctx.createLinearGradient(0, -5, batL, 5);
        batG.addColorStop(0, '#1e293b'); batG.addColorStop(0.35, '#94a3b8'); batG.addColorStop(1, '#facc15');
        ctx.fillStyle = batG; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -2.5); ctx.lineTo(batL, -5.5); ctx.lineTo(batL + 4, 0); ctx.lineTo(batL, 5.5); ctx.lineTo(0, 2.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Batter Info Chip at bottom corner
        ctx.save();
        const chipW = Math.min(164, W * 0.44);
        const chipX = isLeftBat ? Math.min(W - chipW - 8, bx - chipW * 0.5) : Math.max(8, bx - chipW * 0.5);
        const chipY = Math.min(H - 24, by + 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.strokeStyle = batter.accent || '#fde047'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(chipX, chipY, chipW, 20, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`打：${batter.name} (P:${batter.power})`, chipX + chipW * 0.5, chipY + 10.5, chipW - 8);
        ctx.restore();
    }

    // =========================================================================
    // 2. PAWAPURO-STYLE BROADCAST FIELD-PLAY VIEW (Dynamic Tracking Camera +
    //    Landing Target ◎ + Sprinting Chaser Indicators + SAFE/OUT Base Stamps + Mini-Radar!)
    // =========================================================================
    function drawFieldMiniRadar(ctx, W, H, fp) {
        if (!fp) return;
        const size = Math.min(96, Math.round(Math.min(W, H) * 0.22));
        const rx = 10, ry = H - size - 10;
        const homeX = rx + size * 0.5, homeY = ry + size * 0.88;
        const sc = (size * 0.76) / 122;
        const r2s = (wx, wy) => ({ x: homeX + wx * sc, y: homeY - wy * sc });

        ctx.save();
        ctx.fillStyle = 'rgba(10, 16, 30, 0.82)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(rx, ry, size, size, 9); ctx.fill(); ctx.stroke();

        // Mini fair fan
        ctx.beginPath();
        ctx.moveTo(homeX, homeY);
        for (let i = 0; i <= 14; i++) {
            const ang = -Math.PI * 0.25 + (i / 14) * (Math.PI * 0.5);
            const fR = 104 + 16 * Math.cos(ang * 2);
            const pt = r2s(Math.sin(ang) * fR, Math.cos(ang) * fR);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(22, 163, 74, 0.55)'; ctx.fill();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.6)'; ctx.lineWidth = 1.2; ctx.stroke();

        // Mini infield diamond
        const pH = r2s(0, 0), p1 = r2s(19.4, 19.4), p2 = r2s(0, 38.8), p3 = r2s(-19.4, 19.4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pH.x, pH.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.closePath();
        ctx.stroke();

        // Landing target cross on mini-radar
        if (fp.ball && !fp.ball.bounced && !fp.throws && !fp.isHomeRun) {
            const lp = r2s(fp.landX, fp.landY);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(lp.x - 3, lp.y - 3); ctx.lineTo(lp.x + 3, lp.y + 3);
            ctx.moveTo(lp.x + 3, lp.y - 3); ctx.lineTo(lp.x - 3, lp.y + 3);
            ctx.stroke();
        }

        // 9 Fielder dots (cyan, chaser bright white)
        (fp.fielders || []).forEach((fl) => {
            const p = r2s(fl.x, fl.y);
            ctx.fillStyle = fl.isChasing ? '#ffffff' : '#38bdf8';
            ctx.beginPath(); ctx.arc(p.x, p.y, fl.isChasing ? 2.8 : 2.1, 0, Math.PI * 2); ctx.fill();
        });
        // Runner dots (gold)
        (fp.runners || []).forEach((rn) => {
            if (rn.out || rn.scored) return;
            const p = r2s(rn.x, rn.y);
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2); ctx.fill();
        });
        // Live ball dot (pulsing bright red/white)
        if (fp.ball) {
            const bp = r2s(fp.ball.x, fp.ball.y);
            ctx.fillStyle = fp.throws ? '#ef4444' : '#ffffff';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(bp.x, bp.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    function drawFieldPlayView(ctx, W, H, game) {
        const t = game.visualTime || 0;
        const fp = game.fieldPlay;

        // Dynamic Pawapuro Broadcast Camera: zoomed nicely onto the action!
        const baseScale = Math.min((H * 0.88) / 136, (W * 0.94) / 168);
        const camZoom = fp ? (fp.camZoom || 1.48) : 1.0;
        const mScale = baseScale * camZoom;
        const camX = fp ? (fp.camX || 0) : 0;
        const camY = fp ? (fp.camY || 32) : 32;

        const w2s = (wx, wy, wz) => ({
            x: W * 0.5 + (wx - camX) * mScale,
            y: H * 0.58 - (wy - camY) * mScale - (wz || 0) * mScale * 0.92
        });

        // 1. Stadium Outer Stands Background
        ctx.fillStyle = game.skyTheme === 'night' ? '#0b132b' : (game.skyTheme === 'sunset' ? '#431407' : '#1e293b');
        ctx.fillRect(0, 0, W, H);

        // Cheering Outfield Crowd Dots
        const crowdCols = ['#f43f5e', '#facc15', '#38bdf8', '#e2e8f0', '#fb923c'];
        for (let i = 0; i < 84; i++) {
            const ang = -Math.PI * 0.78 + (i / 83) * (Math.PI * 0.56);
            const r = 128 + (i % 3) * 6;
            const pt = w2s(Math.cos(ang) * r, -Math.sin(ang) * r, 0);
            if (pt.x < -10 || pt.x > W + 10 || pt.y < -10 || pt.y > H + 10) continue;
            ctx.fillStyle = crowdCols[i % crowdCols.length];
            ctx.fillRect(pt.x - 3, pt.y - 2, 6, 4);
        }

        // 2. Fair Territory Outfield Turf Fan + Mowed Grass Stripes!
        const bH = w2s(0, 0, 0);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bH.x, bH.y + 8 * mScale);
        const fanSteps = 32;
        for (let i = 0; i <= fanSteps; i++) {
            const ang = -Math.PI * 0.25 + (i / fanSteps) * (Math.PI * 0.5);
            const fenceR = 104 + 16 * Math.cos(ang * 2);
            const pt = w2s(Math.sin(ang) * fenceR, Math.cos(ang) * fenceR, 0);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        const turfG = ctx.createRadialGradient(bH.x, bH.y, 12, bH.x, bH.y - 60 * mScale, 130 * mScale);
        turfG.addColorStop(0, '#16a34a');
        turfG.addColorStop(0.55, '#15803d');
        turfG.addColorStop(1, '#14532d');
        ctx.fillStyle = turfG;
        ctx.fill();

        // Clip mowed outfield lawn rings inside fair territory!
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        for (let ring = 44; ring < 126; ring += 18) {
            ctx.beginPath();
            ctx.arc(bH.x, bH.y, (ring + 9) * mScale, Math.PI, 0);
            ctx.arc(bH.x, bH.y, ring * mScale, 0, Math.PI, true);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // Bright Yellow Top Outfield Fence Rail
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();

        // Outfield Distance Markers (104m LF / 120m CF / 104m RF)
        ctx.save();
        ctx.fillStyle = '#fef08a'; ctx.font = '900 11px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        [[0, 124, '120m'], [-74, 78, '104m'], [74, 78, '104m']].forEach(([wx, wy, txt]) => {
            const pt = w2s(wx, wy, 0);
            ctx.fillText(txt, pt.x, pt.y);
        });
        ctx.restore();

        // 3. Infield Dirt Diamond, Grass Center & Crisp Foul Lines
        const b1 = w2s(19.4, 19.4, 0);
        const b2 = w2s(0, 38.8, 0);
        const b3 = w2s(-19.4, 19.4, 0);

        ctx.fillStyle = '#9a4a12';
        ctx.beginPath();
        ctx.arc(bH.x, bH.y - 18 * mScale, 30 * mScale, Math.PI * 1.12, Math.PI * 1.88);
        ctx.lineTo(bH.x + 12 * mScale * 0.4, bH.y + 5);
        ctx.lineTo(bH.x - 12 * mScale * 0.4, bH.y + 5);
        ctx.closePath(); ctx.fill();

        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(bH.x, bH.y - 3.5 * mScale); ctx.lineTo(b1.x - 2.5 * mScale, b1.y);
        ctx.lineTo(b2.x, b2.y + 3.5 * mScale); ctx.lineTo(b3.x + 2.5 * mScale, b3.y);
        ctx.closePath(); ctx.fill();

        // Basepaths & Foul Lines
        const lfPole = w2s(-73.5, 73.5, 0), rfPole = w2s(73.5, 73.5, 0);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bH.x, bH.y); ctx.lineTo(lfPole.x, lfPole.y);
        ctx.moveTo(bH.x, bH.y); ctx.lineTo(rfPole.x, rfPole.y);
        ctx.stroke();

        // Bases (highlighted gold/red when a throw is heading there!)
        const throwBase = (fp && fp.throws) ? fp.throws.toBase : -1;
        [
            { pt: b1, idx: 1, lbl: '1B' },
            { pt: b2, idx: 2, lbl: '2B' },
            { pt: b3, idx: 3, lbl: '3B' },
            { pt: bH, idx: 4, lbl: 'H'  }
        ].forEach((bInfo) => {
            const isTgt = (throwBase === bInfo.idx);
            if (isTgt) {
                const pulseR = 14 + Math.sin(t * 22) * 4;
                ctx.save();
                ctx.strokeStyle = '#ef4444'; ctx.fillStyle = 'rgba(239, 68, 68, 0.28)'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(bInfo.pt.x, bInfo.pt.y, pulseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            ctx.fillStyle = isTgt ? '#fef08a' : '#ffffff';
            ctx.strokeStyle = isTgt ? '#dc2626' : '#1e293b'; ctx.lineWidth = 1.8;
            ctx.save(); ctx.translate(bInfo.pt.x, bInfo.pt.y); ctx.rotate(Math.PI / 4);
            ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeRect(-5.5, -5.5, 11, 11);
            ctx.restore();
        });
        const mnd = w2s(0, 18.4, 0);
        ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(mnd.x, mnd.y, 4.5 * mScale, 0, Math.PI * 2); ctx.fill();

        // 4. Pawapuro Ball Landing Target Marker (`◎` + `×`) on the Grass while Ball is in the Air!
        if (fp && fp.ball && !fp.ball.bounced && !fp.throws && !fp.isHomeRun) {
            const lp = w2s(fp.landX, fp.landY, 0);
            const prog = Math.min(1, fp.timer / Math.max(0.2, fp.estFlightT));
            const outerR = Math.max(10, (1 - prog) * 28 + 10);
            ctx.save();
            ctx.strokeStyle = fp.willBeHR ? '#fde047' : '#ef4444';
            ctx.fillStyle = fp.willBeHR ? 'rgba(250, 204, 21, 0.22)' : 'rgba(239, 68, 68, 0.22)';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(lp.x, lp.y, outerR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(lp.x - 7, lp.y - 7); ctx.lineTo(lp.x + 7, lp.y + 7);
            ctx.moveTo(lp.x + 7, lp.y - 7); ctx.lineTo(lp.x - 7, lp.y + 7);
            ctx.stroke();
            ctx.restore();

            // Dashed sprint guide line from active Chaser to Landing Target!
            const ch = fp.fielders && fp.fielders[fp.chaserIdx];
            if (ch && ch.isChasing) {
                const cp = w2s(ch.x, ch.y, 0);
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 5]);
                ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(lp.x, lp.y); ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }
        }

        // 5. Sprint / Slide Dust Puffs
        if (fp && fp.dust) {
            fp.dust.forEach((d) => {
                const dp = w2s(d.x, d.y, 0);
                ctx.save();
                ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
                ctx.fillStyle = d.color;
                ctx.beginPath(); ctx.arc(dp.x, dp.y, d.r * mScale, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            });
        }

        // 6. Draw 9 Authentic Main-Game Fielders & Active Baserunners!
        const actors = [];
        if (fp) {
            (fp.fielders || []).forEach((fl) => {
                const pt = w2s(fl.x, fl.y, 0);
                actors.push({ sy: pt.y, kind: 'fielder', obj: fl, pt });
            });
            (fp.runners || []).forEach((rn) => {
                if (rn.out || rn.scored) return;
                const pt = w2s(rn.x, rn.y, 0);
                actors.push({ sy: pt.y, kind: 'runner', obj: rn, pt });
            });
        }
        actors.sort((a, b) => a.sy - b.sy);

        const charDrawRatio = Math.max(0.24, Math.min(0.42, mScale * 0.088)) / SPR_BAKE_SC;
        actors.forEach((a) => {
            const o = a.obj;
            const pt = a.pt;
            const isChaser = (a.kind === 'fielder' && o.isChasing);
            const hasBall = (a.kind === 'fielder' && o.hasBall);

            // Ground ring (Active Chaser pulses bright cyan/white so you instantly see who is running!)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 2, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = a.kind === 'runner' ? '#fde047' : (hasBall ? '#f97316' : (isChaser ? '#ffffff' : '#38bdf8'));
            ctx.lineWidth = (isChaser || hasBall || a.kind === 'runner') ? 2.8 : 1.5;
            ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 2, isChaser ? 15 + Math.sin(t * 18) * 2 : 12, 5.5, 0, 0, Math.PI * 2); ctx.stroke();

            const animSpd = (isChaser || a.kind === 'runner') ? 13 : 5;
            const spr = getFieldSprite(o.charId, Math.floor(t * animSpd + (o.idx || 0)) % 2, t);
            if (spr) {
                ctx.save();
                ctx.translate(pt.x, pt.y + 2);
                if (o.facing < 0) ctx.scale(-1, 1);
                ctx.drawImage(spr, -SPR_CX * charDrawRatio, -SPR_FOOT_Y * charDrawRatio, SPR_W * charDrawRatio, SPR_H * charDrawRatio);
                ctx.restore();
            } else {
                ctx.fillStyle = a.kind === 'runner' ? '#fde047' : '#38bdf8';
                ctx.beginPath(); ctx.arc(pt.x, pt.y - 10, 9, 0, Math.PI * 2); ctx.fill();
            }

            // Crisp overhead mini-tag for Chaser (`追球!`) or Runner (`走`)
            if (isChaser || a.kind === 'runner') {
                ctx.save();
                const ty = pt.y - SPR_FOOT_Y * charDrawRatio - 5;
                ctx.fillStyle = a.kind === 'runner' ? 'rgba(180, 83, 9, 0.90)' : 'rgba(2, 132, 199, 0.92)';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(pt.x - 16, ty - 8, 32, 14, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef9c3'; ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(a.kind === 'runner' ? '🏃走' : `${o.jp}追`, pt.x, ty - 0.5);
                ctx.restore();
            }
        });

        // 7. High-Visibility Baseball + Vertical Height Tether + Glowing Trail!
        if (fp && fp.ball) {
            const b = fp.ball;
            const sh = w2s(b.x, b.y, 0);
            const bp = w2s(b.x, b.y, b.z);

            // Trail polyline (Red/Orange for throws, Gold for HRs, White for hits!)
            if (b.trail && b.trail.length > 1) {
                ctx.save();
                ctx.strokeStyle = fp.throws ? 'rgba(249, 115, 22, 0.92)' : (fp.isHomeRun ? 'rgba(250, 204, 21, 0.92)' : 'rgba(255, 255, 255, 0.80)');
                ctx.lineWidth = fp.isHomeRun ? 5.2 : (fp.throws ? 4.4 : 3.2);
                ctx.lineCap = 'round';
                ctx.beginPath();
                b.trail.forEach((tr, idx) => {
                    const tp = w2s(tr.x, tr.y, tr.z);
                    if (idx === 0) ctx.moveTo(tp.x, tp.y);
                    else ctx.lineTo(tp.x, tp.y);
                });
                ctx.stroke();
                ctx.restore();
            }

            // Ground shadow + vertical dotted tether line when ball is high in air (makes height 100% readable!)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
            ctx.beginPath(); ctx.ellipse(sh.x, sh.y, Math.max(4, 8 - b.z * 0.08), 3.6, 0, 0, Math.PI * 2); ctx.fill();
            if (b.z > 0.8) {
                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
                ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(bp.x, bp.y); ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }

            // Large crisp baseball with high-contrast halo
            const br = Math.max(6.0, 6.0 + Math.min(5.2, b.z * 0.16));
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = fp.throws ? '#ef4444' : (fp.isHomeRun ? '#f97316' : '#0f172a');
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(bp.x, bp.y, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 8. World-Space Base SAFE!! / OUT!! Umpire Stamps right over the Bases!
        if (fp && fp.stamps) {
            fp.stamps.forEach((st) => {
                const sp = w2s(st.x, st.y, 0);
                const prog = 1 - st.life / st.maxLife;
                const pop = prog < 0.15 ? (0.7 + (prog / 0.15) * 0.45) : 1.0;
                const alpha = Math.min(1, st.life * 2.5);
                const sy = sp.y - 26 - prog * 18;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(sp.x, sy);
                ctx.scale(pop, pop);
                ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 5.5;
                ctx.strokeText(st.text, 0, 0);
                ctx.fillStyle = st.color;
                ctx.fillText(st.text, 0, 0);
                if (st.sub) {
                    ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
                    ctx.lineWidth = 3.5;
                    ctx.strokeText(st.sub, 0, 17);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(st.sub, 0, 17);
                }
                ctx.restore();
            });
        }

        // 9. Home Run Fireworks
        if (fp && fp.isHomeRun) {
            for (let f = 0; f < 5; f++) {
                const fx = W * (0.18 + f * 0.16);
                const fy = H * (0.18 + (f % 2) * 0.10);
                const rad = 16 + ((t * 45 + f * 17) % 34);
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - (rad - 16) / 34);
                ctx.strokeStyle = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80', '#f97316'][f];
                ctx.lineWidth = 2.6;
                for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.moveTo(fx + Math.cos(a) * rad * 0.4, fy + Math.sin(a) * rad * 0.4);
                    ctx.lineTo(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        // 10. Bottom-Left Pawapuro Stadium Mini-Radar!
        drawFieldMiniRadar(ctx, W, H, fp);
    }

    // =========================================================================
    // 3. Shared Live Overlays (B-S-O Diamond Mini-HUD + Big Callout Banner!)
    // =========================================================================
    function drawCalloutAndDiamond(ctx, W, H, game) {
        // Mini Base Diamond (Top-Right of Canvas during match — not in HR Derby)
        if (game.mode === 'match') {
            const dx = W - 44, dy = 42;
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(dx - 34, dy - 28, 68, 56, 8); ctx.fill(); ctx.stroke();

            const bases = [
                { bx: dx + 14, by: dy + 2,  on: !!game.bases[0] }, // 1B
                { bx: dx,      by: dy - 12, on: !!game.bases[1] }, // 2B
                { bx: dx - 14, by: dy + 2,  on: !!game.bases[2] }  // 3B
            ];
            bases.forEach((b) => {
                ctx.save(); ctx.translate(b.bx, b.by); ctx.rotate(Math.PI / 4);
                ctx.fillStyle = b.on ? '#fde047' : '#334155';
                ctx.strokeStyle = b.on ? '#ffffff' : '#64748b'; ctx.lineWidth = 1.4;
                ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeRect(-5.5, -5.5, 11, 11);
                ctx.restore();
            });
            // Compact B S O lights underneath diamond
            const drawDots = (lbl, cnt, maxC, col, yOff) => {
                ctx.fillStyle = '#cbd5e1'; ctx.font = '900 8px "Black Ops One", sans-serif';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(lbl, dx - 28, yOff);
                for (let k = 0; k < maxC; k++) {
                    ctx.fillStyle = k < cnt ? col : '#1e293b';
                    ctx.beginPath(); ctx.arc(dx - 14 + k * 9, yOff, 3.2, 0, Math.PI * 2); ctx.fill();
                }
            };
            // Put B/S/O in top-left of canvas so diamond stays ultra-clean!
            ctx.restore();

            ctx.save();
            const bx0 = 10, by0 = 10;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(bx0, by0, 74, 46, 8); ctx.fill(); ctx.stroke();
            const row = (lbl, cnt, maxC, col, ry) => {
                ctx.fillStyle = '#e2e8f0'; ctx.font = '900 9.5px "Black Ops One", sans-serif';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(lbl, bx0 + 8, ry);
                for (let k = 0; k < maxC; k++) {
                    ctx.fillStyle = k < cnt ? col : '#1e293b';
                    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.arc(bx0 + 28 + k * 14, ry, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            };
            row('B', game.balls,   3, '#4ade80', by0 + 10);
            row('S', game.strikes, 2, '#facc15', by0 + 23);
            row('O', game.outs,    2, '#ef4444', by0 + 36);
            ctx.restore();
        }

        // Pitch Speed & Type Speedgun Pill
        if (game.speedGunTimer > 0 && game.speedGunText) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, game.speedGunTimer * 2);
            const gw = Math.min(184, W * 0.48);
            const gx = W * 0.5 - gw * 0.5, gy = 10;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(gx, gy, gw, 24, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 11.5px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(game.speedGunText, W * 0.5, gy + 12.5, gw - 12);
            ctx.restore();
        }

        // Dramatic Center Callout Banner (`🔥 HOME RUN!! 142m!!`, `STRIKE OUT!!`, `PLAY BALL!!`)
        if (game.calloutTimer > 0 && game.calloutText) {
            ctx.save();
            const alpha = Math.min(1, game.calloutTimer * 2.5);
            const pop = 1 + Math.max(0, (game.calloutTimer - 1.1) * 0.4);
            ctx.globalAlpha = alpha;
            ctx.translate(W * 0.5, H * 0.34);
            ctx.scale(pop, pop);
            ctx.font = `900 ${Math.max(20, Math.min(34, Math.round(W * 0.068)))}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 7;
            ctx.strokeText(game.calloutText, 0, 0, W - 24);
            ctx.fillStyle = game.calloutColor || '#fde047';
            ctx.fillText(game.calloutText, 0, 0, W - 24);
            if (game.calloutSub) {
                ctx.font = '900 13.5px "Noto Sans JP", sans-serif';
                ctx.lineWidth = 4;
                ctx.strokeText(game.calloutSub, 0, 28, W - 24);
                ctx.fillStyle = '#ffffff';
                ctx.fillText(game.calloutSub, 0, 28, W - 24);
            }
            ctx.restore();
        }
    }

    // =========================================================================
    // 2B. PRE-GAME & POST-GAME TEAM LINEUP & BOWING GREETING CEREMONY!
    //     Both 9-player teams line up facing each other on the stadium diamond,
    //     bow together with authentic main-game visuals & greet!
    // =========================================================================
    function drawCeremonyView(ctx, W, H, game) {
        const m = getPitchViewMetrics(W, H);
        const t = game.visualTime || 0;
        const cer = game.ceremony || { kind: 'pre', timer: 0, dur: 3.4, won: null };
        drawStadiumBackdrop(ctx, W, H, m, game.skyTheme || 'day', t);

        const isPost = (cer.kind === 'post');
        const ct = cer.timer || 0;

        // Smooth bowing envelope (0 -> 1 -> 0 between 0.95s and 2.45s!)
        let bow = 0;
        if (ct >= 0.95 && ct <= 2.45) {
            if (ct < 1.28) bow = (ct - 0.95) / 0.33;
            else if (ct <= 2.12) bow = 1.0;
            else bow = Math.max(0, 1 - (ct - 2.12) / 0.33);
        }
        const cheerPhase = isPost && ct > 2.40;

        const allyLineup = (game.allyTeam && game.allyTeam.lineup) || window.MBB_DATA.PLAYER_TEAM.lineup;
        const rivalLineup = (game.rivalTeam && game.rivalTeam.lineup) || (game.rival && game.rival.lineup) || [];

        // Perspective line coordinates from back-near-mound to front-near-plate
        const yBack = m.moundY + 14;
        const yFront = Math.min(H - 22, m.plateY + 18);
        const xSpreadBack = Math.min(W * 0.16, 118);
        const xSpreadFront = Math.min(W * 0.34, 240);

        const drawRow = (lineup, sideSign, teamColor, isWinner) => {
            // Draw back-to-front (index 8 -> 0) for crisp depth layering!
            for (let i = 8; i >= 0; i--) {
                const u = (8 - i) / 8; // 0 = back, 1 = front
                const sy = yBack + (yFront - yBack) * u;
                const sx = W * 0.5 + sideSign * (xSpreadBack + (xSpreadFront - xSpreadBack) * u);
                const baseSc = Math.max(0.24, Math.min(0.56, (0.28 + u * 0.28) * Math.min(1.15, Math.min(W, H) / 460)));

                // Shadow under cleats
                ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
                ctx.beginPath(); ctx.ellipse(sx, sy + 2, 16 * (baseSc / 0.4), 5.5, 0, 0, Math.PI * 2); ctx.fill();

                // Winning team celebration hops after bowing!
                const hopY = (cheerPhase && isWinner) ? -Math.abs(Math.sin(t * 11 + i * 0.9)) * 18 * (0.6 + u * 0.5) : 0;

                ctx.save();
                ctx.translate(sx, sy + hopY);
                // Bowing lean toward center of field (`-sideSign` is inward toward center!)
                if (bow > 0.01) {
                    ctx.rotate((-sideSign) * bow * 0.46);
                    ctx.scale(1, 1 - bow * 0.10);
                }

                const cid = lineup[i] || 'masaki';
                const drawn = drawAuthenticCharLive(ctx, cid, 0, 0, baseSc, {
                    facing: -sideSign, // Left team faces RIGHT (+1), Right team faces LEFT (-1)!
                    state: (cheerPhase && isWinner) ? 'attack' : 'idle',
                    faceState: (cheerPhase && isWinner) ? 'win' : 'normal',
                    animTime: t * 60 + i * 7
                });
                if (!drawn) {
                    ctx.fillStyle = teamColor;
                    ctx.beginPath(); ctx.arc(0, -24, 14, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        };

        drawRow(allyLineup, -1, '#ef4444', isPost && cer.won === true);
        drawRow(rivalLineup, 1, (game.rival && game.rival.accent) || '#38bdf8', isPost && cer.won === false);

        // Team Name Header Badges on Left & Right
        const drawTeamTag = (x, label, sub, col) => {
            const tw = Math.min(W * 0.44, 196);
            const bx = Math.max(6, Math.min(W - tw - 6, x - tw * 0.5));
            const by = Math.max(46, m.horizonY + 8);
            ctx.save();
            ctx.fillStyle = 'rgba(10, 16, 30, 0.88)';
            ctx.strokeStyle = col; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, tw, 36, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.font = '900 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, bx + tw * 0.5, by + 13, tw - 10);
            ctx.fillStyle = '#cbd5e1'; ctx.font = '800 9.5px "Noto Sans JP", sans-serif';
            ctx.fillText(sub, bx + tw * 0.5, by + 27, tw - 10);
            ctx.restore();
        };
        const allyAce = window.MBB_DATA.PLAYERS[game.allyTeam.aceId] || window.MBB_DATA.PLAYERS.masaki;
        const rivalAce = window.MBB_DATA.PLAYERS[game.rivalTeam.aceId] || window.MBB_DATA.PLAYERS.kinokobaa;
        drawTeamTag(W * 0.24, game.allyTeam.name, `先発：${allyAce.name}`, '#ef4444');
        drawTeamTag(W * 0.76, game.rivalTeam.name, `先発：${rivalAce.name}`, game.rivalTeam.accent || '#38bdf8');

        // Speech Bubbles during Bow!
        if (bow > 0.25) {
            const greetTxt = isPost ? 'ありがとうございましたー!!' : 'お願いしまーす!!';
            const drawBubble = (bx, by, col) => {
                const bw = Math.min(W * 0.44, 188), bh = 30;
                const rx = Math.max(6, Math.min(W - bw - 6, bx - bw * 0.5));
                ctx.save();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
                ctx.strokeStyle = col; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(rx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(greetTxt, rx + bw * 0.5, by + bh * 0.5 + 0.5, bw - 12);
                ctx.restore();
            };
            const bubY = Math.max(92, m.moundY - 12);
            drawBubble(W * 0.25, bubY, '#ef4444');
            drawBubble(W * 0.75, bubY, game.rivalTeam.accent || '#38bdf8');
        }

        // Center Umpire / Broadcast Ceremony Banner!
        let mainBanner = '';
        let subBanner = '';
        let banCol = '#fde047';
        if (!isPost) {
            if (ct < 0.95) { mainBanner = '⚾ 両チーム 整列!!'; subBanner = `${game.allyTeam.name} vs ${game.rivalTeam.name}`; banCol = '#7dd3fc'; }
            else if (ct <= 2.45) { mainBanner = '🙇 気をつけ！ 礼!!'; subBanner = '「お願いしまーす!!」'; banCol = '#fef08a'; }
            else { mainBanner = '🔥 PLAY BALL!!'; subBanner = '試合開始!!'; banCol = '#4ade80'; }
        } else {
            if (ct < 0.95) { mainBanner = '⚾ 試合終了!! 整列!!'; subBanner = `${game.allyTeam.short} ${game.pScore} - ${game.cScore} ${game.rivalTeam.short}`; banCol = '#7dd3fc'; }
            else if (ct <= 2.45) { mainBanner = '🙇 礼!! ありがとうございました!!'; subBanner = `${game.allyTeam.short} ${game.pScore} - ${game.cScore} ${game.rivalTeam.short}`; banCol = '#fef08a'; }
            else { mainBanner = cer.won ? '👑 VICTORY!! 勝利!!' : '👏 熱い試合だった!!'; subBanner = `${game.allyTeam.short} ${game.pScore} - ${game.cScore} ${game.rivalTeam.short}`; banCol = cer.won ? '#4ade80' : '#fca5a5'; }
        }

        ctx.save();
        const cy = Math.max(24, m.horizonY - 18);
        ctx.font = `900 ${Math.max(17, Math.min(28, Math.round(W * 0.058)))}px "Black Ops One", "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 6;
        ctx.strokeText(mainBanner, W * 0.5, cy, W - 20);
        ctx.fillStyle = banCol;
        ctx.fillText(mainBanner, W * 0.5, cy, W - 20);
        if (subBanner) {
            ctx.font = '900 12.5px "Noto Sans JP", sans-serif';
            ctx.lineWidth = 4;
            ctx.strokeText(subBanner, W * 0.5, cy + 24, W - 20);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(subBanner, W * 0.5, cy + 24, W - 20);
        }
        ctx.restore();
    }

    function render(ctx, W, H, game, dpr) {
        const scale = dpr || 1;
        window.frameCounter = Math.floor((game.visualTime || 0) * 60);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, W, H);

        if (game.viewMode === 'ceremony') {
            drawCeremonyView(ctx, W, H, game);
            return;
        }
        if (game.viewMode === 'field') {
            drawFieldPlayView(ctx, W, H, game);
        } else {
            drawPitchView(ctx, W, H, game);
        }
        drawCalloutAndDiamond(ctx, W, H, game);
    }

    window.MBB_RENDER = {
        getPitchViewMetrics,
        zoneToScreen,
        screenToZone,
        render
    };
})();
