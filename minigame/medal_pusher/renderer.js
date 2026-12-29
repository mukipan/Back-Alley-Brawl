// ============================================================================
// BACK ALLEY MEDAL PUSHER 777 — 3D-Perspective Arcade Cabinet & Roulette Renderer
// スロット・ジャック上部筐体・3リール・釘ボード・3Dパース2段プッシャー・
// 立体厚み付き金貨＆5倍プラチナ貨＆JPオーブ・12分割ジャックポットルーレット
// ============================================================================
(function () {
    'use strict';

    const CW = 540;
    const CH = 760;

    // Playfield 3D trapezoid projection: z in [0..412] -> screen y in [306..668]
    const Z_TOP_Y = 308;
    const Z_BOT_Y = 668;
    const HALF_W_TOP = 178;
    const HALF_W_BOT = 248;

    function project(x, y, z) {
        const P = window.MP_PHYSICS;
        const tz = Math.max(-0.08, Math.min(1.22, z / P.FRONT_EDGE));
        // Gentle perspective curve so closer rows look bigger & deeper
        const p = Math.pow(Math.max(0, tz), 1.08);
        const sy = Z_TOP_Y + (Z_BOT_Y - Z_TOP_Y) * (tz < 0 ? tz : p) - (y || 0) * (0.95 + Math.max(0, tz) * 0.35);
        const halfW = HALF_W_TOP + (HALF_W_BOT - HALF_W_TOP) * Math.max(0, tz);
        const sx = CW * 0.5 + (x / P.BOARD_HALF_W) * halfW;
        const scale = halfW / P.BOARD_HALF_W;
        return { sx, sy, scale, tz };
    }

    // Convert normalized canvas X [0..1] to drop nozzle aimX [-155..155]
    function normXToAimX(normX) {
        const px = normX * CW;
        const rel = (px - CW * 0.5) / (HALF_W_TOP * 1.12);
        return Math.max(-155, Math.min(155, rel * 165));
    }

    // =========================================================================
    // 1. Overhead『スロット・ジャック』Marquee, 3 Reels & Stock Orbs (y = 0..178)
    // =========================================================================
    function drawCabinetHeader(ctx, world, coinRate) {
        const P = window.MP_PHYSICS;
        const isFever = world.feverTimer > 0;
        const sl = world.slot;
        const t = world.time;

        // Metallic Dark-Red / Gold Arcade Bezel
        const hdrG = ctx.createLinearGradient(0, 0, 0, 178);
        if (isFever) {
            hdrG.addColorStop(0, '#581c87');
            hdrG.addColorStop(0.5, '#991b1b');
            hdrG.addColorStop(1, '#451a03');
        } else {
            hdrG.addColorStop(0, '#1e1028');
            hdrG.addColorStop(0.5, '#2b121b');
            hdrG.addColorStop(1, '#140c18');
        }
        ctx.fillStyle = hdrG;
        ctx.fillRect(0, 0, CW, 178);

        // Chasing Vegas Marquee Bulbs along top & bottom border
        for (let i = 0; i < 18; i++) {
            const bx = 18 + i * 29.6;
            const phase = Math.floor(t * (isFever ? 14 : 6) + i) % 3;
            const lit = phase === 0;
            const col = isFever
                ? `hsl(${(t * 180 + i * 24) % 360}, 95%, 65%)`
                : (lit ? '#fef08a' : '#78350f');
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(bx, 9, lit ? 4.2 : 3.2, 0, Math.PI * 2); ctx.fill();
            if (lit) {
                ctx.fillStyle = isFever ? 'rgba(254,240,138,0.28)' : 'rgba(250,204,21,0.22)';
                ctx.beginPath(); ctx.arc(bx, 9, 8.5, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Top Marquee Bar: Slot Jack Character Crest + Progressive MEGA JP Display
        ctx.fillStyle = 'rgba(8, 6, 14, 0.85)';
        ctx.strokeStyle = isFever ? '#fef08a' : '#d97706';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(14, 18, CW - 28, 34, 8); ctx.fill(); ctx.stroke();

        // Left: Slot Jack Mini Face Icon + Title (maxWidth guarded)
        drawSlotJackEmblem(ctx, 34, 35, 13, isFever || sl.isReach, t);
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 14px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(isFever ? '🔥 FEVER 777!!' : 'SLOT JACK 777', 52, 35.5, 174);

        // Right: Progressive MEGA JACKPOT LED Counter (generous width + maxWidth guard -> zero overlap!)
        const jpCoins = Math.floor(world.progressiveJP);
        const jpBP = jpCoins * (coinRate || 10);
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(CW - 294, 22, 276, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '900 10px "Black Ops One", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('MEGA JP', CW - 286, 35.5, 58);
        ctx.fillStyle = '#fde047';
        ctx.font = '900 12.5px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${jpCoins}枚 (${jpBP.toLocaleString()}BP)`, CW - 24, 35.5, 198);

        // Center 3-Reel Curved Slot Window!
        const winX = 76, winY = 58, winW = 388, winH = 82;
        const trigGlow = world.slotTriggerFlash || 0;
        ctx.save();
        if (trigGlow > 0.05) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 22 * trigGlow;
        }
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = trigGlow > 0.1 ? '#7dd3fc' : ((sl.state === 'win_flash' || isFever) ? '#fde047' : '#94a3b8');
        ctx.lineWidth = trigGlow > 0.1 ? 4.2 : ((sl.state === 'win_flash' || isFever) ? 3.5 : 2.5);
        ctx.beginPath(); ctx.roundRect(winX, winY, winW, winH, 10); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Mechanical Side Lever on Right of Slot Frame!
        const leverPull = sl.state === 'spinning' && sl.timer < 0.3 ? Math.sin((sl.timer / 0.3) * Math.PI) : 0;
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(winX + winW + 4, winY + 52);
        ctx.lineTo(winX + winW + 24, winY + 24 + leverPull * 46);
        ctx.stroke();
        const knobG = ctx.createRadialGradient(winX + winW + 21, winY + 20 + leverPull * 46, 2, winX + winW + 24, winY + 24 + leverPull * 46, 11);
        knobG.addColorStop(0, '#fca5a5'); knobG.addColorStop(0.5, '#dc2626'); knobG.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = knobG;
        ctx.beginPath(); ctx.arc(winX + winW + 24, winY + 24 + leverPull * 46, 10.5, 0, Math.PI * 2); ctx.fill();

        // Left Status Badges (FEVER / GUARD timers)
        if (isFever) {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.9)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(12, 62, 58, 34, 7); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 9px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('FEVER', 41, 73);
            ctx.font = '900 13px "Black Ops One", sans-serif';
            ctx.fillText(`${Math.ceil(world.feverTimer)}s`, 41, 88);
        }
        if (world.guardTimer > 0) {
            ctx.fillStyle = 'rgba(2, 132, 199, 0.9)'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(12, 102, 58, 34, 7); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e0f2fe'; ctx.font = '900 9px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🛡️壁', 41, 113);
            ctx.font = '900 13px "Black Ops One", sans-serif';
            ctx.fillText(`${Math.ceil(world.guardTimer)}s`, 41, 128);
        }

        // Draw 3 Cylindrical Reels
        const reelW = 114, reelH = 68, reelGap = 11;
        const startRX = winX + 12;
        const reelY = winY + 7;

        for (let r = 0; r < 3; r++) {
            const rx = startRX + r * (reelW + reelGap);
            ctx.save();
            ctx.beginPath(); ctx.roundRect(rx, reelY, reelW, reelH, 6); ctx.clip();

            // Cream drum gradient (simulates curved 3D cylinder!)
            const drumG = ctx.createLinearGradient(rx, reelY, rx, reelY + reelH);
            drumG.addColorStop(0, '#94a3b8');
            drumG.addColorStop(0.18, '#f8fafc');
            drumG.addColorStop(0.5, '#ffffff');
            drumG.addColorStop(0.82, '#e2e8f0');
            drumG.addColorStop(1, '#64748b');
            ctx.fillStyle = drumG;
            ctx.fillRect(rx, reelY, reelW, reelH);

            // Win highlight glow inside reel
            if (sl.state === 'win_flash' && Math.floor(t * 14) % 2 === 0) {
                ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
                ctx.fillRect(rx, reelY, reelW, reelH);
            }

            // Scrolling symbol strip (pitch = 68px = reelH so stopped reel shows 1 crisp centered symbol!)
            const pos = sl.reelPos[r];
            const symCount = P.SLOT_SYMBOLS.length;
            const baseIdx = ((Math.floor(pos) % symCount) + symCount) % symCount;
            const frac = pos - Math.floor(pos);
            const isWinFlash = (sl.state === 'win_flash');
            for (let off = -1; off <= 1; off++) {
                const symIdx = ((baseIdx + off) % symCount + symCount) % symCount;
                const sym = P.SLOT_SYMBOLS[symIdx];
                const sy = reelY + reelH * 0.5 + (off - frac) * 68;
                if (sy < reelY - 38 || sy > reelY + reelH + 38) continue;
                drawSlotSymbolVector(ctx, sym, rx + reelW * 0.5, sy, 52, t, sl.isReach || isWinFlash);
            }

            // Subtle 3D cylindrical top/bottom shading over symbols (authentic curved drum depth!)
            const shadeG = ctx.createLinearGradient(rx, reelY, rx, reelY + reelH);
            shadeG.addColorStop(0,    'rgba(15, 23, 42, 0.34)');
            shadeG.addColorStop(0.18, 'rgba(15, 23, 42, 0.00)');
            shadeG.addColorStop(0.82, 'rgba(15, 23, 42, 0.00)');
            shadeG.addColorStop(1,    'rgba(15, 23, 42, 0.38)');
            ctx.fillStyle = shadeG;
            ctx.fillRect(rx, reelY, reelW, reelH);
            ctx.restore();

            // Reel metallic frame
            ctx.strokeStyle = (r === 2 && sl.isReach && !sl.stopped[2])
                ? (Math.floor(t * 16) % 2 === 0 ? '#ef4444' : '#fde047')
                : '#334155';
            ctx.lineWidth = (r === 2 && sl.isReach && !sl.stopped[2]) ? 3 : 1.8;
            ctx.beginPath(); ctx.roundRect(rx, reelY, reelW, reelH, 6); ctx.stroke();
        }

        // Center Payline Red Laser Guides
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(winX + 4, winY + winH * 0.5); ctx.lineTo(winX + 12, winY + winH * 0.5);
        ctx.moveTo(winX + winW - 12, winY + winH * 0.5); ctx.lineTo(winX + winW - 4, winY + winH * 0.5);
        ctx.stroke();

        // Bottom Stock Orbs Bar (保留 0/8) + Slot Win Banner!
        const stY = 158;
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('保留', 18, stY);

        for (let i = 0; i < P.MAX_STOCK; i++) {
            const ox = 54 + i * 24;
            const filled = i < world.slotStock;
            ctx.fillStyle = filled ? (isFever ? '#facc15' : '#38bdf8') : '#1e293b';
            ctx.strokeStyle = filled ? '#ffffff' : '#475569';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(ox, stY, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (filled) {
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.beginPath(); ctx.arc(ox - 2.2, stY - 2.2, 2.4, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Right-side Slot Status / Win Message Pill
        const msgTxt = sl.bannerTimer > 0
            ? sl.bannerText
            : (world.showerQueue.length > 0
                ? `🪙 ボーナス放出中!! (残${world.showerQueue.length})`
                : '🎯 下の『🎰スロット入口』通過で回転!');
        ctx.fillStyle = sl.bannerTimer > 0 ? 'rgba(180, 83, 9, 0.92)' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = sl.bannerTimer > 0 ? '#fef08a' : '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(246, 146, 280, 24, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sl.bannerTimer > 0 ? '#fef08a' : '#e2e8f0';
        ctx.font = '900 11.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(msgTxt, 386, 158.5, 264);

        // Divider bar
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(0, 176, CW, 3);
    }

    function hasAuthenticKinoko() {
        return (typeof window.BABCharRegistry !== 'undefined' &&
            typeof window.BABCharRegistry.isRegistered === 'function' &&
            window.BABCharRegistry.isRegistered('kinokobaa'));
    }

    function drawAuthenticKinokoFace(ctx, cx, cy, boxSize, angry) {
        if (!hasAuthenticKinoko() || typeof window.drawRealisticHead !== 'function') return false;
        try {
            const def = window.BABCharRegistry.get ? window.BABCharRegistry.get('kinokobaa') : null;
            const headX = (def && typeof def.portraitOffsetX === 'number') ? def.portraitOffsetX : 0;
            const basePortraitSc = (def && typeof def.portraitScale === 'number') ? def.portraitScale : 0.96;
            // Fit 52x44 face sprite cleanly inside boxSize with zero edge clipping!
            const sc = Math.min(basePortraitSc, 0.96) * (boxSize / 56);
            ctx.save();
            // BABCharRegistry.renderFace places face at headY = -26 (scaled by sc), so translate by +26*sc to center dead-on at cy!
            ctx.translate(cx, cy + 26 * sc);
            window.drawRealisticHead(ctx, 'kinokobaa', headX, 0, sc, false, {
                faceState: angry ? 'attack' : 'normal',
                isLowHp: false,
                isPortrait: true,
                animTime: window.frameCounter || 0
            });
            ctx.restore();
            return true;
        } catch (_) {
            return false;
        }
    }

    // =========================================================================
    // Crisp Custom Canvas 2D Arcade Slot Symbols (100% iOS Safari / Mobile Safe!)
    // Zero emoji/gradient fillStyle issues — vivid high-contrast vector art!
    // =========================================================================
    function drawSlotSymbolVector(ctx, sym, cx, cy, size, t, excited) {
        if (!sym) return;
        const r = size * 0.46; // ~24px radius inside 114x68 reel window

        // 1. Authentic Main-Game 『キノコばぁ』 Portrait Symbol
        if (sym.id === 'kinoko') {
            if (drawAuthenticKinokoFace(ctx, cx, cy, size * 0.96, excited)) {
                return;
            }
            // Vector fallback mushroom grandma if standalone
            ctx.save();
            ctx.translate(cx, cy);
            ctx.fillStyle = '#9333ea'; ctx.strokeStyle = '#3b0764'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(0, -4, r * 0.92, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(-8, -12, 3.6, 0, Math.PI * 2); ctx.arc(7, -14, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f5d0a9'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 6, r * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.arc(-5, 5, 2.2, 0, Math.PI * 2); ctx.arc(5, 5, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            return;
        }

        ctx.save();
        ctx.translate(cx, cy);

        if (sym.id === 'cherry') {
            // 🍒 Twin Glossy Crimson Cherries + Green Stems & Leaf
            ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11, 5); ctx.quadraticCurveTo(-8, -12, 2, -20);
            ctx.moveTo(12, 8);  ctx.quadraticCurveTo(10, -8, 2, -20);
            ctx.stroke();

            // Emerald leaf at top stem
            ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(2, -20);
            ctx.quadraticCurveTo(16, -24, 21, -13);
            ctx.quadraticCurveTo(10, -10, 2, -20);
            ctx.fill(); ctx.stroke();

            // Left & Right Cherries
            [[-12, 9, 11.5], [11, 11, 11.5]].forEach(([bx, by, br]) => {
                const cg = ctx.createRadialGradient(bx - 3.5, by - 4, 1.5, bx, by, br);
                cg.addColorStop(0, '#fda4af');
                cg.addColorStop(0.32, '#e11d48');
                cg.addColorStop(1, '#881337');
                ctx.fillStyle = cg; ctx.strokeStyle = '#4c0519'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.80)';
                ctx.beginPath(); ctx.ellipse(bx - 3.8, by - 4.2, 3.4, 2.0, -0.5, 0, Math.PI * 2); ctx.fill();
            });
        } else if (sym.id === 'bell') {
            // 🔔 Lustrous 3D Golden Arcade Bell
            // Top loop
            ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, -19, 4.5, 0, Math.PI * 2); ctx.stroke();

            // Clapper underneath
            ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 18, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // Bell dome
            const bg = ctx.createLinearGradient(-20, -16, 20, 16);
            bg.addColorStop(0, '#fef9c3');
            bg.addColorStop(0.35, '#facc15');
            bg.addColorStop(0.75, '#d97706');
            bg.addColorStop(1, '#78350f');
            ctx.fillStyle = bg; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(0, -17);
            ctx.bezierCurveTo(-15, -17, -16, 3, -22, 13);
            ctx.quadraticCurveTo(0, 19, 22, 13);
            ctx.bezierCurveTo(16, 3, 15, -17, 0, -17);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Rim band & specular highlight
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(-16, 11); ctx.quadraticCurveTo(0, 15, 16, 11); ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath(); ctx.ellipse(-7, -3, 3.2, 8.5, 0.2, 0, Math.PI * 2); ctx.fill();
        } else if (sym.id === 'gem') {
            // 💎 Faceted Sparkling Sky-Blue Diamond
            const dg = ctx.createLinearGradient(-22, -18, 22, 22);
            dg.addColorStop(0, '#f0f9ff');
            dg.addColorStop(0.32, '#38bdf8');
            dg.addColorStop(0.72, '#0284c7');
            dg.addColorStop(1, '#0c4a6e');
            ctx.fillStyle = dg; ctx.strokeStyle = '#082f49'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-14, -18);
            ctx.lineTo(14, -18);
            ctx.lineTo(24, -4);
            ctx.lineTo(0, 22);
            ctx.lineTo(-24, -4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Crisp internal facets
            ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
            ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(14, -18); ctx.lineTo(9, -4); ctx.lineTo(-9, -4); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-24, -4); ctx.lineTo(24, -4);
            ctx.moveTo(-14, -18); ctx.lineTo(-9, -4); ctx.lineTo(0, 22);
            ctx.moveTo(14, -18);  ctx.lineTo(9, -4);  ctx.lineTo(0, 22);
            ctx.stroke();

            // Twinkle sparkle
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(-11, -11); ctx.lineTo(-9, -15); ctx.lineTo(-7, -11); ctx.lineTo(-3, -9);
            ctx.lineTo(-7, -7); ctx.lineTo(-9, -3); ctx.lineTo(-11, -7); ctx.lineTo(-15, -9);
            ctx.closePath(); ctx.fill();
        } else if (sym.id === 'orb') {
            // 🔮 Mystical Jackpot Orb (Matches physical playfield JP Orb!)
            const og = ctx.createRadialGradient(-7, -8, 2, 0, 0, r * 0.96);
            og.addColorStop(0, '#ffffff');
            og.addColorStop(0.28, '#f0abfc');
            og.addColorStop(0.66, '#9333ea');
            og.addColorStop(1, '#3b0764');
            ctx.fillStyle = og; ctx.strokeStyle = '#581c87'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // Golden orbital ring
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.36, -0.32, 0, Math.PI * 2); ctx.stroke();

            // Crisp "JP" crest
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2e1065'; ctx.lineWidth = 3.2;
            ctx.font = '900 17px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeText('JP', 0, 1);
            ctx.fillText('JP', 0, 1);
        } else if (sym.id === 'crown') {
            // 👑 Jeweled Golden Arcade Crown
            const cg = ctx.createLinearGradient(-24, -18, 24, 18);
            cg.addColorStop(0, '#fef9c3');
            cg.addColorStop(0.42, '#facc15');
            cg.addColorStop(0.80, '#d97706');
            cg.addColorStop(1, '#78350f');
            ctx.fillStyle = cg; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-22, 14);
            ctx.lineTo(-25, -10);
            ctx.lineTo(-11, 1);
            ctx.lineTo(0, -18);
            ctx.lineTo(11, 1);
            ctx.lineTo(25, -10);
            ctx.lineTo(22, 14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Crimson velvet lower band
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-21, 9, 42, 8, 3); ctx.fill(); ctx.stroke();

            // Crown tips & center gems
            [[-25, -12, '#fef08a'], [0, -20, '#fef08a'], [25, -12, '#fef08a']].forEach(([tx, ty, col]) => {
                ctx.fillStyle = col; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(tx, ty, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(0, 2, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath(); ctx.arc(-13, 4, 2.8, 0, Math.PI * 2); ctx.arc(13, 4, 2.8, 0, Math.PI * 2); ctx.fill();
        } else if (sym.id === 'seven') {
            // 7️⃣ Iconic Blazing Red & Gold Arcade "7"
            // Subtle radiant backing burst
            const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
            sg.addColorStop(0, excited ? 'rgba(250, 204, 21, 0.72)' : 'rgba(251, 146, 60, 0.42)');
            sg.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();

            ctx.font = '900 50px "Black Ops One", Impact, "Arial Black", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            // 3D dark drop shadow
            ctx.fillStyle = '#450a0a';
            ctx.fillText('7', 3, 5);
            // Outer thick dark rim + gold metallic border
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 8;
            ctx.strokeText('7', 0, 2);
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.2;
            ctx.strokeText('7', 0, 2);
            // Fiery red-orange body fill
            const sevG = ctx.createLinearGradient(0, -22, 0, 22);
            sevG.addColorStop(0, '#fef08a');
            sevG.addColorStop(0.28, '#f97316');
            sevG.addColorStop(0.62, '#ef4444');
            sevG.addColorStop(1, '#991b1b');
            ctx.fillStyle = sevG;
            ctx.fillText('7', 0, 2);
        } else {
            // Safe solid-color fallback for any future symbol
            ctx.fillStyle = sym.color || '#0f172a';
            ctx.font = '900 34px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(sym.icon || '★', 0, 2);
        }

        ctx.restore();
    }

    function drawSlotJackEmblem(ctx, x, y, r, excited, t) {
        if (typeof window.drawSlotJackHead === 'function') {
            try {
                ctx.save();
                ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, 5); ctx.clip();
                ctx.fillStyle = '#140c18';
                ctx.fillRect(x - r, y - r, r * 2, r * 2);
                window.drawSlotJackHead(ctx, x, y + r * 0.85, r / 24, false, !!excited);
                ctx.restore();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, 5); ctx.stroke();
                return;
            } catch (_) {}
        }
        ctx.save();
        ctx.translate(x, y);
        const bg = ctx.createRadialGradient(-3, -3, 2, 0, 0, r);
        bg.addColorStop(0, '#fef08a'); bg.addColorStop(0.6, '#f59e0b'); bg.addColorStop(1, '#92400e');
        ctx.fillStyle = bg; ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-r, -r * 0.88, r * 2, r * 1.76, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#09090b'; ctx.fillRect(-r * 0.72, -r * 0.35, r * 1.44, r * 0.56);
        const eyeCol = excited ? (Math.floor(t * 14) % 2 === 0 ? '#ef4444' : '#fde047') : '#38bdf8';
        ctx.fillStyle = eyeCol;
        ctx.font = '900 8px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('777', 0, -r * 0.06);
        ctx.fillStyle = '#18181b'; ctx.fillRect(-r * 0.45, r * 0.36, r * 0.9, r * 0.25);
        ctx.restore();
    }

    // =========================================================================
    // 2. Back Plinko Pinboard, Aimable Coin Nozzle & Moving CHANCE CHECKER
    // =========================================================================
    function drawPinboardAndDropCoins(ctx, world) {
        const P = window.MP_PHYSICS;
        const isFever = world.feverTimer > 0;
        const topY = 179, botY = Z_TOP_Y;
        const pinH = botY - topY;

        // Back glass arcade wall
        const bg = ctx.createLinearGradient(0, topY, 0, botY);
        bg.addColorStop(0, isFever ? '#3b0764' : '#0b1628');
        bg.addColorStop(1, isFever ? '#451a03' : '#112238');
        ctx.fillStyle = bg;
        ctx.fillRect(0, topY, CW, pinH);

        // Side metallic cabinet pillars framing the pinboard
        const lx = CW * 0.5 - HALF_W_TOP;
        const rx = CW * 0.5 + HALF_W_TOP;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, topY, lx, pinH);
        ctx.fillRect(rx, topY, CW - rx, pinH);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, topY); ctx.lineTo(lx, botY); ctx.moveTo(rx, topY); ctx.lineTo(rx, botY); ctx.stroke();

        // Subtle vertical casino stripes on glass backwall
        ctx.fillStyle = isFever ? 'rgba(250, 204, 21, 0.07)' : 'rgba(56, 189, 248, 0.05)';
        for (let sx = lx + 16; sx < rx; sx += 36) {
            ctx.fillRect(sx, topY, 14, pinH);
        }

        // Brass Plinko Pins
        const toPinScreen = (wx, py) => ({
            sx: CW * 0.5 + (wx / P.BOARD_HALF_W) * HALF_W_TOP,
            sy: topY + 22 + py * (pinH - 36)
        });
        P.PLINKO_PINS.forEach((pin) => {
            const pt = toPinScreen(pin.x, pin.py);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath(); ctx.arc(pt.sx + 2, pt.sy + 3, 5.5, 0, Math.PI * 2); ctx.fill();
            const pg = ctx.createRadialGradient(pt.sx - 2, pt.sy - 2, 1, pt.sx, pt.sy, 5.5);
            pg.addColorStop(0, '#fef9c3'); pg.addColorStop(0.55, '#f59e0b'); pg.addColorStop(1, '#78350f');
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, 5.2, 0, Math.PI * 2); ctx.fill();
        });

        // Subtle Neon Guide Pill on Back Glass (positioned cleanly between nozzle & pins, never clipped!)
        ctx.fillStyle = 'rgba(8, 16, 32, 0.62)';
        ctx.beginPath(); ctx.roundRect(lx + 18, topY + 24, HALF_W_TOP * 2 - 36, 17, 5); ctx.fill();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('▼ 下の『🎰スロット入口』通過でスロット回転！ ▼', CW * 0.5, topY + 32.5, HALF_W_TOP * 2 - 48);

        // Sliding Glowing SLOT CHECKER POCKET (`🎰 スロット入口` — guaranteed wide enough for label!)
        const chkMidX = CW * 0.5 + (world.checkerX / P.BOARD_HALF_W) * HALF_W_TOP;
        const rawChkW = ((world.checkerHalfW * 2) / P.BOARD_HALF_W) * HALF_W_TOP;
        const chkW = Math.max(88, rawChkW);
        const chkLeft  = chkMidX - chkW * 0.5;
        const chkRight = chkMidX + chkW * 0.5;
        const chkY = botY - 28;
        const flash = world.checkerFlash;
        const pulse = (Math.sin(world.time * 7) + 1) * 0.5;

        ctx.save();
        // Guide track rail behind sliding pocket
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.fillRect(lx + 4, chkY + 8, HALF_W_TOP * 2 - 8, 8);

        // Pulsing upward light aura so the Slot Entrance stands out immediately!
        const auraG = ctx.createLinearGradient(chkMidX, chkY - 24, chkMidX, chkY + 24);
        auraG.addColorStop(0, 'rgba(56, 189, 248, 0)');
        auraG.addColorStop(1, flash > 0.1 ? 'rgba(125, 211, 252, 0.65)' : `rgba(56, 189, 248, ${0.18 + pulse * 0.16})`);
        ctx.fillStyle = auraG;
        ctx.fillRect(chkLeft - 4, chkY - 24, chkW + 8, 26);

        // Glowing 3D Funnel Arms on left & right of pocket
        ctx.strokeStyle = flash > 0.1 ? '#ffffff' : '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(chkLeft - 6, chkY - 7); ctx.lineTo(chkLeft + 2, chkY + 4);
        ctx.moveTo(chkRight + 6, chkY - 7); ctx.lineTo(chkRight - 2, chkY + 4);
        ctx.stroke();

        // Bouncing indicator arrow above pocket
        const arrBob = Math.sin(world.time * 9) * 3;
        ctx.fillStyle = flash > 0.1 ? '#ffffff' : '#fde047';
        ctx.beginPath();
        ctx.moveTo(chkMidX - 6, chkY - 12 + arrBob);
        ctx.lineTo(chkMidX + 6, chkY - 12 + arrBob);
        ctx.lineTo(chkMidX, chkY - 4 + arrBob);
        ctx.closePath(); ctx.fill();

        if (flash > 0.05) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 22 * flash;
        }
        const ckG = ctx.createLinearGradient(chkLeft, chkY, chkLeft, chkY + 25);
        ckG.addColorStop(0, flash > 0.1 ? '#bae6fd' : (isFever ? '#f59e0b' : '#0ea5e9'));
        ckG.addColorStop(1, flash > 0.1 ? '#0284c7' : (isFever ? '#b45309' : '#1e3a8a'));
        ctx.fillStyle = ckG;
        ctx.strokeStyle = flash > 0.1 ? '#ffffff' : '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(chkLeft, chkY, chkW, 25, 6); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🎰スロット入口', chkMidX, chkY + 13, chkW - 10);

        // Ripple ring burst when coin enters!
        if (flash > 0.05) {
            ctx.strokeStyle = `rgba(125, 211, 252, ${flash})`;
            ctx.lineWidth = 3 * flash;
            ctx.beginPath();
            ctx.ellipse(chkMidX, chkY + 12, chkW * (0.55 + (1 - flash) * 0.6), 14 + (1 - flash) * 20, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();

        // Coins tumbling down the pinboard
        world.dropping.forEach((dc) => {
            const pt = toPinScreen(dc.x, dc.py);
            drawVolumetricCoin2D(ctx, pt.sx, pt.sy, 8.2, 'normal', true);
        });

        // Metallic Aimable Coin Launcher Nozzle at top of pinboard!
        const nozX = CW * 0.5 + (world.aimX / P.BOARD_HALF_W) * HALF_W_TOP;
        // Subtle dashed drop aim line
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(nozX, topY + 20); ctx.lineTo(nozX, botY - 8); ctx.stroke();
        ctx.setLineDash([]);

        // Launcher rail + metallic nozzle head
        ctx.fillStyle = '#334155'; ctx.fillRect(lx, topY, HALF_W_TOP * 2, 7);
        const ng = ctx.createLinearGradient(nozX - 18, topY, nozX + 18, topY + 24);
        ng.addColorStop(0, '#f8fafc'); ng.addColorStop(0.5, '#94a3b8'); ng.addColorStop(1, '#334155');
        ctx.fillStyle = ng; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(nozX - 18, topY + 2);
        ctx.lineTo(nozX + 18, topY + 2);
        ctx.lineTo(nozX + 12, topY + 22);
        ctx.lineTo(nozX - 12, topY + 22);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(nozX - 5, topY + 11); ctx.lineTo(nozX + 5, topY + 11); ctx.lineTo(nozX, topY + 18); ctx.closePath(); ctx.fill();
    }

    // =========================================================================
    // 3. 3D Volumetric Coin & Jackpot Orb Primitives
    // =========================================================================
    function drawVolumetricCoin2D(ctx, sx, sy, rad, kind, upright) {
        const isBig = kind === 'big';
        const ry = upright ? rad * 0.96 : rad * 0.68;
        const thick = upright ? 2.0 : Math.max(2.4, rad * 0.27);

        // Ground contact shadow
        if (!upright) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
            ctx.beginPath(); ctx.ellipse(sx + 1.5, sy + thick + 1.8, rad * 1.04, ry * 0.96, 0, 0, Math.PI * 2); ctx.fill();
        }

        // 3D Cylindrical Metallic Edge Thickness!
        ctx.fillStyle = isBig ? '#0284c7' : '#92400e';
        ctx.beginPath(); ctx.ellipse(sx, sy + thick, rad, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(sx - rad, sy, rad * 2, thick);

        // Top Metallic Coin Face
        const fg = ctx.createRadialGradient(sx - rad * 0.3, sy - ry * 0.35, rad * 0.1, sx, sy, rad);
        if (isBig) {
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.35, '#bae6fd');
            fg.addColorStop(0.75, '#38bdf8');
            fg.addColorStop(1, '#0369a1');
        } else {
            fg.addColorStop(0, '#fef9c3');
            fg.addColorStop(0.35, '#fde047');
            fg.addColorStop(0.78, '#eab308');
            fg.addColorStop(1, '#a16207');
        }
        ctx.fillStyle = fg;
        ctx.strokeStyle = isBig ? '#e0f2fe' : '#fef08a';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(sx, sy, rad, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Inner embossed ring & symbol
        ctx.strokeStyle = isBig ? 'rgba(3, 105, 161, 0.55)' : 'rgba(146, 64, 14, 0.52)';
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.ellipse(sx, sy, rad * 0.72, ry * 0.72, 0, 0, Math.PI * 2); ctx.stroke();

        if (rad >= 8.5) {
            ctx.fillStyle = isBig ? '#0c4a6e' : '#78350f';
            ctx.font = `900 ${Math.max(7, Math.round(rad * 0.76))}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(isBig ? '×5' : '★', sx, sy + 0.5);
        }
    }

    function drawJackpotOrb2D(ctx, sx, sy, rad, colorIdx, t) {
        const palettes = [
            { hi: '#f5d0fe', mid: '#c026d3', deep: '#4a044e', glow: 'rgba(217, 70, 239, 0.45)' },
            { hi: '#bae6fd', mid: '#0284c7', deep: '#082f49', glow: 'rgba(56, 189, 248, 0.45)' },
            { hi: '#fef08a', mid: '#ea580c', deep: '#431407', glow: 'rgba(251, 146, 60, 0.45)' }
        ];
        const pal = palettes[colorIdx % palettes.length];
        const oy = sy - rad * 0.52;

        // Soft ambient glow + dark shadow underneath
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath(); ctx.ellipse(sx + 2, sy + 3, rad * 0.96, rad * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        const ag = ctx.createRadialGradient(sx, oy, rad * 0.4, sx, oy, rad * 1.45);
        ag.addColorStop(0, pal.glow); ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(sx, oy, rad * 1.45, 0, Math.PI * 2); ctx.fill();

        // Translucent 3D Crystal Sphere
        const sg = ctx.createRadialGradient(sx - rad * 0.34, oy - rad * 0.34, rad * 0.1, sx, oy, rad);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.24, pal.hi);
        sg.addColorStop(0.68, pal.mid);
        sg.addColorStop(1, pal.deep);
        ctx.fillStyle = sg;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(sx, oy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Inner "JP" crest + sparkling specular glint
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.round(rad * 0.72)}px "Black Ops One", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('JP', sx, oy + 1);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.ellipse(sx - rad * 0.36, oy - rad * 0.38, rad * 0.26, rad * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawKinokoBaa2D(ctx, sx, sy, sc, k, t) {
        const isWilt = (k.state === 'wilting');
        const wp = isWilt ? Math.max(0, Math.min(1, k.wiltProg || 0)) : 0;
        const sizeMul = k.gen === 0 ? 1.08 : 0.88;
        const baseSc = sc * sizeMul;

        // Squashing/drooping transform when wilting into coins!
        const scaleX = isWilt ? (1.0 + Math.sin(wp * Math.PI) * 0.14 - wp * 0.30) : 1.0;
        const scaleY = isWilt ? Math.max(0.24, 1.0 - wp * 0.76) : 1.0;
        const tilt = isWilt ? (wp * 0.42 * (k.facing || 1) + Math.sin(t * 28) * 0.06) : (Math.sin(k.phase) * 0.05);

        ctx.save();
        ctx.translate(sx, sy);

        // Ground shadow + purple spore aura
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath(); ctx.ellipse(0, 2, 22 * baseSc, 9 * baseSc, 0, 0, Math.PI * 2); ctx.fill();
        if (!isWilt) {
            const ag = ctx.createRadialGradient(0, -24 * baseSc, 4, 0, -24 * baseSc, 38 * baseSc);
            ag.addColorStop(0, 'rgba(192, 132, 252, 0.44)');
            ag.addColorStop(1, 'rgba(192, 132, 252, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.arc(0, -24 * baseSc, 38 * baseSc, 0, Math.PI * 2); ctx.fill();
        }

        // ★本編『BACK ALLEY BRAWL』のキノコばぁ（js/chars/kinokobaa.js）を100%そのままのビジュアルで描画！
        let drewAuthentic = false;
        if (hasAuthenticKinoko()) {
            const bodyFn = window.BABCharRegistry.getBodyRenderer('kinokobaa');
            if (typeof bodyFn === 'function') {
                if (!k._babFighter) {
                    k._babFighter = {
                        id: 'kinokobaa',
                        name: 'キノコばぁ',
                        x: 0,
                        y: typeof window.GROUND_Y === 'number' ? window.GROUND_Y : 456,
                        vx: 0,
                        vy: 0,
                        facing: k.facing || 1,
                        hp: 1000,
                        maxHp: 1000,
                        meter: 0,
                        isP1: true,
                        isGrounded: true,
                        state: 'walk',
                        _trueState: 'walk',
                        faceState: 'normal',
                        isLowHpPinch: false,
                        attackType: null,
                        attackVariant: null,
                        attackFrame: 0,
                        animTime: 0,
                        invincibleTimer: 0,
                        customState: {},
                        afterimages: []
                    };
                }
                const f = k._babFighter;
                const isAttacking = !isWilt && ((Math.floor(k.age * 2.4 + k.id) % 2) === 0);
                f.facing = (k.facing || 1);
                f.vx = (k.vx || 0) * 0.04;
                f.vy = -(k.vy || 0) * 0.05;
                f.isGrounded = (k.y <= 1);
                f.hp = isWilt ? Math.max(50, Math.round(1000 * (1 - wp * 0.9))) : 1000;
                f.state = isWilt ? 'dizzy' : (isAttacking ? 'attack' : 'walk');
                f._trueState = f.state;
                f.faceState = isWilt ? 'hit' : (isAttacking ? 'attack' : 'normal');
                f.isLowHpPinch = isWilt;
                f.attackType = isAttacking ? ((k.id % 2 === 0) ? 'light' : 'heavy') : null;
                f.attackVariant = isAttacking ? ((k.id % 2 === 0) ? 'light2' : 'heavy') : null;
                f.attackFrame = isAttacking ? (Math.floor(k.age * 30 + k.id * 5) % 16) : 0;
                f.animTime = Math.floor(k.age * 60 + k.id * 17);

                const giantAdj = (window.BABCharRegistry.isGiant && window.BABCharRegistry.isGiant('kinokobaa')) ? 0.62 : 1.0;
                const bodyScale = 0.42 * baseSc * giantAdj;

                ctx.save();
                ctx.rotate(tilt);
                ctx.scale(f.facing * bodyScale * scaleX, bodyScale * scaleY);
                if (isWilt && typeof ctx.filter !== 'undefined') {
                    const sat = Math.max(0.18, 1.0 - wp * 0.82);
                    const sep = Math.min(0.85, wp * 0.85);
                    const brt = Math.max(0.72, 1.0 - wp * 0.25);
                    ctx.filter = `saturate(${sat.toFixed(2)}) sepia(${sep.toFixed(2)}) brightness(${brt.toFixed(2)})`;
                }
                try {
                    bodyFn.call(f, ctx);
                    drewAuthentic = true;
                } catch (_) {
                    drewAuthentic = false;
                } finally {
                    if (typeof ctx.filter !== 'undefined') ctx.filter = 'none';
                }
                ctx.restore();

                // Golden flash right before popping into 4 coins!
                if (drewAuthentic && isWilt && wp > 0.65) {
                    const gA = (wp - 0.65) / 0.35;
                    ctx.fillStyle = `rgba(253, 224, 71, ${gA * 0.72})`;
                    ctx.beginPath(); ctx.arc(0, -24 * baseSc * scaleY, 26 * baseSc, 0, Math.PI * 2); ctx.fill();
                }
            }
        }

        // Safe fallback (only if main-game kinokobaa.js is unavailable in standalone preview)
        if (!drewAuthentic) {
            ctx.save();
            ctx.scale(baseSc * scaleX, baseSc * scaleY);
            ctx.rotate(tilt);
            ctx.fillStyle = isWilt ? '#78716c' : '#7e22ce';
            ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(0, -16, 13, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isWilt ? '#d6ccc2' : '#f5d0b5';
            ctx.beginPath(); ctx.arc(0, -32, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isWilt ? '#78716c' : '#a21caf';
            ctx.beginPath(); ctx.arc(0, -40, 17, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        ctx.restore();

        // Angry / Wilting Comic Speech Bubble clamped cleanly inside canvas bounds!
        if (k.shout && k.shoutTimer > 0) {
            const by = Math.max(200, sy - (isWilt ? Math.max(30, 74 * scaleY) : 82) * baseSc);
            ctx.save();
            ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
            const tw = Math.min(CW - 20, ctx.measureText(k.shout).width + 14);
            const bx = Math.max(tw * 0.5 + 8, Math.min(CW - tw * 0.5 - 8, sx));
            ctx.fillStyle = isWilt ? 'rgba(30, 41, 59, 0.92)' : 'rgba(255, 255, 255, 0.95)';
            ctx.strokeStyle = isWilt ? '#94a3b8' : '#dc2626';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(bx - tw * 0.5, by - 11, tw, 20, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isWilt ? '#cbd5e1' : '#991b1b';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(k.shout, bx, by - 0.5, tw - 8);
            ctx.restore();
        }
    }

    // =========================================================================
    // 4. 3D Pusher Playfield, Moving Shelf, Side Guard Walls & Front Drop Lip
    // =========================================================================
    function drawPlayfield(ctx, world) {
        const P = window.MP_PHYSICS;
        const isFever = world.feverTimer > 0;
        const guardActive = (world.guardTimer > 0 || isFever);
        const t = world.time;

        // 1. Dark recessed side-gutter chassis background (y = 308..760)
        const chG = ctx.createLinearGradient(0, Z_TOP_Y, 0, CH);
        chG.addColorStop(0, '#0a0f18');
        chG.addColorStop(1, '#04060a');
        ctx.fillStyle = chG;
        ctx.fillRect(0, Z_TOP_Y, CW, CH - Z_TOP_Y);

        // 2. Lower Main Casino Felt Bed (trapezoid from z = 0 to FRONT_EDGE)
        const pTL = project(-P.BOARD_HALF_W, 0, 0);
        const pTR = project( P.BOARD_HALF_W, 0, 0);
        const pBL = project(-P.BOARD_HALF_W, 0, P.FRONT_EDGE);
        const pBR = project( P.BOARD_HALF_W, 0, P.FRONT_EDGE);

        const bedG = ctx.createLinearGradient(0, Z_TOP_Y, 0, Z_BOT_Y);
        if (isFever) {
            bedG.addColorStop(0, '#451a03');
            bedG.addColorStop(0.5, '#7c2d12');
            bedG.addColorStop(1, '#450a0a');
        } else {
            bedG.addColorStop(0, '#0b3524');
            bedG.addColorStop(0.55, '#0f4c34');
            bedG.addColorStop(1, '#072a1c');
        }
        ctx.fillStyle = bedG;
        ctx.beginPath();
        ctx.moveTo(pTL.sx, pTL.sy); ctx.lineTo(pTR.sx, pTR.sy);
        ctx.lineTo(pBR.sx, pBR.sy); ctx.lineTo(pBL.sx, pBL.sy);
        ctx.closePath(); ctx.fill();

        // Subtle casino felt diamond lines & front "DROP ZONE" warning strip!
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pTL.sx, pTL.sy); ctx.lineTo(pTR.sx, pTR.sy);
        ctx.lineTo(pBR.sx, pBR.sy); ctx.lineTo(pBL.sx, pBL.sy);
        ctx.closePath(); ctx.clip();

        ctx.strokeStyle = isFever ? 'rgba(253, 224, 71, 0.16)' : 'rgba(52, 211, 153, 0.13)';
        ctx.lineWidth = 1.4;
        for (let z = 260; z < P.FRONT_EDGE; z += 36) {
            const a = project(-P.BOARD_HALF_W, 0, z);
            const b = project( P.BOARD_HALF_W, 0, z);
            ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        }
        // Glowing golden front edge lip warning band
        const wL = project(-P.BOARD_HALF_W, 0, P.FRONT_EDGE - 18);
        const wR = project( P.BOARD_HALF_W, 0, P.FRONT_EDGE - 18);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.beginPath();
        ctx.moveTo(wL.sx, wL.sy); ctx.lineTo(wR.sx, wR.sy);
        ctx.lineTo(pBR.sx, pBR.sy); ctx.lineTo(pBL.sx, pBL.sy);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        // Front Metallic Drop-Off Lip (3D thickness below z = FRONT_EDGE)
        const lipG = ctx.createLinearGradient(0, pBL.sy, 0, pBL.sy + 18);
        lipG.addColorStop(0, '#fef08a');
        lipG.addColorStop(0.35, '#ca8a04');
        lipG.addColorStop(1, '#451a03');
        ctx.fillStyle = lipG;
        ctx.beginPath();
        ctx.moveTo(pBL.sx, pBL.sy); ctx.lineTo(pBR.sx, pBR.sy);
        ctx.lineTo(pBR.sx - 6, pBR.sy + 17); ctx.lineTo(pBL.sx + 6, pBL.sy + 17);
        ctx.closePath(); ctx.fill();

        // 3. Side Walls: Upper Solid Rails (z = 0..GUTTER_Z) + Side Gutters OR Pop-Up Laser Guard Walls!
        const gLTop = project(-P.BOARD_HALF_W, 0, P.GUTTER_Z);
        const gRTop = project( P.BOARD_HALF_W, 0, P.GUTTER_Z);
        // Upper steel side bumpers
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pTL.sx, pTL.sy); ctx.lineTo(gLTop.sx, gLTop.sy);
        ctx.moveTo(pTR.sx, pTR.sy); ctx.lineTo(gRTop.sx, gRTop.sy);
        ctx.stroke();

        // Lower side gutter visual indicators (red danger arrows when unguarded; glowing gold/cyan laser wall when guarded!)
        if (guardActive) {
            ctx.save();
            const wallCol = isFever ? '#fde047' : '#38bdf8';
            ctx.shadowColor = wallCol; ctx.shadowBlur = 12;
            ctx.fillStyle = isFever ? 'rgba(250, 204, 21, 0.45)' : 'rgba(56, 189, 248, 0.42)';
            ctx.strokeStyle = wallCol; ctx.lineWidth = 2.6;
            // Left pop-up guard wall
            const gLHi = project(-P.BOARD_HALF_W, 24, P.GUTTER_Z);
            const bLHi = project(-P.BOARD_HALF_W, 24, P.FRONT_EDGE);
            ctx.beginPath();
            ctx.moveTo(gLTop.sx, gLTop.sy); ctx.lineTo(pBL.sx, pBL.sy);
            ctx.lineTo(bLHi.sx, bLHi.sy); ctx.lineTo(gLHi.sx, gLHi.sy);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Right pop-up guard wall
            const gRHi = project(P.BOARD_HALF_W, 24, P.GUTTER_Z);
            const bRHi = project(P.BOARD_HALF_W, 24, P.FRONT_EDGE);
            ctx.beginPath();
            ctx.moveTo(gRTop.sx, gRTop.sy); ctx.lineTo(pBR.sx, pBR.sy);
            ctx.lineTo(bRHi.sx, bRHi.sy); ctx.lineTo(gRHi.sx, gRHi.sy);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        } else {
            // Subtle side gutter edge trim
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.42)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.moveTo(gLTop.sx, gLTop.sy); ctx.lineTo(pBL.sx, pBL.sy);
            ctx.moveTo(gRTop.sx, gRTop.sy); ctx.lineTo(pBR.sx, pBR.sy);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 4. 3D Reciprocating Upper Pusher Shelf (z = 0..pusherZ, elevated by SHELF_H!)
        const pz = world.pusherZ;
        // Cast shadow from pusher onto lower bed
        const shL1 = project(-P.BOARD_HALF_W, 0, pz);
        const shR1 = project( P.BOARD_HALF_W, 0, pz);
        const shL2 = project(-P.BOARD_HALF_W, 0, pz + 20);
        const shR2 = project( P.BOARD_HALF_W, 0, pz + 20);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.moveTo(shL1.sx, shL1.sy); ctx.lineTo(shR1.sx, shR1.sy);
        ctx.lineTo(shR2.sx, shR2.sy); ctx.lineTo(shL2.sx, shL2.sy);
        ctx.closePath(); ctx.fill();

        // Pusher Top Deck Surface
        const sTL = project(-P.BOARD_HALF_W + 2, P.SHELF_H, 0);
        const sTR = project( P.BOARD_HALF_W - 2, P.SHELF_H, 0);
        const sFL = project(-P.BOARD_HALF_W + 2, P.SHELF_H, pz);
        const sFR = project( P.BOARD_HALF_W - 2, P.SHELF_H, pz);

        const deckG = ctx.createLinearGradient(0, sTL.sy, 0, sFL.sy);
        if (isFever) {
            deckG.addColorStop(0, '#78350f');
            deckG.addColorStop(0.6, '#b45309');
            deckG.addColorStop(1, '#f59e0b');
        } else {
            deckG.addColorStop(0, '#1e293b');
            deckG.addColorStop(0.6, '#334155');
            deckG.addColorStop(1, '#475569');
        }
        ctx.fillStyle = deckG;
        ctx.beginPath();
        ctx.moveTo(sTL.sx, sTL.sy); ctx.lineTo(sTR.sx, sTR.sy);
        ctx.lineTo(sFR.sx, sFR.sy); ctx.lineTo(sFL.sx, sFL.sy);
        ctx.closePath(); ctx.fill();

        // Fixed Rear Backstop Wall at z = 0 (pushes coins off upper shelf as the deck retracts underneath!)
        const bsL = project(-P.BOARD_HALF_W + 2, P.SHELF_H + 8, 0);
        const bsR = project( P.BOARD_HALF_W - 2, P.SHELF_H + 8, 0);
        ctx.fillStyle = isFever ? '#92400e' : '#1e293b';
        ctx.strokeStyle = isFever ? '#fde047' : '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bsL.sx, bsL.sy); ctx.lineTo(bsR.sx, bsR.sy);
        ctx.lineTo(sTR.sx, sTR.sy); ctx.lineTo(sTL.sx, sTL.sy);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Pusher Front Brushed-Steel Vertical Pushing Wall (z = pz, y = SHELF_H -> 0)
        const fBL = project(-P.BOARD_HALF_W + 2, 0, pz);
        const fBR = project( P.BOARD_HALF_W - 2, 0, pz);
        const wallG = ctx.createLinearGradient(0, sFL.sy, 0, fBL.sy);
        wallG.addColorStop(0, '#f8fafc');
        wallG.addColorStop(0.3, '#cbd5e1');
        wallG.addColorStop(0.75, '#64748b');
        wallG.addColorStop(1, '#1e293b');
        ctx.fillStyle = wallG;
        ctx.beginPath();
        ctx.moveTo(sFL.sx, sFL.sy); ctx.lineTo(sFR.sx, sFR.sy);
        ctx.lineTo(fBR.sx, fBR.sy); ctx.lineTo(fBL.sx, fBL.sy);
        ctx.closePath(); ctx.fill();

        // Glowing Neon Pusher Front Bumper Strip
        ctx.strokeStyle = isFever ? '#fef08a' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sFL.sx, sFL.sy + 1); ctx.lineTo(sFR.sx, sFR.sy + 1); ctx.stroke();

        // 5. Render Coins & Orbs Sorted Back-to-Front!
        //    First: Upper Shelf coins (sorted by z asc), then Lower Bed coins (sorted by z asc)
        const shelfCoins = world.coins.filter((c) => c.onShelf).sort((a, b) => a.z - b.z);
        const lowerCoins = world.coins.filter((c) => !c.onShelf).sort((a, b) => a.z - b.z);

        const drawCoinEntity = (c) => {
            const pt = project(c.x, c.y, c.z);
            const rPx = c.r * pt.scale;
            if (c.kind === 'orb') {
                drawJackpotOrb2D(ctx, pt.sx, pt.sy, rPx, c.orbColorIdx, t);
            } else {
                drawVolumetricCoin2D(ctx, pt.sx, pt.sy, rPx, c.kind, false);
            }
        };

        shelfCoins.forEach(drawCoinEntity);

        // Depth-sort lower-bed coins AND rampaging Kinoko-baas together!
        const lowerDrawables = lowerCoins.map((c) => ({ kind: 'coin', z: c.z, obj: c }));
        if (world.kinokos && world.kinokos.length) {
            world.kinokos.forEach((k) => lowerDrawables.push({ kind: 'kinoko', z: k.z + 2, obj: k }));
        }
        lowerDrawables.sort((a, b) => a.z - b.z);
        lowerDrawables.forEach((d) => {
            if (d.kind === 'coin') {
                drawCoinEntity(d.obj);
            } else {
                const k = d.obj;
                const pt = project(k.x, k.y, k.z);
                drawKinokoBaa2D(ctx, pt.sx, pt.sy, pt.scale, k, t);
            }
        });

        // 6. Coins tumbling off Front Edge or Side Gutters
        world.falling.forEach((fc) => {
            const pt = project(fc.x, fc.y, fc.z);
            const rPx = fc.r * pt.scale;
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, fc.life / 0.45));
            if (fc.kind === 'orb') {
                drawJackpotOrb2D(ctx, pt.sx, pt.sy, rPx, fc.orbColorIdx, t);
            } else {
                drawVolumetricCoin2D(ctx, pt.sx, pt.sy, rPx, fc.kind, false);
            }
            ctx.restore();
        });

        // 7. Bottom Payout Hopper / Collection Tray (y = 688..760)
        const trayG = ctx.createLinearGradient(0, 688, 0, CH);
        trayG.addColorStop(0, '#111827');
        trayG.addColorStop(0.35, '#1e293b');
        trayG.addColorStop(1, '#090d16');
        ctx.fillStyle = trayG;
        ctx.fillRect(0, 690, CW, CH - 690);
        ctx.strokeStyle = isFever ? '#fde047' : '#ca8a04';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, 690); ctx.lineTo(CW, 690); ctx.stroke();

        ctx.fillStyle = isFever ? '#fef08a' : '#94a3b8';
        ctx.font = '900 12px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(
            isFever ? '🔥 FEVER 777 — 全サイドガード展開中!! 🔥' : '▲ タップ／長押しでメダル投入（手前に落とすとBP獲得！） ▲',
            CW * 0.5, 725, CW - 28
        );

        // 8. Golden Spark Particles & Floating Popups
        world.particles.forEach((pt3) => {
            const pt = project(pt3.x, pt3.y, pt3.z);
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt3.life / pt3.maxLife);
            ctx.fillStyle = pt3.color;
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, pt3.size * pt.scale, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        world.popups.forEach((pp) => {
            const pt = project(pp.x, pp.y, pp.z);
            const px = Math.max(58, Math.min(CW - 58, pt.sx));
            const py = Math.max(194, Math.min(CH - 24, pt.sy));
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, (pp.life / pp.maxLife) * 1.4));
            ctx.font = pp.big ? '900 19px "Noto Sans JP", sans-serif' : '900 13px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = pp.big ? 5 : 3.5;
            ctx.strokeText(pp.text, px, py, CW - 40);
            ctx.fillStyle = pp.color;
            ctx.fillText(pp.text, px, py, CW - 40);
            ctx.restore();
        });

        // 9. Dramatic Jackpot / Fever Center Banner
        if (world.jackpotBannerTimer > 0) {
            ctx.save();
            const alpha = Math.min(1, world.jackpotBannerTimer * 2);
            ctx.globalAlpha = alpha;
            const by = 376;
            const bG = ctx.createLinearGradient(20, by - 28, CW - 20, by + 28);
            bG.addColorStop(0, 'rgba(153, 27, 27, 0.94)');
            bG.addColorStop(0.5, 'rgba(180, 83, 9, 0.96)');
            bG.addColorStop(1, 'rgba(126, 34, 206, 0.94)');
            ctx.fillStyle = bG;
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(22, by - 26, CW - 44, 52, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 19px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(world.jackpotBanner, CW * 0.5, by + 1, CW - 68);
            ctx.restore();
        }
    }

    // =========================================================================
    // 5. Spinning 12-Segment JACKPOT ROULETTE WHEEL Overlay
    // =========================================================================
    function drawRouletteOverlay(ctx, world, coinRate) {
        const rl = world.roulette;
        if (!rl.active) return;
        const P = window.MP_PHYSICS;
        const segs = P.ROULETTE_SEGMENTS;
        const n = segs.length;
        const arc = (Math.PI * 2) / n;

        ctx.save();
        ctx.fillStyle = 'rgba(4, 6, 14, 0.84)';
        ctx.fillRect(0, 0, CW, CH);

        const cx = CW * 0.5, cy = CH * 0.50;
        const wheelR = 192;

        // Title Banner above Wheel
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 24px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🔮 JACKPOT ROULETTE!!', cx, cy - wheelR - 54);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '800 13px "Noto Sans JP", sans-serif';
        ctx.fillText(`現在の MEGA JP：${Math.floor(world.progressiveJP)}枚（${(Math.floor(world.progressiveJP) * (coinRate || 10)).toLocaleString()} BP）`, cx, cy - wheelR - 26);

        // Outer Gold Bezel with Flashing Bulbs
        ctx.fillStyle = '#451a03';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy, wheelR + 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let b = 0; b < 24; b++) {
            const ba = (b / 24) * Math.PI * 2;
            const lit = (Math.floor(world.time * 12) + b) % 2 === 0;
            ctx.fillStyle = lit ? '#fef08a' : '#b45309';
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ba) * (wheelR + 8), cy + Math.sin(ba) * (wheelR + 8), 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Rotating 12-Segment Wheel
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rl.angle);
        for (let i = 0; i < n; i++) {
            const seg = segs[i];
            const a0 = i * arc;
            const a1 = a0 + arc;
            ctx.fillStyle = seg.color;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, wheelR, a0, a1);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Segment Label (+ authentic Kinoko-baa mini portrait on kinoko wedges!)
            ctx.save();
            ctx.rotate(a0 + arc * 0.5);
            if (seg.kind === 'kinoko' && hasAuthenticKinoko()) {
                drawAuthenticKinokoFace(ctx, wheelR - 126, 0, 24, true);
            }
            ctx.fillStyle = seg.text;
            ctx.font = seg.kind === 'mega' ? '900 15.5px "Black Ops One", sans-serif' : '900 13px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
            ctx.fillText(seg.label, wheelR - 12, 0, 98);
            ctx.restore();
        }
        ctx.restore();

        // Center Metallic Hub
        const hubG = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, 42);
        hubG.addColorStop(0, '#fef9c3'); hubG.addColorStop(0.5, '#f59e0b'); hubG.addColorStop(1, '#78350f');
        ctx.fillStyle = hubG; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.font = '900 14px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('777', cx, cy + 1);

        // Top Pointer Clacker Triangle!
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - wheelR - 18);
        ctx.lineTo(cx + 16, cy - wheelR - 18);
        ctx.lineTo(cx, cy - wheelR + 18);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Subtle quick-stop hint while wheel is spinning
        if (!rl.resultSeg) {
            ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.font = '800 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('👆 タップでクイックストップ！', cx, cy + wheelR + 40);
        }

        // Landed Result Callout below wheel
        if (rl.resultSeg) {
            const res = rl.resultSeg;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(cx - 210, cy + wheelR + 24, 420, 62, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 21px "Noto Sans JP", sans-serif';
            ctx.fillText(`🎉 ${res.label} 獲得!!`, cx, cy + wheelR + 46, 396);
            ctx.fillStyle = '#a7f3d0';
            ctx.font = '800 13px "Noto Sans JP", sans-serif';
            ctx.fillText(res.sub, cx, cy + wheelR + 70, 396);
        }

        ctx.restore();
    }

    function drawTriggerBeams(ctx, world) {
        if (!world.triggerBeams || !world.triggerBeams.length) return;
        const P = window.MP_PHYSICS;
        const startY = Z_TOP_Y - 16;
        const endX = CW * 0.5;
        const endY = 128;

        ctx.save();
        for (let i = 0; i < world.triggerBeams.length; i++) {
            const bm = world.triggerBeams[i];
            const sx = CW * 0.5 + (bm.x / P.BOARD_HALF_W) * HALF_W_TOP;
            const p = Math.min(1, bm.prog);
            const alpha = Math.sin(p * Math.PI);

            // Curved glowing energy line from Checker -> Slot Reels
            ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.9})`;
            ctx.lineWidth = 4.5 * alpha + 1.5;
            ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.moveTo(sx, startY);
            ctx.quadraticCurveTo((sx + endX) * 0.5, (startY + endY) * 0.5 - 24, endX, endY);
            ctx.stroke();

            // Traveling glowing orb along the beam!
            const t = p;
            const mt = 1 - t;
            const cx = (sx + endX) * 0.5;
            const cy = (startY + endY) * 0.5 - 24;
            const ox = mt * mt * sx + 2 * mt * t * cx + t * t * endX;
            const oy = mt * mt * startY + 2 * mt * t * cy + t * t * endY;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ox, oy, 7.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(ox, oy, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function render(ctx, world, coinRate) {
        window.frameCounter = Math.floor((world.time || 0) * 60);
        ctx.clearRect(0, 0, CW, CH);
        drawCabinetHeader(ctx, world, coinRate);
        drawPinboardAndDropCoins(ctx, world);
        drawPlayfield(ctx, world);
        drawTriggerBeams(ctx, world);
        drawRouletteOverlay(ctx, world, coinRate);
    }

    window.MP_RENDER = {
        CW,
        CH,
        normXToAimX,
        render
    };
})();
