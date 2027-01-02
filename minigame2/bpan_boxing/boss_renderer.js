'use strict';
(function () {
    // =========================================================================
    // RAZOR-SHARP RETINA CANVAS 2D MONSTROUS BOSS RENDERER
    // Zero upscaling blur! Resolution-independent gritty dark-manga chiaroscuro
    // with live breathing, pulsing veins, snarling jaws, steam, chains, sparks &
    // articulated lethal gauntlets!
    // =========================================================================

    function strokePath(ctx, pts, col, lw) {
        if (!pts || pts.length < 2) return;
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
    }

    function drawScar(ctx, x1, y1, x2, y2, stitches, col) {
        ctx.save();
        ctx.strokeStyle = col || '#7f1d1d'; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = 'rgba(254,202,202,0.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x1 + 1, y1 - 1); ctx.lineTo(x2 + 1, y2 - 1); ctx.stroke();
        if (stitches) {
            const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len;
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.5;
            for (let i = 1; i <= stitches; i++) {
                const f = i / (stitches + 1);
                const sx = x1 + dx * f, sy = y1 + dy * f;
                ctx.beginPath();
                ctx.moveTo(sx - nx * 4.5, sy - ny * 4.5);
                ctx.lineTo(sx + nx * 4.5, sy + ny * 4.5);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function drawLightningArc(ctx, x1, y1, x2, y2, col, seed, amp) {
        ctx.save();
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1);
        const segs = 5;
        for (let i = 1; i < segs; i++) {
            const f = i / segs;
            const j = Math.sin(seed * 19.3 + i * 7.7) * (amp || 10);
            const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
            ctx.lineTo(x1 + dx * f - (dy / l) * j, y1 + dy * f + (dx / l) * j);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
    }

    function drawChainLink(ctx, x, y, ang) {
        ctx.save();
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 6.2;
        ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(0, 0, 5.2, -2.5, -0.7); ctx.stroke();
        ctx.restore();
    }

    function drawArmSegment(ctx, x1, y1, x2, y2, r1, r2, colHi, colMid, colDark, isBeast) {
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 1) return;
        ctx.save();
        ctx.translate(x1, y1); ctx.rotate(ang);
        const ag = ctx.createLinearGradient(0, -r1, 0, r1);
        ag.addColorStop(0, colHi); ag.addColorStop(0.50, colMid); ag.addColorStop(1, colDark);
        ctx.fillStyle = ag; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -r1);
        ctx.quadraticCurveTo(len * 0.48, -(r1 + r2) * 0.62, len, -r2); // Bulging bicep/forearm dome!
        ctx.arc(len, 0, r2, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.quadraticCurveTo(len * 0.52, (r1 + r2) * 0.58, 0, r1);
        ctx.arc(0, 0, r1, Math.PI * 0.5, Math.PI * 1.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Harsh dark-manga muscle striation & shadow underside
        ctx.fillStyle = 'rgba(8,6,14,0.34)';
        ctx.beginPath();
        ctx.moveTo(4, r1 * 0.25); ctx.lineTo(len - 4, r2 * 0.20);
        ctx.lineTo(len - 4, r2 * 0.85); ctx.lineTo(4, r1 * 0.85); ctx.closePath(); ctx.fill();

        // Bulging vein line running down arm
        ctx.strokeStyle = isBeast ? 'rgba(185,28,28,0.68)' : 'rgba(239,68,68,0.72)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(len * 0.14, -r1 * 0.22);
        ctx.quadraticCurveTo(len * 0.48, -r1 * 0.46, len * 0.84, -r2 * 0.14);
        ctx.stroke();

        // Rim highlight along top muscle contour
        ctx.strokeStyle = 'rgba(255,244,230,0.32)'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(6, -r1 * 0.70); ctx.lineTo(len - 8, -r2 * 0.68); ctx.stroke();
        ctx.restore();
    }

    // =========================================================================
    // 1. 第8戦【中ボス】：暴虐覆面・キング・ゴリラマスク (MONSTROUS MUTANT BEAST!)
    // =========================================================================
    function drawGorillaMaskBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';
        const enraged = hpRatio < 0.55 || isTel || isAtk;

        // Native local space: feet at y=0, crown at y=-220 -> scaled cleanly to targetH!
        const sc = targetH / 215;
        const breath = Math.sin(t * (enraged ? 7.2 : 4.2));
        const bob = isHit ? 0 : breath * 3.5;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. Menacing Dark-Crimson Monster Rage Aura & Rising Steam!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -125, 22, 0, -125, 138);
            ag.addColorStop(0, enraged ? 'rgba(220,38,38,0.42)' : 'rgba(217,119,6,0.26)');
            ag.addColorStop(0.55, 'rgba(127,29,29,0.16)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -122, 136, 122, 0, 0, Math.PI * 2); ctx.fill();
        }

        // 1. Massive Tree-Trunk Legs & Spiked Wrestling Boots
        const drawLeg = (lx) => {
            const lg = ctx.createLinearGradient(lx - 22, -62, lx + 22, -62);
            lg.addColorStop(0, '#5c311b'); lg.addColorStop(0.45, '#9e5d3b'); lg.addColorStop(1, '#3b1c0e');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.roundRect(lx - 22, -68, 44, 66, 10); ctx.fill(); ctx.stroke();
            // Black & crimson laced pro-wrestling boots
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.roundRect(lx - 24, -28, 48, 28, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(lx - 23, -28, 46, 8);
            ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 23, -20, 46, 3);
        };
        drawLeg(-30); drawLeg(30);

        // 2. Ripped Crimson Trunks & Spiked Gold Underground Championship Belt
        const trg = ctx.createLinearGradient(0, -96, 0, -52);
        trg.addColorStop(0, '#b91c1c'); trg.addColorStop(1, '#450a0a');
        ctx.fillStyle = trg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-58, -94); ctx.lineTo(58, -94);
        ctx.lineTo(52, -52); ctx.lineTo(10, -52); ctx.lineTo(0, -64); ctx.lineTo(-10, -52); ctx.lineTo(-52, -52);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Heavy Spiked Championship Belt
        ctx.fillStyle = '#18181b'; ctx.fillRect(-60, -98, 120, 15); ctx.strokeRect(-60, -98, 120, 15);
        const bgold = ctx.createLinearGradient(0, -104, 0, -76);
        bgold.addColorStop(0, '#fef08a'); bgold.addColorStop(0.5, '#eab308'); bgold.addColorStop(1, '#854d0e');
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-30, -99); ctx.lineTo(0, -106); ctx.lineTo(30, -99);
        ctx.lineTo(24, -79); ctx.lineTo(0, -75); ctx.lineTo(-24, -79);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Crimson skull emblem inside belt plate
        ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(0, -90, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(-3.5, -91, 2.2, 0, Math.PI * 2); ctx.arc(3.5, -91, 2.2, 0, Math.PI * 2); ctx.fill();

        // 3. COLOSSAL HUNCHED MONSTER TORSO (Mountainous Trapezius rising high behind head!)
        const tg = ctx.createLinearGradient(-84, -182 + bob, 84, -92);
        tg.addColorStop(0, '#6e3a20'); tg.addColorStop(0.32, '#b9744d'); tg.addColorStop(0.56, '#9c5a37'); tg.addColorStop(1, '#472110');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-88, -162 + bob);
        // Huge beast trapezius mountains towering behind ears!
        ctx.bezierCurveTo(-78, -206 + bob, -32, -214 + bob, 0, -204 + bob);
        ctx.bezierCurveTo(32, -214 + bob, 78, -206 + bob, 88, -162 + bob);
        // Flaring monstrous lats down to waist
        ctx.bezierCurveTo(96, -134 + bob, 74, -108, 56, -94);
        ctx.lineTo(-56, -94);
        ctx.bezierCurveTo(-74, -108, -96, -134 + bob, -88, -162 + bob);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Dark Gorilla Fur Patches on upper shoulders & center sternum!
        ctx.fillStyle = 'rgba(20,14,12,0.58)';
        for (const sd of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(sd * 32, -196 + bob); ctx.lineTo(sd * 74, -174 + bob);
            ctx.lineTo(sd * 82, -148 + bob); ctx.lineTo(sd * 56, -158 + bob);
            ctx.lineTo(sd * 36, -172 + bob); ctx.closePath(); ctx.fill();
        }
        // Harsh Dark-Manga Chiaroscuro Muscle Planes (Sculpted Massive Pecs, Serratus & 6-Pack!)
        ctx.fillStyle = 'rgba(24,8,4,0.44)';
        // Under-pec deep shadow
        ctx.beginPath();
        ctx.moveTo(-64, -132 + bob); ctx.quadraticCurveTo(-30, -118 + bob, -2, -130 + bob);
        ctx.lineTo(-2, -121 + bob); ctx.quadraticCurveTo(-32, -110 + bob, -64, -126 + bob); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(64, -132 + bob); ctx.quadraticCurveTo(30, -118 + bob, 2, -130 + bob);
        ctx.lineTo(2, -121 + bob); ctx.quadraticCurveTo(32, -110 + bob, 64, -126 + bob); ctx.closePath(); ctx.fill();

        // Crisp ink muscle outlines & striated pectoral fibers!
        ctx.strokeStyle = '#1c0b05'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-66, -136 + bob); ctx.quadraticCurveTo(-32, -120 + bob, -2, -133 + bob);
        ctx.moveTo( 66, -136 + bob); ctx.quadraticCurveTo( 32, -120 + bob,  2, -133 + bob);
        ctx.moveTo(0, -162 + bob); ctx.lineTo(0, -96);
        // Sculpted abs
        for (let ay = -118; ay <= -100; ay += 11) {
            ctx.moveTo(-26, ay + bob * 0.5); ctx.quadraticCurveTo(-13, ay + 4 + bob * 0.5, -2, ay + bob * 0.5);
            ctx.moveTo( 26, ay + bob * 0.5); ctx.quadraticCurveTo( 13, ay + 4 + bob * 0.5,  2, ay + bob * 0.5);
        }
        ctx.stroke();

        // Striated pectoral highlight slashes
        ctx.strokeStyle = 'rgba(255,230,200,0.28)'; ctx.lineWidth = 2.2;
        for (const sd of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(sd * 14, -152 + bob); ctx.lineTo(sd * 52, -158 + bob);
            ctx.moveTo(sd * 16, -143 + bob); ctx.lineTo(sd * 58, -147 + bob);
            ctx.stroke();
        }

        // Jagged Battle Scars & Pulsing Enraged Crimson Veins!
        drawScar(ctx, -46, -160 + bob, -10, -128 + bob, 4, '#5c1111');
        drawScar(ctx,  22, -144 + bob,  56, -120 + bob, 3, '#5c1111');
        const vAlpha = enraged ? (0.62 + 0.34 * Math.sin(t * 14)) : 0.42;
        strokePath(ctx, [[-48, -178 + bob], [-36, -168 + bob], [-42, -154 + bob], [-26, -144 + bob]], `rgba(220,38,38,${vAlpha.toFixed(2)})`, 2.2);
        strokePath(ctx, [[ 48, -178 + bob], [ 36, -168 + bob], [ 42, -154 + bob], [ 26, -144 + bob]], `rgba(220,38,38,${vAlpha.toFixed(2)})`, 2.2);

        // Heavy Rusted Steel Chain Draped Across Monstrous Chest!
        const chSway = Math.sin(t * 5) * 3;
        for (let i = 0; i <= 9; i++) {
            const f = i / 9;
            const cx0 = -64 + f * 128;
            const cy0 = -168 + bob + Math.sin(f * Math.PI) * 52 + chSway * Math.sin(f * Math.PI);
            drawChainLink(ctx, cx0, cy0, (f - 0.5) * 1.1 + (i % 2 ? 0.5 : 0));
        }

        // 4. MONSTROUS TORN DEMON-GORILLA WRESTLING MASK HEAD!
        ctx.save();
        ctx.translate(0, -176 + bob);
        if (isHit) ctx.rotate(0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Massive Gorilla Cranium + Torn Leather Mask
        const mg = ctx.createRadialGradient(-8, -14, 6, 0, 0, 44);
        mg.addColorStop(0, '#3f3f46'); mg.addColorStop(0.55, '#18181b'); mg.addColorStop(1, '#050508');
        ctx.fillStyle = mg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-36, -12);
        ctx.bezierCurveTo(-40, -38, -22, -46, 0, -45);
        ctx.bezierCurveTo(22, -46, 40, -38, 36, -12);
        ctx.lineTo(38, 12);
        ctx.bezierCurveTo(32, 34, 18, 40, 0, 40);
        ctx.bezierCurveTo(-18, 40, -32, 34, -38, 12);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Jagged Gold-Iron Crown Mask Crest & Rivets!
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-26, -34); ctx.lineTo(-16, -50); ctx.lineTo(-7, -34);
        ctx.lineTo(0, -54);
        ctx.lineTo(7, -34); ctx.lineTo(16, -50); ctx.lineTo(26, -34);
        ctx.lineTo(18, -18); ctx.lineTo(0, -8); ctx.lineTo(-18, -18);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Gold mask trim stripes
        strokePath(ctx, [[-34, -18], [-12, -10], [-28, 6]], '#facc15', 3.0);
        strokePath(ctx, [[ 34, -18], [ 12, -10], [ 28, 6]], '#facc15', 3.0);

        // Torn Red-Rimmed Eye Slits + Glowing Predatory Demon Eyes!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#991b1b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(sd * 7, -8); ctx.lineTo(sd * 28, -15);
            ctx.lineTo(sd * 25, -2); ctx.lineTo(sd * 9, -1);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            if (isHit) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.ellipse(sd * 17, -7, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
            } else {
                // Blazing red-gold beast eyes with vertical slit pupils!
                const eg = ctx.createRadialGradient(sd * 17, -7, 1, sd * 17, -7, 10);
                eg.addColorStop(0, '#fef08a'); eg.addColorStop(0.45, '#ef4444'); eg.addColorStop(1, 'rgba(239,68,68,0)');
                ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(sd * 17, -7, 10, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(sd * 17, -7, 3.6, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#09090b'; ctx.fillRect(sd * 17 - 0.8, -10, 1.6, 6);
            }
        }

        // Exposed Beast Gorilla Muzzle + Flared Nostrils + Articulated Fanged Roaring Jaw!
        ctx.fillStyle = '#4a2e23'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 15, 25, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Flared nostrils
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.ellipse(-7, 5, 4.2, 2.8, -0.3, 0, Math.PI * 2); ctx.ellipse(7, 5, 4.2, 2.8, 0.3, 0, Math.PI * 2); ctx.fill();

        const jawOpen = (isTel || isAtk) ? 14 : (isHit ? 10 : (5 + Math.max(0, breath) * 3));
        ctx.fillStyle = '#2d060a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-20, 12); ctx.quadraticCurveTo(0, 9, 20, 12);
        ctx.lineTo(17, 17 + jawOpen); ctx.quadraticCurveTo(0, 22 + jawOpen, -17, 17 + jawOpen);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Massive Razor Gorilla Fangs (Top & Bottom!)
        ctx.fillStyle = '#fefce8'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.4;
        // Upper fangs
        [[-15, 12, -11, 24, -7, 12], [7, 12, 11, 24, 15, 12]].forEach(([a,b,c,d,e,f]) => {
            ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.lineTo(e,f); ctx.closePath(); ctx.fill(); ctx.stroke();
        });
        ctx.fillRect(-6, 12, 12, 5.5); ctx.strokeRect(-6, 12, 12, 5.5);
        // Lower fangs
        const by = 17 + jawOpen;
        [[-14, by, -10, by - 10, -6, by], [6, by, 10, by - 10, 14, by]].forEach(([a,b,c,d,e,f]) => {
            ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.lineTo(e,f); ctx.closePath(); ctx.fill(); ctx.stroke();
        });

        // Hot White Rage Steam jetting from nostrils during windup/enrage!
        if (enraged && !isHit) {
            ctx.fillStyle = 'rgba(241,245,249,0.45)';
            for (let s = 0; s < 3; s++) {
                const sp = ((t * 2.6 + s * 0.33) % 1);
                ctx.beginPath(); ctx.arc(-10 - sp * 28, 6 - sp * 14, 3 + sp * 7, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc( 10 + sp * 28, 6 - sp * 14, 3 + sp * 7, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();

        // 5. COLOSSAL ARTICULATED ARMS & SPIKED IRON-STUDDED WRECKING GLOVES!
        let lElb = [-102, -124 + bob], lGlv = [-78, -112 + bob], lSc = 1.0;
        let rElb = [ 102, -124 + bob], rGlv = [ 78, -112 + bob], rSc = 1.0;
        if (isGuard) {
            lElb = [-78, -116]; lGlv = [-26, -158]; lSc = 1.12;
            rElb = [ 78, -116]; rGlv = [ 26, -158]; rSc = 1.12;
        } else if (isHit) {
            lElb = [-116, -138]; lGlv = [-122, -102];
            rElb = [ 116, -138]; rGlv = [ 122, -102];
        } else if (isTel) {
            if (moveKind === 'right_hook') {
                lElb = [-130, -150]; lGlv = [-138, -130]; lSc = 1.18;
            } else if (moveKind === 'left_hook') {
                rElb = [ 130, -150]; rGlv = [ 138, -130]; rSc = 1.18;
            } else if (moveKind === 'wide_smash') {
                // BOTH COLOSSAL FISTS RAISED SKY-HIGH FOR MEGATON DOUBLE HAMMER!!
                lElb = [-110, -184]; lGlv = [-72, -228]; lSc = 1.24;
                rElb = [ 110, -184]; rGlv = [ 72, -228]; rSc = 1.24;
            } else {
                rElb = [96, -98]; rGlv = [58, -74]; rSc = 1.14;
            }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-56, -138]; lGlv = [24, -128]; lSc = 1.38; }
            else if (moveKind === 'left_hook') { rElb = [56, -138]; rGlv = [-24, -128]; rSc = 1.38; }
            else { lElb = [-68, -136]; lGlv = [-22, -126]; lSc = 1.36; rElb = [68, -136]; rGlv = [22, -126]; rSc = 1.36; }
        }

        const drawWreckingGlove = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            // Blood-stained taped wrist & black leather cuff
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-16, 16, 32, 18, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b'; ctx.fillRect(-17, 12, 34, 8); ctx.strokeRect(-17, 12, 34, 8);
            // Massive Crimson-Black Wrecking Leather Glove
            const gg = ctx.createRadialGradient(-8, -10, 4, 0, -4, 34);
            gg.addColorStop(0, '#f87171'); gg.addColorStop(0.45, '#b91c1c'); gg.addColorStop(1, '#3b080c');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-26, 14);
            ctx.bezierCurveTo(-34, -8, -28, -32, 0, -34);
            ctx.bezierCurveTo(28, -32, 32, -10, 26, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Bolted Steel Knuckle Plate + 4 Brass Spikes!
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-22, -24, 44, 15, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            for (let k = -15; k <= 15; k += 10) {
                ctx.beginPath(); ctx.moveTo(k - 3.5, -24); ctx.lineTo(k, -33); ctx.lineTo(k + 3.5, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };

        // Left & Right Massive Muscular Arms + Spiked Wrecking Gloves
        drawArmSegment(ctx, -82, -158 + bob, lElb[0], lElb[1], 22, 18, '#c27b52', '#8f4f2f', '#422010', true);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 18, 15, '#c27b52', '#8f4f2f', '#422010', true);
        drawWreckingGlove(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  82, -158 + bob, rElb[0], rElb[1], 22, 18, '#c27b52', '#8f4f2f', '#422010', true);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 18, 15, '#c27b52', '#8f4f2f', '#422010', true);
        drawWreckingGlove(rGlv[0], rGlv[1], rSc, -1);

        // Crackling rage sparks when telegraphing wide_smash!
        if (isTel && moveKind === 'wide_smash') {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#facc15', t * 3, 14);
        }

        ctx.restore();
    }

    // =========================================================================
    // 2. 第9戦【最終王者】：鉄拳魔神・アイアン・ナックル (DEMON-CYBER BOXING GOD!)
    // =========================================================================
    function drawIronKnuckleBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';
        const overdrive = hpRatio < 0.55 || isTel || isAtk;

        const sc = targetH / 222;
        const breath = Math.sin(t * (overdrive ? 6.5 : 4.0));
        const bob = isHit ? 0 : breath * 3.0;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. Terrifying Black-Crimson Demon Aura + Jagged Crimson Lightning!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -130, 16, 0, -130, 148);
            ag.addColorStop(0, overdrive ? 'rgba(239,68,68,0.48)' : 'rgba(185,28,28,0.32)');
            ag.addColorStop(0.50, 'rgba(30,6,18,0.30)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -126, 144, 132, 0, 0, Math.PI * 2); ctx.fill();

            if (overdrive) {
                drawLightningArc(ctx, -96, -182 + bob, -64, -92, '#ef4444', t * 4.5, 11);
                drawLightningArc(ctx,  96, -182 + bob,  64, -92, '#f97316', t * 5.2 + 2, 11);
            }
        }

        // 1. Athletic Heavyweight Legs & Obsidian-Gold Champion Trunks
        for (const lx of [-26, 26]) {
            const lg = ctx.createLinearGradient(lx - 18, -56, lx + 18, -56);
            lg.addColorStop(0, '#6e4229'); lg.addColorStop(0.45, '#be845d'); lg.addColorStop(1, '#3e2012');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.roundRect(lx - 17, -64, 34, 62, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.roundRect(lx - 19, -24, 38, 24, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 18, -24, 36, 4);
        }

        ctx.fillStyle = '#0f111a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-50, -96); ctx.lineTo(50, -96);
        ctx.lineTo(44, -50); ctx.lineTo(8, -50); ctx.lineTo(0, -62); ctx.lineTo(-8, -50); ctx.lineTo(-44, -50);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Crimson & Gold Undisputed Champion Belt
        const bgold = ctx.createLinearGradient(0, -104, 0, -78);
        bgold.addColorStop(0, '#fef9c3'); bgold.addColorStop(0.5, '#f59e0b'); bgold.addColorStop(1, '#78350f');
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.fillRect(-52, -99, 104, 13); ctx.strokeRect(-52, -99, 104, 13);
        ctx.beginPath(); ctx.moveTo(-24, -103); ctx.lineTo(0, -108); ctx.lineTo(24, -103); ctx.lineTo(18, -80); ctx.lineTo(0, -76); ctx.lineTo(-18, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, -92, 6.5, 0, Math.PI * 2); ctx.fill();

        // 2. GROTESQUELY SHREDDED DEMON-BOXER TORSO (Hyper-Striated Anatomy + Dermal Iron Bolts!)
        const tg = ctx.createLinearGradient(-74, -172 + bob, 74, -94);
        tg.addColorStop(0, '#5e3420'); tg.addColorStop(0.32, '#d1936c'); tg.addColorStop(0.54, '#b87650'); tg.addColorStop(1, '#3d1c10');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-76, -162 + bob);
        // Razor-sharp towering trapezius hood + thick corded neck
        ctx.lineTo(-42, -186 + bob); ctx.lineTo(-18, -196 + bob);
        ctx.lineTo( 18, -196 + bob); ctx.lineTo( 42, -186 + bob);
        ctx.lineTo( 76, -162 + bob);
        ctx.bezierCurveTo(78, -134 + bob, 60, -110, 48, -96);
        ctx.lineTo(-48, -96);
        ctx.bezierCurveTo(-60, -110, -78, -134 + bob, -76, -162 + bob);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Dramatic Pitch-Black Chiaroscuro Shadow Planes & Striated Pec/Ab Definition!
        ctx.fillStyle = 'rgba(12,6,10,0.46)';
        ctx.beginPath();
        ctx.moveTo(-58, -136 + bob); ctx.quadraticCurveTo(-28, -122 + bob, -2, -134 + bob);
        ctx.lineTo(-2, -124 + bob); ctx.quadraticCurveTo(-28, -114 + bob, -58, -128 + bob); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(58, -136 + bob); ctx.quadraticCurveTo(28, -122 + bob, 2, -134 + bob);
        ctx.lineTo(2, -124 + bob); ctx.quadraticCurveTo(28, -114 + bob, 58, -128 + bob); ctx.closePath(); ctx.fill();

        ctx.strokeStyle = '#180906'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath();
        // Neck sternocleidomastoid cords!
        ctx.moveTo(-14, -188 + bob); ctx.lineTo(-4, -162 + bob);
        ctx.moveTo( 14, -188 + bob); ctx.lineTo( 4, -162 + bob);
        // Sculpted pecs & 8-pack abs
        ctx.moveTo(-60, -140 + bob); ctx.quadraticCurveTo(-28, -124 + bob, -2, -136 + bob);
        ctx.moveTo( 60, -140 + bob); ctx.quadraticCurveTo( 28, -124 + bob,  2, -136 + bob);
        ctx.moveTo(0, -164 + bob); ctx.lineTo(0, -98);
        for (let ay = -122; ay <= -100; ay += 10) {
            ctx.moveTo(-22, ay + bob * 0.4); ctx.quadraticCurveTo(-11, ay + 4 + bob * 0.4, -2, ay + bob * 0.4);
            ctx.moveTo( 22, ay + bob * 0.4); ctx.quadraticCurveTo( 11, ay + 4 + bob * 0.4,  2, ay + bob * 0.4);
        }
        // Serratus rib striations
        for (let sy = -128; sy <= -108; sy += 9) {
            ctx.moveTo(-48, sy + bob * 0.4); ctx.lineTo(-32, sy + 4 + bob * 0.4);
            ctx.moveTo( 48, sy + bob * 0.4); ctx.lineTo( 32, sy + 4 + bob * 0.4);
        }
        ctx.stroke();

        // Cyber-Bolted Gunmetal Collarbone Dermal Armor Plates!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sd * 16, -166 + bob); ctx.lineTo(sd * 56, -172 + bob);
            ctx.lineTo(sd * 62, -158 + bob); ctx.lineTo(sd * 22, -156 + bob);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Steel rivets + glowing furnace vents!
            ctx.fillStyle = overdrive ? '#ef4444' : '#94a3b8';
            ctx.beginPath(); ctx.arc(sd * 28, -162 + bob, 2.5, 0, Math.PI * 2); ctx.arc(sd * 48, -164 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
        }

        // Massive Diagonal Stitched Battle Scar + Glowing Overheated Crimson Veins!
        drawScar(ctx, -40, -158 + bob, 28, -108 + bob, 6, '#7f1d1d');
        const vPulse = overdrive ? (0.68 + 0.32 * Math.sin(t * 16)) : 0.38;
        strokePath(ctx, [[-44, -174 + bob], [-30, -156 + bob], [-42, -138 + bob], [-20, -124 + bob]], `rgba(239,68,68,${vPulse.toFixed(2)})`, 2.2);
        strokePath(ctx, [[ 44, -174 + bob], [ 30, -156 + bob], [ 42, -138 + bob], [ 20, -124 + bob]], `rgba(239,68,68,${vPulse.toFixed(2)})`, 2.2);

        // 3. TERRIFYING DEMON-BOXER HEAD (Half-Steel Cyber Jawplate + Blazing Crimson Monster Eyes!)
        ctx.save();
        ctx.translate(0, -196 + bob);
        if (isHit) ctx.rotate(-0.26);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Wild Swept-Back Obsidian Demon Hair Silhouette (behind head)
        const hairWave = Math.sin(t * 8) * 3;
        ctx.fillStyle = '#090a12'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-28, -10);
        ctx.lineTo(-38 - hairWave, -32); ctx.lineTo(-22, -26);
        ctx.lineTo(-24 - hairWave * 0.6, -48); ctx.lineTo(-8, -34);
        ctx.lineTo(0, -56 + hairWave * 0.4); ctx.lineTo(10, -34);
        ctx.lineTo(26 + hairWave * 0.6, -48); ctx.lineTo(22, -26);
        ctx.lineTo(38 + hairWave, -32); ctx.lineTo(28, -10);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Sharp Angular Gaunt Heavyweight Face
        const fg = ctx.createLinearGradient(0, -28, 0, 28);
        fg.addColorStop(0, '#c88c66'); fg.addColorStop(0.55, '#a86b47'); fg.addColorStop(1, '#5e3420');
        ctx.fillStyle = fg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-24, -18); ctx.quadraticCurveTo(0, -30, 24, -18);
        ctx.lineTo(25, 4); ctx.lineTo(16, 24); ctx.lineTo(0, 30); ctx.lineTo(-16, 24); ctx.lineTo(-25, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Pitch-Black Brow Shadow Plane (Classic Baki/Ippo terrifying monster stare!)
        ctx.fillStyle = 'rgba(6,4,10,0.82)';
        ctx.beginPath();
        ctx.moveTo(-24, -14); ctx.lineTo(24, -14);
        ctx.lineTo(22, 0); ctx.lineTo(0, 3); ctx.lineTo(-22, 0);
        ctx.closePath(); ctx.fill();

        // Riveted Gunmetal Steel Cybernetic Brow-Guard & Half-Jaw Mask (Right side of face!)
        const smg = ctx.createLinearGradient(2, -16, 26, 26);
        smg.addColorStop(0, '#94a3b8'); smg.addColorStop(0.5, '#475569'); smg.addColorStop(1, '#1e293b');
        ctx.fillStyle = smg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
        // Bolted temple/cheek guard
        ctx.beginPath();
        ctx.moveTo(6, 4); ctx.lineTo(25, 2); ctx.lineTo(17, 24); ctx.lineTo(2, 28); ctx.lineTo(2, 16);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Bolted steel brow clamp over right eye scar
        ctx.beginPath();
        ctx.moveTo(4, -22); ctx.lineTo(24, -18); ctx.lineTo(23, -10); ctx.lineTo(4, -12);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Deep Vertical Eye Scar
        drawScar(ctx, 13, -18, 10, 12, 2, '#991b1b');

        // Piercing Blazing Crimson "MONSTER EYES" + Light Flare Streaks!
        for (const sd of [-1, 1]) {
            const ex = sd * 11, ey = -5;
            if (isHit) {
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 4.2, 0, Math.PI * 2); ctx.fill();
            } else {
                const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 12);
                eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.32, '#ef4444'); eg.addColorStop(1, 'rgba(239,68,68,0)');
                ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 12, 0, Math.PI * 2); ctx.fill();
                // Sharp horizontal anime monster eye glare!
                ctx.strokeStyle = overdrive ? '#fef08a' : '#fca5a5'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(ex - 10, ey); ctx.lineTo(ex + 10, ey); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Sadistic Snarling Grin / Roaring Fanged Jaw!
        const mouthH = (isTel || isAtk) ? 10 : (isHit ? 8 : 5);
        ctx.fillStyle = '#1f0509'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-14, 12); ctx.quadraticCurveTo(0, 8, 12, 12);
        ctx.lineTo(10, 14 + mouthH); ctx.quadraticCurveTo(0, 16 + mouthH, -12, 14 + mouthH);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Gritted white teeth slashes
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-10, 11.5, 20, 3.6);
        if (mouthH >= 8) ctx.fillRect(-9, 11 + mouthH, 18, 3.0);
        ctx.restore();

        // 4. ARTICULATED MUSCULAR ARMS + HYDRAULIC MOLTEN-STEEL "IRON KNUCKLES"!
        let lElb = [-94, -126 + bob], lGlv = [-68, -124 + bob], lSc = 1.0;
        let rElb = [ 94, -126 + bob], rGlv = [ 68, -124 + bob], rSc = 1.0;
        if (isGuard) {
            lElb = [-72, -122]; lGlv = [-22, -166]; lSc = 1.12;
            rElb = [ 72, -122]; rGlv = [ 22, -166]; rSc = 1.12;
        } else if (isHit) {
            lElb = [-108, -138]; lGlv = [-116, -104];
            rElb = [ 108, -138]; rGlv = [ 116, -104];
        } else if (isTel) {
            if (moveKind === 'right_hook') {
                lElb = [-124, -154]; lGlv = [-132, -136]; lSc = 1.18;
            } else if (moveKind === 'left_hook') {
                rElb = [ 124, -154]; rGlv = [ 132, -136]; rSc = 1.18;
            } else if (moveKind === 'wide_smash') {
                // SUPERHEATED IRON METEOR WIDE CHARGE!!
                lElb = [-118, -168]; lGlv = [-104, -206]; lSc = 1.24;
                rElb = [ 118, -168]; rGlv = [ 104, -206]; rSc = 1.24;
            } else {
                rElb = [92, -106]; rGlv = [52, -88]; rSc = 1.16;
            }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-48, -142]; lGlv = [24, -138]; lSc = 1.38; }
            else if (moveKind === 'left_hook') { rElb = [48, -142]; rGlv = [-24, -138]; rSc = 1.38; }
            else { lElb = [-58, -140]; lGlv = [-18, -134]; lSc = 1.36; rElb = [58, -140]; rGlv = [18, -134]; rSc = 1.36; }
        }

        const drawIronKnuckleGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const superHot = (isTel && moveKind === 'wide_smash') || isAtk;

            // Molten heat aura around Iron Knuckle!
            if (overdrive || superHot) {
                const hg = ctx.createRadialGradient(0, -8, 6, 0, -8, superHot ? 52 : 36);
                hg.addColorStop(0, superHot ? 'rgba(254,240,138,0.85)' : 'rgba(239,68,68,0.50)');
                hg.addColorStop(0.55, 'rgba(239,68,68,0.28)');
                hg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -8, superHot ? 52 : 36, 0, Math.PI * 2); ctx.fill();
            }

            // Heavy Hydraulic Steel Forearm Brace
            const brg = ctx.createLinearGradient(-16, 10, 16, 10);
            brg.addColorStop(0, '#94a3b8'); brg.addColorStop(0.5, '#334155'); brg.addColorStop(1, '#0f172a');
            ctx.fillStyle = brg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-16, 12, 32, 22, 5); ctx.fill(); ctx.stroke();
            // Glowing hydraulic piston tube!
            ctx.fillStyle = superHot ? '#fef08a' : '#ef4444';
            ctx.fillRect(-4, 15, 8, 16);

            // Armored Titanium-Steel Boxing Gauntlet Shell!
            const gg = ctx.createLinearGradient(-24, -30, 24, 14);
            gg.addColorStop(0, '#e2e8f0'); gg.addColorStop(0.32, '#64748b'); gg.addColorStop(0.68, '#7f1d1d'); gg.addColorStop(1, '#1e1b2e');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-24, 14);
            ctx.lineTo(-29, -14); ctx.lineTo(-16, -32); ctx.lineTo(16, -32); ctx.lineTo(28, -14);
            ctx.lineTo(24, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 4 Molten-Red Heated Steel Knuckle Plates!
            for (let k = -15; k <= 15; k += 10) {
                ctx.fillStyle = superHot ? '#fef08a' : '#ef4444';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(k - 4.2, -30, 8.4, 12, 2); ctx.fill(); ctx.stroke();
            }
            // Diagonal metallic gleam across gauntlet armor
            ctx.strokeStyle = 'rgba(255,255,255,0.52)'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(16, -16); ctx.stroke();
            ctx.restore();
        };

        drawArmSegment(ctx, -74, -158 + bob, lElb[0], lElb[1], 19, 16, '#d99e78', '#a66844', '#4d2815', false);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 16, 13, '#d99e78', '#a66844', '#4d2815', false);
        drawIronKnuckleGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  74, -158 + bob, rElb[0], rElb[1], 19, 16, '#d99e78', '#a66844', '#4d2815', false);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 16, 13, '#d99e78', '#a66844', '#4d2815', false);
        drawIronKnuckleGauntlet(rGlv[0], rGlv[1], rSc, -1);

        if (isTel && moveKind === 'wide_smash') {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#ef4444', t * 6, 16);
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#fef08a', t * 9 + 1, 10);
        }

        ctx.restore();
    }

    // =========================================================================
    // 2.5 第10戦【隠しボス】：禁忌の処刑人・覇王デモンフィスト (4-ARMED ABYSSAL DEMON!)
    //     Obsidian cracked skin glowing with magma veins, 2 curved demon horns,
    //     4 blazing eyes, 2 chained spectral rear demon arms + 2 colossal
    //     volcanic abyssal gauntlets crackling with violet-crimson lightning!
    // =========================================================================
    function drawDemonFistBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';
        const wrath = hpRatio < 0.60 || isTel || isAtk;

        const sc = targetH / 226;
        const breath = Math.sin(t * (wrath ? 7.0 : 4.2));
        const bob = isHit ? 0 : breath * 3.5;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. Abyssal Violet-Crimson Hellfire Vortex Aura + Twin Crackling Lightning Bolts!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -130, 18, 0, -130, 162);
            ag.addColorStop(0, wrath ? 'rgba(217,70,239,0.52)' : 'rgba(162,28,175,0.34)');
            ag.addColorStop(0.45, 'rgba(220,38,38,0.28)');
            ag.addColorStop(0.80, 'rgba(15,4,24,0.25)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -126, 158, 142, 0, 0, Math.PI * 2); ctx.fill();

            drawLightningArc(ctx, -118, -206 + bob, -76, -98, '#e879f9', t * 5.2, 14);
            drawLightningArc(ctx,  118, -206 + bob,  76, -98, '#ef4444', t * 6.0 + 1.5, 14);
        }

        // 0.5 TWO MASSIVE CHAINED SPECTRAL DEMON ARMS LOOMING BEHIND SHOULDERS (4-ARM MONSTER!)
        if (state !== 'down') {
            const spFloat = Math.sin(t * 4.8) * 9;
            for (const sd of [-1, 1]) {
                ctx.save();
                ctx.globalAlpha = wrath ? 0.86 : 0.68;
                const sx = sd * 62, sy = -168 + bob;
                const ex = sd * 124, ey = -208 + bob + spFloat * sd;
                const fx = sd * 136, fy = -148 + bob - spFloat * sd;
                // Spectral crimson-violet arm segments
                drawArmSegment(ctx, sx, sy, ex, ey, 20, 16, '#c026d3', '#581c87', '#1e052b', true);
                drawArmSegment(ctx, ex, ey, fx, fy, 16, 13, '#e879f9', '#701a75', '#1e052b', true);
                // Spectral clawed fist
                const sg = ctx.createRadialGradient(fx, fy, 3, fx, fy, 26);
                sg.addColorStop(0, '#fef08a'); sg.addColorStop(0.45, '#d946ef'); sg.addColorStop(1, '#3b0764');
                ctx.fillStyle = sg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.arc(fx, fy, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Sharp spectral claws
                ctx.fillStyle = '#fef9c3';
                for (let c = -1; c <= 1; c++) {
                    ctx.beginPath();
                    ctx.moveTo(fx + c * 7 - 2, fy + 16);
                    ctx.lineTo(fx + c * 9, fy + 30);
                    ctx.lineTo(fx + c * 7 + 2, fy + 16);
                    ctx.closePath(); ctx.fill();
                }
                ctx.restore();
                // Broken iron chains dangling from spectral wrists!
                drawChainLink(ctx, fx - sd * 12, fy + 16, 0.4 * sd);
                drawChainLink(ctx, fx - sd * 18, fy + 26, -0.3 * sd);
            }
        }

        // 1. Obsidian Demon Legs & Jagged Bone-Plated Greaves
        for (const lx of [-29, 29]) {
            const lg = ctx.createLinearGradient(lx - 20, -64, lx + 20, -64);
            lg.addColorStop(0, '#1e1b2e'); lg.addColorStop(0.48, '#3b2b4a'); lg.addColorStop(1, '#09070f');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.roundRect(lx - 20, -68, 40, 66, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#180c1f'; ctx.beginPath(); ctx.roundRect(lx - 22, -26, 44, 26, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e879f9'; ctx.fillRect(lx - 21, -26, 42, 4);
        }

        // 2. Tattered Abyssal Loin-Trunks & Demon Skull Belt
        const trg = ctx.createLinearGradient(0, -96, 0, -48);
        trg.addColorStop(0, '#3b0764'); trg.addColorStop(1, '#0f0318');
        ctx.fillStyle = trg; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-56, -96); ctx.lineTo(56, -96);
        ctx.lineTo(50, -48); ctx.lineTo(12, -52); ctx.lineTo(0, -64); ctx.lineTo(-12, -52); ctx.lineTo(-50, -48);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Demon Skull Crown Belt Buckle
        ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
        ctx.fillRect(-58, -100, 116, 15); ctx.strokeRect(-58, -100, 116, 15);
        const sbg = ctx.createLinearGradient(0, -106, 0, -76);
        sbg.addColorStop(0, '#f5d0fe'); sbg.addColorStop(0.5, '#c026d3'); sbg.addColorStop(1, '#4a044e');
        ctx.fillStyle = sbg;
        ctx.beginPath();
        ctx.moveTo(-28, -102); ctx.lineTo(0, -110); ctx.lineTo(28, -102);
        ctx.lineTo(22, -78); ctx.lineTo(0, -74); ctx.lineTo(-22, -78);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(-6, -92, 3.2, 0, Math.PI * 2); ctx.arc(6, -92, 3.2, 0, Math.PI * 2); ctx.fill();

        // 3. COLOSSAL OBSIDIAN-MAGMA MONSTER TORSO (Cracked Volcanic Skin!)
        const tg = ctx.createLinearGradient(-86, -182 + bob, 86, -94);
        tg.addColorStop(0, '#130c1c'); tg.addColorStop(0.32, '#3d284d'); tg.addColorStop(0.55, '#2b1938'); tg.addColorStop(1, '#09050e');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-88, -162 + bob);
        ctx.bezierCurveTo(-76, -206 + bob, -30, -214 + bob, 0, -204 + bob);
        ctx.bezierCurveTo(30, -214 + bob, 76, -206 + bob, 88, -162 + bob);
        ctx.bezierCurveTo(92, -132 + bob, 72, -108, 54, -96);
        ctx.lineTo(-54, -96);
        ctx.bezierCurveTo(-72, -108, -92, -132 + bob, -88, -162 + bob);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Glowing Molten Magma Core Cracks across Chest & 8-Pack Abs!
        const mPulse = 0.65 + 0.35 * Math.sin(t * 11);
        const magmaCol = `rgba(249,115,22,${mPulse.toFixed(2)})`;
        const coreCol  = `rgba(254,240,138,${(mPulse * 0.92).toFixed(2)})`;
        // Center molten chest fissure (like a demon furnace!)
        const cg = ctx.createRadialGradient(0, -142 + bob, 3, 0, -142 + bob, 34);
        cg.addColorStop(0, '#fef08a'); cg.addColorStop(0.38, '#ef4444'); cg.addColorStop(0.75, 'rgba(192,38,211,0.35)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -142 + bob, 34, 0, Math.PI * 2); ctx.fill();

        const fissures = [
            [[0, -162 + bob], [-16, -144 + bob], [-42, -152 + bob], [-68, -138 + bob]],
            [[0, -162 + bob], [ 16, -144 + bob], [ 42, -152 + bob], [ 68, -138 + bob]],
            [[0, -142 + bob], [-10, -124 + bob], [-36, -118 + bob]],
            [[0, -142 + bob], [ 10, -124 + bob], [ 36, -118 + bob]],
            [[0, -142 + bob], [0, -100]]
        ];
        fissures.forEach((pts) => {
            strokePath(ctx, pts, magmaCol, 4.4);
            strokePath(ctx, pts, coreCol, 1.8);
        });

        // Sculpted obsidian pec & ab shadows
        ctx.strokeStyle = '#050308'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-66, -136 + bob); ctx.quadraticCurveTo(-32, -120 + bob, -4, -134 + bob);
        ctx.moveTo( 66, -136 + bob); ctx.quadraticCurveTo( 32, -120 + bob,  4, -134 + bob);
        ctx.stroke();

        // Jagged Spiked Bone/Obsidian Shoulder Pauldrons!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#1e1b2e'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sd * 48, -184 + bob); ctx.lineTo(sd * 96, -198 + bob);
            ctx.lineTo(sd * 86, -164 + bob); ctx.lineTo(sd * 56, -162 + bob);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // 4. TERRIFYING DUAL-HORNED, FOUR-EYED ABYSSAL DEMON HEAD!
        ctx.save();
        ctx.translate(0, -192 + bob);
        if (isHit) ctx.rotate(0.26);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.15 : (moveKind === 'left_hook' ? 0.15 : 0));

        // Sweeping Twin Curved Obsidian-Crimson Demon Horns!
        for (const sd of [-1, 1]) {
            const hg = ctx.createLinearGradient(sd * 16, -24, sd * 56, -74);
            hg.addColorStop(0, '#18181b'); hg.addColorStop(0.55, '#991b1b'); hg.addColorStop(1, '#fef08a');
            ctx.fillStyle = hg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sd * 14, -26);
            ctx.bezierCurveTo(sd * 38, -42, sd * 60, -56, sd * 46, -78);
            ctx.bezierCurveTo(sd * 44, -58, sd * 24, -44, sd * 6, -34);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // Angular Demonic Skull-Face
        const fg = ctx.createLinearGradient(0, -32, 0, 32);
        fg.addColorStop(0, '#3b244a'); fg.addColorStop(0.55, '#1e102b'); fg.addColorStop(1, '#08040d');
        ctx.fillStyle = fg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-28, -18); ctx.quadraticCurveTo(0, -36, 28, -18);
        ctx.lineTo(30, 6); ctx.lineTo(18, 28); ctx.lineTo(0, 35); ctx.lineTo(-18, 28); ctx.lineTo(-30, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Forehead Magma Crown Rune
        strokePath(ctx, [[-8, -24], [0, -14], [8, -24]], '#facc15', 2.4);

        // FOUR BLAZING DEMON EYES (2 Primary Golden-Crimson + 2 Upper Violet-Red!)
        for (const sd of [-1, 1]) {
            const drawEye = (ex, ey, rad, col) => {
                if (isHit) {
                    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, rad * 0.9, 0, Math.PI * 2); ctx.fill();
                    return;
                }
                const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, rad * 2.4);
                eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.35, col); eg.addColorStop(1, 'rgba(239,68,68,0)');
                ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, rad * 2.4, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = col; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(ex - rad * 2.2, ey); ctx.lineTo(ex + rad * 2.2, ey); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, rad * 0.55, 0, Math.PI * 2); ctx.fill();
            };
            drawEye(sd * 13, -4, 4.5, '#ef4444');   // Primary fierce eye
            drawEye(sd * 17, -14, 3.0, '#facc15');  // Secondary upper demon eye!
        }

        // Split Hellfire Roaring Jaw with Jagged Obsidian Fangs!
        const jawH = (isTel || isAtk) ? 14 : (isHit ? 10 : 6);
        ctx.fillStyle = '#3b040c'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, 12); ctx.quadraticCurveTo(0, 8, 18, 12);
        ctx.lineTo(15, 16 + jawH); ctx.quadraticCurveTo(0, 22 + jawH, -15, 16 + jawH);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Glowing magma glow inside roaring mouth
        ctx.fillStyle = 'rgba(250,204,21,0.55)';
        ctx.beginPath(); ctx.ellipse(0, 15 + jawH * 0.4, 10, 4 + jawH * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        // Razor fangs
        ctx.fillStyle = '#fefce8'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.2;
        for (let k = -12; k <= 12; k += 6) {
            ctx.beginPath(); ctx.moveTo(k - 2.5, 12); ctx.lineTo(k, 21); ctx.lineTo(k + 2.5, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();

        // 5. COLOSSAL VOLCANIC-ABYSSAL GAUNTLETS ("DEMON FISTS"!)
        let lElb = [-102, -124 + bob], lGlv = [-74, -118 + bob], lSc = 1.04;
        let rElb = [ 102, -124 + bob], rGlv = [ 74, -118 + bob], rSc = 1.04;
        if (isGuard) {
            lElb = [-76, -118]; lGlv = [-24, -162]; lSc = 1.14;
            rElb = [ 76, -118]; rGlv = [ 24, -162]; rSc = 1.14;
        } else if (isHit) {
            lElb = [-116, -138]; lGlv = [-124, -102];
            rElb = [ 116, -138]; rGlv = [ 124, -102];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-132, -154]; lGlv = [-142, -132]; lSc = 1.22; }
            else if (moveKind === 'left_hook') { rElb = [132, -154]; rGlv = [142, -132]; rSc = 1.22; }
            else if (moveKind === 'wide_smash') {
                lElb = [-122, -176]; lGlv = [-98, -222]; lSc = 1.28;
                rElb = [ 122, -176]; rGlv = [ 98, -222]; rSc = 1.28;
            } else {
                rElb = [96, -104]; rGlv = [54, -84]; rSc = 1.18;
            }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -134]; lSc = 1.42; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -134]; rSc = 1.42; }
            else { lElb = [-60, -138]; lGlv = [-18, -132]; lSc = 1.40; rElb = [60, -138]; rGlv = [18, -132]; rSc = 1.40; }
        }

        const drawAbyssDemonFist = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const superHot = (isTel && moveKind === 'wide_smash') || isAtk;

            // Blazing Violet-Magma Hellfire Glow!
            const hg = ctx.createRadialGradient(0, -6, 6, 0, -6, superHot ? 58 : 40);
            hg.addColorStop(0, superHot ? 'rgba(254,240,138,0.92)' : 'rgba(232,121,249,0.58)');
            hg.addColorStop(0.50, 'rgba(239,68,68,0.34)');
            hg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -6, superHot ? 58 : 40, 0, Math.PI * 2); ctx.fill();

            // Chained Cursed Forearm Shackle
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-18, 12, 36, 20, 5); ctx.fill(); ctx.stroke();

            // Cracked Obsidian-Magma Monster Fist Shell
            const gg = ctx.createRadialGradient(-8, -10, 4, 0, -4, 36);
            gg.addColorStop(0, '#581c87'); gg.addColorStop(0.45, '#1e102b'); gg.addColorStop(1, '#050208');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-27, 14);
            ctx.lineTo(-32, -14); ctx.lineTo(-18, -35); ctx.lineTo(18, -35); ctx.lineTo(32, -14);
            ctx.lineTo(27, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Magma Fissure Veins & 4 Molten Horn-Spikes on Knuckles!
            strokePath(ctx, [[-18, 4], [-6, -12], [14, -4]], superHot ? '#fef08a' : '#f97316', 2.8);
            strokePath(ctx, [[12, 8], [2, -14], [-14, -22]], '#e879f9', 2.0);
            for (let k = -15; k <= 15; k += 10) {
                ctx.fillStyle = superHot ? '#fef08a' : '#ef4444';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(k - 4, -32); ctx.lineTo(k, -43); ctx.lineTo(k + 4, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };

        drawArmSegment(ctx, -80, -158 + bob, lElb[0], lElb[1], 22, 18, '#4c2c63', '#271338', '#09050f', true);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 18, 15, '#4c2c63', '#271338', '#09050f', true);
        drawAbyssDemonFist(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  80, -158 + bob, rElb[0], rElb[1], 22, 18, '#4c2c63', '#271338', '#09050f', true);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 18, 15, '#4c2c63', '#271338', '#09050f', true);
        drawAbyssDemonFist(rGlv[0], rGlv[1], rSc, -1);

        if (isTel && moveKind === 'wide_smash') {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#e879f9', t * 7, 18);
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#fef08a', t * 11 + 2, 12);
        }

        ctx.restore();
    }

    // =========================================================================
    // 2.6 第11戦【新ボス①】：冥獄死神・グラビティ・リーパー (ABYSSAL GRAVITY WRAITH!)
    // =========================================================================
    function drawReaperBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const skillActive = !!(opts && opts.skillActive);
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';

        const sc = targetH / 226;
        const hover = isHit ? 0 : Math.sin(t * 4.5) * 6.5;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. Swirling Dark Gravity Vortex Rings behind Reaper!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -128, 16, 0, -128, 158);
            ag.addColorStop(0, skillActive ? 'rgba(168,85,247,0.52)' : 'rgba(16,185,129,0.34)');
            ag.addColorStop(0.55, 'rgba(30,10,56,0.32)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -128, 154, 138, 0, 0, Math.PI * 2); ctx.fill();

            ctx.save();
            ctx.translate(0, -132 + hover);
            ctx.strokeStyle = skillActive ? 'rgba(192,132,252,0.55)' : 'rgba(52,211,153,0.32)';
            ctx.lineWidth = skillActive ? 3.2 : 2.0;
            for (let ri = 0; ri < 2; ri++) {
                ctx.save();
                ctx.rotate(t * (ri === 0 ? 1.8 : -2.4) * (skillActive ? 2.2 : 1.0));
                ctx.beginPath();
                ctx.ellipse(0, 0, 96 + ri * 24, 34 + ri * 10, ri * 0.7, 0, Math.PI * 1.6);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        }

        // 1. Tattered Shadow Reaper Cloak & Spectral Floating Lower Tail
        const sway = Math.sin(t * 5.2) * 8;
        const clg = ctx.createLinearGradient(0, -190 + hover, 0, 0);
        clg.addColorStop(0, '#0f172a'); clg.addColorStop(0.55, '#1e1033'); clg.addColorStop(1, '#04020a');
        ctx.fillStyle = clg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-76, -166 + hover);
        ctx.quadraticCurveTo(0, -210 + hover, 76, -166 + hover);
        ctx.lineTo(94 + sway * 0.5, -18);
        ctx.lineTo(64 + sway, -36); ctx.lineTo(42 + sway * 0.4, -4);
        ctx.lineTo(14 + sway * 0.8, -28); ctx.lineTo(-10 - sway * 0.4, -2);
        ctx.lineTo(-38 - sway * 0.8, -30); ctx.lineTo(-68 - sway, -6);
        ctx.lineTo(-92 - sway * 0.5, -24);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 2. Exposed Bone-Plated Skeletal Torso & Glowing Emerald-Violet Soul Furnace Core!
        const btg = ctx.createLinearGradient(-56, -166 + hover, 56, -78 + hover);
        btg.addColorStop(0, '#18181b'); btg.addColorStop(0.5, '#2e1065'); btg.addColorStop(1, '#09090b');
        ctx.fillStyle = btg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-66, -158 + hover); ctx.lineTo(66, -158 + hover);
        ctx.lineTo(44, -76 + hover); ctx.lineTo(-44, -76 + hover);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Glowing Soul-Core inside ribcage!
        const sPulse = 0.72 + 0.28 * Math.sin(t * 10);
        const cg = ctx.createRadialGradient(0, -124 + hover, 3, 0, -124 + hover, 34);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.32, skillActive ? '#c084fc' : '#34d399');
        cg.addColorStop(0.75, 'rgba(88,28,135,0.45)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -124 + hover, 34 * sPulse, 0, Math.PI * 2); ctx.fill();

        // Sharp Ivory Ribcage Bars curving across chest
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        for (let ri = 0; ri < 4; ri++) {
            const ry = -148 + ri * 14 + hover;
            const rw = 46 - ri * 6;
            ctx.beginPath();
            ctx.moveTo(-rw, ry - 4); ctx.quadraticCurveTo(-rw * 0.5, ry + 7, -8, ry + 2);
            ctx.moveTo( rw, ry - 4); ctx.quadraticCurveTo( rw * 0.5, ry + 7,  8, ry + 2);
            ctx.stroke();
        }
        // Central sternum spine bone
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -156 + hover); ctx.lineTo(0, -82 + hover); ctx.stroke();

        // Heavy Cursed Iron Chains & Spiked Shoulder Mantle!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(sd * 36, -172 + hover); ctx.lineTo(sd * 90, -184 + hover);
            ctx.lineTo(sd * 80, -148 + hover); ctx.lineTo(sd * 48, -150 + hover);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        for (let i = 0; i <= 7; i++) {
            const f = i / 7;
            drawChainLink(ctx, -56 + f * 112, -156 + hover + Math.sin(f * Math.PI) * 34, (f - 0.5) * 0.9);
        }

        // 3. SHADOWED REAPER HOOD & GRINNING SPECTRAL SKULL HEAD!
        ctx.save();
        ctx.translate(0, -188 + hover);
        if (isHit) ctx.rotate(0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Pointed Deep Reaper Hood
        ctx.fillStyle = '#090712'; ctx.strokeStyle = skillActive ? '#c084fc' : '#10b981'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-42, 16);
        ctx.bezierCurveTo(-48, -28, -22, -54, 0, -58);
        ctx.bezierCurveTo(22, -54, 48, -28, 42, 16);
        ctx.quadraticCurveTo(0, 28, -42, 16);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Ivory Demon Skull inside pitch-black hood void!
        const skg = ctx.createLinearGradient(0, -32, 0, 24);
        skg.addColorStop(0, '#f8fafc'); skg.addColorStop(0.65, '#cbd5e1'); skg.addColorStop(1, '#64748b');
        ctx.fillStyle = skg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, -10, 23, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Cheekbones & grinning jaw
        const jawDrop = (isTel || isAtk) ? 10 : 3;
        ctx.beginPath();
        ctx.moveTo(-16, 4); ctx.lineTo(-13, 18 + jawDrop); ctx.lineTo(13, 18 + jawDrop); ctx.lineTo(16, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Dark hollow eye sockets with piercing soul-fire pinpoints!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#05040a';
            ctx.beginPath(); ctx.ellipse(sd * 10, -8, 7.5, 6.2, sd * 0.22, 0, Math.PI * 2); ctx.fill();
            const eyeCol = skillActive ? '#e879f9' : '#34d399';
            if (!isHit) {
                const eg = ctx.createRadialGradient(sd * 10, -8, 1, sd * 10, -8, 10);
                eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.4, eyeCol); eg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(sd * 10, -8, 10, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sd * 10, -8, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        // Nasal cavity & grinning skull teeth
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(0, -4); ctx.lineTo(3, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#09090b'; ctx.fillRect(-11, 8, 22, 4 + jawDrop * 0.7);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.0;
        for (let tx = -8; tx <= 8; tx += 4) {
            ctx.beginPath(); ctx.moveTo(tx, 7); ctx.lineTo(tx, 14 + jawDrop * 0.5); ctx.stroke();
        }
        ctx.restore();

        // 4. BONE-ARMORED ARMS & CURSED SCYTHE-BLADE BOXING GAUNTLETS!
        let lElb = [-98, -124 + hover], lGlv = [-72, -118 + hover], lSc = 1.02;
        let rElb = [ 98, -124 + hover], rGlv = [ 72, -118 + hover], rSc = 1.02;
        if (isGuard) {
            lElb = [-74, -118]; lGlv = [-22, -162]; lSc = 1.12;
            rElb = [ 74, -118]; rGlv = [ 22, -162]; rSc = 1.12;
        } else if (isHit) {
            lElb = [-112, -138]; lGlv = [-122, -104];
            rElb = [ 112, -138]; rGlv = [ 122, -104];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-128, -152]; lGlv = [-138, -130]; lSc = 1.20; }
            else if (moveKind === 'left_hook') { rElb = [128, -152]; rGlv = [138, -130]; rSc = 1.20; }
            else if (moveKind === 'wide_smash') {
                lElb = [-118, -172]; lGlv = [-92, -218]; lSc = 1.26;
                rElb = [ 118, -172]; rGlv = [ 92, -218]; rSc = 1.26;
            } else { rElb = [94, -102]; rGlv = [52, -82]; rSc = 1.16; }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -132]; lSc = 1.40; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -132]; rSc = 1.40; }
            else { lElb = [-60, -136]; lGlv = [-18, -130]; lSc = 1.38; rElb = [60, -136]; rGlv = [18, -130]; rSc = 1.38; }
        }

        const drawReaperGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const gCol = skillActive ? '#c084fc' : '#34d399';
            // Crescent spectral scythe blade curving off outer edge of gauntlet!
            ctx.fillStyle = gCol; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-22, 6);
            ctx.quadraticCurveTo(-48, -18, -32, -46);
            ctx.quadraticCurveTo(-30, -18, -14, -18);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Dark iron & skull-plated boxing gauntlet
            const gg = ctx.createRadialGradient(-6, -8, 4, 0, -4, 34);
            gg.addColorStop(0, '#475569'); gg.addColorStop(0.5, '#1e1b2e'); gg.addColorStop(1, '#05040a');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-24, 14); ctx.lineTo(-28, -14); ctx.lineTo(-14, -32); ctx.lineTo(16, -32); ctx.lineTo(26, -14); ctx.lineTo(24, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Glowing bone knuckles
            ctx.fillStyle = '#e2e8f0';
            for (let k = -13; k <= 13; k += 8.6) {
                ctx.beginPath(); ctx.arc(k, -24, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            strokePath(ctx, [[-16, 0], [0, -8], [16, 0]], gCol, 2.4);
            ctx.restore();
        };

        drawArmSegment(ctx, -74, -158 + hover, lElb[0], lElb[1], 18, 14, '#64748b', '#334155', '#0f172a', false);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 15, 12, '#cbd5e1', '#64748b', '#1e293b', false);
        drawReaperGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  74, -158 + hover, rElb[0], rElb[1], 18, 14, '#64748b', '#334155', '#0f172a', false);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 15, 12, '#cbd5e1', '#64748b', '#1e293b', false);
        drawReaperGauntlet(rGlv[0], rGlv[1], rSc, -1);

        if (isTel && moveKind === 'wide_smash') {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#c084fc', t * 6, 16);
        }
        ctx.restore();
    }

    // =========================================================================
    // 2.7 第12戦【新ボス②・最終ボス】：蒼焔龍皇・エンペラー・ドラグーン (DRAGON EMPEROR!)
    // =========================================================================
    function drawDragonKingBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const armorStacks = (opts && opts.armorStacks) || 0;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';
        const blazing = hpRatio < 0.45 || isTel || isAtk;

        const sc = targetH / 226;
        const breath = Math.sin(t * (blazing ? 6.8 : 4.2));
        const bob = isHit ? 0 : breath * 3.2;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. Blazing Azure-Gold Dragon Aura & HUGE SPREADING DRAGON WINGS BEHIND BACK!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -128, 20, 0, -128, 166);
            ag.addColorStop(0, blazing ? 'rgba(56,189,248,0.52)' : 'rgba(14,165,233,0.34)');
            ag.addColorStop(0.55, 'rgba(250,204,21,0.18)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -126, 164, 144, 0, 0, Math.PI * 2); ctx.fill();

            const wFlap = Math.sin(t * (blazing ? 6.5 : 3.2)) * 10;
            for (const sd of [-1, 1]) {
                const wg = ctx.createLinearGradient(sd * 40, -150, sd * 168, -230);
                wg.addColorStop(0, '#0c4a6e'); wg.addColorStop(0.55, '#0284c7'); wg.addColorStop(1, '#38bdf8');
                ctx.fillStyle = wg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
                ctx.beginPath();
                ctx.moveTo(sd * 48, -156 + bob);
                ctx.lineTo(sd * 134, -228 + bob + wFlap);
                ctx.lineTo(sd * 164, -184 + bob + wFlap * 1.2);
                ctx.quadraticCurveTo(sd * 132, -166 + bob, sd * 142, -134 + bob + wFlap * 0.6);
                ctx.quadraticCurveTo(sd * 106, -136 + bob, sd * 96, -108 + bob);
                ctx.quadraticCurveTo(sd * 72, -120 + bob, sd * 54, -112 + bob);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                // Golden wing bone spines!
                strokePath(ctx, [[sd * 48, -156 + bob], [sd * 134, -228 + bob + wFlap], [sd * 164, -184 + bob + wFlap * 1.2]], '#facc15', 3.4);
                strokePath(ctx, [[sd * 104, -198 + bob + wFlap * 0.6], [sd * 142, -134 + bob + wFlap * 0.6]], '#facc15', 2.4);
            }
        }

        // 1. Armored Dragon Legs & Royal Gold-Cobalt Trunks
        for (const lx of [-28, 28]) {
            const lg = ctx.createLinearGradient(lx - 20, -64, lx + 20, -64);
            lg.addColorStop(0, '#082f49'); lg.addColorStop(0.5, '#0369a1'); lg.addColorStop(1, '#082f49');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.roundRect(lx - 19, -68, 38, 66, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(lx - 21, -26, 42, 26, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 20, -26, 40, 5);
        }

        ctx.fillStyle = '#0c4a6e'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-54, -96); ctx.lineTo(54, -96);
        ctx.lineTo(48, -50); ctx.lineTo(10, -50); ctx.lineTo(0, -64); ctx.lineTo(-10, -50); ctx.lineTo(-48, -50);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Imperial Dragon Crest Belt
        const bgold = ctx.createLinearGradient(0, -104, 0, -76);
        bgold.addColorStop(0, '#fef9c3'); bgold.addColorStop(0.5, '#eab308'); bgold.addColorStop(1, '#854d0e');
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.fillRect(-56, -100, 112, 14); ctx.strokeRect(-56, -100, 112, 14);
        ctx.beginPath(); ctx.moveTo(-26, -104); ctx.lineTo(0, -110); ctx.lineTo(26, -104); ctx.lineTo(20, -78); ctx.lineTo(0, -74); ctx.lineTo(-20, -78); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -92, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 2. SCALED DRACONIC COLOSSUS TORSO (Cobalt Scales + Golden Rib-Plates!)
        const tg = ctx.createLinearGradient(-84, -180 + bob, 84, -94);
        tg.addColorStop(0, '#082f49'); tg.addColorStop(0.32, '#0284c7'); tg.addColorStop(0.56, '#0369a1'); tg.addColorStop(1, '#082f49');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-84, -162 + bob);
        ctx.bezierCurveTo(-72, -204 + bob, -28, -210 + bob, 0, -200 + bob);
        ctx.bezierCurveTo(28, -210 + bob, 72, -204 + bob, 84, -162 + bob);
        ctx.bezierCurveTo(86, -134 + bob, 66, -108, 52, -96);
        ctx.lineTo(-52, -96);
        ctx.bezierCurveTo(-66, -108, -86, -134 + bob, -84, -162 + bob);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Golden Armored Dragon Belly & Sternum Scale Plates!
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
        for (let py = -152; py <= -104; py += 12) {
            const pw = py < -130 ? 34 : (28 - (py + 130) * 0.2);
            ctx.beginPath();
            ctx.moveTo(-pw, py + bob); ctx.quadraticCurveTo(0, py + 7 + bob, pw, py + bob);
            ctx.lineTo(pw * 0.88, py + 11 + bob); ctx.quadraticCurveTo(0, py + 16 + bob, -pw * 0.88, py + 11 + bob);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        // Cyan-glowing pectoral scale vents
        for (const sd of [-1, 1]) {
            ctx.fillStyle = blazing ? '#7dd3fc' : '#38bdf8';
            ctx.beginPath(); ctx.ellipse(sd * 48, -148 + bob, 16, 8, sd * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 3. FIERCE HORNED DRAGON EMPEROR HEAD WITH BLAZING AZURE FLAME MANE!
        ctx.save();
        ctx.translate(0, -190 + bob);
        if (isHit) ctx.rotate(-0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Sweeping Golden Crown Dragon Horns!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sd * 14, -24);
            ctx.bezierCurveTo(sd * 36, -46, sd * 62, -52, sd * 54, -76);
            ctx.bezierCurveTo(sd * 46, -54, sd * 26, -40, sd * 8, -32);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        // Blazing Cyan Flame Mane!
        const fw = Math.sin(t * 14) * 4;
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-26, -16); ctx.lineTo(-36 - fw, -42); ctx.lineTo(-14, -34);
        ctx.lineTo(0, -56 + fw); ctx.lineTo(14, -34); ctx.lineTo(36 + fw, -42); ctx.lineTo(26, -16);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Sculpted Draconic Snout & Armored Brow
        const dhg = ctx.createLinearGradient(0, -32, 0, 34);
        dhg.addColorStop(0, '#0ea5e9'); dhg.addColorStop(0.55, '#0369a1'); dhg.addColorStop(1, '#082f49');
        ctx.fillStyle = dhg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-28, -16); ctx.quadraticCurveTo(0, -34, 28, -16);
        ctx.lineTo(30, 8); ctx.lineTo(18, 28); ctx.lineTo(0, 34); ctx.lineTo(-18, 28); ctx.lineTo(-30, 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Golden Slit Dragon Eyes!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.moveTo(sd * 6, -6); ctx.lineTo(sd * 24, -14); ctx.lineTo(sd * 21, -2); ctx.lineTo(sd * 8, 0); ctx.closePath(); ctx.fill();
            ctx.fillStyle = isHit ? '#ffffff' : '#fef08a';
            ctx.beginPath(); ctx.arc(sd * 15, -6, 4.0, 0, Math.PI * 2); ctx.fill();
            if (!isHit) { ctx.fillStyle = '#09090b'; ctx.fillRect(sd * 15 - 0.8, -10, 1.6, 8); }
        }
        // Roaring Blue-Fire Fanged Dragon Jaws!
        const jh = (isTel || isAtk) ? 13 : 5;
        ctx.fillStyle = '#082f49'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, 12); ctx.lineTo(18, 12); ctx.lineTo(14, 16 + jh); ctx.lineTo(-14, 16 + jh); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(125,211,252,0.75)';
        ctx.beginPath(); ctx.ellipse(0, 14 + jh * 0.45, 11, 3 + jh * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let k = -12; k <= 12; k += 8) {
            ctx.beginPath(); ctx.moveTo(k - 3, 12); ctx.lineTo(k, 21); ctx.lineTo(k + 3, 12); ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        // 4. DRAGON-CLAW MOLTEN GAUNTLETS!
        let lElb = [-98, -124 + bob], lGlv = [-72, -120 + bob], lSc = 1.04;
        let rElb = [ 98, -124 + bob], rGlv = [ 72, -120 + bob], rSc = 1.04;
        if (isGuard) {
            lElb = [-74, -118]; lGlv = [-22, -162]; lSc = 1.14;
            rElb = [ 74, -118]; rGlv = [ 22, -162]; rSc = 1.14;
        } else if (isHit) {
            lElb = [-112, -138]; lGlv = [-120, -104];
            rElb = [ 112, -138]; rGlv = [ 120, -104];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-128, -154]; lGlv = [-138, -132]; lSc = 1.22; }
            else if (moveKind === 'left_hook') { rElb = [128, -154]; rGlv = [138, -132]; rSc = 1.22; }
            else if (moveKind === 'wide_smash') {
                lElb = [-120, -174]; lGlv = [-94, -220]; lSc = 1.28;
                rElb = [ 120, -174]; rGlv = [ 94, -220]; rSc = 1.28;
            } else { rElb = [94, -102]; rGlv = [52, -84]; rSc = 1.18; }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -134]; lSc = 1.42; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -134]; rSc = 1.42; }
            else { lElb = [-60, -138]; lGlv = [-18, -132]; lSc = 1.40; rElb = [60, -138]; rGlv = [18, -132]; rSc = 1.40; }
        }

        const drawDragonGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const hg = ctx.createRadialGradient(0, -6, 6, 0, -6, 46);
            hg.addColorStop(0, 'rgba(125,211,252,0.85)'); hg.addColorStop(0.55, 'rgba(14,165,233,0.34)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -6, 46, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-17, 12, 34, 20, 5); ctx.fill(); ctx.stroke();

            const gg = ctx.createLinearGradient(-26, -32, 26, 14);
            gg.addColorStop(0, '#7dd3fc'); gg.addColorStop(0.42, '#0284c7'); gg.addColorStop(1, '#082f49');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-26, 14); ctx.lineTo(-30, -14); ctx.lineTo(-16, -34); ctx.lineTo(16, -34); ctx.lineTo(30, -14); ctx.lineTo(26, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 4 Golden Dragon Claws protruding upward!
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.8;
            for (let k = -15; k <= 15; k += 10) {
                ctx.beginPath(); ctx.moveTo(k - 4, -30); ctx.lineTo(k, -44); ctx.lineTo(k + 4, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };

        drawArmSegment(ctx, -78, -158 + bob, lElb[0], lElb[1], 21, 17, '#38bdf8', '#0284c7', '#082f49', true);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 17, 14, '#38bdf8', '#0284c7', '#082f49', true);
        drawDragonGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  78, -158 + bob, rElb[0], rElb[1], 21, 17, '#38bdf8', '#0284c7', '#082f49', true);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 17, 14, '#38bdf8', '#0284c7', '#082f49', true);
        drawDragonGauntlet(rGlv[0], rGlv[1], rSc, -1);

        // 5. ORBITING HEXAGONAL DRAGON-SCALE ARMOR PLATES (When Unique Skill is Active!)
        if (armorStacks > 0 && state !== 'down') {
            for (let k = 0; k < armorStacks; k++) {
                const a = t * 2.6 + (k / armorStacks) * Math.PI * 2;
                const sx = Math.cos(a) * 86;
                const sy = -132 + bob + Math.sin(a) * 28;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.fillStyle = 'rgba(250,204,21,0.34)';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6;
                ctx.beginPath();
                for (let h = 0; h < 6; h++) {
                    const ha = (h / 6) * Math.PI * 2;
                    const hx = Math.cos(ha) * 16, hy = Math.sin(ha) * 18;
                    if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        if (isTel && moveKind === 'wide_smash') {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#38bdf8', t * 7, 16);
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#fef08a', t * 10 + 1, 10);
        }
        ctx.restore();
    }

    // =========================================================================
    // 2.8 EX真・裏ボス【エンドレス10戦目・最強】：終焉拳神・アビス・オメガ (COSMIC GOD!)
    // =========================================================================
    function drawAbyssOmegaBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const barrierStacks = (opts && opts.barrierStacks) || 0;
        const eclipse = !!(opts && opts.eclipse) || hpRatio <= 0.50;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';

        const sc = targetH / 232;
        const hover = isHit ? 0 : Math.sin(t * 4.0) * 6.0;

        ctx.save();
        ctx.scale(sc, sc);

        const primCol = eclipse ? '#ef4444' : '#38bdf8';
        const secCol  = eclipse ? '#fde047' : '#e879f9';

        // 0. COSMIC ECLIPSE SINGULARITY RING & SHATTERED GOLDEN GOD-HALO BEHIND OMEGA!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -142 + hover, 18, 0, -142 + hover, 178);
            ag.addColorStop(0, eclipse ? 'rgba(239,68,68,0.56)' : 'rgba(56,189,248,0.44)');
            ag.addColorStop(0.45, eclipse ? 'rgba(250,204,21,0.24)' : 'rgba(192,38,211,0.26)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -140 + hover, 174, 158, 0, 0, Math.PI * 2); ctx.fill();

            // Giant Rotating Sacred-Fractured Golden Halo Wheel!
            ctx.save();
            ctx.translate(0, -196 + hover);
            ctx.rotate(t * (eclipse ? 1.8 : 0.7));
            ctx.strokeStyle = eclipse ? '#fde047' : '#facc15'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = primCol; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 1.4); ctx.stroke();
            // 8 Golden Sun-Spikes on Halo
            ctx.fillStyle = eclipse ? '#ef4444' : '#fef08a';
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                ctx.save(); ctx.rotate(a);
                ctx.beginPath(); ctx.moveTo(-4.5, -66); ctx.lineTo(0, -88); ctx.lineTo(4.5, -66); ctx.closePath(); ctx.fill();
                ctx.restore();
            }
            ctx.restore();

            // 4 FLOATING ASTRAL-ARMORED ORBITING GOD FISTS (6-Fist Cosmic Silhouette!)
            for (let k = 0; k < 4; k++) {
                const sd = k < 2 ? -1 : 1;
                const row = k % 2;
                const fx = sd * (118 + row * 24) + Math.sin(t * 4.5 + k) * 7;
                const fy = -182 + row * 46 + hover + Math.cos(t * 4.5 + k) * 8;
                ctx.save();
                ctx.translate(fx, fy);
                ctx.globalAlpha = 0.88;
                const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
                fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, primCol); fg.addColorStop(1, '#09090b');
                ctx.fillStyle = fg; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.roundRect(-15, -16, 30, 32, 8); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // 1. Pitch-Black Void Legs & Gold-Trimmed Celestial Deity Tassets
        for (const lx of [-28, 28]) {
            ctx.fillStyle = '#07060f'; ctx.strokeStyle = primCol; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(lx - 18, -68, 36, 66, 8); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#0f0a1f'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-54, -98); ctx.lineTo(54, -98);
        ctx.lineTo(48, -44); ctx.lineTo(14, -52); ctx.lineTo(0, -68); ctx.lineTo(-14, -52); ctx.lineTo(-48, -44);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 2. COSMIC VOID-MATTER COLOSSUS TORSO (Starry Pitch-Black Flesh + Fractured Gold God-Armor!)
        const tg = ctx.createLinearGradient(-86, -182 + hover, 86, -94);
        tg.addColorStop(0, '#04030a'); tg.addColorStop(0.42, '#1e1038'); tg.addColorStop(0.65, '#0c0820'); tg.addColorStop(1, '#020206');
        ctx.fillStyle = tg; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-88, -164 + hover);
        ctx.bezierCurveTo(-72, -206 + hover, -28, -214 + hover, 0, -202 + hover);
        ctx.bezierCurveTo(28, -214 + hover, 72, -206 + hover, 88, -164 + hover);
        ctx.bezierCurveTo(90, -132 + hover, 70, -108, 52, -96);
        ctx.lineTo(-52, -96);
        ctx.bezierCurveTo(-70, -108, -90, -132 + hover, -88, -164 + hover);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Glowing Singularity Core & Constellation Energy Veins inside Chest!
        const sg = ctx.createRadialGradient(0, -142 + hover, 2, 0, -142 + hover, 36);
        sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.30, primCol); sg.addColorStop(0.68, secCol); sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, -142 + hover, 36, 0, Math.PI * 2); ctx.fill();
        // Black hole event horizon pupil in chest!
        ctx.fillStyle = '#020205'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, -142 + hover, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Fractured Gold-Plated God Shoulder Mantle & Chest Trim
        const bgold = ctx.createLinearGradient(-70, -185 + hover, 70, -140 + hover);
        bgold.addColorStop(0, '#fef9c3'); bgold.addColorStop(0.5, '#eab308'); bgold.addColorStop(1, '#713f12');
        for (const sd of [-1, 1]) {
            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(sd * 22, -178 + hover); ctx.lineTo(sd * 92, -196 + hover);
            ctx.lineTo(sd * 84, -158 + hover); ctx.lineTo(sd * 36, -156 + hover);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        strokePath(ctx, [[0, -126 + hover], [-24, -116 + hover], [-46, -128 + hover]], primCol, 2.4);
        strokePath(ctx, [[0, -126 + hover], [ 24, -116 + hover], [ 46, -128 + hover]], primCol, 2.4);

        // 3. ELDRITCH ECLIPSE-MASK COSMIC GOD HEAD!
        ctx.save();
        ctx.translate(0, -194 + hover);
        if (isHit) ctx.rotate(0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Golden Winged Deity Crown
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-26, -18); ctx.lineTo(-42, -52); ctx.lineTo(-14, -36);
        ctx.lineTo(0, -60); ctx.lineTo(14, -36); ctx.lineTo(42, -52); ctx.lineTo(26, -18);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Smooth Star-Cracked Obsidian-Gold Eclipse Mask
        ctx.fillStyle = '#06040f'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-26, -20); ctx.quadraticCurveTo(0, -34, 26, -20);
        ctx.lineTo(28, 6); ctx.lineTo(16, 28); ctx.lineTo(0, 35); ctx.lineTo(-16, 28); ctx.lineTo(-28, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Glowing Vertical Third-Eye & Twin Astral Slit Eyes!
        const drawGodEye = (ex, ey, rw, rh, col) => {
            if (isHit) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill(); return; }
            const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, Math.max(rw, rh) * 2.1);
            eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.35, col); eg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, Math.max(rw, rh) * 2.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.ellipse(ex, ey, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
        };
        drawGodEye(-12, -2, 6.2, 2.6, primCol);
        drawGodEye( 12, -2, 6.2, 2.6, primCol);
        drawGodEye(  0, -16, 2.6, 7.2, secCol); // Vertical astral third eye!

        // Starlight crack across lower mask
        strokePath(ctx, [[-14, 14], [0, 18], [14, 14]], eclipse ? '#ef4444' : '#38bdf8', 2.2);
        ctx.restore();

        // 4. COLOSSAL COSMIC-SINGULARITY MAIN GAUNTLETS!
        let lElb = [-102, -124 + hover], lGlv = [-74, -118 + hover], lSc = 1.06;
        let rElb = [ 102, -124 + hover], rGlv = [ 74, -118 + hover], rSc = 1.06;
        if (isGuard) {
            lElb = [-76, -118]; lGlv = [-24, -162]; lSc = 1.16;
            rElb = [ 76, -118]; rGlv = [ 24, -162]; rSc = 1.16;
        } else if (isHit) {
            lElb = [-116, -138]; lGlv = [-126, -102];
            rElb = [ 116, -138]; rGlv = [ 126, -102];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-134, -154]; lGlv = [-144, -132]; lSc = 1.24; }
            else if (moveKind === 'left_hook') { rElb = [134, -154]; rGlv = [144, -132]; rSc = 1.24; }
            else if (moveKind === 'wide_smash') {
                lElb = [-124, -178]; lGlv = [-98, -226]; lSc = 1.32;
                rElb = [ 124, -178]; rGlv = [ 98, -226]; rSc = 1.32;
            } else { rElb = [96, -104]; rGlv = [54, -84]; rSc = 1.20; }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -134]; lSc = 1.44; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -134]; rSc = 1.44; }
            else { lElb = [-60, -138]; lGlv = [-18, -132]; lSc = 1.42; rElb = [60, -138]; rGlv = [18, -132]; rSc = 1.42; }
        }

        const drawOmegaGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const hg = ctx.createRadialGradient(0, -6, 6, 0, -6, 56);
            hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.35, primCol); hg.addColorStop(0.68, secCol); hg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -6, 56, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-18, 12, 36, 20, 5); ctx.fill(); ctx.stroke();

            const gg = ctx.createLinearGradient(-28, -34, 28, 14);
            gg.addColorStop(0, '#fef9c3'); gg.addColorStop(0.30, '#0f172a'); gg.addColorStop(0.70, '#3b0764'); gg.addColorStop(1, '#020206');
            ctx.fillStyle = gg; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-28, 14); ctx.lineTo(-32, -14); ctx.lineTo(-18, -36); ctx.lineTo(18, -36); ctx.lineTo(32, -14); ctx.lineTo(28, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Cosmic Star-Rune & 4 Glowing Astral Knuckles!
            for (let k = -15; k <= 15; k += 10) {
                ctx.fillStyle = primCol; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(k - 4, -34, 8, 13, 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };

        drawArmSegment(ctx, -82, -158 + hover, lElb[0], lElb[1], 21, 17, '#312e81', '#0f172a', '#020206', true);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 17, 14, '#312e81', '#0f172a', '#020206', true);
        drawOmegaGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  82, -158 + hover, rElb[0], rElb[1], 21, 17, '#312e81', '#0f172a', '#020206', true);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 17, 14, '#312e81', '#0f172a', '#020206', true);
        drawOmegaGauntlet(rGlv[0], rGlv[1], rSc, -1);

        // 5. ORBITING VOID BARRIER RINGS (When Unique Skill is Active!)
        if (barrierStacks > 0 && state !== 'down') {
            ctx.save();
            ctx.translate(0, -134 + hover);
            for (let b = 0; b < barrierStacks; b++) {
                ctx.save();
                ctx.rotate(t * (b === 0 ? 3.2 : -3.8) + b * 1.1);
                ctx.strokeStyle = b === 0 ? '#38bdf8' : '#facc15'; ctx.lineWidth = 3.6;
                ctx.setLineDash([18, 10]);
                ctx.beginPath(); ctx.ellipse(0, 0, 96 + b * 14, 72 + b * 10, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        }

        if ((isTel && moveKind === 'wide_smash') || eclipse) {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], primCol, t * 8, 18);
            if (isTel) drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#fef08a', t * 12 + 3, 12);
        }
        ctx.restore();
    }

    // =========================================================================
    // 2.9 EX②【15戦目・超裏ボス】：雷帝魔神・ライジン・ギガース (THUNDER ONI TITAN!)
    //     Floating 6-Drum Raijin Thunder Wheel, Braided Shimenawa Rope Belt,
    //     Twin Lightning Horns, Fierce Oni Mask & Dual Tesla-Plasma Gauntlets!
    // =========================================================================
    function drawRaijinBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const thunderActive = !!(opts && opts.thunderActive);
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';
        const overcharged = thunderActive || hpRatio < 0.50 || isTel || isAtk;

        const sc = targetH / 232;
        const breath = Math.sin(t * (overcharged ? 7.6 : 4.4));
        const bob = isHit ? 0 : breath * 3.4;

        ctx.save();
        ctx.scale(sc, sc);

        // 0. HIGH-VOLTAGE ELECTRIC STORM AURA & 6-DRUM FLOATING RAIJIN THUNDER WHEEL!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -138 + bob, 18, 0, -138 + bob, 178);
            ag.addColorStop(0, thunderActive ? 'rgba(250,204,21,0.58)' : 'rgba(56,189,248,0.40)');
            ag.addColorStop(0.50, thunderActive ? 'rgba(56,189,248,0.34)' : 'rgba(30,58,138,0.28)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -136 + bob, 174, 158, 0, 0, Math.PI * 2); ctx.fill();

            // Iconic Ring of 6 Floating Crimson-Gold Tomoe Thunder Drums behind Raijin!
            const wheelY = -168 + bob;
            const rotSpd = thunderActive ? 2.4 : 0.65;
            ctx.save();
            ctx.strokeStyle = thunderActive ? '#fef08a' : '#38bdf8';
            ctx.lineWidth = thunderActive ? 4.2 : 2.6;
            ctx.beginPath(); ctx.arc(0, wheelY, 108, Math.PI * 0.92, Math.PI * 2.08); ctx.stroke();

            for (let d = 0; d < 6; d++) {
                const ang = Math.PI * 1.05 + (d / 5) * Math.PI * 0.90 + Math.sin(t * rotSpd + d) * 0.04;
                const dx = Math.cos(ang) * 112;
                const dy = wheelY + Math.sin(ang) * 102;
                ctx.save();
                ctx.translate(dx, dy);
                // Drum rim (crimson lacquer + gold studs)
                ctx.fillStyle = '#991b1b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Drum head (glowing parchment)
                ctx.fillStyle = thunderActive ? '#fef9c3' : '#fef3c7';
                ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
                // Classic Mitsudomoe triple thunder swirls!
                ctx.fillStyle = thunderActive ? '#0284c7' : '#09090b';
                for (let s = 0; s < 3; s++) {
                    const sa = t * (thunderActive ? 7 : 2) + (s / 3) * Math.PI * 2;
                    ctx.beginPath(); ctx.arc(Math.cos(sa) * 5.2, Math.sin(sa) * 5.2, 3.2, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
                // Crackling lightning jumping between adjacent thunder drums!
                if (overcharged && d < 5) {
                    const ang2 = Math.PI * 1.05 + ((d + 1) / 5) * Math.PI * 0.90;
                    drawLightningArc(ctx, dx, dy, Math.cos(ang2) * 112, wheelY + Math.sin(ang2) * 102,
                        thunderActive ? '#fef08a' : '#38bdf8', t * 6 + d * 2, thunderActive ? 12 : 7);
                }
            }
            ctx.restore();
        }

        // 1. Massive Armored Oni Legs & Traditional Tiger-Stripe Battle Hakama Trunks!
        for (const lx of [-30, 30]) {
            const lg = ctx.createLinearGradient(lx - 22, -64, lx + 22, -64);
            lg.addColorStop(0, '#1e3a5f'); lg.addColorStop(0.5, '#3b5998'); lg.addColorStop(1, '#0f172a');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.roundRect(lx - 20, -68, 40, 66, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.roundRect(lx - 22, -26, 44, 26, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 21, -26, 42, 5);
        }

        // Tiger-Pelt Gold & Black Boxing Trunks
        ctx.fillStyle = '#eab308'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-58, -96); ctx.lineTo(58, -96);
        ctx.lineTo(52, -48); ctx.lineTo(12, -52); ctx.lineTo(0, -66); ctx.lineTo(-12, -52); ctx.lineTo(-52, -48);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Bold black tiger stripes
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4.5;
        for (let sx = -42; sx <= 42; sx += 16) {
            ctx.beginPath(); ctx.moveTo(sx, -94); ctx.lineTo(sx + (sx < 0 ? 8 : -8), -56); ctx.stroke();
        }
        // Thick Braided Sacred Shimenawa Rope Waistband!
        ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.4;
        for (let rx = -52; rx <= 52; rx += 13) {
            ctx.beginPath(); ctx.ellipse(rx, -96, 9, 7, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 2. COLOSSAL INDIGO-BRONZE THUNDER-ONI TORSO WITH CRACKLING PLASMA VEINS!
        const tg = ctx.createLinearGradient(-88, -182 + bob, 88, -94);
        tg.addColorStop(0, '#0f172a'); tg.addColorStop(0.32, '#334e7d'); tg.addColorStop(0.56, '#1e3a6e'); tg.addColorStop(1, '#090d1a');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-90, -162 + bob);
        ctx.bezierCurveTo(-76, -208 + bob, -30, -216 + bob, 0, -204 + bob);
        ctx.bezierCurveTo(30, -216 + bob, 76, -208 + bob, 90, -162 + bob);
        ctx.bezierCurveTo(94, -132 + bob, 74, -108, 56, -96);
        ctx.lineTo(-56, -96);
        ctx.bezierCurveTo(-74, -108, -94, -132 + bob, -90, -162 + bob);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Sculpted Hyper-Muscular Oni Chest & Lightning-Bolt Scar Tattoo!
        ctx.strokeStyle = '#050812'; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-68, -136 + bob); ctx.quadraticCurveTo(-32, -120 + bob, -2, -134 + bob);
        ctx.moveTo( 68, -136 + bob); ctx.quadraticCurveTo( 32, -120 + bob,  2, -134 + bob);
        ctx.moveTo(0, -164 + bob); ctx.lineTo(0, -98);
        ctx.stroke();

        // Glowing High-Voltage Lightning Veins across chest (blazes bright yellow-cyan during Thunder Overclock!)
        const vCol = thunderActive ? '#fef08a' : '#38bdf8';
        strokePath(ctx, [[0, -166 + bob], [-16, -148 + bob], [-44, -156 + bob], [-72, -138 + bob]], vCol, thunderActive ? 3.8 : 2.4);
        strokePath(ctx, [[0, -166 + bob], [ 16, -148 + bob], [ 44, -156 + bob], [ 72, -138 + bob]], vCol, thunderActive ? 3.8 : 2.4);
        strokePath(ctx, [[0, -142 + bob], [-12, -122 + bob], [8, -112 + bob], [0, -98]], vCol, thunderActive ? 3.4 : 2.0);

        // Spiked Golden Samurai-Oni Shoulder Guards!
        const bgold = ctx.createLinearGradient(-75, -185 + bob, 75, -150 + bob);
        bgold.addColorStop(0, '#fef08a'); bgold.addColorStop(0.5, '#eab308'); bgold.addColorStop(1, '#854d0e');
        for (const sd of [-1, 1]) {
            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sd * 44, -182 + bob); ctx.lineTo(sd * 96, -196 + bob);
            ctx.lineTo(sd * 90, -158 + bob); ctx.lineTo(sd * 56, -158 + bob);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // 3. FIERCE LIGHTNING-HORNED ONI THUNDER GOD HEAD!
        ctx.save();
        ctx.translate(0, -194 + bob);
        if (isHit) ctx.rotate(0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Wild Spiky White-Gold Thunder Mane!
        const mw = Math.sin(t * 14) * 4;
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-34, 4); ctx.lineTo(-46 - mw, -24); ctx.lineTo(-28, -28);
        ctx.lineTo(-32 - mw * 0.5, -52); ctx.lineTo(-10, -38);
        ctx.lineTo(0, -64 + mw * 0.5); ctx.lineTo(10, -38);
        ctx.lineTo(32 + mw * 0.5, -52); ctx.lineTo(28, -28);
        ctx.lineTo(46 + mw, -24); ctx.lineTo(34, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Twin Jagged Golden Lightning-Bolt Oni Horns!
        for (const sd of [-1, 1]) {
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(sd * 14, -22);
            ctx.lineTo(sd * 38, -48); ctx.lineTo(sd * 28, -48);
            ctx.lineTo(sd * 52, -76);
            ctx.lineTo(sd * 18, -42); ctx.lineTo(sd * 24, -42); ctx.lineTo(sd * 8, -28);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // Fierce Crimson-Blue Kabuki Oni Face
        const fg = ctx.createLinearGradient(0, -30, 0, 32);
        fg.addColorStop(0, '#3b5998'); fg.addColorStop(0.55, '#1e3a6e'); fg.addColorStop(1, '#090d1a');
        ctx.fillStyle = fg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-28, -18); ctx.quadraticCurveTo(0, -34, 28, -18);
        ctx.lineTo(30, 8); ctx.lineTo(18, 28); ctx.lineTo(0, 35); ctx.lineTo(-18, 28); ctx.lineTo(-30, 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Crimson Kabuki Kumadori Warpaint Streaks!
        strokePath(ctx, [[-24, -10], [-14, -4], [-22, 8]], '#ef4444', 3.0);
        strokePath(ctx, [[ 24, -10], [ 14, -4], [ 22, 8]], '#ef4444', 3.0);

        // Blazing Electric Cyan-Gold Eyes!
        for (const sd of [-1, 1]) {
            const ex = sd * 12, ey = -5;
            if (isHit) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill(); }
            else {
                const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 13);
                eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.35, thunderActive ? '#fef08a' : '#38bdf8'); eg.addColorStop(1, 'rgba(56,189,248,0)');
                ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, Math.PI * 2); ctx.fill();
            }
        }
        // Roaring Fanged Oni Jaw!
        const jh = (isTel || isAtk) ? 14 : 6;
        ctx.fillStyle = '#1f060a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, 12); ctx.lineTo(18, 12); ctx.lineTo(15, 16 + jh); ctx.lineTo(-15, 16 + jh); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fefce8';
        [[-14, 12, -10, 23, -6, 12], [6, 12, 10, 23, 14, 12]].forEach(([a,b,c,d,e,f]) => {
            ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.lineTo(e,f); ctx.closePath(); ctx.fill();
        });
        ctx.restore();

        // 4. COLOSSAL TESLA-ONI PLASMA GAUNTLETS!
        let lElb = [-102, -124 + bob], lGlv = [-74, -118 + bob], lSc = 1.06;
        let rElb = [ 102, -124 + bob], rGlv = [ 74, -118 + bob], rSc = 1.06;
        if (isGuard) {
            lElb = [-76, -118]; lGlv = [-24, -162]; lSc = 1.16;
            rElb = [ 76, -118]; rGlv = [ 24, -162]; rSc = 1.16;
        } else if (isHit) {
            lElb = [-116, -138]; lGlv = [-126, -102];
            rElb = [ 116, -138]; rGlv = [ 126, -102];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-134, -154]; lGlv = [-144, -132]; lSc = 1.24; }
            else if (moveKind === 'left_hook') { rElb = [134, -154]; rGlv = [144, -132]; rSc = 1.24; }
            else if (moveKind === 'wide_smash') {
                lElb = [-124, -178]; lGlv = [-98, -226]; lSc = 1.32;
                rElb = [ 124, -178]; rGlv = [ 98, -226]; rSc = 1.32;
            } else { rElb = [96, -104]; rGlv = [54, -84]; rSc = 1.20; }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -134]; lSc = 1.44; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -134]; rSc = 1.44; }
            else { lElb = [-60, -138]; lGlv = [-18, -132]; lSc = 1.42; rElb = [60, -138]; rGlv = [18, -132]; rSc = 1.42; }
        }

        const drawTeslaGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const hg = ctx.createRadialGradient(0, -6, 6, 0, -6, thunderActive ? 62 : 44);
            hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.36, '#fef08a'); hg.addColorStop(0.68, 'rgba(56,189,248,0.45)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -6, thunderActive ? 62 : 44, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-18, 12, 36, 20, 5); ctx.fill(); ctx.stroke();

            const gg = ctx.createLinearGradient(-28, -34, 28, 14);
            gg.addColorStop(0, '#fef08a'); gg.addColorStop(0.34, '#eab308'); gg.addColorStop(0.68, '#1e3a8a'); gg.addColorStop(1, '#090d1a');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-28, 14); ctx.lineTo(-32, -14); ctx.lineTo(-18, -36); ctx.lineTo(18, -36); ctx.lineTo(32, -14); ctx.lineTo(28, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 4 Tesla Coil Electrodes on knuckles!
            for (let k = -15; k <= 15; k += 10) {
                ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(k - 4, -40, 8, 16, 3); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };

        drawArmSegment(ctx, -82, -158 + bob, lElb[0], lElb[1], 22, 18, '#476ba8', '#1e3a6e', '#090d1a', true);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 18, 15, '#476ba8', '#1e3a6e', '#090d1a', true);
        drawTeslaGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  82, -158 + bob, rElb[0], rElb[1], 22, 18, '#476ba8', '#1e3a6e', '#090d1a', true);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 18, 15, '#476ba8', '#1e3a6e', '#090d1a', true);
        drawTeslaGauntlet(rGlv[0], rGlv[1], rSc, -1);

        if (thunderActive || (isTel && moveKind === 'wide_smash')) {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#fef08a', t * 9, 18);
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], '#38bdf8', t * 13 + 2, 14);
        }
        ctx.restore();
    }

    // =========================================================================
    // 2.10 EX③【20戦目・本作最強】：絶対拳神・ゼノ・レクイエム (6-WINGED SERAPHIC GOD!)
    //      Six Blazing Golden-Crimson Seraph Wings, Dual Sacred Geometric Rings,
    //      White-Gold & Obsidian God Armor, Supernova Core, Orbiting Divine Aegis!
    // =========================================================================
    function drawXenoRequiemBoss(ctx, targetH, opts) {
        const state = (opts && opts.state) || 'idle';
        const t = (opts && opts.t) || 0;
        const hpRatio = (opts && opts.hpRatio !== undefined) ? opts.hpRatio : 1.0;
        const moveKind = (opts && opts.moveKind) || null;
        const aegisStacks = (opts && opts.aegisStacks) || 0;
        const genesis = !!(opts && opts.genesis) || hpRatio <= 0.55;
        const isHit = state === 'hit' || state === 'down';
        const isGuard = state === 'guard';
        const isTel = state === 'telegraph';
        const isAtk = state === 'attack';

        const sc = targetH / 236;
        const hover = isHit ? 0 : Math.sin(t * 3.8) * 6.5;

        ctx.save();
        ctx.scale(sc, sc);

        const gMain = genesis ? '#ef4444' : '#fde047';
        const gSub  = genesis ? '#fde047' : '#ffffff';

        // 0. HEAVENLY SUPERNOVA AURA, DUAL SACRED MAGIC RINGS & SIX SERAPH WINGS!
        if (state !== 'down') {
            const ag = ctx.createRadialGradient(0, -142 + hover, 22, 0, -142 + hover, 194);
            ag.addColorStop(0, genesis ? 'rgba(239,68,68,0.62)' : 'rgba(254,240,138,0.52)');
            ag.addColorStop(0.45, genesis ? 'rgba(250,204,21,0.34)' : 'rgba(249,115,22,0.24)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.ellipse(0, -140 + hover, 190, 168, 0, 0, Math.PI * 2); ctx.fill();

            // Dual Counter-Rotating Sacred Geometric Rings behind God!
            ctx.save();
            ctx.translate(0, -166 + hover);
            ctx.rotate(t * (genesis ? 1.6 : 0.65));
            ctx.strokeStyle = gMain; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath();
            for (let s = 0; s < 6; s++) {
                const a = (s / 6) * Math.PI * 2;
                const sx = Math.cos(a) * 92, sy = Math.sin(a) * 92;
                if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            }
            ctx.closePath(); ctx.stroke();
            ctx.restore();

            // SIX BLAZING SERAPH WINGS (3 pairs sweeping grandly left & right!)
            const wf = Math.sin(t * (genesis ? 7.2 : 3.6)) * 10;
            const wingCfg = [
                { y: -178, len: 186, lift: -72, w: 34 }, // Upper Grand Seraph Wings
                { y: -152, len: 162, lift: -18, w: 28 }, // Mid Seraph Wings
                { y: -126, len: 132, lift:  32, w: 22 }  // Lower Seraph Wings
            ];
            wingCfg.forEach((wc, wi) => {
                for (const sd of [-1, 1]) {
                    const wg = ctx.createLinearGradient(sd * 36, wc.y + hover, sd * wc.len, wc.y + wc.lift + hover);
                    wg.addColorStop(0, '#ffffff');
                    wg.addColorStop(0.38, genesis ? '#fde047' : '#fef08a');
                    wg.addColorStop(0.76, genesis ? '#dc2626' : '#f59e0b');
                    wg.addColorStop(1, genesis ? '#7f1d1d' : '#b45309');
                    ctx.fillStyle = wg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
                    const fy = wf * (1.2 - wi * 0.25);
                    ctx.beginPath();
                    ctx.moveTo(sd * 38, wc.y + hover);
                    ctx.quadraticCurveTo(sd * (wc.len * 0.56), wc.y + wc.lift * 0.85 - wc.w + hover + fy, sd * wc.len, wc.y + wc.lift + hover + fy);
                    ctx.quadraticCurveTo(sd * (wc.len * 0.72), wc.y + wc.lift * 0.5 + wc.w * 0.7 + hover + fy * 0.6, sd * 46, wc.y + 18 + hover);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }
            });
        }

        // 1. Gleaming Ivory-Gold Celestial Legs & Imperial Seraph Waist Tassets
        for (const lx of [-28, 28]) {
            const lg = ctx.createLinearGradient(lx - 18, -68, lx + 18, -68);
            lg.addColorStop(0, '#1e1b2e'); lg.addColorStop(0.5, '#f8fafc'); lg.addColorStop(1, '#334155');
            ctx.fillStyle = lg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.roundRect(lx - 18, -68, 36, 66, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 18, -26, 36, 6);
        }
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-56, -98); ctx.lineTo(56, -98);
        ctx.lineTo(50, -44); ctx.lineTo(14, -54); ctx.lineTo(0, -70); ctx.lineTo(-14, -54); ctx.lineTo(-50, -44);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 2. RADIANT WHITE-GOLD & OBSIDIAN GOD-ARMOR TORSO WITH SUPERNOVA CORE!
        const tg = ctx.createLinearGradient(-88, -182 + hover, 88, -94);
        tg.addColorStop(0, '#18181b'); tg.addColorStop(0.28, '#f8fafc'); tg.addColorStop(0.50, '#fef9c3'); tg.addColorStop(0.72, '#cbd5e1'); tg.addColorStop(1, '#09090b');
        ctx.fillStyle = tg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-90, -164 + hover);
        ctx.bezierCurveTo(-72, -208 + hover, -28, -216 + hover, 0, -204 + hover);
        ctx.bezierCurveTo(28, -216 + hover, 72, -208 + hover, 90, -164 + hover);
        ctx.bezierCurveTo(92, -132 + hover, 72, -108, 54, -96);
        ctx.lineTo(-54, -96);
        ctx.bezierCurveTo(-72, -108, -92, -132 + hover, -90, -164 + hover);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Pulsing Supernova Sun-Core inside Chest + Golden Filigree Armor Ribs!
        const cg = ctx.createRadialGradient(0, -142 + hover, 3, 0, -142 + hover, 40);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.32, gMain); cg.addColorStop(0.70, 'rgba(239,68,68,0.42)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -142 + hover, 40, 0, Math.PI * 2); ctx.fill();

        const bgold = ctx.createLinearGradient(-74, -190 + hover, 74, -140 + hover);
        bgold.addColorStop(0, '#fef9c3'); bgold.addColorStop(0.5, '#eab308'); bgold.addColorStop(1, '#854d0e');
        for (const sd of [-1, 1]) {
            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sd * 20, -180 + hover); ctx.lineTo(sd * 96, -200 + hover);
            ctx.lineTo(sd * 88, -158 + hover); ctx.lineTo(sd * 34, -156 + hover);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        // Obsidian abdominal armor center chevron
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-24, -124 + hover); ctx.lineTo(0, -100); ctx.lineTo(24, -124 + hover); ctx.lineTo(0, -118 + hover); ctx.closePath(); ctx.fill(); ctx.stroke();

        // 3. CRACKED CELESTIAL SERAPH MASK & IMPERIAL DEITY CROWN HEAD!
        ctx.save();
        ctx.translate(0, -198 + hover);
        if (isHit) ctx.rotate(-0.24);
        else if (isTel) ctx.rotate(moveKind === 'right_hook' ? -0.14 : (moveKind === 'left_hook' ? 0.14 : 0));

        // Towering Triple-Spired Celestial Crown!
        ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-28, -20); ctx.lineTo(-46, -58); ctx.lineTo(-16, -38);
        ctx.lineTo(0, -72); ctx.lineTo(16, -38); ctx.lineTo(46, -58); ctx.lineTo(28, -20);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Ivory-Gold Cracked Seraph Deity Mask!
        const mg = ctx.createLinearGradient(0, -32, 0, 34);
        mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.55, '#fef3c7'); mg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = mg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-26, -20); ctx.quadraticCurveTo(0, -34, 26, -20);
        ctx.lineTo(28, 6); ctx.lineTo(15, 30); ctx.lineTo(0, 36); ctx.lineTo(-15, 30); ctx.lineTo(-28, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Pitch-Black Cross Visor Slit & Burning Supernova God Eye!
        ctx.fillStyle = '#05040c';
        ctx.fillRect(-24, -10, 48, 12);
        ctx.fillRect(-4, -26, 8, 42);
        if (!isHit) {
            const eg = ctx.createRadialGradient(0, -4, 2, 0, -4, 24);
            eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.35, gMain); eg.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.fill();
            // Horizontal blazing light flare across entire visor!
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(26, -4); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -4, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // 4. PLANET-SHATTERING SUPERNOVA GOD GAUNTLETS!
        let lElb = [-102, -124 + hover], lGlv = [-74, -118 + hover], lSc = 1.08;
        let rElb = [ 102, -124 + hover], rGlv = [ 74, -118 + hover], rSc = 1.08;
        if (isGuard) {
            lElb = [-76, -118]; lGlv = [-24, -162]; lSc = 1.18;
            rElb = [ 76, -118]; rGlv = [ 24, -162]; rSc = 1.18;
        } else if (isHit) {
            lElb = [-116, -138]; lGlv = [-126, -102];
            rElb = [ 116, -138]; rGlv = [ 126, -102];
        } else if (isTel) {
            if (moveKind === 'right_hook') { lElb = [-134, -154]; lGlv = [-144, -132]; lSc = 1.26; }
            else if (moveKind === 'left_hook') { rElb = [134, -154]; rGlv = [144, -132]; rSc = 1.26; }
            else if (moveKind === 'wide_smash') {
                lElb = [-124, -178]; lGlv = [-98, -228]; lSc = 1.34;
                rElb = [ 124, -178]; rGlv = [ 98, -228]; rSc = 1.34;
            } else { rElb = [96, -104]; rGlv = [54, -84]; rSc = 1.22; }
        } else if (isAtk) {
            if (moveKind === 'right_hook') { lElb = [-50, -140]; lGlv = [24, -134]; lSc = 1.46; }
            else if (moveKind === 'left_hook') { rElb = [50, -140]; rGlv = [-24, -134]; rSc = 1.46; }
            else { lElb = [-60, -138]; lGlv = [-18, -132]; lSc = 1.44; rElb = [60, -138]; rGlv = [18, -132]; rSc = 1.44; }
        }

        const drawSeraphGauntlet = (gx, gy, gSc, side) => {
            ctx.save();
            ctx.translate(gx, gy); ctx.scale(gSc * side, gSc);
            const hg = ctx.createRadialGradient(0, -6, 6, 0, -6, genesis ? 64 : 48);
            hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.35, gMain); hg.addColorStop(0.70, 'rgba(239,68,68,0.38)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -6, genesis ? 64 : 48, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = bgold; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-18, 12, 36, 20, 5); ctx.fill(); ctx.stroke();

            const gg = ctx.createLinearGradient(-28, -36, 28, 14);
            gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.34, '#fde047'); gg.addColorStop(0.70, genesis ? '#dc2626' : '#b45309'); gg.addColorStop(1, '#18181b');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-28, 14); ctx.lineTo(-33, -14); ctx.lineTo(-18, -38); ctx.lineTo(18, -38); ctx.lineTo(33, -14); ctx.lineTo(28, 14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Blazing Sacred Cross Emblem & Solar Knuckles!
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -30, 6, 26); ctx.fillRect(-14, -22, 28, 5);
            ctx.restore();
        };

        drawArmSegment(ctx, -82, -158 + hover, lElb[0], lElb[1], 21, 17, '#fef9c3', '#cbd5e1', '#1e293b', false);
        drawArmSegment(ctx, lElb[0], lElb[1], lGlv[0], lGlv[1], 17, 14, '#fef9c3', '#eab308', '#451a03', false);
        drawSeraphGauntlet(lGlv[0], lGlv[1], lSc, 1);

        drawArmSegment(ctx,  82, -158 + hover, rElb[0], rElb[1], 21, 17, '#fef9c3', '#cbd5e1', '#1e293b', false);
        drawArmSegment(ctx, rElb[0], rElb[1], rGlv[0], rGlv[1], 17, 14, '#fef9c3', '#eab308', '#451a03', false);
        drawSeraphGauntlet(rGlv[0], rGlv[1], rSc, -1);

        // 5. ORBITING DIVINE AEGIS LIGHT SHIELDS (When God Requiem Skill Active!)
        if (aegisStacks > 0 && state !== 'down') {
            for (let k = 0; k < aegisStacks; k++) {
                const a = t * 2.8 + (k / aegisStacks) * Math.PI * 2;
                const ax = Math.cos(a) * 96;
                const ay = -138 + hover + Math.sin(a) * 32;
                ctx.save();
                ctx.translate(ax, ay);
                ctx.fillStyle = 'rgba(254,240,138,0.34)';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(0, -22); ctx.lineTo(18, -8); ctx.lineTo(14, 16); ctx.lineTo(0, 24); ctx.lineTo(-14, 16); ctx.lineTo(-18, -8);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        if (genesis || (isTel && moveKind === 'wide_smash')) {
            drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], gMain, t * 9, 18);
            if (isTel) drawLightningArc(ctx, lGlv[0], lGlv[1], rGlv[0], rGlv[1], gSub, t * 14 + 3, 12);
        }
        ctx.restore();
    }

    // =========================================================================
    // 3. RAZOR-SHARP FORESHORTENED INCOMING ENEMY FIST (Replaces blurry sprite!)
    // =========================================================================
    function drawSharpIncomingFist(ctx, W, H, st) {
        const inc = st.incomingFist;
        if (!inc || inc.t <= 0) return;
        const prog = 1 - (inc.t / inc.dur);
        const ease = prog * prog;
        const mk = inc.kind;
        const cid = st.opp ? st.opp.charId : '';

        let sx = W * 0.50, sy = H * 0.44;
        let ex = W * 0.50, ey = H * 0.64;
        if (mk === 'right_hook') { sx = W * 0.22; ex = W * 0.66; }
        else if (mk === 'left_hook') { sx = W * 0.78; ex = W * 0.34; }
        else if (mk === 'upper') { sy = H * 0.70; ey = H * 0.40; }

        const fx = sx + (ex - sx) * ease;
        const fy = sy + (ey - sy) * ease;
        const r = Math.min(W, H) * (0.09 + ease * 0.18);

        ctx.save();
        // High-speed motion wind cones behind incoming fist
        ctx.strokeStyle = mk === 'wide_smash' ? 'rgba(239,68,68,0.75)' : 'rgba(254,240,138,0.62)';
        ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(fx + k * 14, fy + k * 8);
            ctx.lineTo(sx + k * 8, sy + k * 4);
            ctx.stroke();
        }

        ctx.globalAlpha = Math.max(0, Math.min(1, 1.25 - prog * 0.65));
        ctx.translate(fx, fy);
        if (mk === 'right_hook') ctx.rotate(0.38);
        else if (mk === 'left_hook') ctx.rotate(-0.38);

        if (cid === 'orig_xeno') {
            // Blinding Supernova White-Gold & Crimson Seraphic God Fist!
            const gg = ctx.createRadialGradient(-r * 0.18, -r * 0.18, r * 0.1, 0, 0, r * 1.25);
            gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.32, '#fde047'); gg.addColorStop(0.68, '#dc2626'); gg.addColorStop(1, '#18181b');
            ctx.fillStyle = gg; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.6;
            ctx.beginPath(); ctx.roundRect(-r * 1.00, -r * 0.94, r * 2.00, r * 1.88, r * 0.36); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.14, -r * 0.70, r * 0.28, r * 1.40); ctx.fillRect(-r * 0.70, -r * 0.14, r * 1.40, r * 0.28);
        } else if (cid === 'orig_raijin') {
            // Crackling High-Voltage Raijin Tesla-Oni Fist!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.2);
            gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.32, '#fef08a'); gg.addColorStop(0.65, '#0284c7'); gg.addColorStop(1, '#090d1a');
            ctx.fillStyle = gg; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.4;
            ctx.beginPath(); ctx.roundRect(-r * 0.98, -r * 0.92, r * 1.96, r * 1.84, r * 0.36); ctx.fill(); ctx.stroke();
            strokePath(ctx, [[-r * 0.7, -r * 0.3], [-r * 0.1, r * 0.1], [r * 0.2, -r * 0.2], [r * 0.7, r * 0.3]], '#fef08a', 5.0);
        } else if (cid === 'orig_omega') {
            // Blazing Cosmic-Gold Singularity God Fist!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.2);
            gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.28, '#38bdf8'); gg.addColorStop(0.60, '#581c87'); gg.addColorStop(1, '#020206');
            ctx.fillStyle = gg; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.roundRect(-r * 0.98, -r * 0.92, r * 1.96, r * 1.84, r * 0.36); ctx.fill(); ctx.stroke();
            for (let k = -1.5; k <= 1.5; k += 1) {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.roundRect(k * r * 0.42 - r * 0.15, -r * 0.62, r * 0.30, r * 0.52, 5); ctx.fill(); ctx.stroke();
            }
        } else if (cid === 'orig_dragon_king') {
            // Blazing Azure Dragon-Claw Fist!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.15);
            gg.addColorStop(0, '#bae6fd'); gg.addColorStop(0.35, '#0284c7'); gg.addColorStop(1, '#082f49');
            ctx.fillStyle = gg; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.roundRect(-r * 0.94, -r * 0.88, r * 1.88, r * 1.76, r * 0.34); ctx.fill(); ctx.stroke();
            for (let k = -1.5; k <= 1.5; k += 1) {
                const sx0 = k * r * 0.42;
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(sx0 - r * 0.15, -r * 0.46); ctx.lineTo(sx0, -r * 1.02); ctx.lineTo(sx0 + r * 0.15, -r * 0.46); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        } else if (cid === 'orig_reaper') {
            // Cursed Bone-Scythe Gravity Fist!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.12);
            gg.addColorStop(0, '#6ee7b7'); gg.addColorStop(0.38, '#3b0764'); gg.addColorStop(1, '#05040a');
            ctx.fillStyle = gg; ctx.strokeStyle = '#34d399'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.96, r * 0.90, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            for (let k = -1.5; k <= 1.5; k += 1) {
                ctx.beginPath(); ctx.arc(k * r * 0.38, -r * 0.24, r * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (cid === 'orig_demon') {
            // Colossal Cracked Obsidian-Magma Demon Fist crackling with purple-gold hellfire!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.15);
            gg.addColorStop(0, '#fef08a'); gg.addColorStop(0.28, '#e879f9'); gg.addColorStop(0.62, '#3b0764'); gg.addColorStop(1, '#050208');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.roundRect(-r * 0.96, -r * 0.90, r * 1.92, r * 1.80, r * 0.36); ctx.fill(); ctx.stroke();
            strokePath(ctx, [[-r * 0.6, r * 0.3], [0, -r * 0.1], [r * 0.55, r * 0.2]], '#fef08a', 4.5);
            for (let k = -1.5; k <= 1.5; k += 1) {
                const sx0 = k * r * 0.42;
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.moveTo(sx0 - r * 0.15, -r * 0.45); ctx.lineTo(sx0, -r * 0.98); ctx.lineTo(sx0 + r * 0.15, -r * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        } else if (cid === 'orig_iron') {
            // Blazing Giant Gunmetal Iron Knuckle slamming straight at camera!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.1);
            gg.addColorStop(0, '#fef08a'); gg.addColorStop(0.32, '#94a3b8'); gg.addColorStop(0.70, '#7f1d1d'); gg.addColorStop(1, '#0f172a');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.roundRect(-r * 0.92, -r * 0.85, r * 1.84, r * 1.70, r * 0.34); ctx.fill(); ctx.stroke();
            for (let k = -1.5; k <= 1.5; k += 1) {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(k * r * 0.42 - r * 0.16, -r * 0.56, r * 0.32, r * 0.46, 5); ctx.fill(); ctx.stroke();
            }
        } else if (cid === 'orig_gorilla') {
            // Giant Iron-Spiked Crimson Beast Wrecking Glove!
            const gg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.05);
            gg.addColorStop(0, '#f87171'); gg.addColorStop(0.50, '#b91c1c'); gg.addColorStop(1, '#3b080c');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.98, r * 0.90, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            for (let k = -1.5; k <= 1.5; k += 1) {
                const sx0 = k * r * 0.40;
                ctx.beginPath(); ctx.moveTo(sx0 - r * 0.14, -r * 0.35); ctx.lineTo(sx0, -r * 0.82); ctx.lineTo(sx0 + r * 0.14, -r * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        } else {
            // Crisp Inked Fighter Glove!
            const baseCol = (st.opp && st.opp.themeCol) || '#dc2626';
            const gg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
            gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.28, baseCol); gg.addColorStop(1, '#18181b');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 0.86, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath(); ctx.ellipse(-r * 0.26, -r * 0.32, r * 0.28, r * 0.14, -0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function drawBossPortrait(canvas, charId, lockedSecret) {
        if (!canvas) return;
        const c = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        c.clearRect(0, 0, w, h);
        const bgCols = {
            orig_gorilla: '#451a03',
            orig_iron: '#450a0a',
            orig_demon: '#3b0764',
            orig_reaper: '#064e3b',
            orig_dragon_king: '#0c4a6e',
            orig_omega: '#1e1b4b',
            orig_raijin: '#1e3a8a',
            orig_xeno: '#7c2d12'
        };
        const bg = c.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.65);
        bg.addColorStop(0, bgCols[charId] || '#3b0764');
        bg.addColorStop(1, '#04050c');
        c.fillStyle = bg; c.fillRect(0, 0, w, h);

        c.save();
        if (lockedSecret) c.filter = 'brightness(0.06) contrast(1.9)';
        c.translate(w * 0.5, charId === 'orig_gorilla' ? h * 2.15 : ((charId === 'orig_omega' || charId === 'orig_xeno') ? h * 2.28 : h * 2.22));
        if (charId === 'orig_gorilla')          drawGorillaMaskBoss(c, h * 2.15, { state: 'idle', t: 0.4, hpRatio: 0.4 });
        else if (charId === 'orig_demon')       drawDemonFistBoss(c, h * 2.15, { state: 'idle', t: 0.4, hpRatio: 0.4 });
        else if (charId === 'orig_reaper')      drawReaperBoss(c, h * 2.15, { state: 'idle', t: 0.4, hpRatio: 0.4 });
        else if (charId === 'orig_dragon_king') drawDragonKingBoss(c, h * 2.15, { state: 'idle', t: 0.4, hpRatio: 0.4 });
        else if (charId === 'orig_omega')       drawAbyssOmegaBoss(c, h * 2.12, { state: 'idle', t: 0.4, hpRatio: 0.65 });
        else if (charId === 'orig_raijin')      drawRaijinBoss(c, h * 2.14, { state: 'idle', t: 0.4, hpRatio: 0.65, thunderActive: true });
        else if (charId === 'orig_xeno')        drawXenoRequiemBoss(c, h * 2.10, { state: 'idle', t: 0.4, hpRatio: 0.70, genesis: false });
        else                                    drawIronKnuckleBoss(c, h * 2.20, { state: 'idle', t: 0.4, hpRatio: 0.4 });
        c.restore();

        if (lockedSecret) {
            if (charId === 'orig_xeno') {
                // Blinding Golden-Crimson Seraph Visor Glint!
                c.strokeStyle = '#fde047'; c.lineWidth = 3.2;
                c.beginPath(); c.moveTo(w * 0.28, h * 0.44); c.lineTo(w * 0.72, h * 0.44); c.stroke();
                c.fillStyle = '#ef4444';
                c.beginPath(); c.arc(w * 0.50, h * 0.44, 5.5, 0, Math.PI * 2); c.fill();
            } else if (charId === 'orig_raijin') {
                // Electric Thunder Oni Eyes!
                c.fillStyle = '#fef08a';
                c.beginPath(); c.arc(w * 0.40, h * 0.46, 4.2, 0, Math.PI * 2); c.arc(w * 0.60, h * 0.46, 4.2, 0, Math.PI * 2); c.fill();
            } else {
                // Abyss Omega Third Eye + Twin Astral Eyes!
                c.fillStyle = '#38bdf8';
                c.beginPath();
                c.ellipse(w * 0.41, h * 0.47, 5.5, 2.2, 0, 0, Math.PI * 2);
                c.ellipse(w * 0.59, h * 0.47, 5.5, 2.2, 0, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = '#facc15';
                c.beginPath(); c.ellipse(w * 0.50, h * 0.36, 2.4, 6.2, 0, 0, Math.PI * 2); c.fill();
            }
        }
    }

    window.BPB_BOSS_RENDERER = {
        drawBoss(ctx, charId, targetH, opts) {
            if (charId === 'orig_gorilla')          drawGorillaMaskBoss(ctx, targetH, opts);
            else if (charId === 'orig_demon')       drawDemonFistBoss(ctx, targetH, opts);
            else if (charId === 'orig_reaper')      drawReaperBoss(ctx, targetH, opts);
            else if (charId === 'orig_dragon_king') drawDragonKingBoss(ctx, targetH, opts);
            else if (charId === 'orig_omega')       drawAbyssOmegaBoss(ctx, targetH, opts);
            else if (charId === 'orig_raijin')      drawRaijinBoss(ctx, targetH, opts);
            else if (charId === 'orig_xeno')        drawXenoRequiemBoss(ctx, targetH, opts);
            else                                    drawIronKnuckleBoss(ctx, targetH, opts);
        },
        drawBossPortrait,
        drawSharpIncomingFist
    };
})();
